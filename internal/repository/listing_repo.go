// Package repository provides database access for marketplace listings, messages, and reviews.
package repository

import (
	"context"
	"encoding/json"
	"fmt"
	"time"

	"github.com/google/uuid"
	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"
	"github.com/tpt-nz/tpt-marketplace-nz/internal/models"
)

// ListingRepository handles all database operations for listings, messages, and reviews.
type ListingRepository struct {
	pool *pgxpool.Pool
}

// NewListingRepository creates a new repository backed by the given connection pool.
func NewListingRepository(pool *pgxpool.Pool) *ListingRepository {
	return &ListingRepository{pool: pool}
}

// --- Listings ---

// CreateListing inserts a new marketplace listing.
func (r *ListingRepository) CreateListing(ctx context.Context, l *models.Listing) error {
	l.ID = uuid.New()
	l.CreatedAt = time.Now().UTC()
	l.UpdatedAt = l.CreatedAt
	if l.Status == "" {
		l.Status = models.ListingStatusActive
	}
	if l.Currency == "" {
		l.Currency = "NZD"
	}

	imagesJSON, err := json.Marshal(l.Images)
	if err != nil {
		return fmt.Errorf("listing_repo: marshal images: %w", err)
	}

	metadataJSON, err := json.Marshal(l.Metadata)
	if err != nil {
		return fmt.Errorf("listing_repo: marshal metadata: %w", err)
	}

	query := `
		INSERT INTO listings (
			id, user_id, title, description, category, price, currency,
			location, region, images, status, seller_name, seller_verified,
			seller_flt, is_high_value, contact_phone, contact_email,
			expires_at, metadata, created_at, updated_at
		) VALUES (
			$1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13,
			$14, $15, $16, $17, $18, $19, $20, $21
		)`

	_, err = r.pool.Exec(ctx, query,
		l.ID, l.UserID, l.Title, l.Description, l.Category, l.Price, l.Currency,
		l.Location, l.Region, string(imagesJSON), l.Status, l.SellerName, l.SellerVerified,
		l.SellerFLT, l.IsHighValue, l.ContactPhone, l.ContactEmail,
		l.ExpiresAt, string(metadataJSON), l.CreatedAt, l.UpdatedAt,
	)
	if err != nil {
		return fmt.Errorf("listing_repo: create: %w", err)
	}
	return nil
}

// GetListingByID retrieves a listing by UUID.
func (r *ListingRepository) GetListingByID(ctx context.Context, id uuid.UUID) (*models.Listing, error) {
	query := `
		SELECT id, user_id, title, description, category, price, currency,
			location, region, images, status, seller_name, seller_verified,
			seller_flt, is_high_value, contact_phone, contact_email,
			expires_at, metadata, created_at, updated_at
		FROM listings WHERE id = $1`

	l := &models.Listing{}
	var imagesJSON, metadataJSON string
	err := r.pool.QueryRow(ctx, query, id).Scan(
		&l.ID, &l.UserID, &l.Title, &l.Description, &l.Category, &l.Price, &l.Currency,
		&l.Location, &l.Region, &imagesJSON, &l.Status, &l.SellerName, &l.SellerVerified,
		&l.SellerFLT, &l.IsHighValue, &l.ContactPhone, &l.ContactEmail,
		&l.ExpiresAt, &metadataJSON, &l.CreatedAt, &l.UpdatedAt,
	)
	if err != nil {
		if err == pgx.ErrNoRows {
			return nil, nil
		}
		return nil, fmt.Errorf("listing_repo: get by id %s: %w", id, err)
	}
	if imagesJSON != "" {
		_ = json.Unmarshal([]byte(imagesJSON), &l.Images)
	}
	if metadataJSON != "" && metadataJSON != "{}" {
		_ = json.Unmarshal([]byte(metadataJSON), &l.Metadata)
	}
	return l, nil
}

