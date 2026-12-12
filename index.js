const path = require('path');
const express = require('express');
const cookieParser = require('cookie-parser');
const dotenv = require('dotenv');
dotenv.config();

const userRouter = require('./routes/userRoutes');
const authRouter = require('./routes/authRoutes');
const menuRouter = require('./routes/menuRoutes');
const toppingRouter = require('./routes/toppingRoutes');
const orderRouter = require('./routes/orderRoutes');
const countdownRouter = require('./routes/countdownRoutes');
const { apiLimiter } = require('./middlewares/loginLimiter');
const logRequest = require('./middlewares/logRequest');
const { notFound, errorHandler } = require('./middlewares/errorHandler');

// Create an instance of the Express application
const app = express();

// Middleware runs top to bottom, so order matters (Lecture 8)
app.use(logRequest);

// Use middleware to parse JSON data from request bodies (limit stops huge bodies)
app.use(express.json({ limit: '10kb' }));

app.use(cookieParser());

// Versioned API routes (/api/v1), rate limited
app.use('/api/v1', apiLimiter);
app.use('/api/v1/auth', authRouter);
app.use('/api/v1/users', userRouter);
app.use('/api/v1/menu', menuRouter);
app.use('/api/v1/toppings', toppingRouter);
app.use('/api/v1/orders', orderRouter);
app.use('/api/v1/countdown', countdownRouter); // bonus: release countdown

// Serve the frontend from the same server (Lab 11: "frontend served from same server").
// Same origin (http://localhost:5000) = the browser sends the login cookie and no CORS is needed.
if (process.env.FRONTEND_DIR) {
  app.use(express.static(path.resolve(__dirname, process.env.FRONTEND_DIR)));
}

// Unknown API routes and errors
app.use('/api', notFound);
app.use(errorHandler);

module.exports = {
  app,
};
