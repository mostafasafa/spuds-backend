const { app } = require('./index.js');
const {
  db,
  createUserTable,
  createMenuItemTable,
  createToppingTable,
  createOrderTable,
  createOrderItemTable,
  createOrderItemToppingTable } = require('./db.js');
const dotenv = require('dotenv');
dotenv.config();

// HOSTNAME is already used by Windows/Git Bash, so our own setting is called HOST
const hostname = process.env.HOST || 'localhost';

async function startServer() {
  try {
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

    app.listen(process.env.PORT, hostname, () => {
      console.log(`Server is running at http://${hostname}:${process.env.PORT}`);
    });
  } catch (error) {
    console.error('Error initializing the database:', error);
    process.exitCode = 1;
    await db.end();
  }
}

startServer();
