package handlers

import (
	"context"
	"encoding/json"
	"log/slog"
	"net/http"

	"github.com/go-chi/chi/v5"
	"github.com/google/uuid"
	"github.com/tpt-nz/tpt-marketplace-nz/internal/models"
	"github.com/tpt-nz/realme-go"
)

// FavoriteServiceInterface defines the operations used by FavoriteHandler.
type FavoriteServiceInterface interface {
	ToggleFavorite(ctx context.Context, userFLT string, listingID uuid.UUID) (bool, error)
	GetUserFavorites(ctx context.Context, userFLT string) ([]models.Listing, error)
	GetSellerReputation(ctx context.Context, sellerFLT string) (*models.SellerReputation, error)
	IsFavorited(ctx context.Context, userFLT string, listingID uuid.UUID) (bool, error)
}

// FavoriteHandler handles favorites and seller reputation endpoints.
type FavoriteHandler struct {
	svc    FavoriteServiceInterface
	logger *slog.Logger
}

// NewFavoriteHandler creates a new FavoriteHandler.
func NewFavoriteHandler(svc FavoriteServiceInterface, logger *slog.Logger) *FavoriteHandler {
	return &FavoriteHandler{svc: svc, logger: logger.With("handler", "favorite")}
}

// Toggle handles POST /favorites/{listingId} — adds or removes a favorite.
func (h *FavoriteHandler) Toggle(w http.ResponseWriter, r *http.Request) {
	identity := realme.IdentityFromContext(r.Context())
	if identity == nil {
		respondJSON(w, http.StatusUnauthorized, map[string]string{"error": "authentication required"})
		return
	}

	idStr := chi.URLParam(r, "listingId")
	listingID, err := uuid.Parse(idStr)
	if err != nil {
		respondJSON(w, http.StatusBadRequest, map[string]string{"error": "invalid listing id"})
		return
	}

	favorited, err := h.svc.ToggleFavorite(r.Context(), identity.FLT, listingID)
	if err != nil {
		h.logger.ErrorContext(r.Context(), "toggle favorite failed", "error", err)
		respondJSON(w, http.StatusInternalServerError, map[string]string{"error": "toggle failed"})
		return
	}

	respondJSON(w, http.StatusOK, map[string]bool{"favorited": favorited})
}

// List handles GET /favorites — returns the authenticated user's saved listings.
func (h *FavoriteHandler) List(w http.ResponseWriter, r *http.Request) {
	identity := realme.IdentityFromContext(r.Context())
	if identity == nil {
		respondJSON(w, http.StatusUnauthorized, map[string]string{"error": "authentication required"})
		return
	}

	listings, err := h.svc.GetUserFavorites(r.Context(), identity.FLT)
	if err != nil {
		h.logger.ErrorContext(r.Context(), "get favorites failed", "error", err)
		respondJSON(w, http.StatusInternalServerError, map[string]string{"error": "failed to retrieve favorites"})
		return
	}

	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(map[string]interface{}{"items": listings})
}

// Status handles GET /favorites/{listingId}/status — checks if a listing is favorited.
func (h *FavoriteHandler) Status(w http.ResponseWriter, r *http.Request) {
	identity := realme.IdentityFromContext(r.Context())
	if identity == nil {
		respondJSON(w, http.StatusOK, map[string]bool{"favorited": false})
		return
	}

	idStr := chi.URLParam(r, "listingId")
	listingID, err := uuid.Parse(idStr)
	if err != nil {
		respondJSON(w, http.StatusBadRequest, map[string]string{"error": "invalid listing id"})
		return
	}

	favorited, err := h.svc.IsFavorited(r.Context(), identity.FLT, listingID)
	if err != nil {
		respondJSON(w, http.StatusOK, map[string]bool{"favorited": false})
		return
	}

	respondJSON(w, http.StatusOK, map[string]bool{"favorited": favorited})
}

// GetReputation handles GET /sellers/{flt}/reputation — returns seller stats.
func (h *FavoriteHandler) GetReputation(w http.ResponseWriter, r *http.Request) {
	flt := chi.URLParam(r, "flt")
	if flt == "" {
		respondJSON(w, http.StatusBadRequest, map[string]string{"error": "seller flt required"})
		return
	}

	rep, err := h.svc.GetSellerReputation(r.Context(), flt)
	if err != nil {
		// No reviews yet — return zero stats rather than a 404.
		respondJSON(w, http.StatusOK, &models.SellerReputation{
			SellerFLT:   flt,
			ReviewCount: 0,
			AvgRating:   0,
		})
		return
	}

	respondJSON(w, http.StatusOK, rep)
}
