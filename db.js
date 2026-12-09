const mysql = require("mysql2/promise");
const dotenv = require("dotenv");
dotenv.config();

// Connection pool (Lab 6 / Lecture 8): one pool shared by the whole app.
// DB_HOST lets the same code connect to a local MySQL or a cloud MySQL server.
const db = mysql.createPool({
    host: process.env.DB_HOST || "localhost",
    port: Number(process.env.DB_PORT) || 3306,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
}); // configs

// Parents first, children after (Lecture 8: Create Table)

// Users: customers and admins. PASSWORD stores the bcrypt hash only.
const createUserTable = `CREATE TABLE IF NOT EXISTS USERS (
        ID INT AUTO_INCREMENT PRIMARY KEY,
        USERNAME VARCHAR(50) NOT NULL,
        EMAIL VARCHAR(100) UNIQUE NOT NULL,
        PASSWORD VARCHAR(255) NOT NULL,
        PHONE VARCHAR(20) NULL,
        ADDRESS VARCHAR(255) NULL,
        ROLE ENUM('admin', 'customer') NOT NULL DEFAULT 'customer',
        CREATED_AT DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
    );
`;

// Menu items: loaded potatoes, sides, drinks and desserts
const createMenuItemTable = `CREATE TABLE IF NOT EXISTS MENU_ITEMS (
        ID INT AUTO_INCREMENT PRIMARY KEY,
        NAME VARCHAR(50) UNIQUE NOT NULL,
        DESCRIPTION VARCHAR(255),
        PRICE DECIMAL(6,2) NOT NULL CHECK (PRICE > 0),
        CATEGORY ENUM('potato', 'side', 'drink', 'dessert') NOT NULL,
        IMAGE_URL VARCHAR(255),
        IS_AVAILABLE BOOLEAN NOT NULL DEFAULT TRUE
    );
`;

// Toppings for the "build your own potato" feature
const createToppingTable = `CREATE TABLE IF NOT EXISTS TOPPINGS (
        ID INT AUTO_INCREMENT PRIMARY KEY,
        NAME VARCHAR(50) UNIQUE NOT NULL,
        PRICE DECIMAL(6,2) NOT NULL CHECK (PRICE >= 0),
        IS_AVAILABLE BOOLEAN NOT NULL DEFAULT TRUE
    );
`;

// Orders: one user has many orders (1:M).
// ON DELETE SET NULL keeps the sales history if a user is deleted.
const createOrderTable = `CREATE TABLE IF NOT EXISTS ORDERS (
        ID INT AUTO_INCREMENT PRIMARY KEY,
        USER_ID INT NULL,
        ORDER_TYPE ENUM('pickup', 'delivery') NOT NULL,
        DELIVERY_ADDRESS VARCHAR(255) NULL,
        STATUS ENUM('Received', 'Preparing', 'Ready', 'Completed', 'Cancelled') NOT NULL DEFAULT 'Received',
        TOTAL DECIMAL(8,2) NOT NULL,
        CREATED_AT DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        UPDATED_AT DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (USER_ID) REFERENCES USERS(ID) ON DELETE SET NULL
    );
`;

// Order items: one order has many items (1:M), CASCADE removes them with the order.
// UNIT_PRICE is copied at order time so later menu price changes do not change old orders.

// del: on delete cascade
const createOrderItemTable = `CREATE TABLE IF NOT EXISTS ORDER_ITEMS (
        ID INT AUTO_INCREMENT PRIMARY KEY,
        ORDER_ID INT NOT NULL,
        MENU_ITEM_ID INT NOT NULL,
        QUANTITY INT NOT NULL CHECK (QUANTITY BETWEEN 1 AND 10),
        UNIT_PRICE DECIMAL(6,2) NOT NULL,
        FOREIGN KEY (ORDER_ID) REFERENCES ORDERS(ID) ON DELETE CASCADE,
        FOREIGN KEY (MENU_ITEM_ID) REFERENCES MENU_ITEMS(ID)
    );
`;

// Junction table (M:N): one order item can have many toppings,
// and one topping can be on many order items.
const createOrderItemToppingTable = `CREATE TABLE IF NOT EXISTS ORDER_ITEM_TOPPINGS (
        ID INT AUTO_INCREMENT PRIMARY KEY,
        ORDER_ITEM_ID INT NOT NULL,
        TOPPING_ID INT NOT NULL,
        PRICE DECIMAL(6,2) NOT NULL,
        FOREIGN KEY (ORDER_ITEM_ID) REFERENCES ORDER_ITEMS(ID) ON DELETE CASCADE,
        FOREIGN KEY (TOPPING_ID) REFERENCES TOPPINGS(ID)
    );
`;

module.exports = {
    db,
    createUserTable,
    createMenuItemTable,
    createToppingTable,
    createOrderTable,
    createOrderItemTable,
    createOrderItemToppingTable
}
