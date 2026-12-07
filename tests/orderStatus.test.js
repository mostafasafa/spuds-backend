const test = require('node:test');
const assert = require('node:assert');
const { canChangeStatus, isValidStatus } = require('../utils/orderStatus');

test('orders move forward through the kitchen stages', () => {
    assert.strictEqual(canChangeStatus('Received', 'Preparing'), true);
    assert.strictEqual(canChangeStatus('Preparing', 'Ready'), true);
    assert.strictEqual(canChangeStatus('Ready', 'Completed'), true);
});

test('orders cannot skip stages or go backwards', () => {
    assert.strictEqual(canChangeStatus('Received', 'Completed'), false);
    assert.strictEqual(canChangeStatus('Ready', 'Received'), false);
    assert.strictEqual(canChangeStatus('Completed', 'Cancelled'), false);
});

test('only known statuses are valid', () => {
    assert.strictEqual(isValidStatus('Ready'), true);
    assert.strictEqual(isValidStatus('Delivered'), false);
});
