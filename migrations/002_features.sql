-- 002_features.sql: favorites, listing expiry, category metadata, seller reputation

-- ─── Favorites ────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS favorites (
    user_flt    TEXT        NOT NULL,
    listing_id  UUID        NOT NULL REFERENCES listings(id) ON DELETE CASCADE,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY (user_flt, listing_id)
);

CREATE INDEX IF NOT EXISTS idx_favorites_user ON favorites(user_flt);

-- ─── Listing expiry ───────────────────────────────────────────────────────────
ALTER TABLE listings ADD COLUMN IF NOT EXISTS expires_at TIMESTAMPTZ;
CREATE INDEX IF NOT EXISTS idx_listings_expires
    ON listings(expires_at)
    WHERE expires_at IS NOT NULL AND status = 'active';

-- ─── Category-specific metadata ───────────────────────────────────────────────
ALTER TABLE listings ADD COLUMN IF NOT EXISTS metadata JSONB NOT NULL DEFAULT '{}';

-- ─── Seller reputation materialized view ──────────────────────────────────────
CREATE MATERIALIZED VIEW IF NOT EXISTS seller_reputation AS
SELECT
    l.seller_flt,
    MAX(l.seller_name)                       AS seller_name,
    COUNT(DISTINCT r.id)::INT                AS review_count,
    ROUND(AVG(r.rating)::NUMERIC, 1)        AS avg_rating
FROM listings l
JOIN reviews r ON r.listing_id = l.id
GROUP BY l.seller_flt;

CREATE UNIQUE INDEX IF NOT EXISTS idx_seller_reputation_flt
    ON seller_reputation(seller_flt);
