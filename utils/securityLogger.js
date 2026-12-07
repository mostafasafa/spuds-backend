const fs = require('fs');
const path = require('path');

// Security logging and monitoring (CW brief + Lecture 12):
// security events (failed logins, denied access, rate limits) are appended to
// logs/security.log with a timestamp. Passwords and tokens are NEVER logged.

const logDir = path.join(__dirname, '..', 'logs');
const logFile = path.join(logDir, 'security.log');

const logSecurityEvent = (event, details = {}) => {
    const line = JSON.stringify({
        time: new Date().toISOString(),
        event,
        ...details
    });

    console.warn('[security]', line);

    fs.mkdir(logDir, { recursive: true }, (dirError) => {
        if (dirError) return;
        fs.appendFile(logFile, line + '\n', () => {});
    });
};

module.exports = logSecurityEvent;
