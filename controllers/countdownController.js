const { RELEASE, getCountdown } = require('../utils/countdown');

// GET /api/v1/countdown  (public)
// Bonus: the server works out how long is left until the release, using its own clock.
// The frontend only shows the result, so changing the device time does not change it.
const getReleaseCountdown = (req, res) => {
    const nowMs = Date.now(); // server time
    const releaseMs = new Date(RELEASE.releaseAt).getTime();

    return res.status(200).json({
        status: 'success',
        data: {
            movie: RELEASE.movie,
            country: RELEASE.country,
            releaseAt: new Date(releaseMs).toISOString(),
            serverTime: new Date(nowMs).toISOString(),
            ...getCountdown(nowMs, releaseMs)
        }
    });
};

module.exports = {
    getReleaseCountdown
};
