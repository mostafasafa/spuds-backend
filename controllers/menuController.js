const menuModel = require('../models/menuModel');
const { isPositiveId, cleanText } = require('../utils/validators');
// update: cookie options to be hard coded instead of imported from another file
// GET /api/v1/menu?category=potato&search=beef
// Public. Remembers the last chosen category in a preference cookie.
const retrieveMenu = async (req, res) => {
    const category = cleanText(req.query.category).toLowerCase();
    const search = cleanText(req.query.search).slice(0, 50);

    if (category && !menuModel.CATEGORIES.includes(category)) {
        return res.status(400).json({
            message: "Invalid category"
        });
    }

    try {
        const items = await menuModel.findAllMenuItems({ category, search, includeHidden: false });

        // Preference cookie: improves the user experience, holds no sensitive data
        if (category) {
            res.cookie('menuCategory', category, preferenceCookieOptions);
        }

        return res.status(200).json({
            status: "success",
            results: items.length,
            data: items
        });
    } catch (error) {
        return res.status(500).json({
            message: "Database error"
        });
    }
};

// GET /api/v1/menu/preference  (reads the menuCategory cookie)
const getMenuPreference = (req, res) => {
    const category = req.cookies.menuCategory;

    // A cookie can be changed by the user, so check it before using it
    if (!menuModel.CATEGORIES.includes(category)) {
        return res.status(200).json({ category: null });
    }

    return res.status(200).json({ category });
};

// GET /api/v1/menu/all  (admin: includes hidden items)
const retrieveMenuForAdmin = async (req, res) => {
    try {
        const items = await menuModel.findAllMenuItems({ includeHidden: true });

        return res.status(200).json({
            status: "success",
            results: items.length,
            data: items
        });
    } catch (error) {
        return res.status(500).json({
            message: "Database error"
        });
    }
};

// GET /api/v1/menu/:id
const retrieveMenuItemById = async (req, res) => {
    if (!isPositiveId(req.params.id)) {
        return res.status(400).json({
            message: "Invalid menu item ID"
        });
    }

    try {
        const item = await menuModel.findMenuItemById(Number(req.params.id));

        if (!item || !item.IS_AVAILABLE) {
            return res.status(404).json({
                message: "Menu item not found"
            });
        }

        return res.status(200).json({
            data: item
        });
    } catch (error) {
        return res.status(500).json({
            message: "Database error"
        });
    }
};

// POST /api/v1/menu  (admin; body already checked by validateMenuItem)
const createMenuItem = async (req, res) => {
    try {
        const newId = await menuModel.createMenuItem(req.body);
        const newItem = await menuModel.findMenuItemById(newId);

        return res.status(201).json({
            message: "Menu item created successfully",
            data: newItem
        });
    } catch (error) {
        // NAME is UNIQUE in the database
        if (error.code === 'ER_DUP_ENTRY') {
            return res.status(409).json({
                message: "A menu item with this name already exists"
            });
        }

        return res.status(500).json({
            message: "Database error"
        });
    }
};

// PUT /api/v1/menu/:id  (admin)
const updateMenuItem = async (req, res) => {
    if (!isPositiveId(req.params.id)) {
        return res.status(400).json({
            message: "Invalid menu item ID"
        });
    }

    const id = Number(req.params.id);

    try {
        const affectedRows = await menuModel.updateMenuItem(id, req.body);

        if (affectedRows === 0) {
            return res.status(404).json({
                message: "Menu item not found"
            });
        }

        const updatedItem = await menuModel.findMenuItemById(id);

        return res.status(200).json({
            message: "Menu item updated successfully",
            data: updatedItem
        });
    } catch (error) {
        if (error.code === 'ER_DUP_ENTRY') {
            return res.status(409).json({
                message: "A menu item with this name already exists"
            });
        }

        return res.status(500).json({
            message: "Database error"
        });
    }
};

// DELETE /api/v1/menu/:id  (admin)
// Items used in past orders are hidden (soft delete), others are removed (hard delete).
const deleteMenuItem = async (req, res) => {
    if (!isPositiveId(req.params.id)) {
        return res.status(400).json({
            message: "Invalid menu item ID"
        });
    }

    const id = Number(req.params.id);

    try {
        const item = await menuModel.findMenuItemById(id);

        if (!item) {
            return res.status(404).json({
                message: "Menu item not found"
            });
        }

        if (await menuModel.isMenuItemInOrders(id)) {
            await menuModel.hideMenuItem(id);
            return res.status(200).json({
                message: "Item appears in past orders, so it was hidden instead of deleted"
            });
        }

        await menuModel.deleteMenuItem(id);

        return res.status(200).json({
            message: "Menu item deleted successfully"
        });
    } catch (error) {
        return res.status(500).json({
            message: "Database error"
        });
    }
};

module.exports = {
    retrieveMenu,
    getMenuPreference,
    retrieveMenuForAdmin,
    retrieveMenuItemById,
    createMenuItem,
    updateMenuItem,
    deleteMenuItem
};
