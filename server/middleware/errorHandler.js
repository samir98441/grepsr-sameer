const { logger } = require('../utils/logger');

/**
 * Global error handler middleware
 */
function errorHandler(err, req, res, next) {
    // Log the error
    logger.error('Unhandled error', {
        requestId: req.requestId,
        error: err.message,
        stack: err.stack,
        url: req.url,
        method: req.method
    });

    // Handle specific error types
    if (err.name === 'ValidationError') {
        return res.status(400).json({
            error: 'Validation error',
            details: err.message
        });
    }

    if (err.name === 'SyntaxError' && err.message.includes('JSON')) {
        return res.status(400).json({
            error: 'Invalid JSON in request body'
        });
    }

    if (err.code === 'LIMIT_FILE_SIZE') {
        return res.status(413).json({
            error: 'Request body too large'
        });
    }

    // Database errors
    if (err.code && err.code.startsWith('23')) { // PostgreSQL constraint violations
        return res.status(400).json({
            error: 'Database constraint violation',
            code: err.code
        });
    }

    // Default error response
    const statusCode = err.statusCode || err.status || 500;
    
    res.status(statusCode).json({
        error: statusCode === 500 ? 'Internal server error' : err.message,
        requestId: req.requestId
    });
}

module.exports = {
    errorHandler
};
