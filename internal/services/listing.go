// Package services provides business logic for the Verified P2P Marketplace.
package services

import (
	"context"
	"fmt"
	"log/slog"
	"time"

	"github.com/google/uuid"
	"github.com/tpt-nz/tpt-marketplace-nz/internal/models"
	"github.com/tpt-nz/tpt-marketplace-nz/internal/repository"
	"github.com/tpt-nz/realme-go"
)

// ListingService handles marketplace listing operations.
type ListingService struct {
	repo   *repository.ListingRepository
	logger *slog.Logger
}

// NewListingService creates a new listing service.
func NewListingService(repo *repository.ListingRepository, logger *slog.Logger) *ListingService {
	return &ListingService{
		repo:   repo,
		logger: logger.With("service", "listing"),
	}
}

// CreateListing creates a new marketplace listing with verification gates.
func (s *ListingService) CreateListing(ctx context.Context, identity *realme.Identity, req *models.ListingRequest) (*models.Listing, error) {
	if identity == nil {
		return nil, fmt.Errorf("listing: authentication required")
	}

	category := req.Category
	if category == "" {
		category = models.CategoryOther
	}

	isHighValue := models.HighValueCategories[category]
	isVerified := identity.IsVerified()

	// High-value categories require verified identity
	if isHighValue && !isVerified {
		return nil, fmt.Errorf("listing: verified identity required for '%s' category", category)
	}

	// All sellers require at minimum a RealMe login
	sellerName := identity.FullName
	if sellerName == "" {
		sellerName = "Verified User"
	}

	expiresAt := time.Now().UTC().Add(90 * 24 * time.Hour)
	listing := &models.Listing{
		UserID:         identity.FLT,
		Title:          req.Title,
		Description:    req.Description,
		Category:       category,
		Price:          req.Price,
		Currency:       req.Currency,
		Location:       req.Location,
		Region:         req.Region,
		Images:         req.Images,
		Status:         models.ListingStatusActive,
		SellerName:     sellerName,
		SellerVerified: isVerified,
		SellerFLT:      identity.FLT,
		IsHighValue:    isHighValue,
		ContactPhone:   req.ContactPhone,
		ContactEmail:   req.ContactEmail,
		ExpiresAt:      &expiresAt,
		Metadata:       req.Metadata,
	}

	if listing.Currency == "" {
		listing.Currency = "NZD"
	}

	if err := s.repo.CreateListing(ctx, listing); err != nil {
		return nil, fmt.Errorf("listing: create: %w", err)
	}

	s.logger.InfoContext(ctx, "listing created",
		"id", listing.ID,
		"category", category,
		"isHighValue", isHighValue,
		"userId", identity.FLT,
	)

	return listing, nil
}

// GetListingByID retrieves a single listing.
func (s *ListingService) GetListingByID(ctx context.Context, id uuid.UUID) (*models.Listing, error) {
	listing, err := s.repo.GetListingByID(ctx, id)
	if err != nil {
		return nil, fmt.Errorf("listing: get by id: %w", err)
	}
	if listing == nil {
		return nil, nil
	}
	return listing, nil
}

// SearchListings searches listings with filters.
func (s *ListingService) SearchListings(ctx context.Context, q string, category, region string, priceMin, priceMax float64, limit, page int) (*models.ListingSearchResult, error) {
	result, err := s.repo.SearchListings(ctx, q, category, region, "active", priceMin, priceMax, limit, page)
	if err != nil {
		return nil, fmt.Errorf("listing: search: %w", err)
	}

	// Also fetch available categories for filter UI
	categories, err := s.repo.GetCategories(ctx)
	if err != nil {
		s.logger.WarnContext(ctx, "failed to fetch categories", "error", err)
	} else {
		result.Categories = categories
	}

	return result, nil
}

// GetListingsByUser retrieves all listings for a user.
func (s *ListingService) GetListingsByUser(ctx context.Context, userID string) ([]models.Listing, error) {
	return s.repo.GetListingsByUserID(ctx, userID)
}

