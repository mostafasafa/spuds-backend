const { db } = require('../db');
const { isPositiveId, cleanText, MENU_CATEGORIES } = require('../utils/validators');

// GET /api/v1/menu?category=potato&search=beef
// Public. Customers only see available items.
// Remembers the last chosen category in a preference cookie.
const retrieveMenu = async (req, res) => {
    const category = cleanText(req.query.category).toLowerCase();
    const search = cleanText(req.query.search).slice(0, 50);

    if (category && !MENU_CATEGORIES.includes(category)) {
        return res.status(400).json({
            message: "Invalid category"
        });
    }

    try {
        // Build the query step by step. Values always go in through ? placeholders.
        let query = `SELECT * FROM MENU_ITEMS WHERE IS_AVAILABLE = TRUE`;
        const values = [];

        if (category) {
            query += ` AND CATEGORY = ?`;
            values.push(category);
        }

        if (search) {
            query += ` AND NAME LIKE ?`;
            values.push(`%${search}%`);
        }

        query += ` ORDER BY FIELD(CATEGORY, 'potato', 'side', 'drink', 'dessert'), NAME`;

        const [items] = await db.query(query, values);

        // Preference cookie: improves the user experience, holds no sensitive data
        if (category) {
            res.cookie('menuCategory', category, {
                httpOnly: true,                    // JavaScript cannot read it
                secure: false,                     // Set to true in production (HTTPS)
                sameSite: 'strict',                // Not sent from other websites (CSRF)
                maxAge: 30 * 24 * 60 * 60 * 1000   // 30 days
            });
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
    if (!MENU_CATEGORIES.includes(category)) {
        return res.status(200).json({ category: null });
    }

    return res.status(200).json({ category });
};

// GET /api/v1/menu/all  (admin: includes hidden items)
const retrieveMenuForAdmin = async (req, res) => {
    try {
        const [items] = await db.query(
            `SELECT * FROM MENU_ITEMS ORDER BY FIELD(CATEGORY, 'potato', 'side', 'drink', 'dessert'), NAME`
        );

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
        const [items] = await db.query(`SELECT * FROM MENU_ITEMS WHERE ID = ?`, [Number(req.params.id)]);
        const item = items[0];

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
    const { name, description, price, category, imageUrl, isAvailable } = req.body;

    try {
        const query = `
            INSERT INTO MENU_ITEMS (NAME, DESCRIPTION, PRICE, CATEGORY, IMAGE_URL, IS_AVAILABLE)
            VALUES (?, ?, ?, ?, ?, ?)
        `;
        const [result] = await db.query(query, [name, description, price, category, imageUrl, isAvailable]);

        const [items] = await db.query(`SELECT * FROM MENU_ITEMS WHERE ID = ?`, [result.insertId]);

        return res.status(201).json({
            message: "Menu item created successfully",
            data: items[0]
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
    const { name, description, price, category, imageUrl, isAvailable } = req.body;

    try {
        const query = `
            UPDATE MENU_ITEMS
            SET NAME = ?, DESCRIPTION = ?, PRICE = ?, CATEGORY = ?, IMAGE_URL = ?, IS_AVAILABLE = ?
            WHERE ID = ?
        `;
        const [result] = await db.query(query, [name, description, price, category, imageUrl, isAvailable, id]);

        if (result.affectedRows === 0) {
            return res.status(404).json({
                message: "Menu item not found"
            });
        }

        const [items] = await db.query(`SELECT * FROM MENU_ITEMS WHERE ID = ?`, [id]);

        return res.status(200).json({
            message: "Menu item updated successfully",
            data: items[0]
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
        const [items] = await db.query(`SELECT ID FROM MENU_ITEMS WHERE ID = ?`, [id]);

        if (items.length === 0) {
            return res.status(404).json({
                message: "Menu item not found"
            });
        }

        // Is this item part of any past order?
        const [used] = await db.query(`SELECT COUNT(*) AS total FROM ORDER_ITEMS WHERE MENU_ITEM_ID = ?`, [id]);

        if (used[0].total > 0) {
            await db.query(`UPDATE MENU_ITEMS SET IS_AVAILABLE = FALSE WHERE ID = ?`, [id]);
            return res.status(200).json({
                message: "Item appears in past orders, so it was hidden instead of deleted"
            });
        }

        await db.query(`DELETE FROM MENU_ITEMS WHERE ID = ?`, [id]);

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
