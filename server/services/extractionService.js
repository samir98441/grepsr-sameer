const OpenAI = require('openai');
const cheerio = require('cheerio');
const { logger } = require('../utils/logger');

const openai = new OpenAI({
    apiKey: process.env.OPENAI_API_KEY
});

/**
 * Extract data from HTML using natural language instruction
 * @param {string} html - The HTML content to extract from
 * @param {string} instruction - Natural language instruction
 * @returns {Object} - Extraction result with parsed fields, extracted data, and confidence
 */
async function extractData(html, instruction) {
    try {
        // Clean and prepare HTML for processing
        const cleanedHtml = cleanHtml(html);
        
        // First, parse the instruction to identify fields
        const parsedFields = await parseInstruction(instruction);
        
        // Extract data for each field
        const extractionResult = await performExtraction(cleanedHtml, instruction, parsedFields);
        
        return {
            parsedFields,
            extracted: extractionResult.data,
            confidence: extractionResult.confidence
        };
        
    } catch (error) {
        logger.error('Extraction service error', { error: error.message });
        throw new Error(`Data extraction failed: ${error.message}`);
    }
}

/**
 * Parse natural language instruction to identify fields to extract
 */
async function parseInstruction(instruction) {
    const prompt = `
Analyze this natural language instruction and extract the specific data fields that the user wants to retrieve:

Instruction: "${instruction}"

Return a JSON array of field names that should be extracted. Use simple, lowercase field names.

Examples:
- "Get the title and price" → ["title", "price"]
- "Extract product name, rating, and description" → ["product_name", "rating", "description"]
- "Find the email address and phone number" → ["email", "phone_number"]

Only return the JSON array, no other text.
`;

    try {
        const response = await openai.chat.completions.create({
            model: "gpt-3.5-turbo",
            messages: [{ role: "user", content: prompt }],
            temperature: 0.1,
            max_tokens: 200
        });

        const content = response.choices[0].message.content.trim();
        const parsedFields = JSON.parse(content);
        
        if (!Array.isArray(parsedFields)) {
            throw new Error('Invalid field parsing result');
        }
        
        return parsedFields;
        
    } catch (error) {
        logger.error('Field parsing failed', { error: error.message });
        // Fallback: try to extract common field names from instruction
        return extractFieldsFromText(instruction);
    }
}

/**
 * Perform the actual data extraction from HTML
 */
async function performExtraction(html, instruction, fields) {
    const prompt = `
You are a web scraping expert. Extract the requested data from the provided HTML content.

Instruction: "${instruction}"
Fields to extract: ${JSON.stringify(fields)}

HTML Content (truncated if too long):
${html.length > 8000 ? html.substring(0, 8000) + '...[truncated]' : html}

Return a JSON object with two properties:
1. "data": An object with the extracted values for each field
2. "confidence": An object with confidence scores (0-1) for each extracted value

Rules:
- If a field cannot be found, set its value to null
- Confidence should reflect how certain you are about the extraction
- Extract the most relevant and specific information
- Clean up extracted text (remove extra whitespace, formatting)
- For prices, include currency symbols
- For ratings, include the scale if apparent (e.g., "4.5/5")

Example response:
{
  "data": {
    "title": "Product Name Here",
    "price": "$29.99",
    "rating": "4.5/5"
  },
  "confidence": {
    "title": 0.95,
    "price": 0.90,
    "rating": 0.85
  }
}

Only return the JSON object, no other text.
`;

    try {
        const response = await openai.chat.completions.create({
            model: "gpt-4",
            messages: [{ role: "user", content: prompt }],
            temperature: 0.1,
            max_tokens: 1000
        });

        const content = response.choices[0].message.content.trim();
        const result = JSON.parse(content);
        
        // Validate the response structure
        if (!result.data || !result.confidence) {
            throw new Error('Invalid extraction result structure');
        }
        
        // Ensure all fields have confidence scores
        fields.forEach(field => {
            if (!(field in result.confidence)) {
                result.confidence[field] = 0.0;
            }
            if (!(field in result.data)) {
                result.data[field] = null;
            }
        });
        
        return result;
        
    } catch (error) {
        logger.error('Data extraction failed', { error: error.message });
        
        // Fallback: return empty results with low confidence
        const fallbackData = {};
        const fallbackConfidence = {};
        
        fields.forEach(field => {
            fallbackData[field] = null;
            fallbackConfidence[field] = 0.0;
        });
        
        return {
            data: fallbackData,
            confidence: fallbackConfidence
        };
    }
}

/**
 * Clean HTML content for processing
 */
function cleanHtml(html) {
    try {
        const $ = cheerio.load(html);
        
        // Remove script and style tags
        $('script, style, noscript').remove();
        
        // Remove comments
        $('*').contents().filter(function() {
            return this.type === 'comment';
        }).remove();
        
        // Get text content with some structure preserved
        const cleanedHtml = $.html();
        
        // Limit size to prevent token overflow
        return cleanedHtml.length > 15000 ? cleanedHtml.substring(0, 15000) : cleanedHtml;
        
    } catch (error) {
        logger.warn('HTML cleaning failed, using original', { error: error.message });
        return html.length > 15000 ? html.substring(0, 15000) : html;
    }
}

/**
 * Fallback method to extract field names from instruction text
 */
function extractFieldsFromText(instruction) {
    const commonFields = {
        'title': ['title', 'name', 'heading'],
        'price': ['price', 'cost', 'amount'],
        'rating': ['rating', 'score', 'stars'],
        'description': ['description', 'details', 'summary'],
        'email': ['email', 'contact'],
        'phone': ['phone', 'telephone', 'number'],
        'address': ['address', 'location'],
        'date': ['date', 'time'],
        'author': ['author', 'writer', 'by'],
        'category': ['category', 'type', 'genre']
    };
    
    const lowerInstruction = instruction.toLowerCase();
    const extractedFields = [];
    
    Object.entries(commonFields).forEach(([field, keywords]) => {
        if (keywords.some(keyword => lowerInstruction.includes(keyword))) {
            extractedFields.push(field);
        }
    });
    
    return extractedFields.length > 0 ? extractedFields : ['title', 'content'];
}

module.exports = {
    extractData
};