// SearchListings searches listings by keyword with filters.
func (r *ListingRepository) SearchListings(ctx context.Context, q string, category string, region string, status string, priceMin, priceMax float64, limit, page int) (*models.ListingSearchResult, error) {
	if limit <= 0 || limit > 100 {
		limit = 20
	}
	offset := (page - 1) * limit
	if offset < 0 {
		offset = 0
		page = 1
	}

	whereClause := "WHERE 1=1"
	args := []interface{}{}
	argIdx := 1

	if q != "" {
		whereClause += fmt.Sprintf(" AND (title ILIKE $%d OR description ILIKE $%d)", argIdx, argIdx)
		args = append(args, "%"+q+"%")
		argIdx++
	}
	if category != "" {
		whereClause += fmt.Sprintf(" AND category = $%d", argIdx)
		args = append(args, category)
		argIdx++
	}
	if region != "" {
		whereClause += fmt.Sprintf(" AND region = $%d", argIdx)
		args = append(args, region)
		argIdx++
	}
	if status != "" {
		whereClause += fmt.Sprintf(" AND status = $%d", argIdx)
		args = append(args, status)
		argIdx++
	} else {
		whereClause += " AND status = 'active'"
	}
	if priceMin > 0 {
		whereClause += fmt.Sprintf(" AND price >= $%d", argIdx)
		args = append(args, priceMin)
		argIdx++
	}
	if priceMax > 0 {
		whereClause += fmt.Sprintf(" AND price <= $%d", argIdx)
		args = append(args, priceMax)
		argIdx++
	}

	countQuery := fmt.Sprintf(`SELECT COUNT(*) FROM listings %s`, whereClause)
	var total int
	if err := r.pool.QueryRow(ctx, countQuery, args...).Scan(&total); err != nil {
		return nil, fmt.Errorf("listing_repo: search count: %w", err)
	}

	query := fmt.Sprintf(`
		SELECT id, user_id, title, description, category, price, currency,
			location, region, images, status, seller_name, seller_verified,
			seller_flt, is_high_value, contact_phone, contact_email,
			expires_at, metadata, created_at, updated_at
		FROM listings %s
		ORDER BY created_at DESC
		LIMIT $%d OFFSET $%d`, whereClause, argIdx, argIdx+1)

	args = append(args, limit, offset)

	rows, err := r.pool.Query(ctx, query, args...)
	if err != nil {
		return nil, fmt.Errorf("listing_repo: search: %w", err)
	}
	defer rows.Close()

	listings, err := scanListings(rows)
	if err != nil {
		return nil, err
	}

	return &models.ListingSearchResult{
		Items: listings,
		Total: total,
		Limit: limit,
		Page:  page,
	}, nil
}

// GetListingsByUserID retrieves all listings by a specific user.
func (r *ListingRepository) GetListingsByUserID(ctx context.Context, userID string) ([]models.Listing, error) {
	query := `
		SELECT id, user_id, title, description, category, price, currency,
			location, region, images, status, seller_name, seller_verified,
			seller_flt, is_high_value, contact_phone, contact_email,
			expires_at, metadata, created_at, updated_at
		FROM listings WHERE user_id = $1 ORDER BY created_at DESC`

	rows, err := r.pool.Query(ctx, query, userID)
	if err != nil {
		return nil, fmt.Errorf("listing_repo: get by user: %w", err)
	}
	defer rows.Close()

	return scanListings(rows)
}

// UpdateListingStatus updates a listing's status.
func (r *ListingRepository) UpdateListingStatus(ctx context.Context, id uuid.UUID, status models.ListingStatus) error {
	query := `UPDATE listings SET status = $1, updated_at = $2 WHERE id = $3`
	_, err := r.pool.Exec(ctx, query, status, time.Now().UTC(), id)
	if err != nil {
		return fmt.Errorf("listing_repo: update status: %w", err)
	}
	return nil
}

// UpdateListing updates editable fields of a listing (owner-scoped via user_id).
func (r *ListingRepository) UpdateListing(ctx context.Context, l *models.Listing) error {
	l.UpdatedAt = time.Now().UTC()

	imagesJSON, err := json.Marshal(l.Images)
	if err != nil {
		return fmt.Errorf("listing_repo: marshal images: %w", err)
	}

	metadataJSON, err := json.Marshal(l.Metadata)
	if err != nil {
		return fmt.Errorf("listing_repo: marshal metadata: %w", err)
	}

	query := `
		UPDATE listings SET
			title = $1, description = $2, price = $3, currency = $4,
			location = $5, region = $6, images = $7,
			contact_phone = $8, contact_email = $9,
			metadata = $10, updated_at = $11
		WHERE id = $12 AND user_id = $13`

	tag, err := r.pool.Exec(ctx, query,
		l.Title, l.Description, l.Price, l.Currency,
		l.Location, l.Region, string(imagesJSON),
		l.ContactPhone, l.ContactEmail,
		string(metadataJSON), l.UpdatedAt,
		l.ID, l.UserID,
	)
	if err != nil {
		return fmt.Errorf("listing_repo: update: %w", err)
	}
	if tag.RowsAffected() == 0 {
		return fmt.Errorf("listing_repo: listing not found or not owned by user")
	}
	return nil
}

