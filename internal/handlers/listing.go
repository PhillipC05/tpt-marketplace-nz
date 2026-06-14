// Package handlers provides HTTP handlers for the Verified P2P Marketplace API.
package handlers

import (
	"context"
	"encoding/json"
	"log/slog"
	"net/http"
	"strconv"

	"github.com/go-chi/chi/v5"
	"github.com/google/uuid"
	"github.com/tpt-nz/tpt-marketplace-nz/internal/models"
	"github.com/tpt-nz/realme-go"
)

// ListingServiceInterface defines the interface for listing service operations.
type ListingServiceInterface interface {
	CreateListing(ctx context.Context, identity *realme.Identity, req *models.ListingRequest) (*models.Listing, error)
	SearchListings(ctx context.Context, q string, category, region string, priceMin, priceMax float64, limit, page int) (*models.ListingSearchResult, error)
	GetListingByID(ctx context.Context, id uuid.UUID) (*models.Listing, error)
	GetListingsByUser(ctx context.Context, userID string) ([]models.Listing, error)
	UpdateListing(ctx context.Context, identity *realme.Identity, id uuid.UUID, req *models.ListingRequest) (*models.Listing, error)
	UpdateListingStatus(ctx context.Context, id uuid.UUID, userID string, status models.ListingStatus) error
	DeleteListing(ctx context.Context, id uuid.UUID, userID string) error
	GetCategories(ctx context.Context) ([]string, error)
	CreateReview(ctx context.Context, identity *realme.Identity, listingID uuid.UUID, req *models.ReviewRequest) (*models.Review, error)
	GetReviewsByListing(ctx context.Context, listingID uuid.UUID) ([]models.Review, error)
}

// ListingHandler handles listing-related endpoints.
type ListingHandler struct {
	listingSvc ListingServiceInterface
	logger     *slog.Logger
}

// NewListingHandler creates a new listing handler.
func NewListingHandler(listingSvc ListingServiceInterface, logger *slog.Logger) *ListingHandler {
	return &ListingHandler{
		listingSvc: listingSvc,
		logger:     logger.With("handler", "listing"),
	}
}

// List handles GET /listings — browse and search listings.
func (h *ListingHandler) List(w http.ResponseWriter, r *http.Request) {
	q := r.URL.Query().Get("q")
	category := r.URL.Query().Get("category")
	region := r.URL.Query().Get("region")

	priceMin, _ := strconv.ParseFloat(r.URL.Query().Get("priceMin"), 64)
	priceMax, _ := strconv.ParseFloat(r.URL.Query().Get("priceMax"), 64)

	limit, _ := strconv.Atoi(r.URL.Query().Get("limit"))
	if limit <= 0 || limit > 100 {
		limit = 20
	}
	page, _ := strconv.Atoi(r.URL.Query().Get("page"))
	if page <= 0 {
		page = 1
	}

	result, err := h.listingSvc.SearchListings(r.Context(), q, category, region, priceMin, priceMax, limit, page)
	if err != nil {
		h.logger.ErrorContext(r.Context(), "listing search failed", "error", err)
		respondJSON(w, http.StatusInternalServerError, map[string]string{"error": "search failed"})
		return
	}

	respondJSON(w, http.StatusOK, result)
}

// GetByID handles GET /listings/{id}.
func (h *ListingHandler) GetByID(w http.ResponseWriter, r *http.Request) {
	idStr := chi.URLParam(r, "id")
	id, err := uuid.Parse(idStr)
	if err != nil {
		respondJSON(w, http.StatusBadRequest, map[string]string{"error": "invalid listing id"})
		return
	}

	listing, err := h.listingSvc.GetListingByID(r.Context(), id)
	if err != nil {
		h.logger.ErrorContext(r.Context(), "get listing failed", "error", err)
		respondJSON(w, http.StatusInternalServerError, map[string]string{"error": "failed to retrieve listing"})
		return
	}
	if listing == nil {
		respondJSON(w, http.StatusNotFound, map[string]string{"error": "listing not found"})
		return
	}

	// Get reviews
	reviews, err := h.listingSvc.GetReviewsByListing(r.Context(), id)
	if err != nil {
		h.logger.WarnContext(r.Context(), "get reviews failed", "error", err)
		reviews = []models.Review{}
	}

	respondJSON(w, http.StatusOK, map[string]interface{}{
		"listing": listing,
		"reviews": reviews,
	})
}

// Create handles POST /listings — create a new listing (requires RealMe login).
func (h *ListingHandler) Create(w http.ResponseWriter, r *http.Request) {
	identity := realme.IdentityFromContext(r.Context())
	if identity == nil {
		respondJSON(w, http.StatusUnauthorized, map[string]string{"error": "authentication required"})
		return
	}

	var req models.ListingRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		respondJSON(w, http.StatusBadRequest, map[string]string{"error": "invalid request body"})
		return
	}

	if req.Title == "" {
		respondJSON(w, http.StatusBadRequest, map[string]string{"error": "title is required"})
		return
	}
	if req.Description == "" {
		respondJSON(w, http.StatusBadRequest, map[string]string{"error": "description is required"})
		return
	}

	listing, err := h.listingSvc.CreateListing(r.Context(), identity, &req)
	if err != nil {
		h.logger.ErrorContext(r.Context(), "create listing failed", "error", err)
		respondJSON(w, http.StatusBadRequest, map[string]string{"error": err.Error()})
		return
	}

	respondJSON(w, http.StatusCreated, listing)
}

