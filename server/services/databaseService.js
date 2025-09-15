const { Pool } = require('pg');
const { logger } = require('../utils/logger');

// Database connection
const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false
});

/**
 * Initialize database tables
 */
async function initializeDatabase() {
    const client = await pool.connect();
    
    try {
        await client.query(`
            CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
            
            CREATE TABLE IF NOT EXISTS extractions (
                id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
                url TEXT NOT NULL,
                instruction TEXT NOT NULL,
                parsed_fields JSONB NOT NULL,
                extracted JSONB NOT NULL,
                confidence JSONB NOT NULL,
                html_content TEXT,
                request_id UUID,
                created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
                updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
            );
            
            CREATE INDEX IF NOT EXISTS idx_extractions_url ON extractions(url);
            CREATE INDEX IF NOT EXISTS idx_extractions_created_at ON extractions(created_at DESC);
            CREATE INDEX IF NOT EXISTS idx_extractions_request_id ON extractions(request_id);
            CREATE INDEX IF NOT EXISTS idx_extractions_instruction ON extractions USING gin(to_tsvector('english', instruction));
        `);
        
        logger.info('Database initialized successfully');
        
    } catch (error) {
        logger.error('Database initialization failed', { error: error.message });
        throw error;
    } finally {
        client.release();
    }
}

/**
 * Save extraction result to database
 */
async function saveExtraction(data) {
    const client = await pool.connect();
    
    try {
        const query = `
            INSERT INTO extractions (
                id, url, instruction, parsed_fields, extracted, confidence, html_content, request_id
            ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
            RETURNING id, created_at
        `;
        
        const values = [
            data.id,
            data.url,
            data.instruction,
            JSON.stringify(data.parsed_fields),
            JSON.stringify(data.extracted),
            JSON.stringify(data.confidence),
            data.html_content,
            data.request_id
        ];
        
        const result = await client.query(query, values);
        
        logger.info('Extraction saved to database', {
            id: data.id,
            url: data.url,
            fieldsCount: data.parsed_fields.length
        });
        
        return result.rows[0];
        
    } catch (error) {
        logger.error('Failed to save extraction', {
            id: data.id,
            error: error.message
        });
        throw error;
    } finally {
        client.release();
    }
}

/**
 * Get extractions with pagination and search
 */
async function getExtractions({ page = 1, limit = 20, search = '' }) {
    const client = await pool.connect();
    
    try {
        const offset = (page - 1) * limit;
        
        let whereClause = '';
        let queryParams = [limit, offset];
        
        if (search) {
            whereClause = `WHERE 
                url ILIKE $3 OR 
                instruction ILIKE $3 OR 
                to_tsvector('english', instruction) @@ plainto_tsquery('english', $3)
            `;
            queryParams.push(`%${search}%`);
        }
        
        // Get total count
        const countQuery = `SELECT COUNT(*) FROM extractions ${whereClause}`;
        const countParams = search ? [search.replace(/%/g, '')] : [];
        const countResult = await client.query(countQuery, countParams);
        const total = parseInt(countResult.rows[0].count);
        
        // Get records
        const query = `
            SELECT 
                id,
                url,
                instruction,
                parsed_fields,
                extracted,
                confidence,
                created_at
            FROM extractions 
            ${whereClause}
            ORDER BY created_at DESC 
            LIMIT $1 OFFSET $2
        `;
        
        const result = await client.query(query, queryParams);
        
        return {
            records: result.rows,
            total
        };
        
    } catch (error) {
        logger.error('Failed to get extractions', { error: error.message });
        throw error;
    } finally {
        client.release();
    }
}

/**
 * Get extraction by ID
 */
async function getExtractionById(id) {
    const client = await pool.connect();
    
    try {
        const query = `
            SELECT * FROM extractions WHERE id = $1
        `;
        
        const result = await client.query(query, [id]);
        
        return result.rows[0] || null;
        
    } catch (error) {
        logger.error('Failed to get extraction by ID', {
            id,
            error: error.message
        });
        throw error;
    } finally {
        client.release();
    }
}

/**
 * Health check for database connection
 */
async function healthCheck() {
    const client = await pool.connect();
    
    try {
        await client.query('SELECT 1');
        return { status: 'healthy' };
    } catch (error) {
        logger.error('Database health check failed', { error: error.message });
        return { status: 'unhealthy', error: error.message };
    } finally {
        client.release();
    }
}

// Initialize database on module load
if (process.env.NODE_ENV !== 'test') {
    initializeDatabase().catch(error => {
        logger.error('Failed to initialize database on startup', { error: error.message });
    });
}

module.exports = {
    saveExtraction,
    getExtractions,
    getExtractionById,
    healthCheck,
    initializeDatabase
};
