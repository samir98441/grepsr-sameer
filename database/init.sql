-- Database initialization script for Grepsr Assessment
-- This script sets up the database schema and initial data

-- Create database (if running manually)
-- CREATE DATABASE grepsr_db;

-- Connect to the database
-- \c grepsr_db;

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Create extractions table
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

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_extractions_url ON extractions(url);
CREATE INDEX IF NOT EXISTS idx_extractions_created_at ON extractions(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_extractions_request_id ON extractions(request_id);
CREATE INDEX IF NOT EXISTS idx_extractions_instruction ON extractions USING gin(to_tsvector('english', instruction));
CREATE INDEX IF NOT EXISTS idx_extractions_parsed_fields ON extractions USING gin(parsed_fields);

-- Create trigger to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_extractions_updated_at 
    BEFORE UPDATE ON extractions 
    FOR EACH ROW 
    EXECUTE FUNCTION update_updated_at_column();

-- Insert sample data for testing (optional)
INSERT INTO extractions (
    url, 
    instruction, 
    parsed_fields, 
    extracted, 
    confidence,
    html_content
) VALUES (
    'https://example.com/product',
    'Get the title and price',
    '["title", "price"]'::jsonb,
    '{"title": "Sample Product", "price": "$29.99"}'::jsonb,
    '{"title": 0.95, "price": 0.90}'::jsonb,
    '<html><head><title>Sample Product</title></head><body><h1>Sample Product</h1><span class="price">$29.99</span></body></html>'
) ON CONFLICT DO NOTHING;

-- Create view for extraction statistics
CREATE OR REPLACE VIEW extraction_stats AS
SELECT 
    DATE(created_at) as extraction_date,
    COUNT(*) as total_extractions,
    COUNT(DISTINCT url) as unique_urls,
    AVG(jsonb_array_length(parsed_fields)) as avg_fields_per_extraction,
    AVG((
        SELECT AVG(value::numeric) 
        FROM jsonb_each_text(confidence)
    )) as avg_confidence
FROM extractions
GROUP BY DATE(created_at)
ORDER BY extraction_date DESC;

-- Grant permissions (adjust as needed for your setup)
-- GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA public TO grepsr_user;
-- GRANT ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA public TO grepsr_user;
