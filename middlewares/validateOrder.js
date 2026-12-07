const { cleanText, isPositiveId } = require('../utils/validators');

// Checks the shape of POST /api/v1/orders before the controller runs (Lab 5.2 pattern).
// Prices are NOT accepted from the client: the server calculates them.
//
// Expected body:
// {
//   "orderType": "delivery",
//   "deliveryAddress": "12 Tahrir St, Cairo",
//   "items": [ { "menuItemId": 1, "quantity": 2, "toppingIds": [3, 5] } ]
// }
const validateOrder = (req, res, next) => {
    const orderType = cleanText(req.body.orderType).toLowerCase();
    const deliveryAddress = cleanText(req.body.deliveryAddress);
    const items = req.body.items;

    if (orderType !== 'pickup' && orderType !== 'delivery') {
        return res.status(400).json({ message: 'Order type must be pickup or delivery' });
    }

    if (orderType === 'delivery' && deliveryAddress.length < 5) {
        return res.status(400).json({ message: 'Please enter a delivery address' });
    }

    if (deliveryAddress.length > 255) {
        return res.status(400).json({ message: 'Delivery address must be 255 characters or less' });
    }

    if (!Array.isArray(items) || items.length === 0) {
        return res.status(400).json({ message: 'Your cart is empty' });
    }

    if (items.length > 20) {
        return res.status(400).json({ message: 'An order can have at most 20 lines' });
    }

    const cleanItems = [];

    for (const item of items) {
        if (!item || !isPositiveId(item.menuItemId)) {
            return res.status(400).json({ message: 'Each item needs a valid menuItemId' });
        }

        if (!Number.isInteger(item.quantity) || item.quantity < 1 || item.quantity > 10) {
            return res.status(400).json({ message: 'Quantity must be a whole number between 1 and 10' });
        }

        const toppingIds = item.toppingIds === undefined ? [] : item.toppingIds;

        if (!Array.isArray(toppingIds) || toppingIds.length > 10 || !toppingIds.every(isPositiveId)) {
            return res.status(400).json({ message: 'toppingIds must be a list of up to 10 valid IDs' });
        }

        // The same topping cannot be added twice to one potato
        if (new Set(toppingIds).size !== toppingIds.length) {
            return res.status(400).json({ message: 'A topping can only be added once per potato' });
        }

        cleanItems.push({
            menuItemId: Number(item.menuItemId),
            quantity: item.quantity,
            toppingIds: toppingIds.map(Number)
        });
    }

    req.body = {
        orderType,
        deliveryAddress: orderType === 'delivery' ? deliveryAddress : null,
        items: cleanItems
    };

    next();
};

module.exports = validateOrder;
