const { db } = require('../db');
const { isPositiveId } = require('../utils/validators');

// GET /api/v1/toppings  (public: available toppings for the builder)
const retrieveToppings = async (req, res) => {
    try {
        const [toppings] = await db.query(`SELECT * FROM TOPPINGS WHERE IS_AVAILABLE = TRUE ORDER BY NAME`);

        return res.status(200).json({
            status: "success",
            results: toppings.length,
            data: toppings
        });
    } catch (error) {
        return res.status(500).json({
            message: "Database error"
        });
    }
};

// GET /api/v1/toppings/all  (admin: includes hidden toppings)
const retrieveToppingsForAdmin = async (req, res) => {
    try {
        const [toppings] = await db.query(`SELECT * FROM TOPPINGS ORDER BY NAME`);

        return res.status(200).json({
            status: "success",
            results: toppings.length,
            data: toppings
        });
    } catch (error) {
        return res.status(500).json({
            message: "Database error"
        });
    }
};

// POST /api/v1/toppings  (admin; body already checked by validateTopping)
const createTopping = async (req, res) => {
    const { name, price, isAvailable } = req.body;

    try {
        const [result] = await db.query(
            `INSERT INTO TOPPINGS (NAME, PRICE, IS_AVAILABLE) VALUES (?, ?, ?)`,
            [name, price, isAvailable]
        );

        const [toppings] = await db.query(`SELECT * FROM TOPPINGS WHERE ID = ?`, [result.insertId]);

        return res.status(201).json({
            message: "Topping created successfully",
            data: toppings[0]
        });
    } catch (error) {
        if (error.code === 'ER_DUP_ENTRY') {
            return res.status(409).json({
                message: "A topping with this name already exists"
            });
        }

        return res.status(500).json({
            message: "Database error"
        });
    }
};

// PUT /api/v1/toppings/:id  (admin)
const updateTopping = async (req, res) => {
    if (!isPositiveId(req.params.id)) {
        return res.status(400).json({
            message: "Invalid topping ID"
        });
    }

    const id = Number(req.params.id);
    const { name, price, isAvailable } = req.body;

    try {
        const [result] = await db.query(
            `UPDATE TOPPINGS SET NAME = ?, PRICE = ?, IS_AVAILABLE = ? WHERE ID = ?`,
            [name, price, isAvailable, id]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({
                message: "Topping not found"
            });
        }

        const [toppings] = await db.query(`SELECT * FROM TOPPINGS WHERE ID = ?`, [id]);

        return res.status(200).json({
            message: "Topping updated successfully",
            data: toppings[0]
        });
    } catch (error) {
        if (error.code === 'ER_DUP_ENTRY') {
            return res.status(409).json({
                message: "A topping with this name already exists"
            });
        }

        return res.status(500).json({
            message: "Database error"
        });
    }
};

// DELETE /api/v1/toppings/:id  (admin; hidden instead of deleted if used in orders)
const deleteTopping = async (req, res) => {
    if (!isPositiveId(req.params.id)) {
        return res.status(400).json({
            message: "Invalid topping ID"
        });
    }

    const id = Number(req.params.id);

    try {
        const [toppings] = await db.query(`SELECT ID FROM TOPPINGS WHERE ID = ?`, [id]);

        if (toppings.length === 0) {
            return res.status(404).json({
                message: "Topping not found"
            });
        }

        // Is this topping part of any past order?
        const [used] = await db.query(`SELECT COUNT(*) AS total FROM ORDER_ITEM_TOPPINGS WHERE TOPPING_ID = ?`, [id]);

        if (used[0].total > 0) {
            await db.query(`UPDATE TOPPINGS SET IS_AVAILABLE = FALSE WHERE ID = ?`, [id]);
            return res.status(200).json({
                message: "Topping appears in past orders, so it was hidden instead of deleted"
            });
        }

        await db.query(`DELETE FROM TOPPINGS WHERE ID = ?`, [id]);

        return res.status(200).json({
            message: "Topping deleted successfully"
        });
    } catch (error) {
        return res.status(500).json({
            message: "Database error"
        });
    }
};

module.exports = {
    retrieveToppings,
    retrieveToppingsForAdmin,
    createTopping,
    updateTopping,
    deleteTopping
};
