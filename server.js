const fs = require('fs');
const http = require('http');
const https = require('https');
const { app } = require('./index.js');
const {
  db,
  createUserTable,
  createMenuItemTable,
  createToppingTable,
  createOrderTable,
  createOrderItemTable,
  createOrderItemToppingTable } = require('./db.js');
const seedDatabase = require('./utils/seed.js');
const { attachRealtime } = require('./utils/realtime.js');
const dotenv = require('dotenv');
dotenv.config();

const hostname = process.env.HOST || 'localhost'; // HOSTNAME is already used by Windows/Git Bash
const httpPort = process.env.PORT;
const httpsPort = process.env.HTTPS_PORT;

async function createTables() {
  // Parents first, children after
  await db.query(createUserTable);
  console.log('Users table created or already exists.');

  await db.query(createMenuItemTable);
  console.log('Menu items table created or already exists.');

  await db.query(createToppingTable);
  console.log('Toppings table created or already exists.');

  await db.query(createOrderTable);
  console.log('Orders table created or already exists.');

  await db.query(createOrderItemTable);
  console.log('Order items table created or already exists.');

  await db.query(createOrderItemToppingTable);
  console.log('Order item toppings table created or already exists.');
}

async function startServer() {
  try {
    await createTables();
    await seedDatabase();

    const hasCertificate = fs.existsSync(process.env.SSL_KEY_PATH || '') &&
      fs.existsSync(process.env.SSL_CERT_PATH || '');

    if (hasCertificate) {
      // HTTPS server (Lab 4.1 server example, with the https module and a certificate):
      // the API, the frontend and the WebSocket all use encrypted TLS connections.
      const httpsServer = https.createServer({
        key: fs.readFileSync(process.env.SSL_KEY_PATH),
        cert: fs.readFileSync(process.env.SSL_CERT_PATH)
      }, app);

      attachRealtime(httpsServer); // wss:// on the same port

      httpsServer.listen(httpsPort, hostname, () => {
        console.log(`HTTPS server running at https://${hostname}:${httpsPort}`);
        console.log(`WebSocket running at wss://${hostname}:${httpsPort}/ws`);
      });

      // Plain HTTP server: never serves data, only redirects to HTTPS (301)
      const httpServer = http.createServer((req, res) => {
        res.statusCode = 301;
        res.setHeader('Location', `https://${hostname}:${httpsPort}${req.url}`);
        res.end();
      });

      httpServer.listen(httpPort, hostname, () => {
        console.log(`HTTP server running at http://${hostname}:${httpPort} (redirects to HTTPS)`);
      });
    } else {
      // Fallback for development without a certificate (README explains how to create one)
      console.warn('No SSL certificate found: running over plain HTTP only.');
      console.warn('Set COOKIE_SECURE=false in .env or the login cookie will not be saved.');

      const httpServer = http.createServer(app);
      attachRealtime(httpServer);

      httpServer.listen(httpPort, hostname, () => {
        console.log(`Server is running at http://${hostname}:${httpPort}`);
      });
    }
  } catch (error) {
    console.error('Error initializing the database:', error);
    process.exitCode = 1;
    await db.end();
  }
}

startServer();
