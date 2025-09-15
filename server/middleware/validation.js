const Joi = require('joi');
const { logger } = require('../utils/logger');

// Validation schema for ingest endpoint
const ingestSchema = Joi.object({
    url: Joi.string().uri().required().messages({
        'string.uri': 'URL must be a valid URI',
        'any.required': 'URL is required'
    }),
    html: Joi.string().min(1).max(50 * 1024 * 1024).required().messages({
        'string.min': 'HTML content cannot be empty',
        'string.max': 'HTML content too large (max 50MB)',
        'any.required': 'HTML content is required'
    }),
    instruction: Joi.string().min(1).max(parseInt(process.env.MAX_INSTRUCTION_LENGTH) || 1000).required().messages({
        'string.min': 'Instruction cannot be empty',
        'string.max': `Instruction too long (max ${process.env.MAX_INSTRUCTION_LENGTH || 1000} characters)`,
        'any.required': 'Instruction is required'
    })
});

/**
 * Middleware to validate ingest request
 */
function validateIngestRequest(req, res, next) {
    const { error, value } = ingestSchema.validate(req.body, {
        abortEarly: false,
        stripUnknown: true
    });

    if (error) {
        const validationErrors = error.details.map(detail => ({
            field: detail.path.join('.'),
            message: detail.message
        }));

        logger.warn('Validation failed', {
            requestId: req.requestId,
            errors: validationErrors
        });

        return res.status(400).json({
            error: 'Validation failed',
            details: validationErrors
        });
    }

    // Additional security checks
    const { html, instruction } = value;

    // Check for potentially malicious content
    if (containsMaliciousContent(html)) {
        logger.warn('Potentially malicious HTML detected', {
            requestId: req.requestId,
            url: value.url
        });

        return res.status(400).json({
            error: 'HTML content contains potentially malicious elements'
        });
    }

    // Check instruction for suspicious patterns
    if (containsSuspiciousInstruction(instruction)) {
        logger.warn('Suspicious instruction detected', {
            requestId: req.requestId,
            instruction: instruction.substring(0, 100)
        });

        return res.status(400).json({
            error: 'Instruction contains suspicious content'
        });
    }

    req.body = value;
    next();
}

/**
 * Check for malicious content in HTML
 */
function containsMaliciousContent(html) {
    const maliciousPatterns = [
        /<script[^>]*>[\s\S]*?<\/script>/gi,
        /javascript:/gi,
        /on\w+\s*=/gi,
        /<iframe[^>]*>/gi,
        /<object[^>]*>/gi,
        /<embed[^>]*>/gi,
        /<form[^>]*>/gi
    ];

    return maliciousPatterns.some(pattern => pattern.test(html));
}

/**
 * Check for suspicious instructions
 */
function containsSuspiciousInstruction(instruction) {
    const suspiciousPatterns = [
        /execute|eval|script|javascript/gi,
        /delete|drop|truncate|alter/gi,
        /\$\{|\$\(/gi, // Template injection
        /<script|<iframe|<object/gi
    ];

    return suspiciousPatterns.some(pattern => pattern.test(instruction));
}

module.exports = {
    validateIngestRequest
};
