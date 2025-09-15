// Test setup file
require('dotenv').config({ path: '.env.test' });

// Mock OpenAI API for tests
jest.mock('openai', () => {
    return jest.fn().mockImplementation(() => ({
        chat: {
            completions: {
                create: jest.fn().mockResolvedValue({
                    choices: [{
                        message: {
                            content: JSON.stringify({
                                data: {
                                    title: "Test Product",
                                    price: "$19.99"
                                },
                                confidence: {
                                    title: 0.95,
                                    price: 0.90
                                }
                            })
                        }
                    }]
                })
            }
        }
    }));
});

// Set test environment variables
process.env.NODE_ENV = 'test';
process.env.DATABASE_URL = process.env.DATABASE_URL || 'sqlite::memory:';
process.env.OPENAI_API_KEY = 'test-key';

// Global test timeout
jest.setTimeout(30000);
