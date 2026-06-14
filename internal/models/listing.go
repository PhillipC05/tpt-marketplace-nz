// Package models defines the domain types for the Verified P2P Marketplace application.
package models

import (
	"time"

	"github.com/google/uuid"
)

// Favorite represents a user's saved listing.
type Favorite struct {
	UserFLT   string    `json:"userFlt"`
	ListingID uuid.UUID `json:"listingId"`
	CreatedAt time.Time `json:"createdAt"`
}

// SellerReputation holds aggregated review stats for a seller.
type SellerReputation struct {
	SellerFLT   string  `json:"sellerFlt"`
	SellerName  string  `json:"sellerName"`
	ReviewCount int     `json:"reviewCount"`
	AvgRating   float64 `json:"avgRating"`
}

// ListingStatus represents the lifecycle state of a marketplace listing.
type ListingStatus string

const (
	ListingStatusDraft     ListingStatus = "draft"
	ListingStatusActive    ListingStatus = "active"
	ListingStatusPending   ListingStatus = "pending"
	ListingStatusSold      ListingStatus = "sold"
	ListingStatusExpired   ListingStatus = "expired"
	ListingStatusCancelled ListingStatus = "cancelled"
)

// Category represents a product/service category on the marketplace.
type Category string

const (
	CategoryVehicles    Category = "vehicles"
	CategoryProperty    Category = "property"
	CategoryElectronics Category = "electronics"
	CategoryServices    Category = "services"
	CategoryAgriculture Category = "agriculture"
	CategoryJobs        Category = "jobs"
	CategoryOther       Category = "other"
)

// HighValueCategories requires verified seller identity to create listings.
var HighValueCategories = map[Category]bool{
	CategoryVehicles: true,
	CategoryProperty: true,
	CategoryServices: true,
}

// Listing represents a marketplace listing posted by a verified user.
type Listing struct {
	ID              uuid.UUID     `json:"id"`
	UserID          string        `json:"userId"`          // RealMe subject identifier
	Title           string        `json:"title"`
	Description     string        `json:"description"`
	Category        Category      `json:"category"`
	Price           float64       `json:"price,omitempty"`
	Currency        string        `json:"currency,omitempty"` // "NZD"
	Location        string        `json:"location,omitempty"`
	Region          string        `json:"region,omitempty"`   // NZ region
	Images          []string      `json:"images,omitempty"`   // S3/presigned URLs
	Status          ListingStatus `json:"status"`
	SellerName      string        `json:"sellerName"`
	SellerVerified  bool          `json:"sellerVerified"` // RealMe verified identity
	SellerFLT       string        `json:"sellerFlt,omitempty"`
	IsHighValue     bool          `json:"isHighValue"` // Requires verified identity
	ContactPhone    string                 `json:"contactPhone,omitempty"`
	ContactEmail    string                 `json:"contactEmail,omitempty"`
	ExpiresAt       *time.Time             `json:"expiresAt,omitempty"`
	Metadata        map[string]interface{} `json:"metadata,omitempty"`
	CreatedAt       time.Time              `json:"createdAt"`
	UpdatedAt       time.Time              `json:"updatedAt"`
}

// Message represents a private message between two verified users about a listing.
type Message struct {
	ID          uuid.UUID `json:"id"`
	ListingID   uuid.UUID `json:"listingId"`
	SenderID    string    `json:"senderId"`    // RealMe subject identifier
	ReceiverID  string    `json:"receiverId"`  // RealMe subject identifier
	SenderName  string    `json:"senderName"`
	Subject     string    `json:"subject,omitempty"`
	Body        string    `json:"body"`
	IsRead      bool      `json:"isRead"`
	ReadAt      *time.Time `json:"readAt,omitempty"`
	CreatedAt   time.Time  `json:"createdAt"`
}

// Review represents a review/rating left by a verified buyer.
type Review struct {
	ID        uuid.UUID `json:"id"`
	ListingID uuid.UUID `json:"listingId"`
	AuthorID  string    `json:"authorId"` // RealMe subject identifier
	AuthorName string   `json:"authorName"`
	Rating    int       `json:"rating"` // 1-5
	Comment   string    `json:"comment,omitempty"`
	CreatedAt time.Time `json:"createdAt"`
}

// ListingSearchResult is a paginated search result for listings.
type ListingSearchResult struct {
	Items       []Listing `json:"items"`
	Total       int       `json:"total"`
	Limit       int       `json:"limit"`
	Page        int       `json:"page"`
	Categories  []string  `json:"categories,omitempty"`
}

// ListingRequest is the payload for POST /listings.
type ListingRequest struct {
	Title        string   `json:"title"`
	Description  string   `json:"description"`
	Category     Category `json:"category"`
	Price        float64  `json:"price,omitempty"`
	Currency     string   `json:"currency,omitempty"`
	Location     string   `json:"location,omitempty"`
	Region       string   `json:"region,omitempty"`
	Images       []string `json:"images,omitempty"`
	ContactPhone string                 `json:"contactPhone,omitempty"`
	ContactEmail string                 `json:"contactEmail,omitempty"`
	Metadata     map[string]interface{} `json:"metadata,omitempty"`
}

// MessageRequest is the payload for POST /messages.
type MessageRequest struct {
	ListingID  uuid.UUID `json:"listingId"`
	ReceiverID string    `json:"receiverId"`
	Subject    string    `json:"subject,omitempty"`
	Body       string    `json:"body"`
}

// ReviewRequest is the payload for POST /listings/{id}/reviews.
type ReviewRequest struct {
	Rating  int    `json:"rating"`
	Comment string `json:"comment,omitempty"`
}

// InboxResult is a list of message threads for the user's inbox.
type InboxResult struct {
	Items      []MessageSummary `json:"items"`
	Total      int              `json:"total"`
}

// MessageSummary represents a conversation thread in the inbox.
type MessageSummary struct {
	ListingID   uuid.UUID `json:"listingId"`
	ListingTitle string   `json:"listingTitle"`
	OtherUserID string   `json:"otherUserId"`
	OtherName   string   `json:"otherName"`
	LastMessage string   `json:"lastMessage"`
	LastTime    time.Time `json:"lastTime"`
	UnreadCount int       `json:"unreadCount"`
}