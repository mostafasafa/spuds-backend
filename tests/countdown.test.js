const test = require('node:test');
const assert = require('node:assert');
const { RELEASE, getCountdown } = require('../utils/countdown');

const release = new Date(RELEASE.releaseAt).getTime();

test('the release is midnight 17 December 2026 in Cairo (22:00 UTC on the 16th)', () => {
    assert.strictEqual(new Date(release).toISOString(), '2026-12-16T22:00:00.000Z');
});

test('the countdown is split into days, hours, minutes and seconds', () => {
    // 2 days, 3 hours, 4 minutes and 5 seconds before the release
    const now = release - ((2 * 86400 + 3 * 3600 + 4 * 60 + 5) * 1000);
    const result = getCountdown(now, release);
    assert.deepStrictEqual(
        [result.days, result.hours, result.minutes, result.seconds, result.released],
        [2, 3, 4, 5, false]
    );
});

test('after the release the countdown stays at zero', () => {
    const result = getCountdown(release + 60000, release);
    assert.strictEqual(result.remainingMs, 0);
    assert.strictEqual(result.released, true);
});
