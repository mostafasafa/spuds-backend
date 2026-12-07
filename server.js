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
const dotenv = require('dotenv');
dotenv.config();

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

    await seedDatabase();

    app.listen(process.env.PORT, process.env.HOSTNAME, () => {
      console.log(`Server is running at http://${process.env.HOSTNAME}:${process.env.PORT}`);
    });
  } catch (error) {
    console.error('Error initializing the database:', error);
    process.exitCode = 1;
    await db.end();
  }
}

startServer();
