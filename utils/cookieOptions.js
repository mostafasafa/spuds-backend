const dotenv = require('dotenv');
dotenv.config();

// One place for cookie security flags (Lab 8 / Lecture 8: "Set flags every time you set a login cookie")
//  - httpOnly: JavaScript in the browser cannot read the cookie (limits XSS token theft)
//  - secure:   the browser only sends the cookie over HTTPS (stops sniffing)
//  - sameSite: 'strict' = never sent on cross-site requests (limits CSRF)
//  - maxAge:   short lifetime reduces the risk window if a cookie is stolen

const isSecure = process.env.COOKIE_SECURE !== 'false';

// Login cookie: holds the signed JWT
const authCookieOptions = {
    httpOnly: true,
    secure: isSecure,
    sameSite: 'strict',
    maxAge: 2 * 60 * 60 * 1000 // 2 hours, same as JWT_EXPIRES_IN
};

// Preference cookies: non-sensitive values that improve the user experience
const preferenceCookieOptions = {
    httpOnly: true,
    secure: isSecure,
    sameSite: 'strict',
    maxAge: 30 * 24 * 60 * 60 * 1000 // 30 days
};

// clearCookie must use the same flags (without maxAge) to remove the cookie
const clearOptions = {
    httpOnly: true,
    secure: isSecure,
    sameSite: 'strict'
};

module.exports = {
    authCookieOptions,
    preferenceCookieOptions,
    clearOptions
};
