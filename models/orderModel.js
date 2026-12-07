const { db } = require('../db');

// Model = SQL only. All values go through ? placeholders.

// Saves the order, its items and their toppings in ONE transaction:
// either everything is saved, or nothing is (no half-saved orders).
const createOrder = async (userId, orderType, deliveryAddress, lines, total) => {
    const connection = await db.getConnection();

    try {
        await connection.beginTransaction();

        const [orderResult] = await connection.query(
            `INSERT INTO ORDERS (USER_ID, ORDER_TYPE, DELIVERY_ADDRESS, TOTAL) VALUES (?, ?, ?, ?)`,
            [userId, orderType, deliveryAddress, total]
        );
        const orderId = orderResult.insertId;

        for (const line of lines) {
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
        return orderId;
    } catch (error) {
        // Undo every insert of this order
        await connection.rollback();
        throw error;
    } finally {
        connection.release();
    }
};

// Order history of one customer (newest first) with the number of items
const findOrdersByUser = async (userId) => {
    const query = `
        SELECT o.ID, o.ORDER_TYPE, o.STATUS, o.TOTAL, o.CREATED_AT,
               COALESCE(SUM(oi.QUANTITY), 0) AS ITEM_COUNT
        FROM ORDERS AS o
        LEFT JOIN ORDER_ITEMS AS oi ON oi.ORDER_ID = o.ID
        WHERE o.USER_ID = ?
        GROUP BY o.ID
        ORDER BY o.CREATED_AT DESC, o.ID DESC
    `;
    const [orders] = await db.query(query, [userId]);
    return orders;
};

// All orders for the admin dashboard, optionally filtered by status.
// LEFT JOIN keeps orders of deleted users (USER_ID is NULL).
const findAllOrders = async (status) => {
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
    return orders;
};

const findOrderById = async (id) => {
    const query = `
        SELECT o.*, u.USERNAME
        FROM ORDERS AS o
        LEFT JOIN USERS AS u ON o.USER_ID = u.ID
        WHERE o.ID = ?
    `;
    const [orders] = await db.query(query, [id]);
    return orders[0];
};

// Items of one order with their names (INNER JOIN) and toppings (LEFT JOIN through the junction table)
const findOrderItems = async (orderId) => {
    const query = `
        SELECT oi.ID AS ORDER_ITEM_ID, m.NAME, m.CATEGORY, oi.QUANTITY, oi.UNIT_PRICE,
               t.NAME AS TOPPING_NAME, oit.PRICE AS TOPPING_PRICE
        FROM ORDER_ITEMS AS oi
        INNER JOIN MENU_ITEMS AS m ON oi.MENU_ITEM_ID = m.ID
        LEFT JOIN ORDER_ITEM_TOPPINGS AS oit ON oit.ORDER_ITEM_ID = oi.ID
        LEFT JOIN TOPPINGS AS t ON oit.TOPPING_ID = t.ID
        WHERE oi.ORDER_ID = ?
        ORDER BY oi.ID
    `;
    const [rows] = await db.query(query, [orderId]);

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

    return items;
};

const updateOrderStatus = async (id, status) => {
    const [result] = await db.query(`UPDATE ORDERS SET STATUS = ? WHERE ID = ?`, [status, id]);
    return result.affectedRows;
};

module.exports = {
    createOrder,
    findOrdersByUser,
    findAllOrders,
    findOrderById,
    findOrderItems,
    updateOrderStatus
};
