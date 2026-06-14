package repository

import (
	"context"
	"fmt"
	"time"

	"github.com/google/uuid"
	"github.com/tpt-nz/tpt-marketplace-nz/internal/models"
)

// ToggleFavorite adds or removes a favorite. Returns true if the listing is now favorited.
func (r *ListingRepository) ToggleFavorite(ctx context.Context, userFLT string, listingID uuid.UUID) (bool, error) {
	var exists bool
	err := r.pool.QueryRow(ctx,
		`SELECT EXISTS(SELECT 1 FROM favorites WHERE user_flt = $1 AND listing_id = $2)`,
		userFLT, listingID,
	).Scan(&exists)
	if err != nil {
		return false, fmt.Errorf("favorite_repo: check exists: %w", err)
	}

	if exists {
		_, err = r.pool.Exec(ctx,
			`DELETE FROM favorites WHERE user_flt = $1 AND listing_id = $2`,
			userFLT, listingID,
		)
		if err != nil {
			return false, fmt.Errorf("favorite_repo: remove: %w", err)
		}
		return false, nil
	}

	_, err = r.pool.Exec(ctx,
		`INSERT INTO favorites (user_flt, listing_id, created_at) VALUES ($1, $2, $3)`,
		userFLT, listingID, time.Now().UTC(),
	)
	if err != nil {
		return false, fmt.Errorf("favorite_repo: add: %w", err)
	}
	return true, nil
}

// IsFavorited returns whether a user has favorited a listing.
func (r *ListingRepository) IsFavorited(ctx context.Context, userFLT string, listingID uuid.UUID) (bool, error) {
	var exists bool
	err := r.pool.QueryRow(ctx,
		`SELECT EXISTS(SELECT 1 FROM favorites WHERE user_flt = $1 AND listing_id = $2)`,
		userFLT, listingID,
	).Scan(&exists)
	if err != nil {
		return false, fmt.Errorf("favorite_repo: is favorited: %w", err)
	}
	return exists, nil
}

// GetFavoritesByUser returns all favorited listings for a user, newest first.
func (r *ListingRepository) GetFavoritesByUser(ctx context.Context, userFLT string) ([]models.Listing, error) {
	query := `
		SELECT l.id, l.user_id, l.title, l.description, l.category, l.price, l.currency,
			l.location, l.region, l.images, l.status, l.seller_name, l.seller_verified,
			l.seller_flt, l.is_high_value, l.contact_phone, l.contact_email,
			l.expires_at, l.metadata, l.created_at, l.updated_at
		FROM listings l
		JOIN favorites f ON f.listing_id = l.id
		WHERE f.user_flt = $1
		ORDER BY f.created_at DESC`

	rows, err := r.pool.Query(ctx, query, userFLT)
	if err != nil {
		return nil, fmt.Errorf("favorite_repo: get by user: %w", err)
	}
	defer rows.Close()

	return scanListings(rows)
}

// GetSellerReputation fetches the materialized reputation row for a seller FLT.
func (r *ListingRepository) GetSellerReputation(ctx context.Context, sellerFLT string) (*models.SellerReputation, error) {
	var rep models.SellerReputation
	err := r.pool.QueryRow(ctx,
		`SELECT seller_flt, seller_name, review_count, avg_rating FROM seller_reputation WHERE seller_flt = $1`,
		sellerFLT,
	).Scan(&rep.SellerFLT, &rep.SellerName, &rep.ReviewCount, &rep.AvgRating)
	if err != nil {
		return nil, fmt.Errorf("favorite_repo: get seller reputation: %w", err)
	}
	return &rep, nil
}

// RefreshSellerReputation refreshes the materialized view (call after any review insert).
func (r *ListingRepository) RefreshSellerReputation(ctx context.Context) error {
	_, err := r.pool.Exec(ctx, `REFRESH MATERIALIZED VIEW CONCURRENTLY seller_reputation`)
	if err != nil {
		return fmt.Errorf("favorite_repo: refresh reputation view: %w", err)
	}
	return nil
}

// ExpireListings sets status = 'expired' for all active listings past their expires_at.
func (r *ListingRepository) ExpireListings(ctx context.Context) (int64, error) {
	tag, err := r.pool.Exec(ctx,
		`UPDATE listings SET status = 'expired', updated_at = NOW()
		 WHERE status = 'active' AND expires_at IS NOT NULL AND expires_at < NOW()`,
	)
	if err != nil {
		return 0, fmt.Errorf("favorite_repo: expire listings: %w", err)
	}
	return tag.RowsAffected(), nil
}
