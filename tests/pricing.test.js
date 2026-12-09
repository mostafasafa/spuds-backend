const test = require('node:test');
const assert = require('node:assert');
const { calculateOrder, roundMoney } = require('../utils/pricing');

// Fake rows shaped like the MySQL results
const menuRows = [
    { ID: 1, NAME: 'Classic Butter Spud', PRICE: '55.00', CATEGORY: 'potato', IS_AVAILABLE: 1 },
    { ID: 5, NAME: 'Potato Wedges', PRICE: '40.00', CATEGORY: 'side', IS_AVAILABLE: 1 },
    { ID: 9, NAME: 'Old Item', PRICE: '10.00', CATEGORY: 'side', IS_AVAILABLE: 0 }
];
const toppingRows = [
    { ID: 1, NAME: 'Cheddar Cheese', PRICE: '15.00', IS_AVAILABLE: 1 },
    { ID: 3, NAME: 'Minced Beef', PRICE: '30.00', IS_AVAILABLE: 1 },
    { ID: 8, NAME: 'Jalapenos', PRICE: '8.00', IS_AVAILABLE: 0 }
];

test('total is calculated on the server from database prices', () => {
    const result = calculateOrder([
        { menuItemId: 1, quantity: 2, toppingIds: [1, 3] }, // (55 + 15 + 30) x 2 = 200
        { menuItemId: 5, quantity: 1, toppingIds: [] }      // 40
    ], menuRows, toppingRows);

    assert.strictEqual(result.total, 240);
    assert.strictEqual(result.lines[0].lineTotal, 200);
    assert.strictEqual(result.lines[0].toppings.length, 2);
});

test('an unavailable topping is rejected with its name', () => {
    const result = calculateOrder([{ menuItemId: 1, quantity: 1, toppingIds: [8] }], menuRows, toppingRows);
    assert.match(result.error, /Jalapenos/);
});

test('an unknown or unavailable menu item is rejected', () => {
    assert.ok(calculateOrder([{ menuItemId: 99, quantity: 1, toppingIds: [] }], menuRows, toppingRows).error);
    assert.ok(calculateOrder([{ menuItemId: 9, quantity: 1, toppingIds: [] }], menuRows, toppingRows).error);
});

test('toppings are only allowed on potatoes', () => {
    const result = calculateOrder([{ menuItemId: 5, quantity: 1, toppingIds: [1] }], menuRows, toppingRows);
    assert.match(result.error, /only be added to potatoes/);
});

test('roundMoney keeps two decimals', () => {
    assert.strictEqual(roundMoney(0.1 + 0.2), 0.3);
});
