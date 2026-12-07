const { db } = require('../db');

// Model = SQL only. All values go through ? placeholders.

const CATEGORIES = ['potato', 'side', 'drink', 'dessert'];

// Customers only see available items. Admins can ask for hidden items too.
// Optional filters: category and a name search (Menu search and filter feature).
const findAllMenuItems = async ({ category, search, includeHidden }) => {
    let query = `SELECT * FROM MENU_ITEMS WHERE 1 = 1`;
    const values = [];

    if (!includeHidden) {
        query += ` AND IS_AVAILABLE = TRUE`;
    }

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
    return items;
};

const findMenuItemById = async (id) => {
    const [items] = await db.query(`SELECT * FROM MENU_ITEMS WHERE ID = ?`, [id]);
    return items[0];
};

// Used when placing an order: get many items in one query
const findMenuItemsByIds = async (ids) => {
    if (ids.length === 0) return [];
    const [items] = await db.query(`SELECT * FROM MENU_ITEMS WHERE ID IN (?)`, [ids]);
    return items;
};

const createMenuItem = async ({ name, description, price, category, imageUrl, isAvailable }) => {
    const query = `
        INSERT INTO MENU_ITEMS (NAME, DESCRIPTION, PRICE, CATEGORY, IMAGE_URL, IS_AVAILABLE)
        VALUES (?, ?, ?, ?, ?, ?)
    `;
    const [result] = await db.query(query, [name, description, price, category, imageUrl, isAvailable]);
    return result.insertId;
};

const updateMenuItem = async (id, { name, description, price, category, imageUrl, isAvailable }) => {
    const query = `
        UPDATE MENU_ITEMS
        SET NAME = ?, DESCRIPTION = ?, PRICE = ?, CATEGORY = ?, IMAGE_URL = ?, IS_AVAILABLE = ?
        WHERE ID = ?
    `;
    const [result] = await db.query(query, [name, description, price, category, imageUrl, isAvailable, id]);
    return result.affectedRows;
};

// Items that appear in old orders are hidden instead of deleted (keeps order history)
const isMenuItemInOrders = async (id) => {
    const [rows] = await db.query(`SELECT COUNT(*) AS total FROM ORDER_ITEMS WHERE MENU_ITEM_ID = ?`, [id]);
    return rows[0].total > 0;
};

const hideMenuItem = async (id) => {
    const [result] = await db.query(`UPDATE MENU_ITEMS SET IS_AVAILABLE = FALSE WHERE ID = ?`, [id]);
    return result.affectedRows;
};

const deleteMenuItem = async (id) => {
    const [result] = await db.query(`DELETE FROM MENU_ITEMS WHERE ID = ?`, [id]);
    return result.affectedRows;
};

module.exports = {
    CATEGORIES,
    findAllMenuItems,
    findMenuItemById,
    findMenuItemsByIds,
    createMenuItem,
    updateMenuItem,
    isMenuItemInOrders,
    hideMenuItem,
    deleteMenuItem
};
