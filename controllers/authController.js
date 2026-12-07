const bcrypt = require('bcrypt');
const dotenv = require('dotenv');
const {
    sanitizeInput,
    cleanText,
    validateRequired,
    validateEmail,
    validatePassword,
    validateName
} = require('../utils/validators');
const signToken = require('../utils/signToken');
const { authCookieOptions, clearOptions } = require('../utils/cookieOptions');
const logSecurityEvent = require('../utils/securityLogger');
const userModel = require('../models/userModel');

dotenv.config();

// Puts the JWT in an HttpOnly cookie. The token is NOT sent in the JSON body (Lab 9.2).
const sendAuthCookie = (res, id, role) => {
    const token = signToken(id, role);
    res.cookie('jwt', token, authCookieOptions);
};

// POST /api/v1/auth/register
const registerUser = async (req, res) => {
    const { username, email, password } = req.body;

    // 1. Clean input
    const cleanUsername = cleanText(username);
    const cleanEmail = sanitizeInput(email);

    // Do NOT trim or lowercase passwords
    const cleanPassword = password;

    // 2. Check required fields
    const requiredError = validateRequired(
        {
            username: cleanUsername,
            email: cleanEmail,
            password: cleanPassword
        },
        ['username', 'email', 'password']
    );

    if (requiredError) {
        return res.status(400).json({
            message: requiredError
        });
    }

    // 3. Validate name and email
    const nameError = validateName(cleanUsername);

    if (nameError) {
        return res.status(400).json({
            message: nameError
        });
    }

    const emailError = validateEmail(cleanEmail);

    if (emailError) {
        return res.status(400).json({
            message: emailError
        });
    }

    // 4. Validate password (strong password policy)
    const passwordError = validatePassword(cleanPassword);

    if (passwordError) {
        return res.status(400).json({
            message: passwordError
        });
    }

    // 5. Hash password using bcrypt
    try {
        const hashedPassword = await bcrypt.hash(cleanPassword, 12);

        // 6. Prepared statement in the model. The role is always 'customer':
        //    a person signing up can never choose to be an admin.
        const newUserId = await userModel.createUser(
            cleanUsername,
            cleanEmail,
            hashedPassword,
            'customer'
        );

        // 7. Log the new user in straight away
        sendAuthCookie(res, newUserId, 'customer');

        return res.status(201).json({
            message: 'User registered successfully',
            user: {
                id: newUserId,
                username: cleanUsername,
                email: cleanEmail,
                role: 'customer'
            }
        });

    } catch (error) {
        if (error.code === 'ER_DUP_ENTRY') {
            return res.status(409).json({
                message: 'Email already exists'
            });
        }

        return res.status(500).json({
            message: 'Registration error'
        });
    }
};

// POST /api/v1/auth/login
const loginUser = async (req, res) => {
    const { email, password } = req.body;

    const cleanEmail = sanitizeInput(email);

    if (!cleanEmail || typeof password !== 'string' || !password) {
        return res.status(400).json({
            message: 'Please provide both email and password.'
        });
    }

    try {
        // Parameterized query prevents SQL injection
        const user = await userModel.findUserByEmailWithPassword(cleanEmail);

        // Same message for "no user" and "wrong password" so attackers cannot
        // find out which emails are registered
        if (!user) {
            logSecurityEvent('LOGIN_FAILED', { email: cleanEmail, ip: req.ip });
            return res.status(401).json({
                message: 'Invalid email or password.'
            });
        }

        // Compare entered password with stored hash
        const isMatch = await bcrypt.compare(
            password,
            user.PASSWORD
        );

        if (!isMatch) {
            logSecurityEvent('LOGIN_FAILED', { email: cleanEmail, ip: req.ip });
            return res.status(401).json({
                message: 'Invalid email or password.'
            });
        }

        // create token and set it in the cookie
        sendAuthCookie(res, user.ID, user.ROLE);
        logSecurityEvent('LOGIN_SUCCESS', { userId: user.ID, ip: req.ip });

        return res.status(200).json({
            message: 'User logged in successfully',
            user: {
                id: user.ID,
                username: user.USERNAME,
                email: user.EMAIL,
                role: user.ROLE
            }
        });

    } catch (error) {
        return res.status(500).json({
            message: 'Login error'
        });
    }
};

// POST /api/v1/auth/logout
const logoutUser = (req, res) => {
    res.clearCookie('jwt', clearOptions);

    return res.status(200).json({
        message: 'User logged out successfully'
    });
};

// GET /api/v1/auth/me  (used by the frontend to check who is logged in)
const getCurrentUser = async (req, res) => {
    try {
        const user = await userModel.findUserById(req.user.id);

        // The token is valid but the account was deleted
        if (!user) {
            res.clearCookie('jwt', clearOptions);
            return res.status(401).json({
                message: 'Account no longer exists'
            });
        }

        return res.status(200).json({
            user
        });
    } catch (error) {
        return res.status(500).json({
            message: 'Database error'
        });
    }
};

module.exports = {
    registerUser,
    loginUser,
    logoutUser,
    getCurrentUser
};
