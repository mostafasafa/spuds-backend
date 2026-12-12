// Bonus: countdown timer.
// The release time is set here, on the server, and the time left is always
// calculated with the SERVER clock, never with the visitor's device clock.

// Avengers: Doomsday opens in Egyptian cinemas on Wednesday 16 December 2026
// (Middle East News Agency, via Maspero, 10 December 2026). Cairo is UTC+02:00 in December.
const RELEASE = {
    movie: 'Avengers: Doomsday',
    country: 'Egypt',
    releaseAt: '2026-12-16T00:00:00+02:00'
};

// Splits the time left into days, hours, minutes and seconds.
// nowMs and releaseMs are milliseconds since 1970 (like Date.now()).
const getCountdown = (nowMs, releaseMs) => {
    const remainingMs = Math.max(0, releaseMs - nowMs);
    const totalSeconds = Math.floor(remainingMs / 1000);

    return {
        remainingMs,
        released: remainingMs === 0,
        days: Math.floor(totalSeconds / 86400),
        hours: Math.floor((totalSeconds % 86400) / 3600),
        minutes: Math.floor((totalSeconds % 3600) / 60),
        seconds: totalSeconds % 60
    };
};

module.exports = {
    RELEASE,
    getCountdown
};
