const express = require('express');
const {
  getMyProfile,
  updateMyProfile,
  retrieveAllUsers,
  deleteUserById
} = require('../controllers/userController');

const { verifyToken, verifyAdmin } = require('../middlewares/authMiddlewares');

const userRouter = express.Router();

// Own profile (any logged-in user). Fixed routes go before /:id.
userRouter.get('/me', verifyToken, getMyProfile);
userRouter.put('/me', verifyToken, updateMyProfile);

// Admin only
userRouter.get('/', verifyAdmin, retrieveAllUsers);       // Get all users
userRouter.delete('/:id', verifyAdmin, deleteUserById);   // Delete a specific user

module.exports = userRouter;
