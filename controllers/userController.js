const { db } = require('../db');
const {
    cleanText,
    validateName,
    validatePhone,
    validateAddress,
    isPositiveId
} = require('../utils/validators');

// Columns that are safe to send to the client (never the PASSWORD hash)
const PUBLIC_COLUMNS = 'ID, USERNAME, EMAIL, PHONE, ADDRESS, ROLE, CREATED_AT';

// GET /api/v1/users/me  (customer: own profile)
const getMyProfile = async (req, res) => {
    try {
        const [users] = await db.query(`SELECT ${PUBLIC_COLUMNS} FROM USERS WHERE ID = ?`, [req.user.id]);

        if (users.length === 0) {
            return res.status(404).json({
                message: "User not found"
            });
        }

        return res.status(200).json({
            data: users[0]
        });
    } catch (error) {
        return res.status(500).json({
            message: "Database error"
        });
    }
};

// PUT /api/v1/users/me  (customer: update own name, phone and address)
// The ID comes from the verified JWT, never from the request body,
// so a user can only change their own profile.
const updateMyProfile = async (req, res) => {
    const username = cleanText(req.body.username);
    const phone = cleanText(req.body.phone);
    const address = cleanText(req.body.address);

    const error = validateName(username) || validatePhone(phone) || validateAddress(address);

    if (error) {
        return res.status(400).json({
            message: error
        });
    }

    try {
        const query = `
            UPDATE USERS
            SET USERNAME = ?, PHONE = ?, ADDRESS = ?
            WHERE ID = ?
        `;
        const [result] = await db.query(query, [username, phone || null, address || null, req.user.id]);

        if (result.affectedRows === 0) {
            return res.status(404).json({
                message: "User not found"
            });
        }

        const [users] = await db.query(`SELECT ${PUBLIC_COLUMNS} FROM USERS WHERE ID = ?`, [req.user.id]);

        return res.status(200).json({
            message: "Profile updated successfully",
            data: users[0]
        });
    } catch (error) {
        return res.status(500).json({
            message: "Database error"
        });
    }
};

// GET /api/v1/users  (admin: all users, without password hashes)
const retrieveAllUsers = async (req, res) => {
    try {
        const [users] = await db.query(`SELECT ${PUBLIC_COLUMNS} FROM USERS ORDER BY ID`);

        return res.status(200).json({
            status: "success",
            results: users.length,
            data: users
        });
    } catch (error) {
        return res.status(500).json({
            message: "Database error",
        });
    }
};

// DELETE /api/v1/users/:id  (admin)
const deleteUserById = async (req, res) => {
    if (!isPositiveId(req.params.id)) {
        return res.status(400).json({
            message: "Invalid user ID"
        });
    }

    const id = Number(req.params.id);

    // An admin cannot delete their own account (keeps at least one admin)
    if (id === req.user.id) {
        return res.status(400).json({
            message: "You cannot delete your own account"
        });
    }

    try {
        // The user's orders are kept: ORDERS.USER_ID becomes NULL (ON DELETE SET NULL)
        const [result] = await db.query(`DELETE FROM USERS WHERE ID = ?`, [id]);

        if (result.affectedRows === 0) {
            return res.status(404).json({
                message: "User not found"
            });
        }

        return res.status(200).json({
            message: "User deleted successfully"
        });
    } catch (error) {
        return res.status(500).json({
            message: "Database error",
        });
    }
};

module.exports = {
    getMyProfile,
    updateMyProfile,
    retrieveAllUsers,
    deleteUserById
};
