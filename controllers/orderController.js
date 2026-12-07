const orderModel = require('../models/orderModel');
const menuModel = require('../models/menuModel');
const toppingModel = require('../models/toppingModel');
const { calculateOrder } = require('../utils/pricing');
const { isValidStatus, canChangeStatus, ORDER_STATUSES } = require('../utils/orderStatus');
const { isPositiveId, cleanText } = require('../utils/validators');
const { preferenceCookieOptions } = require('../utils/cookieOptions');
const logSecurityEvent = require('../utils/securityLogger');
const { notifyUser, notifyAdmins } = require('../utils/realtime');

// POST /api/v1/orders  (customer; body already checked by validateOrder)
const placeOrder = async (req, res) => {
    const { orderType, deliveryAddress, items } = req.body;

    try {
        // 1. Load every item and topping the customer asked for from MySQL
        const menuIds = [...new Set(items.map((item) => item.menuItemId))];
        const toppingIds = [...new Set(items.flatMap((item) => item.toppingIds))];

        const menuRows = await menuModel.findMenuItemsByIds(menuIds);
        const toppingRows = await toppingModel.findToppingsByIds(toppingIds);

        // 2. Recalculate every price on the server (prices from the browser are ignored)
        let priced;
        try {
            priced = calculateOrder(items, menuRows, toppingRows);
        } catch (pricingError) {
            return res.status(pricingError.status || 400).json({
                message: pricingError.message
            });
        }

        // 3. Save everything in one transaction
        const orderId = await orderModel.createOrder(
            req.user.id,
            orderType,
            deliveryAddress,
            priced.lines,
            priced.total
        );

        const order = await orderModel.findOrderById(orderId);

        // 4. Preference cookies: remember the order type and the last order for tracking
        res.cookie('preferredOrderType', orderType, preferenceCookieOptions);
        res.cookie('lastOrderId', String(orderId), preferenceCookieOptions);

        // 5. WebSocket: tell the kitchen dashboard about the new order straight away
        notifyAdmins({
            type: 'newOrder',
            orderId: order.ID,
            total: Number(order.TOTAL),
            orderType: order.ORDER_TYPE
        });

        return res.status(201).json({
            message: "Order placed successfully",
            data: {
                id: order.ID,
                status: order.STATUS,
                total: Number(order.TOTAL),
                createdAt: order.CREATED_AT
            }
        });
    } catch (error) {
        // createOrder already rolled back the transaction
        return res.status(500).json({
            message: "Could not place order, please try again"
        });
    }
};

// GET /api/v1/orders/my  (customer: own order history)
const retrieveMyOrders = async (req, res) => {
    try {
        const orders = await orderModel.findOrdersByUser(req.user.id);

        return res.status(200).json({
            status: "success",
            results: orders.length,
            data: orders
        });
    } catch (error) {
        return res.status(500).json({
            message: "Database error"
        });
    }
};

// GET /api/v1/orders/preferences  (reads the preference cookies)
const getOrderPreferences = (req, res) => {
    // Cookies can be edited by the user, so their values are checked before use
    const orderType = ['pickup', 'delivery'].includes(req.cookies.preferredOrderType)
        ? req.cookies.preferredOrderType
        : null;
    const lastOrderId = isPositiveId(req.cookies.lastOrderId)
        ? Number(req.cookies.lastOrderId)
        : null;

    return res.status(200).json({
        orderType,
        lastOrderId
    });
};

// Shared by GET /orders/:id and GET /orders/last
const sendOrderIfAllowed = async (req, res, id) => {
    const order = await orderModel.findOrderById(id);

    if (!order) {
        return res.status(404).json({
            message: "Order not found"
        });
    }

    // Owner or admin only (broken access control protection)
    if (req.user.role !== 'admin' && order.USER_ID !== req.user.id) {
        logSecurityEvent('ORDER_ACCESS_DENIED', { userId: req.user.id, orderId: id });
        return res.status(403).json({
            message: "You can only view your own orders"
        });
    }

    const items = await orderModel.findOrderItems(id);

    return res.status(200).json({
        data: {
            id: order.ID,
            userId: order.USER_ID,
            username: order.USERNAME,
            orderType: order.ORDER_TYPE,
            deliveryAddress: order.DELIVERY_ADDRESS,
            status: order.STATUS,
            total: Number(order.TOTAL),
            createdAt: order.CREATED_AT,
            updatedAt: order.UPDATED_AT,
            items
        }
    });
};

// GET /api/v1/orders/:id  (owner or admin: order details and tracking)
const retrieveOrderById = async (req, res) => {
    if (!isPositiveId(req.params.id)) {
        return res.status(400).json({
            message: "Invalid order ID"
        });
    }

    try {
        return await sendOrderIfAllowed(req, res, Number(req.params.id));
    } catch (error) {
        return res.status(500).json({
            message: "Database error"
        });
    }
};

// GET /api/v1/orders/last  (uses the lastOrderId cookie)
const retrieveLastOrder = async (req, res) => {
    if (!isPositiveId(req.cookies.lastOrderId)) {
        return res.status(404).json({
            message: "No recent order"
        });
    }

    try {
        return await sendOrderIfAllowed(req, res, Number(req.cookies.lastOrderId));
    } catch (error) {
        return res.status(500).json({
            message: "Database error"
        });
    }
};

// GET /api/v1/orders?status=Received  (admin)
const retrieveAllOrders = async (req, res) => {
    const status = cleanText(req.query.status);

    if (status && !isValidStatus(status)) {
        return res.status(400).json({
            message: `Status must be one of: ${ORDER_STATUSES.join(', ')}`
        });
    }

    try {
        const orders = await orderModel.findAllOrders(status);

        return res.status(200).json({
            status: "success",
            results: orders.length,
            data: orders
        });
    } catch (error) {
        return res.status(500).json({
            message: "Database error"
        });
    }
};

// PATCH /api/v1/orders/:id/status  (admin)
const changeOrderStatus = async (req, res) => {
    if (!isPositiveId(req.params.id)) {
        return res.status(400).json({
            message: "Invalid order ID"
        });
    }

    const id = Number(req.params.id);
    const newStatus = cleanText(req.body.status);

    if (!isValidStatus(newStatus)) {
        return res.status(400).json({
            message: `Status must be one of: ${ORDER_STATUSES.join(', ')}`
        });
    }

    try {
        const order = await orderModel.findOrderById(id);

        if (!order) {
            return res.status(404).json({
                message: "Order not found"
            });
        }

        if (!canChangeStatus(order.STATUS, newStatus)) {
            return res.status(400).json({
                message: `Cannot change status from ${order.STATUS} to ${newStatus}`
            });
        }

        await orderModel.updateOrderStatus(id, newStatus);

        // WebSocket: push the new status to the customer's tracking page and other admins
        const message = { type: 'orderStatus', orderId: id, status: newStatus };
        if (order.USER_ID) {
            notifyUser(order.USER_ID, message);
        }
        notifyAdmins(message);

        return res.status(200).json({
            message: "Order status updated",
            data: {
                id,
                status: newStatus
            }
        });
    } catch (error) {
        return res.status(500).json({
            message: "Database error"
        });
    }
};

module.exports = {
    placeOrder,
    retrieveMyOrders,
    getOrderPreferences,
    retrieveOrderById,
    retrieveLastOrder,
    retrieveAllOrders,
    changeOrderStatus
};
