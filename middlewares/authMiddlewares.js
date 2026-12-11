const jwt = require('jsonwebtoken');
const { getFingerprint } = require('../utils/fingerprint');

// Authentication: "Who are you?" (Lab 9.1)
// Reads the JWT from the HttpOnly cookie, verifies the signature and expiry,
// and saves the user details in req.user. 401 = not authenticated.
const verifyToken = (req, res, next) => {
    const token = req.cookies.jwt;

    if (!token){
        return res.status(401).json({
            message: "Authentication required: No token provided"
        });
    }

    let decoded;
    try {
        decoded = jwt.verify(token, process.env.JWT_SECRET);
    } catch (error){
        return res.status(401).json({
            message: "Invalid or expired token"
        });
    }

    // Bonus: token behaviour. The token only works from the browser, machine and
    // origin that logged in. A copied (external) token gives a different fingerprint.
    if (!decoded.fp || decoded.fp !== getFingerprint(req)) {
        return res.status(401).json({
            message: "Token rejected: it was not issued to this browser"
        });
    }

    req.user = {
        id: decoded.id,
        role: decoded.role
    }

    next();
}

// Authorization: "What can you do?" (Lab 9.2: verifyRole)
// Always runs AFTER verifyToken. 403 = authenticated but not allowed.
const verifyRole = (...allowedRoles) => {
    return (req, res, next) => {
        if (!req.user || !allowedRoles.includes(req.user.role)) {
            return res.status(403).json({
                message: "Access denied"
            });
        }

        next();
    };
};

// Shortcut used on admin-only routes: verifyToken, then the admin role check.
// (Fixes the base version, which called next() even when the role check failed.)
const verifyAdmin = [verifyToken, verifyRole('admin')];

module.exports = {
    verifyToken,
    verifyRole,
    verifyAdmin
}
