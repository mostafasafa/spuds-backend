const { db } = require('../db');

// Model = SQL only (Lecture 8: MVC in an Express project).
// Every query uses ? placeholders so user input can never become SQL code.

// Columns that are safe to send to the client (never the PASSWORD hash)
const PUBLIC_COLUMNS = 'ID, USERNAME, EMAIL, PHONE, ADDRESS, ROLE, CREATED_AT';

// Register uses a prepared statement (Lab 8: prepare once, then execute with values)
const createUser = async (username, email, hashedPassword, role) => {
    const connection = await db.getConnection();

    try {
        const query = `
            INSERT INTO USERS (USERNAME, EMAIL, PASSWORD, ROLE)
            VALUES (?, ?, ?, ?)
        `;

        // Step 1: Prepare the statement
        const statement = await connection.prepare(query);

        // Step 2: Execute with actual values
        const [result] = await statement.execute([
            username,
            email,
            hashedPassword,
            role
        ]);

        await statement.close();
        return result.insertId;
    } finally {
        connection.release();
    }
};

// Used by login only: includes the PASSWORD hash for bcrypt.compare()
const findUserByEmailWithPassword = async (email) => {
    const [users] = await db.query(`SELECT * FROM USERS WHERE EMAIL = ?`, [email]);
    return users[0];
};

const findUserById = async (id) => {
    const [users] = await db.query(`SELECT ${PUBLIC_COLUMNS} FROM USERS WHERE ID = ?`, [id]);
    return users[0];
};

const findAllUsers = async () => {
    const [users] = await db.query(`SELECT ${PUBLIC_COLUMNS} FROM USERS ORDER BY ID`);
    return users;
};

const updateUserProfile = async (id, username, phone, address) => {
    const query = `
        UPDATE USERS
        SET USERNAME = ?, PHONE = ?, ADDRESS = ?
        WHERE ID = ?
    `;
    const [result] = await db.query(query, [username, phone, address, id]);
    return result.affectedRows;
};

const deleteUserById = async (id) => {
    const [result] = await db.query(`DELETE FROM USERS WHERE ID = ?`, [id]);
    return result.affectedRows;
};

module.exports = {
    createUser,
    findUserByEmailWithPassword,
    findUserById,
    findAllUsers,
    updateUserProfile,
    deleteUserById
};
