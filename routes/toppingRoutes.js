const express = require('express');
const {
    retrieveToppings,
    retrieveToppingsForAdmin,
    createTopping,
    updateTopping,
    deleteTopping
} = require('../controllers/toppingController');
const { verifyAdmin } = require('../middlewares/authMiddlewares');
const { validateTopping } = require('../middlewares/validateMenu');

const toppingRouter = express.Router();

// Public
toppingRouter.get('/', retrieveToppings);

// Admin only
toppingRouter.get('/all', verifyAdmin, retrieveToppingsForAdmin);
toppingRouter.post('/', verifyAdmin, validateTopping, createTopping);
toppingRouter.put('/:id', verifyAdmin, validateTopping, updateTopping);
toppingRouter.delete('/:id', verifyAdmin, deleteTopping);

module.exports = toppingRouter;
