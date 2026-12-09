// Error-handling middleware (Lecture 8): four arguments, registered last.
// Never sends stack traces or SQL details to the client.
const notFound = (req, res) => {
    return res.status(404).json({
        message: 'Route not found'
    });
};

const errorHandler = (err, req, res, next) => {
    // Invalid JSON in the request body
    if (err.type === 'entity.parse.failed') {
        return res.status(400).json({
            message: 'Invalid JSON in request body'
        });
    }

    console.error(err.message);
    return res.status(500).json({
        message: 'Server error'
    });
};

module.exports = {
    notFound,
    errorHandler
};
