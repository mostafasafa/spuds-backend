const { db } = require('../db');
const { calculateOrder } = require('../utils/pricing');
const { isValidStatus, canChangeStatus, ORDER_STATUSES } = require('../utils/orderStatus');
const { isPositiveId, cleanText } = require('../utils/validators');

// Flags for the two preference cookies (order type and last order)
const preferenceCookie = {
    httpOnly: true,                    // JavaScript cannot read it
    secure: false,                     // Set to true in production (HTTPS)
    sameSite: 'strict',                // Not sent from other websites (CSRF)
    maxAge: 30 * 24 * 60 * 60 * 1000   // 30 days
};

// POST /api/v1/orders  (customer; body already checked by validateOrder)
const placeOrder = async (req, res) => {
    const { orderType, deliveryAddress, items } = req.body;

    let connection;

    try {
        // 1. Load every item and topping the customer asked for from MySQL
        const menuIds = [...new Set(items.map((item) => item.menuItemId))];
        const toppingIds = [...new Set(items.flatMap((item) => item.toppingIds))];

        const [menuRows] = await db.query(`SELECT * FROM MENU_ITEMS WHERE ID IN (?)`, [menuIds]);

        let toppingRows = [];
        if (toppingIds.length > 0) {
            [toppingRows] = await db.query(`SELECT * FROM TOPPINGS WHERE ID IN (?)`, [toppingIds]);
        }

        // 2. Recalculate every price on the server (prices from the browser are ignored)
        const priced = calculateOrder(items, menuRows, toppingRows);

        // Something was wrong (unknown item, not available, toppings on a drink...)
        if (priced.error) {
            return res.status(400).json({
                message: priced.error
            });
        }

        // 3. Save the order, its items and their toppings in ONE transaction:
        //    either everything is saved, or nothing is (no half-saved orders)
        connection = await db.getConnection();
        await connection.beginTransaction();

        const [orderResult] = await connection.query(
            `INSERT INTO ORDERS (USER_ID, ORDER_TYPE, DELIVERY_ADDRESS, TOTAL) VALUES (?, ?, ?, ?)`,
            [req.user.id, orderType, deliveryAddress, priced.total]
        );
        const orderId = orderResult.insertId;

        for (const line of priced.lines) {
            const [itemResult] = await connection.query(
                `INSERT INTO ORDER_ITEMS (ORDER_ID, MENU_ITEM_ID, QUANTITY, UNIT_PRICE) VALUES (?, ?, ?, ?)`,
                [orderId, line.menuItemId, line.quantity, line.unitPrice]
            );

            for (const topping of line.toppings) {
                await connection.query(
                    `INSERT INTO ORDER_ITEM_TOPPINGS (ORDER_ITEM_ID, TOPPING_ID, PRICE) VALUES (?, ?, ?)`,
                    [itemResult.insertId, topping.toppingId, topping.price]
                );
            }
        }

        await connection.commit();

        const [orders] = await db.query(`SELECT * FROM ORDERS WHERE ID = ?`, [orderId]);
        const order = orders[0];

        // 4. Preference cookies: remember the order type and the last order for tracking
        res.cookie('preferredOrderType', orderType, preferenceCookie);
        res.cookie('lastOrderId', String(orderId), preferenceCookie);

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
        // Undo every insert of this order
        if (connection) await connection.rollback();

        return res.status(500).json({
            message: "Could not place order, please try again"
        });
    } finally {
        if (connection) connection.release();
    }
};

// GET /api/v1/orders/my  (customer: own order history, newest first, with the number of items)
const retrieveMyOrders = async (req, res) => {
    try {
        const query = `
            SELECT o.ID, o.ORDER_TYPE, o.STATUS, o.TOTAL, o.CREATED_AT,
                   COALESCE(SUM(oi.QUANTITY), 0) AS ITEM_COUNT
            FROM ORDERS AS o
            LEFT JOIN ORDER_ITEMS AS oi ON oi.ORDER_ID = o.ID
            WHERE o.USER_ID = ?
            GROUP BY o.ID
            ORDER BY o.CREATED_AT DESC, o.ID DESC
        `;
        const [orders] = await db.query(query, [req.user.id]);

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
    const [orders] = await db.query(
        `SELECT o.*, u.USERNAME
         FROM ORDERS AS o
         LEFT JOIN USERS AS u ON o.USER_ID = u.ID
         WHERE o.ID = ?`,
        [id]
    );
    const order = orders[0];

    if (!order) {
        return res.status(404).json({
            message: "Order not found"
        });
    }

    // Owner or admin only (broken access control protection)
    if (req.user.role !== 'admin' && order.USER_ID !== req.user.id) {
        return res.status(403).json({
            message: "You can only view your own orders"
        });
    }

    // Items with their names (INNER JOIN) and toppings (LEFT JOIN through the junction table)
    const [rows] = await db.query(
        `SELECT oi.ID AS ORDER_ITEM_ID, m.NAME, m.CATEGORY, oi.QUANTITY, oi.UNIT_PRICE,
                t.NAME AS TOPPING_NAME, oit.PRICE AS TOPPING_PRICE
         FROM ORDER_ITEMS AS oi
         INNER JOIN MENU_ITEMS AS m ON oi.MENU_ITEM_ID = m.ID
         LEFT JOIN ORDER_ITEM_TOPPINGS AS oit ON oit.ORDER_ITEM_ID = oi.ID
         LEFT JOIN TOPPINGS AS t ON oit.TOPPING_ID = t.ID
         WHERE oi.ORDER_ID = ?
         ORDER BY oi.ID`,
        [id]
    );

    // One row per topping -> group the rows into one object per order item
    const items = [];
    const itemsById = {};

    for (const row of rows) {
        if (!itemsById[row.ORDER_ITEM_ID]) {
            itemsById[row.ORDER_ITEM_ID] = {
                id: row.ORDER_ITEM_ID,
                name: row.NAME,
                category: row.CATEGORY,
                quantity: row.QUANTITY,
                unitPrice: Number(row.UNIT_PRICE),
                toppings: []
            };
            items.push(itemsById[row.ORDER_ITEM_ID]);
        }

        if (row.TOPPING_NAME) {
            itemsById[row.ORDER_ITEM_ID].toppings.push({
                name: row.TOPPING_NAME,
                price: Number(row.TOPPING_PRICE)
            });
        }
    }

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
// LEFT JOIN keeps orders of deleted users (USER_ID is NULL).
const retrieveAllOrders = async (req, res) => {
    const status = cleanText(req.query.status);

    if (status && !isValidStatus(status)) {
        return res.status(400).json({
            message: `Status must be one of: ${ORDER_STATUSES.join(', ')}`
        });
    }

    try {
        let query = `
            SELECT o.ID, o.USER_ID, u.USERNAME, u.PHONE, o.ORDER_TYPE, o.DELIVERY_ADDRESS,
                   o.STATUS, o.TOTAL, o.CREATED_AT, o.UPDATED_AT
            FROM ORDERS AS o
            LEFT JOIN USERS AS u ON o.USER_ID = u.ID
        `;
        const values = [];

        if (status) {
            query += ` WHERE o.STATUS = ?`;
            values.push(status);
        }

        query += ` ORDER BY o.CREATED_AT DESC, o.ID DESC`;

        const [orders] = await db.query(query, values);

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
        const [orders] = await db.query(`SELECT ID, STATUS FROM ORDERS WHERE ID = ?`, [id]);
        const order = orders[0];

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

        await db.query(`UPDATE ORDERS SET STATUS = ? WHERE ID = ?`, [newStatus, id]);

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
