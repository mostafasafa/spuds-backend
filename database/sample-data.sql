-- Spuds starter data. Run this ONCE in MySQL Workbench after the server has created the tables.
USE spuds;

-- Menu items
INSERT INTO MENU_ITEMS (NAME, DESCRIPTION, PRICE, CATEGORY, IMAGE_URL) VALUES
('Classic Butter Spud', 'Baked potato with butter, salt and chives.', 55, 'potato', 'images/classic.svg'),
('Cheesy Beef Spud', 'Loaded with minced beef and melted cheddar.', 95, 'potato', 'images/beef.svg'),
('Chicken Ranch Spud', 'Grilled chicken, ranch sauce and sweetcorn.', 90, 'potato', 'images/chicken.svg'),
('Veggie Garden Spud', 'Mushrooms, peppers, olives and cheese.', 75, 'potato', 'images/veggie.svg'),
('Potato Wedges', 'Crispy seasoned wedges.', 40, 'side', 'images/wedges.svg'),
('Coleslaw', 'Fresh homemade coleslaw.', 25, 'side', 'images/coleslaw.svg'),
('Lemon Mint Juice', 'Fresh lemon and mint.', 35, 'drink', 'images/lemon.svg'),
('Soft Drink', 'Can of soft drink.', 20, 'drink', 'images/soda.svg'),
('Chocolate Brownie', 'Warm brownie with chocolate sauce.', 45, 'dessert', 'images/brownie.svg');

-- Toppings
INSERT INTO TOPPINGS (NAME, PRICE) VALUES
('Cheddar Cheese', 15),
('Mozzarella', 15),
('Minced Beef', 30),
('Grilled Chicken', 25),
('Turkey Bacon', 25),
('Mushrooms', 10),
('Sweetcorn', 8),
('Jalapenos', 8),
('Sour Cream', 10),
('Chives', 5);

-- Admin account:
-- 1. Sign up on the website with the admin email (so the password is hashed with bcrypt).
-- 2. Then run this line to make that account an admin:
UPDATE USERS SET ROLE = 'admin' WHERE EMAIL = 'admin@spuds.com';
