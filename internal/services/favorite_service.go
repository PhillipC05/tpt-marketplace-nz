package services

import (
	"context"
	"fmt"
	"log/slog"

	"github.com/google/uuid"
	"github.com/tpt-nz/tpt-marketplace-nz/internal/models"
)

// FavoriteRepo is the subset of ListingRepository used by FavoriteService.
type FavoriteRepo interface {
	ToggleFavorite(ctx context.Context, userFLT string, listingID uuid.UUID) (bool, error)
	IsFavorited(ctx context.Context, userFLT string, listingID uuid.UUID) (bool, error)
	GetFavoritesByUser(ctx context.Context, userFLT string) ([]models.Listing, error)
	GetSellerReputation(ctx context.Context, sellerFLT string) (*models.SellerReputation, error)
}

// FavoriteService handles favorites and seller reputation.
type FavoriteService struct {
	repo   FavoriteRepo
	logger *slog.Logger
}

// NewFavoriteService creates a new FavoriteService.
func NewFavoriteService(repo FavoriteRepo, logger *slog.Logger) *FavoriteService {
	return &FavoriteService{repo: repo, logger: logger.With("service", "favorite")}
}

// ToggleFavorite adds or removes a favorite for the user. Returns the new favorited state.
func (s *FavoriteService) ToggleFavorite(ctx context.Context, userFLT string, listingID uuid.UUID) (bool, error) {
	favorited, err := s.repo.ToggleFavorite(ctx, userFLT, listingID)
	if err != nil {
		return false, fmt.Errorf("favorite: toggle: %w", err)
	}
	return favorited, nil
}

// GetUserFavorites returns all listings favorited by a user.
func (s *FavoriteService) GetUserFavorites(ctx context.Context, userFLT string) ([]models.Listing, error) {
	listings, err := s.repo.GetFavoritesByUser(ctx, userFLT)
	if err != nil {
		return nil, fmt.Errorf("favorite: get by user: %w", err)
	}
	return listings, nil
}

// GetSellerReputation returns aggregated review stats for a seller.
func (s *FavoriteService) GetSellerReputation(ctx context.Context, sellerFLT string) (*models.SellerReputation, error) {
	rep, err := s.repo.GetSellerReputation(ctx, sellerFLT)
	if err != nil {
		return nil, fmt.Errorf("favorite: get reputation: %w", err)
	}
	return rep, nil
}

// IsFavorited returns whether the user has favorited a given listing.
func (s *FavoriteService) IsFavorited(ctx context.Context, userFLT string, listingID uuid.UUID) (bool, error) {
	return s.repo.IsFavorited(ctx, userFLT, listingID)
}
