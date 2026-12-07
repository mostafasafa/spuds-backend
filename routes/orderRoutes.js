const express = require('express');
const {
    placeOrder,
    retrieveMyOrders,
    getOrderPreferences,
    retrieveOrderById,
    retrieveLastOrder,
    retrieveAllOrders,
    changeOrderStatus
} = require('../controllers/orderController');
const { verifyToken, verifyRole, verifyAdmin } = require('../middlewares/authMiddlewares');
const validateOrder = require('../middlewares/validateOrder');

const orderRouter = express.Router();

// Every order route needs a logged-in user
orderRouter.use(verifyToken);

// Customer: token check -> role check -> body validation -> controller
orderRouter.post('/', verifyRole('customer'), validateOrder, placeOrder);

// Fixed routes go before /:id
orderRouter.get('/my', verifyRole('customer'), retrieveMyOrders);
orderRouter.get('/preferences', verifyRole('customer'), getOrderPreferences);
orderRouter.get('/last', verifyRole('customer'), retrieveLastOrder);

// Admin
orderRouter.get('/', verifyAdmin, retrieveAllOrders);
orderRouter.patch('/:id/status', verifyAdmin, changeOrderStatus);

// Owner or admin (checked in the controller)
orderRouter.get('/:id', retrieveOrderById);

module.exports = orderRouter;
