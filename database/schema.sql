-- PharmaLens AI - Database Schema Definition (PostgreSQL / Supabase compatible)

-- Enable UUID extension if not already present
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 1. Users Table
CREATE TABLE IF NOT EXISTS users (
    id VARCHAR(255) PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);

-- 2. Uploads Table
CREATE TABLE IF NOT EXISTS uploads (
    id VARCHAR(255) PRIMARY KEY,
    user_id VARCHAR(255) NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    filename VARCHAR(255) NOT NULL,
    uploaded_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_uploads_user_id ON uploads(user_id);
CREATE INDEX IF NOT EXISTS idx_uploads_uploaded_at ON uploads(uploaded_at);

-- 3. Sales Records Table
CREATE TABLE IF NOT EXISTS sales_records (
    id VARCHAR(255) PRIMARY KEY,
    upload_id VARCHAR(255) NOT NULL REFERENCES uploads(id) ON DELETE CASCADE,
    date DATE NOT NULL,
    product VARCHAR(255) NOT NULL,
    quantity INTEGER NOT NULL CHECK (quantity > 0),
    revenue DECIMAL(12, 2) NOT NULL,
    region VARCHAR(255) NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_sales_upload_id ON sales_records(upload_id);
CREATE INDEX IF NOT EXISTS idx_sales_date ON sales_records(date);
CREATE INDEX IF NOT EXISTS idx_sales_product ON sales_records(product);
CREATE INDEX IF NOT EXISTS idx_sales_region ON sales_records(region);

-- 4. AI Reports Table
CREATE TABLE IF NOT EXISTS ai_reports (
    id VARCHAR(255) PRIMARY KEY,
    upload_id VARCHAR(255) UNIQUE NOT NULL REFERENCES uploads(id) ON DELETE CASCADE,
    summary TEXT NOT NULL,
    generated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_reports_upload_id ON ai_reports(upload_id);
