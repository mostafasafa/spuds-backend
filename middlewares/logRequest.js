// Lab 5.2 Exercise 4: prints the HTTP method and URL of each request
const logRequest = (req, res, next) => {
    console.log(`${new Date().toISOString()} ${req.method} ${req.originalUrl}`);
    next();
};

module.exports = logRequest;