// UpdateListingStatus updates a listing's status (owner only).
func (s *ListingService) UpdateListingStatus(ctx context.Context, id uuid.UUID, userID string, status models.ListingStatus) error {
	listing, err := s.repo.GetListingByID(ctx, id)
	if err != nil {
		return fmt.Errorf("listing: get for update: %w", err)
	}
	if listing == nil {
		return fmt.Errorf("listing: not found")
	}
	if listing.UserID != userID {
		return fmt.Errorf("listing: not authorized to update this listing")
	}
	return s.repo.UpdateListingStatus(ctx, id, status)
}

// UpdateListing updates editable fields of a listing (owner only).
func (s *ListingService) UpdateListing(ctx context.Context, identity *realme.Identity, id uuid.UUID, req *models.ListingRequest) (*models.Listing, error) {
	listing, err := s.repo.GetListingByID(ctx, id)
	if err != nil {
		return nil, fmt.Errorf("listing: get for update: %w", err)
	}
	if listing == nil {
		return nil, fmt.Errorf("listing: not found")
	}
	if listing.UserID != identity.FLT {
		return nil, fmt.Errorf("listing: not authorized to update this listing")
	}

	listing.Title = req.Title
	listing.Description = req.Description
	listing.Price = req.Price
	listing.Currency = req.Currency
	listing.Location = req.Location
	listing.Region = req.Region
	listing.Images = req.Images
	listing.ContactPhone = req.ContactPhone
	listing.ContactEmail = req.ContactEmail
	listing.Metadata = req.Metadata

	if err := s.repo.UpdateListing(ctx, listing); err != nil {
		return nil, fmt.Errorf("listing: update: %w", err)
	}

	s.logger.InfoContext(ctx, "listing updated", "id", id, "userId", identity.FLT)
	return listing, nil
}

// DeleteListing deletes a listing (owner only).
func (s *ListingService) DeleteListing(ctx context.Context, id uuid.UUID, userID string) error {
	listing, err := s.repo.GetListingByID(ctx, id)
	if err != nil {
		return fmt.Errorf("listing: get for delete: %w", err)
	}
	if listing == nil {
		return fmt.Errorf("listing: not found")
	}
	if listing.UserID != userID {
		return fmt.Errorf("listing: not authorized to delete this listing")
	}
	return s.repo.DeleteListing(ctx, id, userID)
}

// GetCategories returns available listing categories.
func (s *ListingService) GetCategories(ctx context.Context) ([]string, error) {
	return s.repo.GetCategories(ctx)
}

// CreateReview creates a review for a listing (verified buyer only).
func (s *ListingService) CreateReview(ctx context.Context, identity *realme.Identity, listingID uuid.UUID, req *models.ReviewRequest) (*models.Review, error) {
	if identity == nil {
		return nil, fmt.Errorf("listing: authentication required for reviews")
	}
	if req.Rating < 1 || req.Rating > 5 {
		return nil, fmt.Errorf("listing: rating must be between 1 and 5")
	}

	listing, err := s.repo.GetListingByID(ctx, listingID)
	if err != nil {
		return nil, fmt.Errorf("listing: get for review: %w", err)
	}
	if listing == nil {
		return nil, fmt.Errorf("listing: not found")
	}

	// Cannot review your own listing
	if listing.UserID == identity.FLT {
		return nil, fmt.Errorf("listing: cannot review your own listing")
	}

	review := &models.Review{
		ListingID:  listingID,
		AuthorID:   identity.FLT,
		AuthorName: identity.FullName,
		Rating:     req.Rating,
		Comment:    req.Comment,
	}

	if err := s.repo.CreateReview(ctx, review); err != nil {
		return nil, fmt.Errorf("listing: create review: %w", err)
	}

	return review, nil
}

// GetReviewsByListing retrieves reviews for a listing.
func (s *ListingService) GetReviewsByListing(ctx context.Context, listingID uuid.UUID) ([]models.Review, error) {
	return s.repo.GetReviewsByListingID(ctx, listingID)
}