// UpdateStatus handles PUT /listings/{id}/status — update listing status (owner only).
func (h *ListingHandler) UpdateStatus(w http.ResponseWriter, r *http.Request) {
	identity := realme.IdentityFromContext(r.Context())
	if identity == nil {
		respondJSON(w, http.StatusUnauthorized, map[string]string{"error": "authentication required"})
		return
	}

	idStr := chi.URLParam(r, "id")
	id, err := uuid.Parse(idStr)
	if err != nil {
		respondJSON(w, http.StatusBadRequest, map[string]string{"error": "invalid listing id"})
		return
	}

	var req struct {
		Status models.ListingStatus `json:"status"`
	}
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		respondJSON(w, http.StatusBadRequest, map[string]string{"error": "invalid request body"})
		return
	}

	if err := h.listingSvc.UpdateListingStatus(r.Context(), id, identity.FLT, req.Status); err != nil {
		h.logger.ErrorContext(r.Context(), "update listing status failed", "error", err)
		respondJSON(w, http.StatusBadRequest, map[string]string{"error": err.Error()})
		return
	}

	respondJSON(w, http.StatusOK, map[string]string{"status": "updated"})
}

// Delete handles DELETE /listings/{id} — delete listing (owner only).
func (h *ListingHandler) Delete(w http.ResponseWriter, r *http.Request) {
	identity := realme.IdentityFromContext(r.Context())
	if identity == nil {
		respondJSON(w, http.StatusUnauthorized, map[string]string{"error": "authentication required"})
		return
	}

	idStr := chi.URLParam(r, "id")
	id, err := uuid.Parse(idStr)
	if err != nil {
		respondJSON(w, http.StatusBadRequest, map[string]string{"error": "invalid listing id"})
		return
	}

	if err := h.listingSvc.DeleteListing(r.Context(), id, identity.FLT); err != nil {
		h.logger.ErrorContext(r.Context(), "delete listing failed", "error", err)
		respondJSON(w, http.StatusBadRequest, map[string]string{"error": err.Error()})
		return
	}

	respondJSON(w, http.StatusOK, map[string]string{"status": "deleted"})
}

// MyListings handles GET /my-listings — get the authenticated user's listings.
func (h *ListingHandler) MyListings(w http.ResponseWriter, r *http.Request) {
	identity := realme.IdentityFromContext(r.Context())
	if identity == nil {
		respondJSON(w, http.StatusUnauthorized, map[string]string{"error": "authentication required"})
		return
	}

	listings, err := h.listingSvc.GetListingsByUser(r.Context(), identity.FLT)
	if err != nil {
		h.logger.ErrorContext(r.Context(), "get my listings failed", "error", err)
		respondJSON(w, http.StatusInternalServerError, map[string]string{"error": "failed to retrieve listings"})
		return
	}

	respondJSON(w, http.StatusOK, map[string]interface{}{"items": listings})
}

// Update handles PUT /listings/{id} — update a listing (owner only).
func (h *ListingHandler) Update(w http.ResponseWriter, r *http.Request) {
	identity := realme.IdentityFromContext(r.Context())
	if identity == nil {
		respondJSON(w, http.StatusUnauthorized, map[string]string{"error": "authentication required"})
		return
	}

	idStr := chi.URLParam(r, "id")
	id, err := uuid.Parse(idStr)
	if err != nil {
		respondJSON(w, http.StatusBadRequest, map[string]string{"error": "invalid listing id"})
		return
	}

	var req models.ListingRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		respondJSON(w, http.StatusBadRequest, map[string]string{"error": "invalid request body"})
		return
	}

	if req.Title == "" {
		respondJSON(w, http.StatusBadRequest, map[string]string{"error": "title is required"})
		return
	}

	listing, err := h.listingSvc.UpdateListing(r.Context(), identity, id, &req)
	if err != nil {
		h.logger.ErrorContext(r.Context(), "update listing failed", "error", err)
		respondJSON(w, http.StatusBadRequest, map[string]string{"error": err.Error()})
		return
	}

	respondJSON(w, http.StatusOK, listing)
}

// GetCategories handles GET /listings/categories.
func (h *ListingHandler) GetCategories(w http.ResponseWriter, r *http.Request) {
	categories, err := h.listingSvc.GetCategories(r.Context())
	if err != nil {
		h.logger.ErrorContext(r.Context(), "get categories failed", "error", err)
		respondJSON(w, http.StatusInternalServerError, map[string]string{"error": "failed to retrieve categories"})
		return
	}
	respondJSON(w, http.StatusOK, map[string]interface{}{"categories": categories})
}

// CreateReview handles POST /listings/{id}/reviews.
func (h *ListingHandler) CreateReview(w http.ResponseWriter, r *http.Request) {
	identity := realme.IdentityFromContext(r.Context())
	if identity == nil {
		respondJSON(w, http.StatusUnauthorized, map[string]string{"error": "authentication required"})
		return
	}

	idStr := chi.URLParam(r, "id")
	id, err := uuid.Parse(idStr)
	if err != nil {
		respondJSON(w, http.StatusBadRequest, map[string]string{"error": "invalid listing id"})
		return
	}

	var req models.ReviewRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		respondJSON(w, http.StatusBadRequest, map[string]string{"error": "invalid request body"})
		return
	}

	review, err := h.listingSvc.CreateReview(r.Context(), identity, id, &req)
	if err != nil {
		h.logger.ErrorContext(r.Context(), "create review failed", "error", err)
		respondJSON(w, http.StatusBadRequest, map[string]string{"error": err.Error()})
		return
	}

	respondJSON(w, http.StatusCreated, review)
}

// respondJSON writes a JSON response.
func respondJSON(w http.ResponseWriter, status int, data interface{}) {
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(status)
	if data != nil {
		json.NewEncoder(w).Encode(data)
	}
}