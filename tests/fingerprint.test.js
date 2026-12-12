const test = require('node:test');
const assert = require('node:assert');
const { getFingerprint } = require('../utils/fingerprint');

// A small fake request with only what getFingerprint reads
const fakeRequest = ({ userAgent = 'Chrome on Windows', ip = '::1', origin, host = 'localhost:5000' } = {}) => ({
    headers: { 'user-agent': userAgent, ...(origin ? { origin } : {}) },
    ip,
    protocol: 'http',
    get: (name) => (name === 'host' ? host : undefined)
});

test('the same browser, machine and origin give the same fingerprint', () => {
    assert.strictEqual(getFingerprint(fakeRequest()), getFingerprint(fakeRequest()));
});

test('a same-origin GET (no Origin header) matches a POST from the same site', () => {
    const get = fakeRequest();
    const post = fakeRequest({ origin: 'http://localhost:5000' });
    assert.strictEqual(getFingerprint(get), getFingerprint(post));
});

test('a different browser, machine or origin gives a different fingerprint', () => {
    const original = getFingerprint(fakeRequest());
    assert.notStrictEqual(getFingerprint(fakeRequest({ userAgent: 'Firefox on Linux' })), original);
    assert.notStrictEqual(getFingerprint(fakeRequest({ ip: '10.0.0.5' })), original);
    assert.notStrictEqual(getFingerprint(fakeRequest({ origin: 'https://evil.example' })), original);
});
