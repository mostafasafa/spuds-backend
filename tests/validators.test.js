// Unit tests with Node's built-in test runner (no extra package): npm test
const test = require('node:test');
const assert = require('node:assert');
const {
    validateEmail,
    validatePassword,
    validateName,
    validatePhone,
    isPositiveId,
    isValidPrice,
    sanitizeInput
} = require('../utils/validators');

test('sanitizeInput trims and lowercases strings and rejects other types', () => {
    assert.strictEqual(sanitizeInput('  Sara@Example.COM '), 'sara@example.com');
    assert.strictEqual(sanitizeInput(123), '');
});

test('validateEmail accepts a normal email and rejects bad ones', () => {
    assert.strictEqual(validateEmail('sara@example.com'), null);
    assert.ok(validateEmail('sara.example.com'));
    assert.ok(validateEmail(''));
});

test('validatePassword enforces the strong password policy', () => {
    assert.strictEqual(validatePassword('Spuds_2026!'), null);
    assert.ok(validatePassword('password'));      // no upper, number, special
    assert.ok(validatePassword('Sh0rt!'));        // too short
});

test('validateName needs 2 to 50 characters', () => {
    assert.strictEqual(validateName('Mo'), null);
    assert.ok(validateName('M'));
    assert.ok(validateName('x'.repeat(51)));
});

test('validatePhone is optional but must be digits when given', () => {
    assert.strictEqual(validatePhone(''), null);
    assert.strictEqual(validatePhone('+20 100 123 4567'), null);
    assert.ok(validatePhone('call me'));
});

test('isPositiveId only accepts whole numbers above zero', () => {
    assert.strictEqual(isPositiveId('5'), true);
    assert.strictEqual(isPositiveId(0), false);
    assert.strictEqual(isPositiveId('-1'), false);
    assert.strictEqual(isPositiveId('1.5'), false);
    assert.strictEqual(isPositiveId('abc'), false);
});

test('isValidPrice accepts money values and rejects others', () => {
    assert.strictEqual(isValidPrice(55), true);
    assert.strictEqual(isValidPrice(19.99), true);
    assert.strictEqual(isValidPrice(0), false);
    assert.strictEqual(isValidPrice(0, true), true);   // toppings can be free
    assert.strictEqual(isValidPrice(-5), false);
    assert.strictEqual(isValidPrice('55'), false);     // must be a number, not a string
    assert.strictEqual(isValidPrice(1.234), false);    // max 2 decimals
});
