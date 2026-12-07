const { cleanText, isValidPrice } = require('../utils/validators');
const { CATEGORIES } = require('../models/menuModel');

// Lab 5.2 Exercise 3: validation lives in middleware so the controller
// only has to save the data. Valid data is cleaned and saved in req.body.

// Shared rule for IS_AVAILABLE: optional, default true
const readAvailability = (value) => {
    if (value === undefined) return true;
    if (typeof value === 'boolean') return value;
    return null; // invalid
};

// POST /menu and PUT /menu/:id
const validateMenuItem = (req, res, next) => {
    const name = cleanText(req.body.name);
    const description = cleanText(req.body.description);
    const imageUrl = cleanText(req.body.imageUrl);
    const category = cleanText(req.body.category).toLowerCase();
    const price = req.body.price;
    const isAvailable = readAvailability(req.body.isAvailable);

    if (name.length < 2 || name.length > 50) {
        return res.status(400).json({ message: 'Name must be 2 to 50 characters' });
    }

    if (description.length > 255) {
        return res.status(400).json({ message: 'Description must be 255 characters or less' });
    }

    if (!isValidPrice(price)) {
        return res.status(400).json({ message: 'Price must be a positive number with at most 2 decimals' });
    }

    if (!CATEGORIES.includes(category)) {
        return res.status(400).json({ message: `Category must be one of: ${CATEGORIES.join(', ')}` });
    }

    // Only relative image paths or https links are accepted (no javascript: URLs)
    if (imageUrl && (imageUrl.length > 255 || !/^(images\/[\w\-.]+|https:\/\/\S+)$/.test(imageUrl))) {
        return res.status(400).json({ message: 'Image URL must be images/<file> or an https:// link' });
    }

    if (isAvailable === null) {
        return res.status(400).json({ message: 'isAvailable must be true or false' });
    }

    req.body = { name, description, price, category, imageUrl: imageUrl || null, isAvailable };
    next();
};

// POST /toppings and PUT /toppings/:id
const validateTopping = (req, res, next) => {
    const name = cleanText(req.body.name);
    const price = req.body.price;
    const isAvailable = readAvailability(req.body.isAvailable);

    if (name.length < 2 || name.length > 50) {
        return res.status(400).json({ message: 'Name must be 2 to 50 characters' });
    }

    // A topping can be free (price 0)
    if (!isValidPrice(price, true)) {
        return res.status(400).json({ message: 'Price must be zero or a positive number with at most 2 decimals' });
    }

    if (isAvailable === null) {
        return res.status(400).json({ message: 'isAvailable must be true or false' });
    }

    req.body = { name, price, isAvailable };
    next();
};

module.exports = {
    validateMenuItem,
    validateTopping
};
