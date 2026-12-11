const crypto = require('crypto'); // built into Node.js, no extra package

// Bonus: token behaviour.
// Builds a fingerprint of the browser, the machine and the origin that sent the request.
// It is saved inside the JWT at login and checked again on every request,
// so a token copied to another browser, machine or website is rejected.

// The origin the request came from. Browsers send the Origin header on fetch POST/PUT/PATCH/DELETE.
// For same-origin GET requests there is no Origin header, so we use this server's own origin.
const getRequestOrigin = (req) => {
    return req.headers.origin || `${req.protocol}://${req.get('host')}`;
};

const getFingerprint = (req) => {
    const browser = req.headers['user-agent'] || ''; // browser name, version and operating system
    const machine = req.ip || '';                    // IP address of the machine
    const origin = getRequestOrigin(req);            // website the request came from

    // Hash the three values so the token does not contain them in plain text
    return crypto
        .createHash('sha256')
        .update(`${browser}|${machine}|${origin}`)
        .digest('hex');
};

module.exports = {
    getFingerprint,
    getRequestOrigin
};
