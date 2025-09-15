const express = require('express');
const { getExtractions, getExtractionById } = require('../services/databaseService');
const { logger } = require('../utils/logger');

const router = express.Router();

// Get all extraction records with pagination
router.get('/', async (req, res) => {
    try {
        const page = parseInt(req.query.page) || 1;
        const limit = Math.min(parseInt(req.query.limit) || 20, 100); // Max 100 per page
        const search = req.query.search || '';

        const result = await getExtractions({ page, limit, search });

        logger.info('Records retrieved', {
            requestId: req.requestId,
            page,
            limit,
            total: result.total,
            returned: result.records.length
        });

        res.json({
            records: result.records,
            pagination: {
                page,
                limit,
                total: result.total,
                pages: Math.ceil(result.total / limit)
            }
        });

    } catch (error) {
        logger.error('Failed to retrieve records', {
            requestId: req.requestId,
            error: error.message
        });

        res.status(500).json({
            error: 'Failed to retrieve records'
        });
    }
});

// Get specific extraction record by ID
router.get('/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const record = await getExtractionById(id);

        if (!record) {
            return res.status(404).json({
                error: 'Record not found'
            });
        }

        logger.info('Record retrieved', {
            requestId: req.requestId,
            recordId: id
        });

        res.json(record);

    } catch (error) {
        logger.error('Failed to retrieve record', {
            requestId: req.requestId,
            recordId: req.params.id,
            error: error.message
        });

        res.status(500).json({
            error: 'Failed to retrieve record'
        });
    }
});

module.exports = router;
