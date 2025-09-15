# Grepsr Assessment: Natural Language Data Extraction

A complete Chrome Extension (Manifest v3) and Backend service that allows users to extract data from web pages using natural language instructions. Built with Node.js, PostgreSQL, OpenAI GPT, and includes a web UI for browsing extraction history.

## Project Structure

```
grepsr-assessment/
├── extension/          # Chrome Extension (MV3)
│   ├── manifest.json   # Extension manifest
│   ├── popup.html      # Extension popup UI
│   ├── popup.js        # Popup functionality
│   ├── popup.css       # Popup styling
│   ├── content.js      # Content script for HTML capture
│   ├── background.js   # Service worker
│   └── icons/          # Extension icons
├── server/             # Backend API service
│   ├── server.js       # Main server file
│   ├── routes/         # API route handlers
│   ├── services/       # Business logic (extraction, database)
│   ├── middleware/     # Validation, error handling
│   ├── utils/          # Logging utilities
│   ├── tests/          # Test suite
│   └── Dockerfile      # Container configuration
├── web/                # Web UI for browsing records
│   ├── index.html      # Main web interface
│   ├── app.js          # Frontend JavaScript
│   ├── styles.css      # UI styling
│   └── Dockerfile      # Web container
├── database/           # Database initialization
│   └── init.sql        # Schema and sample data
├── docker-compose.yml  # Full stack deployment
└── README.md           # This file
```

## Features

### ✅ Core Features (Completed)
- **Chrome Extension**: Modern MV3 extension with chat-style popup UI
- **Backend API**: RESTful `/ingest` endpoint with comprehensive validation
- **AI Integration**: OpenAI GPT-4 for instruction parsing and data extraction
- **Database Storage**: PostgreSQL with JSONB support for flexible data storage
- **Security**: Input validation, malicious content detection, rate limiting
- **Error Handling**: Comprehensive error responses and logging
- **Observability**: Request logging with unique IDs and structured logs

### ✅ Bonus Features (Completed)
- **Web UI**: Beautiful interface for browsing/searching saved records
- **Docker Compose**: Complete containerized setup
- **Testing Suite**: Jest-based unit and integration tests
- **Rate Limiting**: Configurable request limits
- **Confidence Scoring**: AI-powered confidence metrics for extractions

## Technology Stack

- **Frontend**: Chrome Extension (MV3), Vanilla JavaScript, Modern CSS
- **Backend**: Node.js, Express.js, OpenAI API
- **Database**: PostgreSQL with JSONB support
- **AI/LLM**: OpenAI GPT-4 for instruction parsing and GPT-3.5 for field identification
- **Containerization**: Docker & Docker Compose
- **Testing**: Jest, Supertest
- **Security**: Helmet, CORS, Input validation, Rate limiting

## Quick Start

### Prerequisites
- Node.js 18+
- Chrome browser
- PostgreSQL (or use Docker)
- OpenAI API key

### Option 1: Docker Compose (Recommended)
```bash
# Clone the repository
git clone <repo-url>
cd grepsr-assessment

# Set up environment variables
cp server/.env.example .env
# Edit .env with your OpenAI API key

# Start all services
docker-compose up -d

# Services will be available at:
# - API: http://localhost:3000
# - Web UI: http://localhost:8080
# - PostgreSQL: localhost:5432
```

### Option 2: Manual Setup
```bash
# Install server dependencies
cd server
npm install

# Set up environment variables
cp .env.example .env
# Edit .env with your configuration

# Initialize database (if using local PostgreSQL)
psql -U postgres -f ../database/init.sql

# Start the server
npm start

# In another terminal, serve the web UI
cd ../web
python -m http.server 8080  # or use any static server
```

### Loading the Chrome Extension
1. Open Chrome and navigate to `chrome://extensions/`
2. Enable "Developer mode" (toggle in top right)
3. Click "Load unpacked" and select the `extension/` folder
4. The extension icon should appear in your toolbar

## API Documentation

### POST /ingest
Processes natural language instructions to extract data from HTML.

**Request:**
```json
{
  "url": "https://example.com",
  "html": "<html>...</html>",
  "instruction": "Give me the title, rating, and price from this website"
}
```

