const jwt = require('jsonwebtoken');
const {
    OPCODES,
    createAcceptKey,
    encodeFrame,
    readOpcode,
    readCookie
} = require('./wsFrames');
const logSecurityEvent = require('./securityLogger');

// WebSocket server for live order tracking, built on Node's own HTTPS server
// (no extra package). The browser connects to wss://<host>/ws.
//
// Why WebSockets? HTTP is request/response: the browser would have to ask
// "is my order ready?" again and again (polling). A WebSocket stays open, so the
// server can PUSH a message the moment the admin changes the order status.

// Connected clients: { socket, user: { id, role } }
const clients = new Set();

const rejectUpgrade = (socket, statusLine) => {
    socket.write(`HTTP/1.1 ${statusLine}\r\n\r\n`);
    socket.destroy();
};

const sendJson = (client, data) => {
    if (!client.socket.destroyed) {
        client.socket.write(encodeFrame(JSON.stringify(data)));
    }
};

// Attach to the https server: the browser asks to "upgrade" an HTTP request to a WebSocket
const attachRealtime = (server) => {
    server.on('upgrade', (req, socket) => {
        // 1. Only the /ws path is a WebSocket endpoint
        if (req.url !== '/ws') {
            return rejectUpgrade(socket, '404 Not Found');
        }

        // 2. Origin check: stops other websites from opening a socket with the
        //    user's cookie (Cross-Site WebSocket Hijacking, similar to CSRF)
        if (req.headers.origin !== process.env.FRONTEND_ORIGIN) {
            logSecurityEvent('WS_BAD_ORIGIN', { origin: req.headers.origin || null });
            return rejectUpgrade(socket, '403 Forbidden');
        }

        // 3. Authentication: the same HttpOnly JWT cookie as the REST API
        let user;
        try {
            const token = readCookie(req.headers.cookie, 'jwt');
            const decoded = jwt.verify(token, process.env.JWT_SECRET);
            user = { id: decoded.id, role: decoded.role };
        } catch (error) {
            return rejectUpgrade(socket, '401 Unauthorized');
        }

        const clientKey = req.headers['sec-websocket-key'];
        if ((req.headers.upgrade || '').toLowerCase() !== 'websocket' || !clientKey) {
            return rejectUpgrade(socket, '400 Bad Request');
        }

        // 4. Handshake response: 101 Switching Protocols
        socket.write([
            'HTTP/1.1 101 Switching Protocols',
            'Upgrade: websocket',
            'Connection: Upgrade',
            `Sec-WebSocket-Accept: ${createAcceptKey(clientKey)}`,
            '',
            ''
        ].join('\r\n'));

        const client = { socket, user };
        clients.add(client);
        sendJson(client, { type: 'connected', role: user.role });

        // 5. Messages from the browser: only close and ping are needed
        socket.on('data', (buffer) => {
            const opcode = readOpcode(buffer);

            if (opcode === OPCODES.close) {
                socket.end(encodeFrame('', OPCODES.close));
            } else if (opcode === OPCODES.ping) {
                socket.write(encodeFrame('', OPCODES.pong));
            }
        });

        socket.on('close', () => clients.delete(client));
        socket.on('error', () => clients.delete(client));
    });
};

// Push a message to one customer (every tab they have open)
const notifyUser = (userId, data) => {
    for (const client of clients) {
        if (client.user.id === userId) {
            sendJson(client, data);
        }
    }
};

// Push a message to every connected admin
const notifyAdmins = (data) => {
    for (const client of clients) {
        if (client.user.role === 'admin') {
            sendJson(client, data);
        }
    }
};

module.exports = {
    attachRealtime,
    notifyUser,
    notifyAdmins
};
