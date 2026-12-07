const bcrypt = require('bcrypt');
const { db } = require('../db');
const dotenv = require('dotenv');
dotenv.config();

// Demo data so the app is ready to show (Lecture 12: "Seed demo data").
// Every insert only runs when the table is empty, so restarting the server
// never creates duplicates.

const menuItems = [
    ['Classic Butter Spud', 'Baked potato with butter, salt and chives.', 55, 'potato', 'images/classic.svg'],
    ['Cheesy Beef Spud', 'Loaded with minced beef and melted cheddar.', 95, 'potato', 'images/beef.svg'],
    ['Chicken Ranch Spud', 'Grilled chicken, ranch sauce and sweetcorn.', 90, 'potato', 'images/chicken.svg'],
    ['Veggie Garden Spud', 'Mushrooms, peppers, olives and cheese.', 75, 'potato', 'images/veggie.svg'],
    ['Potato Wedges', 'Crispy seasoned wedges.', 40, 'side', 'images/wedges.svg'],
    ['Coleslaw', 'Fresh homemade coleslaw.', 25, 'side', 'images/coleslaw.svg'],
    ['Lemon Mint Juice', 'Fresh lemon and mint.', 35, 'drink', 'images/lemon.svg'],
    ['Soft Drink', 'Can of soft drink.', 20, 'drink', 'images/soda.svg'],
    ['Chocolate Brownie', 'Warm brownie with chocolate sauce.', 45, 'dessert', 'images/brownie.svg']
];

const toppings = [
    ['Cheddar Cheese', 15],
    ['Mozzarella', 15],
    ['Minced Beef', 30],
    ['Grilled Chicken', 25],
    ['Turkey Bacon', 25],
    ['Mushrooms', 10],
    ['Sweetcorn', 8],
    ['Jalapenos', 8],
    ['Sour Cream', 10],
    ['Chives', 5]
];

const seedDatabase = async () => {
    // 1. Admin account (credentials come from .env, never from the code)
    const [admins] = await db.query("SELECT ID FROM USERS WHERE ROLE = 'admin'");

    if (admins.length === 0 && process.env.ADMIN_EMAIL && process.env.ADMIN_PASSWORD) {
        const hashedPassword = await bcrypt.hash(process.env.ADMIN_PASSWORD, 12);
        await db.query(
            `INSERT INTO USERS (USERNAME, EMAIL, PASSWORD, ROLE) VALUES (?, ?, ?, ?)`,
            [process.env.ADMIN_USERNAME || 'Spuds Admin', process.env.ADMIN_EMAIL.toLowerCase(), hashedPassword, 'admin']
        );
        console.log('Admin account created.');
    }

    // 2. Menu items
    const [menuRows] = await db.query("SELECT COUNT(*) AS total FROM MENU_ITEMS");
    if (menuRows[0].total === 0) {
        for (const item of menuItems) {
            await db.query(
                `INSERT INTO MENU_ITEMS (NAME, DESCRIPTION, PRICE, CATEGORY, IMAGE_URL) VALUES (?, ?, ?, ?, ?)`,
                item
            );
        }
        console.log('Menu items seeded.');
    }

    // 3. Toppings
    const [toppingRows] = await db.query("SELECT COUNT(*) AS total FROM TOPPINGS");
    if (toppingRows[0].total === 0) {
        for (const topping of toppings) {
            await db.query(`INSERT INTO TOPPINGS (NAME, PRICE) VALUES (?, ?)`, topping);
        }
        console.log('Toppings seeded.');
    }
};

module.exports = seedDatabase;
