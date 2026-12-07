const crypto = require('crypto');

// Small helpers for the WebSocket protocol (RFC 6455), using only Node's
// built-in crypto module (no extra package).
// Kept separate from the server code so they can be unit tested.

// Fixed value from the WebSocket standard, used in the handshake
const WS_GUID = '258EAFA5-E914-47DA-95CA-C5AB0DC85B11';

// Opcodes (the type of a frame)
const OPCODES = {
    text: 0x1,
    close: 0x8,
    ping: 0x9,
    pong: 0xA
};

// Handshake: the server proves it understood the WebSocket request by
// hashing the client's Sec-WebSocket-Key with the GUID (SHA-1, then Base64)
const createAcceptKey = (clientKey) => {
    return crypto
        .createHash('sha1')
        .update(clientKey + WS_GUID)
        .digest('base64');
};

// Builds one unmasked frame (server -> client frames are never masked)
const encodeFrame = (payloadText, opcode = OPCODES.text) => {
    const payload = Buffer.from(payloadText, 'utf8');
    const length = payload.length;
    let header;

    if (length < 126) {
        header = Buffer.alloc(2);
        header[1] = length;
    } else if (length < 65536) {
        header = Buffer.alloc(4);
        header[1] = 126;
        header.writeUInt16BE(length, 2);
    } else {
        header = Buffer.alloc(10);
        header[1] = 127;
        header.writeBigUInt64BE(BigInt(length), 2);
    }

    header[0] = 0x80 | opcode; // FIN bit + opcode
    return Buffer.concat([header, payload]);
};

// Reads the opcode of a frame sent by the browser
const readOpcode = (buffer) => {
    if (!buffer || buffer.length < 1) return null;
    return buffer[0] & 0x0f;
};

// Reads one cookie from the raw "Cookie" request header
const readCookie = (cookieHeader, name) => {
    if (typeof cookieHeader !== 'string') return null;

    for (const part of cookieHeader.split(';')) {
        const [key, ...rest] = part.trim().split('=');
        if (key === name) {
            return decodeURIComponent(rest.join('='));
        }
    }

    return null;
};

module.exports = {
    OPCODES,
    createAcceptKey,
    encodeFrame,
    readOpcode,
    readCookie
};
