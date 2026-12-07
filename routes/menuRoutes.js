const express = require('express');
const {
    retrieveMenu,
    getMenuPreference,
    retrieveMenuForAdmin,
    retrieveMenuItemById,
    createMenuItem,
    updateMenuItem,
    deleteMenuItem
} = require('../controllers/menuController');
const { verifyAdmin } = require('../middlewares/authMiddlewares');
const { validateMenuItem } = require('../middlewares/validateMenu');

const menuRouter = express.Router();

// Public. Fixed routes go before /:id (Lab 9.2)
menuRouter.get('/', retrieveMenu);
menuRouter.get('/preference', getMenuPreference);

// Admin: verifyAdmin runs before validation, so unauthorised requests are rejected first (Lab 5.2)
menuRouter.get('/all', verifyAdmin, retrieveMenuForAdmin);
menuRouter.post('/', verifyAdmin, validateMenuItem, createMenuItem);
menuRouter.put('/:id', verifyAdmin, validateMenuItem, updateMenuItem);
menuRouter.delete('/:id', verifyAdmin, deleteMenuItem);

menuRouter.get('/:id', retrieveMenuItemById);

module.exports = menuRouter;
