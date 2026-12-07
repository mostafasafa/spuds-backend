const jwt = require('jsonwebtoken');
const logSecurityEvent = require('../utils/securityLogger');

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

    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        req.user = {
            id: decoded.id,
            role: decoded.role
        }

        next();

    } catch (error){
        logSecurityEvent('INVALID_TOKEN', { ip: req.ip, url: req.originalUrl });
        return res.status(401).json({
            message: "Invalid or expired token"
        });
    }

}

// Authorization: "What can you do?" (Lab 9.2: verifyRole)
// Always runs AFTER verifyToken. 403 = authenticated but not allowed.
const verifyRole = (...allowedRoles) => {
    return (req, res, next) => {
        if (!req.user || !allowedRoles.includes(req.user.role)) {
            logSecurityEvent('ACCESS_DENIED', {
                userId: req.user ? req.user.id : null,
                role: req.user ? req.user.role : null,
                method: req.method,
                url: req.originalUrl
            });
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
