const request = require('supertest');
const app = require('../server');
const { initializeDatabase } = require('../services/databaseService');

describe('Extraction API', () => {
    beforeAll(async () => {
        // Initialize test database
        await initializeDatabase();
    });

    describe('POST /ingest', () => {
        const validPayload = {
            url: 'https://example.com/test',
            html: '<html><head><title>Test Product</title></head><body><h1>Test Product</h1><span class="price">$19.99</span></body></html>',
            instruction: 'Get the title and price'
        };

        test('should successfully extract data with valid payload', async () => {
            const response = await request(app)
                .post('/ingest')
                .send(validPayload)
                .expect(200);

            expect(response.body).toHaveProperty('url', validPayload.url);
            expect(response.body).toHaveProperty('instruction', validPayload.instruction);
            expect(response.body).toHaveProperty('parsed_fields');
            expect(response.body).toHaveProperty('extracted');
            expect(response.body).toHaveProperty('confidence');
            expect(response.body).toHaveProperty('record_id');

            expect(Array.isArray(response.body.parsed_fields)).toBe(true);
            expect(typeof response.body.extracted).toBe('object');
            expect(typeof response.body.confidence).toBe('object');
        });

        test('should return 400 for missing URL', async () => {
            const payload = { ...validPayload };
            delete payload.url;

            const response = await request(app)
                .post('/ingest')
                .send(payload)
                .expect(400);

            expect(response.body).toHaveProperty('error', 'Validation failed');
        });

        test('should return 400 for missing HTML', async () => {
            const payload = { ...validPayload };
            delete payload.html;

            const response = await request(app)
                .post('/ingest')
                .send(payload)
                .expect(400);

            expect(response.body).toHaveProperty('error', 'Validation failed');
        });

        test('should return 400 for missing instruction', async () => {
            const payload = { ...validPayload };
            delete payload.instruction;

            const response = await request(app)
                .post('/ingest')
                .send(payload)
                .expect(400);

            expect(response.body).toHaveProperty('error', 'Validation failed');
        });

        test('should return 400 for invalid URL', async () => {
            const payload = { ...validPayload, url: 'not-a-valid-url' };

            const response = await request(app)
                .post('/ingest')
                .send(payload)
                .expect(400);

            expect(response.body).toHaveProperty('error', 'Validation failed');
        });

        test('should return 400 for empty HTML', async () => {
            const payload = { ...validPayload, html: '' };

            const response = await request(app)
                .post('/ingest')
                .send(payload)
                .expect(400);

            expect(response.body).toHaveProperty('error', 'Validation failed');
        });

        test('should return 400 for empty instruction', async () => {
            const payload = { ...validPayload, instruction: '' };

            const response = await request(app)
                .post('/ingest')
                .send(payload)
                .expect(400);

            expect(response.body).toHaveProperty('error', 'Validation failed');
        });

        test('should handle malicious HTML content', async () => {
            const payload = {
                ...validPayload,
                html: '<html><script>alert("xss")</script><body>Content</body></html>'
            };

            const response = await request(app)
                .post('/ingest')
                .send(payload)
                .expect(400);

            expect(response.body.error).toContain('malicious');
        });
    });

    describe('GET /records', () => {
        test('should return records with pagination', async () => {
            const response = await request(app)
                .get('/records')
                .expect(200);

            expect(response.body).toHaveProperty('records');
            expect(response.body).toHaveProperty('pagination');
            expect(Array.isArray(response.body.records)).toBe(true);
            expect(response.body.pagination).toHaveProperty('page');
            expect(response.body.pagination).toHaveProperty('limit');
            expect(response.body.pagination).toHaveProperty('total');
            expect(response.body.pagination).toHaveProperty('pages');
        });

        test('should handle search parameter', async () => {
            const response = await request(app)
                .get('/records?search=test')
                .expect(200);

            expect(response.body).toHaveProperty('records');
            expect(response.body).toHaveProperty('pagination');
        });

        test('should handle pagination parameters', async () => {
            const response = await request(app)
                .get('/records?page=1&limit=5')
                .expect(200);

            expect(response.body.pagination.page).toBe(1);
            expect(response.body.pagination.limit).toBe(5);
        });
    });

    describe('GET /health', () => {
        test('should return health status', async () => {
            const response = await request(app)
                .get('/health')
                .expect(200);

            expect(response.body).toHaveProperty('status', 'healthy');
            expect(response.body).toHaveProperty('timestamp');
            expect(response.body).toHaveProperty('version');
        });
    });
});
