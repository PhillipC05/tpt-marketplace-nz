// Package services provides business logic for the Verified P2P Marketplace.
package services

import (
	"context"
	"fmt"
	"log/slog"

	"github.com/google/uuid"
	"github.com/tpt-nz/tpt-marketplace-nz/internal/hub"
	"github.com/tpt-nz/tpt-marketplace-nz/internal/models"
	"github.com/tpt-nz/tpt-marketplace-nz/internal/repository"
	"github.com/tpt-nz/realme-go"
)

// MessagingService handles private messaging between verified users.
type MessagingService struct {
	repo   *repository.ListingRepository
	hub    *hub.Hub
	logger *slog.Logger
}

// NewMessagingService creates a new messaging service.
func NewMessagingService(repo *repository.ListingRepository, h *hub.Hub, logger *slog.Logger) *MessagingService {
	return &MessagingService{
		repo:   repo,
		hub:    h,
		logger: logger.With("service", "messaging"),
	}
}

// SendMessage sends a private message about a listing (both users must have RealMe login).
func (s *MessagingService) SendMessage(ctx context.Context, identity *realme.Identity, req *models.MessageRequest) (*models.Message, error) {
	if identity == nil {
		return nil, fmt.Errorf("messaging: authentication required")
	}

	// Verify the listing exists
	listing, err := s.repo.GetListingByID(ctx, req.ListingID)
	if err != nil {
		return nil, fmt.Errorf("messaging: get listing: %w", err)
	}
	if listing == nil {
		return nil, fmt.Errorf("messaging: listing not found")
	}

	// Cannot send message to yourself
	if listing.UserID == identity.FLT {
		return nil, fmt.Errorf("messaging: cannot send message to yourself")
	}

	// Receiver must be the listing owner
	if listing.UserID != req.ReceiverID {
		return nil, fmt.Errorf("messaging: receiver must be the listing owner")
	}

	message := &models.Message{
		ListingID:  req.ListingID,
		SenderID:   identity.FLT,
		ReceiverID: req.ReceiverID,
		SenderName: identity.FullName,
		Subject:    req.Subject,
		Body:       req.Body,
	}

	if message.Subject == "" {
		message.Subject = "Re: " + listing.Title
	}

	if err := s.repo.CreateMessage(ctx, message); err != nil {
		return nil, fmt.Errorf("messaging: create: %w", err)
	}

	s.logger.InfoContext(ctx, "message sent",
		"id", message.ID,
		"listingId", req.ListingID,
		"senderId", identity.FLT,
	)

	// Push SSE notification to the receiver.
	if s.hub != nil {
		s.hub.Notify(req.ReceiverID, hub.Event{Type: "new_message", Data: message})
	}

	return message, nil
}

// GetInbox retrieves all conversations for the authenticated user.
func (s *MessagingService) GetInbox(ctx context.Context, identity *realme.Identity) (*models.InboxResult, error) {
	if identity == nil {
		return nil, fmt.Errorf("messaging: authentication required")
	}

	return s.repo.GetInboxByUserID(ctx, identity.FLT)
}

// GetConversation retrieves the message thread between two users for a listing.
func (s *MessagingService) GetConversation(ctx context.Context, identity *realme.Identity, listingID uuid.UUID, otherUserID string) ([]models.Message, error) {
	if identity == nil {
		return nil, fmt.Errorf("messaging: authentication required")
	}

	// Verify they are one of the participants
	messages, err := s.repo.GetMessagesBetweenUsers(ctx, listingID, identity.FLT, otherUserID)
	if err != nil {
		return nil, fmt.Errorf("messaging: get conversation: %w", err)
	}

	// Mark incoming messages as read
	for i := range messages {
		if messages[i].ReceiverID == identity.FLT && !messages[i].IsRead {
			if err := s.repo.MarkMessageRead(ctx, messages[i].ID); err != nil {
				s.logger.WarnContext(ctx, "failed to mark message read", "id", messages[i].ID)
			}
			messages[i].IsRead = true
		}
	}

	return messages, nil
}