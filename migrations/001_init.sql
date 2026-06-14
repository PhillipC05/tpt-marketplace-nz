SET search_path TO marketplace;

-- 001_init.sql
-- Initial schema for the Verified P2P Marketplace application.
-- Requires: UUID extension (pgcrypto for gen_random_uuid, but we use app-level UUIDs).

CREATE EXTENSION IF NOT EXISTS "pgcrypto";
CREATE EXTENSION IF NOT EXISTS "pg_trgm";

-- Listings: the core marketplace entity
CREATE TABLE IF NOT EXISTS listings (
    id              UUID PRIMARY KEY,
    user_id         TEXT NOT NULL,                  -- RealMe subject identifier (FLT)
    title           TEXT NOT NULL,
    description     TEXT NOT NULL DEFAULT '',
    category        TEXT NOT NULL DEFAULT 'other',   -- vehicles, property, electronics, services, agriculture, jobs, other
    price           NUMERIC(12,2) DEFAULT 0,
    currency        TEXT NOT NULL DEFAULT 'NZD',
    location        TEXT DEFAULT '',
    region          TEXT DEFAULT '',                 -- NZ region
    images          JSONB DEFAULT '[]'::jsonb,      -- Array of image URLs
    status          TEXT NOT NULL DEFAULT 'active',  -- draft, active, pending, sold, expired, cancelled
    seller_name     TEXT NOT NULL DEFAULT '',
    seller_verified BOOLEAN NOT NULL DEFAULT false,
    seller_flt      TEXT NOT NULL DEFAULT '',
    is_high_value   BOOLEAN NOT NULL DEFAULT false,  -- Requires verified identity
    contact_phone   TEXT DEFAULT '',
    contact_email   TEXT DEFAULT '',
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Full-text search index on listings
CREATE INDEX IF NOT EXISTS idx_listings_category ON listings(category);
CREATE INDEX IF NOT EXISTS idx_listings_status ON listings(status);
CREATE INDEX IF NOT EXISTS idx_listings_user_id ON listings(user_id);
CREATE INDEX IF NOT EXISTS idx_listings_region ON listings(region);
CREATE INDEX IF NOT EXISTS idx_listings_created_at ON listings(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_listings_title_trgm ON listings USING gin (title gin_trgm_ops);
CREATE INDEX IF NOT EXISTS idx_listings_description_trgm ON listings USING gin (description gin_trgm_ops);

-- Private messages between verified users about listings
CREATE TABLE IF NOT EXISTS messages (
    id          UUID PRIMARY KEY,
    listing_id  UUID NOT NULL REFERENCES listings(id) ON DELETE CASCADE,
    sender_id   TEXT NOT NULL,                      -- RealMe subject identifier
    receiver_id TEXT NOT NULL,                      -- RealMe subject identifier
    sender_name TEXT NOT NULL DEFAULT '',
    subject     TEXT DEFAULT '',
    body        TEXT NOT NULL,
    is_read     BOOLEAN NOT NULL DEFAULT false,
    read_at     TIMESTAMPTZ,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_messages_listing_id ON messages(listing_id);
CREATE INDEX IF NOT EXISTS idx_messages_sender_id ON messages(sender_id);
CREATE INDEX IF NOT EXISTS idx_messages_receiver_id ON messages(receiver_id);
CREATE INDEX IF NOT EXISTS idx_messages_created_at ON messages(created_at DESC);

-- Reviews and ratings left by verified buyers
CREATE TABLE IF NOT EXISTS reviews (
    id          UUID PRIMARY KEY,
    listing_id  UUID NOT NULL REFERENCES listings(id) ON DELETE CASCADE,
    author_id   TEXT NOT NULL,                      -- RealMe subject identifier
    author_name TEXT NOT NULL DEFAULT '',
    rating      INTEGER NOT NULL CHECK (rating >= 1 AND rating <= 5),
    comment     TEXT DEFAULT '',
    created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_reviews_listing_id ON reviews(listing_id);
CREATE INDEX IF NOT EXISTS idx_reviews_author_id ON reviews(author_id);

-- Constraints
ALTER TABLE listings ADD CONSTRAINT IF NOT EXISTS check_listing_price CHECK (price >= 0);
ALTER TABLE reviews ADD CONSTRAINT IF NOT EXISTS unique_author_listing UNIQUE (author_id, listing_id);
ALTER TABLE messages ADD CONSTRAINT IF NOT EXISTS check_message_no_self_send CHECK (sender_id <> receiver_id);

-- Composite indexes for common access patterns
CREATE INDEX IF NOT EXISTS idx_listings_seller_status ON listings(seller_flt, status);
CREATE INDEX IF NOT EXISTS idx_messages_unread ON messages(receiver_id, is_read) WHERE is_read = false;

-- Seed initial categories
INSERT INTO listings (id, user_id, title, description, category, price, currency, status, seller_name, seller_verified, created_at, updated_at)
VALUES
    (gen_random_uuid(), 'seed', '2020 Toyota Corolla GX', 'Well maintained, 65k km, warrant until Dec 2025', 'vehicles', 22500, 'NZD', 'active', 'Demo Seller', true, NOW(), NOW()),
    (gen_random_uuid(), 'seed', '3 Bedroom Home in Hamilton East', 'Modern townhouse, open plan living, double garage', 'property', 789000, 'NZD', 'active', 'Demo Seller', true, NOW(), NOW()),
    (gen_random_uuid(), 'seed', 'iPhone 15 Pro 256GB', 'Like new, comes with original box and accessories', 'electronics', 1499, 'NZD', 'active', 'Demo Seller', true, NOW(), NOW()),
    (gen_random_uuid(), 'seed', 'Lawn Mowing Service - Auckland CBD', 'Weekly/biweekly lawn maintenance, hedge trimming', 'services', 65, 'NZD', 'active', 'Demo Seller', false, NOW(), NOW())
ON CONFLICT DO NOTHING;