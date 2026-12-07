const test = require('node:test');
const assert = require('node:assert');
const { createAcceptKey, encodeFrame, readOpcode, readCookie, OPCODES } = require('../utils/wsFrames');

test('handshake accept key matches the example in the WebSocket standard (RFC 6455)', () => {
    assert.strictEqual(createAcceptKey('dGhlIHNhbXBsZSBub25jZQ=='), 's3pPLMBiTxaQ9kYGzzhZRbK+xOo=');
});

test('a short text frame has FIN + text opcode and the payload length', () => {
    const frame = encodeFrame('hi');
    assert.strictEqual(frame[0], 0x81);
    assert.strictEqual(frame[1], 2);
    assert.strictEqual(frame.slice(2).toString(), 'hi');
    assert.strictEqual(readOpcode(frame), OPCODES.text);
});

test('a longer frame uses the 16-bit length field', () => {
    const frame = encodeFrame('x'.repeat(300));
    assert.strictEqual(frame[1], 126);
    assert.strictEqual(frame.readUInt16BE(2), 300);
});

test('readCookie finds one cookie in the Cookie header', () => {
    assert.strictEqual(readCookie('menuCategory=potato; jwt=abc.def.ghi', 'jwt'), 'abc.def.ghi');
    assert.strictEqual(readCookie(undefined, 'jwt'), null);
});
