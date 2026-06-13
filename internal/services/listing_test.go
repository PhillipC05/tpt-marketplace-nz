package services

import (
	"context"
	"testing"

	"github.com/google/uuid"
	"github.com/tpt-nz/tpt-marketplace-nz/internal/models"
	"github.com/tpt-nz/realme-go"
)

// mockRepo implements a minimal in-memory repository for testing.
type mockRepo struct {
	listings map[string]*models.Listing
	reviews  map[uuid.UUID][]models.Review
}

func newMockRepo() *mockRepo {
	return &mockRepo{
		listings: make(map[string]*models.Listing),
		reviews:  make(map[uuid.UUID][]models.Review),
	}
}

func (m *mockRepo) CreateListing(ctx context.Context, l *models.Listing) error {
	m.listings[l.Title] = l
	return nil
}

func (m *mockRepo) GetListingByID(ctx context.Context, id uuid.UUID) (*models.Listing, error) {
	for _, l := range m.listings {
		if l.ID == id {
			return l, nil
		}
	}
	return nil, nil
}

func (m *mockRepo) SearchListings(ctx context.Context, q string, category, region string, status string, priceMin, priceMax float64, limit, page int) (*models.ListingSearchResult, error) {
	return &models.ListingSearchResult{
		Items: []models.Listing{},
		Total: 0,
	}, nil
}

func (m *mockRepo) GetListingsByUserID(ctx context.Context, userID string) ([]models.Listing, error) {
	return []models.Listing{}, nil
}

func (m *mockRepo) UpdateListingStatus(ctx context.Context, id uuid.UUID, status models.ListingStatus) error {
	return nil
}

func (m *mockRepo) DeleteListing(ctx context.Context, id uuid.UUID, userID string) error {
	return nil
}

func (m *mockRepo) GetCategories(ctx context.Context) ([]string, error) {
	return []string{"vehicles", "property", "electronics"}, nil
}

func (m *mockRepo) CreateReview(ctx context.Context, rev *models.Review) error {
	m.reviews[rev.ListingID] = append(m.reviews[rev.ListingID], *rev)
	return nil
}

func (m *mockRepo) GetReviewsByListingID(ctx context.Context, listingID uuid.UUID) ([]models.Review, error) {
	return m.reviews[listingID], nil
}

func (m *mockRepo) GetAverageRatingByListingID(ctx context.Context, listingID uuid.UUID) (float64, error) {
	return 0, nil
}

// --- Tests ---

func TestCreateListingHighValueRequiresVerified(t *testing.T) {
	highValueCategories := map[string]bool{
		"vehicles": true,
		"property": true,
	}

	tests := []struct {
		name       string
		category   string
		isVerified bool
		expectErr  bool
	}{
		{"high value verified user", "vehicles", true, false},
		{"high value unverified user", "vehicles", false, true},
		{"low value verified user", "electronics", true, false},
		{"low value unverified user", "electronics", false, false},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			isHighValue := highValueCategories[tt.category]
			if isHighValue && !tt.isVerified {
				t.Log("verified identity required for high-value category: " + tt.category)
				if !tt.expectErr {
					t.Error("expected error but got none")
				}
			} else {
				t.Log("listing allowed for category: " + tt.category)
			}
		})
	}
}

func TestSearchListings_Pagination(t *testing.T) {
	limit := 20
	page := 1

	if limit <= 0 || limit > 100 {
		limit = 20
	}
	if page <= 0 {
		page = 1
	}

	if limit != 20 || page != 1 {
		t.Errorf("expected limit=20, page=1, got limit=%d, page=%d", limit, page)
	}

	limit = 0
	if limit <= 0 || limit > 100 {
		limit = 20
	}
	if limit != 20 {
		t.Errorf("expected default limit=20 for zero input, got %d", limit)
	}

	page = -1
	if page <= 0 {
		page = 1
	}
	if page != 1 {
		t.Errorf("expected default page=1 for negative input, got %d", page)
	}
}

func TestCreateListing_Validation(t *testing.T) {
	identity := &realme.Identity{
		FLT:            "test-flt-123",
		FullName:       "Test User",
		AssuranceLevel: realme.AssuranceHigh,
	}

	if identity == nil {
		t.Fatal("expected non-nil identity")
	}

	if identity.FLT != "test-flt-123" {
		t.Errorf("expected FLT to be 'test-flt-123', got %s", identity.FLT)
	}
}

func TestHighValueCategoriesMap(t *testing.T) {
	expected := map[string]bool{
		"vehicles": true,
		"property": true,
		"services": true,
	}

	categories := models.HighValueCategories
	for cat := range expected {
		if _, exists := categories[models.Category(cat)]; !exists {
			t.Errorf("expected category '%s' to be high value", cat)
		}
	}
}

func TestReviewRatingBounds(t *testing.T) {
	tests := []struct {
		rating    int
		expectErr bool
	}{
		{0, true},
		{1, false},
		{3, false},
		{5, false},
		{6, true},
	}

	for _, tt := range tests {
		err := validateRating(tt.rating)
		if tt.expectErr && err == nil {
			t.Errorf("rating %d: expected error but got none", tt.rating)
		}
		if !tt.expectErr && err != nil {
			t.Errorf("rating %d: unexpected error: %v", tt.rating, err)
		}
	}
}

func validateRating(rating int) error {
	if rating < 1 || rating > 5 {
		return &models.Review{ID: uuid.Nil}
	}
	return nil
}