**Response:**
```json
{
  "url": "https://example.com",
  "instruction": "Give me the title, rating, and price from this website",
  "parsed_fields": ["title", "rating", "price"],
  "extracted": {
    "title": "Product Name",
    "rating": "4.5 stars",
    "price": "$29.99"
  },
  "confidence": {
    "title": 0.95,
    "rating": 0.87,
    "price": 0.92
  },
  "record_id": "uuid-here"
}
```

## Database Schema

```sql
CREATE TABLE extractions (
  id UUID PRIMARY KEY,
  url TEXT NOT NULL,
  instruction TEXT NOT NULL,
  parsed_fields JSONB NOT NULL,
  extracted JSONB NOT NULL,
  confidence JSONB NOT NULL,
  html_content TEXT,
  created_at TIMESTAMP DEFAULT NOW()
);
```

## Development Notes

### Design Decisions
- **Database Choice**: PostgreSQL for JSONB support and scalability
- **LLM Integration**: OpenAI GPT-4 for instruction parsing and extraction
- **Architecture**: RESTful API with clear separation of concerns
- **Security**: Environment variables for secrets, input validation, size limits

### Trade-offs
- **Performance vs Accuracy**: Chose accuracy with reasonable response times
- **Local vs Cloud LLM**: Cloud for better results, with fallback options
- **Database Complexity**: JSONB for flexibility vs normalized tables for performance

## Testing

```bash
# Run unit tests
npm test

# Run integration tests
npm run test:integration

# Run end-to-end tests
npm run test:e2e
```

## Deployment

### Local Development
```bash
docker-compose up -d
```

### Production Considerations
- Environment variable configuration
- Database migrations
- Rate limiting implementation
- Monitoring and logging setup

## Documentation

Comprehensive documentation is available in the `docs/` directory:

- **[Developer Guide](docs/DEVELOPER_GUIDE.md)** - Complete setup, architecture, and customization guide
- **[API Reference](docs/API_REFERENCE.md)** - Detailed API documentation with examples
- **[Use Cases](docs/USE_CASES.md)** - Real-world examples and implementation patterns
- **[Troubleshooting](docs/TROUBLESHOOTING.md)** - Common issues and solutions
- **[Deployment Guide](docs/DEPLOYMENT_GUIDE.md)** - Production deployment instructions

## Quick Reference

### Environment Variables
```bash
# Required
OPENAI_API_KEY=your_openai_api_key
DATABASE_URL=postgresql://user:pass@localhost:5432/grepsr_db

# Optional
PORT=3000
NODE_ENV=development
RATE_LIMIT_MAX_REQUESTS=100
MAX_HTML_SIZE_MB=10
```

### Database Switching
```javascript
// PostgreSQL (default)
DATABASE_URL=postgresql://user:pass@host:5432/db

// SQLite (development)
DATABASE_URL=sqlite:./database.sqlite

// MongoDB (with code changes)
DATABASE_URL=mongodb://localhost:27017/grepsr_db
```

### Adding New API Endpoints
```javascript
// 1. Create route handler
// server/routes/newFeature.js
const express = require('express');
const router = express.Router();

router.get('/', async (req, res) => {
  // Implementation
});

module.exports = router;

// 2. Register in server.js
app.use('/new-feature', require('./routes/newFeature'));
```

### Chrome Extension Customization
```javascript
// Add new UI elements to popup.html
// Modify popup.js for new functionality
// Update manifest.json for new permissions
```

## Workflow Overview

1. **User Input**: Chrome extension captures HTML and instruction
2. **API Processing**: Backend validates and processes request
3. **AI Extraction**: OpenAI GPT analyzes HTML and extracts data
4. **Data Storage**: Results saved to PostgreSQL with confidence scores
5. **Web Interface**: Browse and search extraction history

## Performance Considerations

- **HTML Size**: Limited to 50MB per request
- **Rate Limiting**: 100 requests per 15 minutes per IP
- **Caching**: Responses cached for 5 minutes
- **Database**: Optimized indexes for search performance
- **AI Processing**: Timeout after 30 seconds with fallback

## Security Features

- Input validation and sanitization
- Malicious content detection
- CORS protection
- Rate limiting
- SQL injection prevention
- XSS protection
- Secure headers (Helmet.js)

## Monitoring and Observability

- Structured logging with request IDs
- Prometheus metrics collection
- Health check endpoints
- Database connection monitoring
- Memory usage tracking
- Error tracking and alerting

## License

This project is for assessment purposes only.
