const toppingModel = require('../models/toppingModel');
const { isPositiveId } = require('../utils/validators');

// GET /api/v1/toppings  (public: available toppings for the builder)
const retrieveToppings = async (req, res) => {
    try {
        const toppings = await toppingModel.findAllToppings(false);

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
        const toppings = await toppingModel.findAllToppings(true);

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
    try {
        const newId = await toppingModel.createTopping(req.body);
        const newTopping = await toppingModel.findToppingById(newId);

        return res.status(201).json({
            message: "Topping created successfully",
            data: newTopping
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

    try {
        const affectedRows = await toppingModel.updateTopping(id, req.body);

        if (affectedRows === 0) {
            return res.status(404).json({
                message: "Topping not found"
            });
        }

        const updatedTopping = await toppingModel.findToppingById(id);

        return res.status(200).json({
            message: "Topping updated successfully",
            data: updatedTopping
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
        const topping = await toppingModel.findToppingById(id);

        if (!topping) {
            return res.status(404).json({
                message: "Topping not found"
            });
        }

        if (await toppingModel.isToppingInOrders(id)) {
            await toppingModel.hideTopping(id);
            return res.status(200).json({
                message: "Topping appears in past orders, so it was hidden instead of deleted"
            });
        }

        await toppingModel.deleteTopping(id);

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
