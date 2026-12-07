const express = require('express');
const {
    registerUser,
    loginUser,
    logoutUser,
    getCurrentUser
} = require('../controllers/authController');
const { verifyToken } = require('../middlewares/authMiddlewares');
const { loginLimiter } = require('../middlewares/loginLimiter');

const authRouter = express.Router();

// Register a new customer
authRouter.post('/register', registerUser);

// Login a user (max 5 attempts per minute per IP)
authRouter.post('/login', loginLimiter, loginUser);

// Logout a user (clears the cookie)
authRouter.post('/logout', verifyToken, logoutUser);

// Who is logged in?
authRouter.get('/me', verifyToken, getCurrentUser);

module.exports = authRouter;
