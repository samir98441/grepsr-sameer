const express = require('express');
const { v4: uuidv4 } = require('uuid');
const { validateIngestRequest } = require('../middleware/validation');
const { extractData } = require('../services/extractionService');
const { saveExtraction } = require('../services/databaseService');
const { logger } = require('../utils/logger');

const router = express.Router();

router.post('/', validateIngestRequest, async (req, res) => {
    const { url, html, instruction } = req.body;
    const recordId = uuidv4();
    
    try {
        logger.info('Processing extraction request', {
            requestId: req.requestId,
            recordId,
            url,
            instructionLength: instruction.length,
            htmlLength: html.length
        });

        // Extract data using LLM service
        const extractionResult = await extractData(html, instruction);
        
        // Prepare response data
        const responseData = {
            url,
            instruction,
            parsed_fields: extractionResult.parsedFields,
            extracted: extractionResult.extracted,
            confidence: extractionResult.confidence,
            record_id: recordId
        };

        // Save to database
        await saveExtraction({
            id: recordId,
            url,
            instruction,
            parsed_fields: extractionResult.parsedFields,
            extracted: extractionResult.extracted,
            confidence: extractionResult.confidence,
            html_content: html,
            request_id: req.requestId
        });

        logger.info('Extraction completed successfully', {
            requestId: req.requestId,
            recordId,
            fieldsExtracted: Object.keys(extractionResult.extracted).length
        });

        res.json(responseData);

    } catch (error) {
        logger.error('Extraction failed', {
            requestId: req.requestId,
            recordId,
            error: error.message,
            stack: error.stack
        });

        // Return appropriate error response
        if (error.message.includes('rate limit') || error.message.includes('quota')) {
            res.status(429).json({
                error: 'Service temporarily unavailable due to rate limiting',
                record_id: recordId,
                retry_after: 60
            });
        } else if (error.message.includes('invalid') || error.message.includes('parse')) {
            res.status(400).json({
                error: 'Invalid request or unable to parse content',
                record_id: recordId,
                details: error.message
            });
        } else {
            res.status(500).json({
                error: 'Internal server error during data extraction',
                record_id: recordId
            });
        }
    }
});

module.exports = router;
