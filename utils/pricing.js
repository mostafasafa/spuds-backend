// FEATURE: works out the order total from database prices (never from the browser).
// Server-side pricing (Insecure design / price tampering protection):
// the browser never sends prices. The server finds every item and topping in the
// database rows it loaded and calculates the total itself.
//
// This file has no database code, so it can be unit tested (tests/pricing.test.js).

// Rounds money to 2 decimals (avoids 0.1 + 0.2 = 0.30000000000000004)
const roundMoney = (value) => Math.round(value * 100) / 100;

/**
 * Builds the priced order lines.
 * @param {Array} items     [{ menuItemId, quantity, toppingIds }] from the request
 * @param {Array} menuRows  MENU_ITEMS rows loaded from MySQL
 * @param {Array} toppingRows TOPPINGS rows loaded from MySQL
 * @returns {{ lines: Array, total: number }} when everything is valid,
 *          or {{ error: string }} when something is wrong (the controller sends 400)
 */
const calculateOrder = (items, menuRows, toppingRows) => {
    // Put rows in objects keyed by ID for quick lookup
    const menuById = {};
    for (const row of menuRows) menuById[row.ID] = row;

    const toppingById = {};
    for (const row of toppingRows) toppingById[row.ID] = row;

    const lines = [];
    let total = 0;

    for (const item of items) {
        const menuItem = menuById[item.menuItemId];

        if (!menuItem) {
            return { error: `Menu item ${item.menuItemId} does not exist` };
        }

        if (!menuItem.IS_AVAILABLE) {
            return { error: `'${menuItem.NAME}' is not available` };
        }

        // Business rule: toppings can only be added to a potato
        if (item.toppingIds.length > 0 && menuItem.CATEGORY !== 'potato') {
            return { error: `Toppings can only be added to potatoes, not '${menuItem.NAME}'` };
        }

        const unitPrice = Number(menuItem.PRICE);
        const toppings = [];
        let toppingsPrice = 0;

        for (const toppingId of item.toppingIds) {
            const topping = toppingById[toppingId];

            if (!topping) {
                return { error: `Topping ${toppingId} does not exist` };
            }

            if (!topping.IS_AVAILABLE) {
                return { error: `Topping '${topping.NAME}' is not available` };
            }

            toppings.push({ toppingId, price: Number(topping.PRICE) });
            toppingsPrice += Number(topping.PRICE);
        }

        const lineTotal = roundMoney((unitPrice + toppingsPrice) * item.quantity);
        total = roundMoney(total + lineTotal);

        lines.push({
            menuItemId: item.menuItemId,
            quantity: item.quantity,
            unitPrice,
            toppings,
            lineTotal
        });
    }

    return { lines, total };
};

module.exports = {
    roundMoney,
    calculateOrder
};