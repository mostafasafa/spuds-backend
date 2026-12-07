const userModel = require('../models/userModel');
const {
    cleanText,
    validateName,
    validatePhone,
    validateAddress,
    isPositiveId
} = require('../utils/validators');
const logSecurityEvent = require('../utils/securityLogger');

// GET /api/v1/users/me  (customer: own profile)
const getMyProfile = async (req, res) => {
    try {
        const user = await userModel.findUserById(req.user.id);

        if (!user) {
            return res.status(404).json({
                message: "User not found"
            });
        }

        return res.status(200).json({
            data: user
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
        const affectedRows = await userModel.updateUserProfile(
            req.user.id,
            username,
            phone || null,
            address || null
        );

        if (affectedRows === 0) {
            return res.status(404).json({
                message: "User not found"
            });
        }

        const updatedUser = await userModel.findUserById(req.user.id);

        return res.status(200).json({
            message: "Profile updated successfully",
            data: updatedUser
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
        const users = await userModel.findAllUsers();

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
        const affectedRows = await userModel.deleteUserById(id);

        if (affectedRows === 0) {
            return res.status(404).json({
                message: "User not found"
            });
        }

        logSecurityEvent('USER_DELETED', { adminId: req.user.id, deletedUserId: id });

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