// DeleteListing deletes a listing by ID (only allowed by owner).
func (r *ListingRepository) DeleteListing(ctx context.Context, id uuid.UUID, userID string) error {
	query := `DELETE FROM listings WHERE id = $1 AND user_id = $2`
	_, err := r.pool.Exec(ctx, query, id, userID)
	if err != nil {
		return fmt.Errorf("listing_repo: delete: %w", err)
	}
	return nil
}

// --- Messages ---

// CreateMessage inserts a new private message.
func (r *ListingRepository) CreateMessage(ctx context.Context, m *models.Message) error {
	m.ID = uuid.New()
	m.IsRead = false
	m.CreatedAt = time.Now().UTC()

	query := `
		INSERT INTO messages (
			id, listing_id, sender_id, receiver_id, sender_name,
			subject, body, is_read, read_at, created_at
		) VALUES (
			$1, $2, $3, $4, $5, $6, $7, $8, $9, $10
		)`

	_, err := r.pool.Exec(ctx, query,
		m.ID, m.ListingID, m.SenderID, m.ReceiverID, m.SenderName,
		m.Subject, m.Body, m.IsRead, m.ReadAt, m.CreatedAt,
	)
	if err != nil {
		return fmt.Errorf("listing_repo: create message: %w", err)
	}
	return nil
}

// GetInboxByUserID retrieves all messages for a user's inbox (grouped by conversation).
func (r *ListingRepository) GetInboxByUserID(ctx context.Context, userID string) (*models.InboxResult, error) {
	query := `
		SELECT m.listing_id, l.title,
			CASE WHEN m.sender_id = $1 THEN m.receiver_id ELSE m.sender_id END as other_user_id,
			CASE WHEN m.sender_id = $1 THEN m.receiver_id ELSE m.sender_id END as other_name,
			m.body as last_message, m.created_at as last_time,
			(SELECT COUNT(*) FROM messages m2 WHERE m2.listing_id = m.listing_id
				AND m2.receiver_id = $1 AND m2.is_read = false) as unread_count
		FROM messages m
		JOIN listings l ON l.id = m.listing_id
		WHERE m.sender_id = $1 OR m.receiver_id = $1
		ORDER BY m.created_at DESC
		LIMIT 100`

	rows, err := r.pool.Query(ctx, query, userID)
	if err != nil {
		return nil, fmt.Errorf("listing_repo: get inbox: %w", err)
	}
	defer rows.Close()

	var items []models.MessageSummary
	seen := make(map[string]bool)
	for rows.Next() {
		var ms models.MessageSummary
		if err := rows.Scan(
			&ms.ListingID, &ms.ListingTitle,
			&ms.OtherUserID, &ms.OtherName,
			&ms.LastMessage, &ms.LastTime, &ms.UnreadCount,
		); err != nil {
			return nil, fmt.Errorf("listing_repo: scan inbox: %w", err)
		}
		key := ms.ListingID.String() + "|" + ms.OtherUserID
		if seen[key] {
			continue
		}
		seen[key] = true
		items = append(items, ms)
	}
	if err := rows.Err(); err != nil {
		return nil, fmt.Errorf("listing_repo: inbox rows: %w", err)
	}

	return &models.InboxResult{
		Items: items,
		Total: len(items),
	}, nil
}

// GetMessagesBetweenUsers retrieves message thread between two users for a listing.
func (r *ListingRepository) GetMessagesBetweenUsers(ctx context.Context, listingID uuid.UUID, user1, user2 string) ([]models.Message, error) {
	query := `
		SELECT id, listing_id, sender_id, receiver_id, sender_name,
			subject, body, is_read, read_at, created_at
		FROM messages
		WHERE listing_id = $1 AND (
			(sender_id = $2 AND receiver_id = $3) OR
			(sender_id = $3 AND receiver_id = $2)
		)
		ORDER BY created_at ASC`

	rows, err := r.pool.Query(ctx, query, listingID, user1, user2)
	if err != nil {
		return nil, fmt.Errorf("listing_repo: get messages: %w", err)
	}
	defer rows.Close()

	var messages []models.Message
	for rows.Next() {
		var m models.Message
		if err := rows.Scan(
			&m.ID, &m.ListingID, &m.SenderID, &m.ReceiverID, &m.SenderName,
			&m.Subject, &m.Body, &m.IsRead, &m.ReadAt, &m.CreatedAt,
		); err != nil {
			return nil, fmt.Errorf("listing_repo: scan message: %w", err)
		}
		messages = append(messages, m)
	}
	return messages, rows.Err()
}

