const express = require('express');
const { getReleaseCountdown } = require('../controllers/countdownController');

const countdownRouter = express.Router();

// Public: anyone can see the countdown (bonus)
countdownRouter.get('/', getReleaseCountdown);

module.exports = countdownRouter;
