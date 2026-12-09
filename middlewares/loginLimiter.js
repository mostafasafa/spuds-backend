const rateLimit = require('express-rate-limit');
const logSecurityEvent = require('../utils/securityLogger'); // del: remove all loggers

// Lab 9.2: allow up to five login attempts from one IP address in one minute.
// The 6th request gets 429 Too Many Requests. Other APIs still work.
const loginLimiter = rateLimit({
    windowMs: 60 * 1000, // 1 minute
    max: 5, // 5 attempts per IP per window
    standardHeaders: true,
    legacyHeaders: false,
    handler: (req, res) => {
        logSecurityEvent('LOGIN_RATE_LIMITED', { ip: req.ip });
        return res.status(429).json({
            message: 'Too many login attempts. Please try again in a minute.'
        });
    }
});

// General limiter for the whole API (protects against flooding).
// Higher than the login limit so normal browsing is never blocked.
const apiLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 500, // requests per IP per window
    standardHeaders: true,
    legacyHeaders: false,
    message: { message: 'Too many requests from this IP, please try again later.' }
});

module.exports = {
    loginLimiter,
    apiLimiter
};
