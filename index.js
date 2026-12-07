const path = require('path');
const express = require('express');
const cookieParser = require('cookie-parser');
const cors = require('cors');
const dotenv = require('dotenv');
dotenv.config();

const userRouter = require('./routes/userRoutes');
const authRouter = require('./routes/authRoutes');
const menuRouter = require('./routes/menuRoutes');
const toppingRouter = require('./routes/toppingRoutes');
const orderRouter = require('./routes/orderRoutes');
const { apiLimiter } = require('./middlewares/loginLimiter');
const logRequest = require('./middlewares/logRequest');
const { notFound, errorHandler } = require('./middlewares/errorHandler');

// Create an instance of the Express application
const app = express();

// Middleware runs top to bottom, so order matters (Lecture 8)
app.use(logRequest);

// Use middleware to parse JSON data from request bodies (limit stops huge bodies)
app.use(express.json({ limit: '10kb' }));

// CORS: only the frontend origin may call the API, with cookies (Lab 11)
app.use(cors({
  origin: process.env.FRONTEND_ORIGIN,
  credentials: true
}));

app.use(cookieParser());

// Versioned API routes (/api/v1), rate limited
app.use('/api/v1', apiLimiter);
app.use('/api/v1/auth', authRouter);
app.use('/api/v1/users', userRouter);
app.use('/api/v1/menu', menuRouter);
app.use('/api/v1/toppings', toppingRouter);
app.use('/api/v1/orders', orderRouter);

// Serve the frontend from the same HTTPS server (Lab 11: "frontend served from same server").
// Same origin = the SameSite=Strict cookie is always sent and the browser needs no CORS.
if (process.env.FRONTEND_DIR) {
  app.use(express.static(path.resolve(__dirname, process.env.FRONTEND_DIR)));
}

// Unknown API routes and errors
app.use('/api', notFound);
app.use(errorHandler);

module.exports = {
  app,
};
