const bcrypt = require('bcrypt');
const dotenv = require('dotenv');
const { db } = require('../db');
const {
    sanitizeInput,
    cleanText,
    validateRequired,
    validateEmail,
    validatePassword,
    validateName
} = require('../utils/validators');
const signToken = require('../utils/signToken');
const { getFingerprint } = require('../utils/fingerprint');

dotenv.config();

// Puts the JWT in an HttpOnly cookie. The token is NOT sent in the JSON body (Lab 9.2).
// The token also stores the fingerprint of this browser, machine and origin (bonus).
const sendAuthCookie = (req, res, id, role) => {
    const token = signToken(id, role, getFingerprint(req));

    res.cookie('jwt', token, {
        httpOnly: true,            // JavaScript in the browser cannot read the cookie (XSS)
        secure: false,             // Set to true in production (HTTPS). We run locally on http.
        sameSite: 'strict',        // Not sent on requests from other websites (CSRF)
        maxAge: 2 * 60 * 60 * 1000 // 2 hours, same as JWT_EXPIRES_IN
    });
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

    // 5. Hash password using bcrypt, then save with a prepared statement (Lab 8)
    let connection;

    try {
        const hashedPassword = await bcrypt.hash(cleanPassword, 12);

        connection = await db.getConnection();

        const query = `
            INSERT INTO USERS (USERNAME, EMAIL, PASSWORD, ROLE)
            VALUES (?, ?, ?, ?)
        `;

        // Step 1: Prepare the statement
        const statement = await connection.prepare(query);

        // Step 2: Execute with actual values.
        // The role is always 'customer': a person signing up can never choose to be an admin.
        const [result] = await statement.execute([
            cleanUsername,
            cleanEmail,
            hashedPassword,
            'customer'
        ]);

                // Close the statement AND remove it from mysql2's cache.
        // (statement.close() alone leaves a closed copy in the cache, so the next sign-up fails with 500)
        connection.unprepare(query);

        // 6. Log the new user in straight away
        sendAuthCookie(req, res, result.insertId, 'customer');

        return res.status(201).json({
            message: 'User registered successfully',
            user: {
                id: result.insertId,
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
    } finally {
        if (connection) connection.release();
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
        const [users] = await db.query(`SELECT * FROM USERS WHERE EMAIL = ?`, [cleanEmail]);
        const user = users[0];

        // Same message for "no user" and "wrong password" so attackers cannot
        // find out which emails are registered
        if (!user) {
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
            return res.status(401).json({
                message: 'Invalid email or password.'
            });
        }

        // create token and set it in the cookie
        sendAuthCookie(req, res, user.ID, user.ROLE);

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
    // clearCookie must use the same flags (without maxAge) to remove the cookie
    res.clearCookie('jwt', {
        httpOnly: true,
        secure: false, // Set to true in production
        sameSite: 'strict'
    });

    return res.status(200).json({
        message: 'User logged out successfully'
    });
};

// GET /api/v1/auth/me  (used by the frontend to check who is logged in)
const getCurrentUser = async (req, res) => {
    try {
        const [users] = await db.query(
            `SELECT ID, USERNAME, EMAIL, PHONE, ADDRESS, ROLE, CREATED_AT FROM USERS WHERE ID = ?`,
            [req.user.id]
        );
        const user = users[0];

        // The token is valid but the account was deleted
        if (!user) {
            res.clearCookie('jwt', {
                httpOnly: true,
                secure: false, // Set to true in production
                sameSite: 'strict'
            });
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
