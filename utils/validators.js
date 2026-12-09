// Input validation helpers (Lab 7: validate type, length, format and allowed values on the server)
// Each validate* function returns an error message, or null when the value is valid.

const sanitizeInput = (value) => {
    if (typeof value !== 'string') return '';
    return value.trim().toLowerCase();
};

// The menu categories allowed in MENU_ITEMS.CATEGORY
const MENU_CATEGORIES = ['potato', 'side', 'drink', 'dessert'];

// Trim only (keeps the original letter case, used for names and addresses)
const cleanText = (value) => {
    if (typeof value !== 'string') return '';
    return value.trim();
};

const isValidEmail = (email) => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return typeof email === 'string' && emailRegex.test(email);
};

const isStrongPassword = (password) => {
    if (typeof password !== 'string') return false;

    const passRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[\W_]).{8,}$/;
    return passRegex.test(password);
};

const validateRequired = (fields, requiredKeys) => {
    for (const key of requiredKeys) {
        if (typeof fields[key] !== 'string' ||
            !fields[key].trim()) {
            return `${key} is required`;
        }
    }
    return null;
};

const validateEmail = (email) => {
    if (!email) return 'Email is required';
    if (email.length > 100) return 'Email is too long';
    if (!isValidEmail(email)) return 'Invalid email format';
    return null;
};

const validatePassword = (password) => {
    if (!password) return 'Password is required';
    if (!isStrongPassword(password)) {
        return 'Password must have 8+ chars, upper, lower, number, and special char';
    }
    return null;
};

const validateName = (name) => {
    if (typeof name !== 'string' || name.trim().length < 2) return 'Name must be at least 2 characters';
    if (name.trim().length > 50) return 'Name must be 50 characters or less';
    return null;
};

// Optional phone: digits, spaces, + and - only
const validatePhone = (phone) => {
    if (phone === undefined || phone === null || phone === '') return null;
    if (typeof phone !== 'string' || !/^[0-9+\-\s]{7,20}$/.test(phone.trim())) {
        return 'Phone must be 7 to 20 digits';
    }
    return null;
};

const validateAddress = (address) => {
    if (address === undefined || address === null || address === '') return null;
    if (typeof address !== 'string' || address.trim().length > 255) {
        return 'Address must be 255 characters or less';
    }
    return null;
};

// IDs in the URL or the body must be positive whole numbers
const isPositiveId = (value) => {
    const id = Number(value);
    return Number.isSafeInteger(id) && id > 0;
};

// Money values: a finite number greater than (or equal to) zero, with at most 2 decimals
const isValidPrice = (value, allowZero = false) => {
    if (typeof value !== 'number' || !Number.isFinite(value)) return false;
    if (allowZero ? value < 0 : value <= 0) return false;
    if (value > 9999.99) return false;
    return Math.abs(value * 100 - Math.round(value * 100)) < 1e-9;
};

module.exports = {
    MENU_CATEGORIES,
    sanitizeInput,
    cleanText,
    isValidEmail,
    isStrongPassword,
    validateRequired,
    validateEmail,
    validatePassword,
    validateName,
    validatePhone,
    validateAddress,
    isPositiveId,
    isValidPrice
};
