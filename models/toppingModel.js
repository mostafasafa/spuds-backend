const { db } = require('../db');

// Model = SQL only. All values go through ? placeholders.

const findAllToppings = async (includeHidden) => {
    const query = includeHidden
        ? `SELECT * FROM TOPPINGS ORDER BY NAME`
        : `SELECT * FROM TOPPINGS WHERE IS_AVAILABLE = TRUE ORDER BY NAME`;
    const [toppings] = await db.query(query);
    return toppings;
};

const findToppingById = async (id) => {
    const [toppings] = await db.query(`SELECT * FROM TOPPINGS WHERE ID = ?`, [id]);
    return toppings[0];
};

// Used when placing an order: get many toppings in one query
const findToppingsByIds = async (ids) => {
    if (ids.length === 0) return [];
    const [toppings] = await db.query(`SELECT * FROM TOPPINGS WHERE ID IN (?)`, [ids]);
    return toppings;
};

const createTopping = async ({ name, price, isAvailable }) => {
    const [result] = await db.query(
        `INSERT INTO TOPPINGS (NAME, PRICE, IS_AVAILABLE) VALUES (?, ?, ?)`,
        [name, price, isAvailable]
    );
    return result.insertId;
};

const updateTopping = async (id, { name, price, isAvailable }) => {
    const [result] = await db.query(
        `UPDATE TOPPINGS SET NAME = ?, PRICE = ?, IS_AVAILABLE = ? WHERE ID = ?`,
        [name, price, isAvailable, id]
    );
    return result.affectedRows;
};

const isToppingInOrders = async (id) => {
    const [rows] = await db.query(`SELECT COUNT(*) AS total FROM ORDER_ITEM_TOPPINGS WHERE TOPPING_ID = ?`, [id]);
    return rows[0].total > 0;
};

const hideTopping = async (id) => {
    const [result] = await db.query(`UPDATE TOPPINGS SET IS_AVAILABLE = FALSE WHERE ID = ?`, [id]);
    return result.affectedRows;
};

const deleteTopping = async (id) => {
    const [result] = await db.query(`DELETE FROM TOPPINGS WHERE ID = ?`, [id]);
    return result.affectedRows;
};

module.exports = {
    findAllToppings,
    findToppingById,
    findToppingsByIds,
    createTopping,
    updateTopping,
    isToppingInOrders,
    hideTopping,
    deleteTopping
};