// MarkMessageRead marks a message as read.
func (r *ListingRepository) MarkMessageRead(ctx context.Context, id uuid.UUID) error {
	now := time.Now().UTC()
	query := `UPDATE messages SET is_read = true, read_at = $1 WHERE id = $2`
	_, err := r.pool.Exec(ctx, query, now, id)
	if err != nil {
		return fmt.Errorf("listing_repo: mark read: %w", err)
	}
	return nil
}

// --- Reviews ---

// CreateReview inserts a new review.
func (r *ListingRepository) CreateReview(ctx context.Context, rev *models.Review) error {
	rev.ID = uuid.New()
	rev.CreatedAt = time.Now().UTC()

	query := `
		INSERT INTO reviews (id, listing_id, author_id, author_name, rating, comment, created_at)
		VALUES ($1, $2, $3, $4, $5, $6, $7)`

	_, err := r.pool.Exec(ctx, query,
		rev.ID, rev.ListingID, rev.AuthorID, rev.AuthorName, rev.Rating, rev.Comment, rev.CreatedAt,
	)
	if err != nil {
		return fmt.Errorf("listing_repo: create review: %w", err)
	}
	return nil
}

// GetReviewsByListingID retrieves all reviews for a listing.
func (r *ListingRepository) GetReviewsByListingID(ctx context.Context, listingID uuid.UUID) ([]models.Review, error) {
	query := `
		SELECT id, listing_id, author_id, author_name, rating, comment, created_at
		FROM reviews WHERE listing_id = $1 ORDER BY created_at DESC`

	rows, err := r.pool.Query(ctx, query, listingID)
	if err != nil {
		return nil, fmt.Errorf("listing_repo: get reviews: %w", err)
	}
	defer rows.Close()

	var reviews []models.Review
	for rows.Next() {
		var rev models.Review
		if err := rows.Scan(
			&rev.ID, &rev.ListingID, &rev.AuthorID, &rev.AuthorName, &rev.Rating, &rev.Comment, &rev.CreatedAt,
		); err != nil {
			return nil, fmt.Errorf("listing_repo: scan review: %w", err)
		}
		reviews = append(reviews, rev)
	}
	return reviews, rows.Err()
}

// GetAverageRatingByListingID returns the average rating for a listing.
func (r *ListingRepository) GetAverageRatingByListingID(ctx context.Context, listingID uuid.UUID) (float64, error) {
	query := `SELECT COALESCE(AVG(rating), 0) FROM reviews WHERE listing_id = $1`
	var avg float64
	err := r.pool.QueryRow(ctx, query, listingID).Scan(&avg)
	if err != nil {
		return 0, fmt.Errorf("listing_repo: avg rating: %w", err)
	}
	return avg, nil
}

// --- Categories ---

// GetCategories returns all available categories from existing listings.
func (r *ListingRepository) GetCategories(ctx context.Context) ([]string, error) {
	query := `SELECT DISTINCT category FROM listings WHERE status = 'active' ORDER BY category`
	rows, err := r.pool.Query(ctx, query)
	if err != nil {
		return nil, fmt.Errorf("listing_repo: get categories: %w", err)
	}
	defer rows.Close()

	var categories []string
	for rows.Next() {
		var cat string
		if err := rows.Scan(&cat); err != nil {
			return nil, fmt.Errorf("listing_repo: scan category: %w", err)
		}
		categories = append(categories, cat)
	}
	return categories, rows.Err()
}

// --- Helpers ---

// scanListings scans rows from any listing SELECT that includes all standard columns
// (id … updated_at, with expires_at and metadata included).
func scanListings(rows pgx.Rows) ([]models.Listing, error) {
	var listings []models.Listing
	for rows.Next() {
		var l models.Listing
		var imagesJSON, metadataJSON string
		if err := rows.Scan(
			&l.ID, &l.UserID, &l.Title, &l.Description, &l.Category, &l.Price, &l.Currency,
			&l.Location, &l.Region, &imagesJSON, &l.Status, &l.SellerName, &l.SellerVerified,
			&l.SellerFLT, &l.IsHighValue, &l.ContactPhone, &l.ContactEmail,
			&l.ExpiresAt, &metadataJSON, &l.CreatedAt, &l.UpdatedAt,
		); err != nil {
			return nil, fmt.Errorf("listing_repo: scan listing: %w", err)
		}
		if imagesJSON != "" {
			_ = json.Unmarshal([]byte(imagesJSON), &l.Images)
		}
		if metadataJSON != "" && metadataJSON != "{}" {
			_ = json.Unmarshal([]byte(metadataJSON), &l.Metadata)
		}
		listings = append(listings, l)
	}
	return listings, rows.Err()
}
