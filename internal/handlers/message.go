// Package handlers provides HTTP handlers for the Verified P2P Marketplace API.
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

// MessagingServiceInterface defines the interface for messaging service operations.
type MessagingServiceInterface interface {
	SendMessage(ctx context.Context, identity *realme.Identity, req *models.MessageRequest) (*models.Message, error)
	GetInbox(ctx context.Context, identity *realme.Identity) (*models.InboxResult, error)
	GetConversation(ctx context.Context, identity *realme.Identity, listingID uuid.UUID, otherUserID string) ([]models.Message, error)
}

// MessageHandler handles messaging endpoints.
type MessageHandler struct {
	msgSvc  MessagingServiceInterface
	logger  *slog.Logger
}

// NewMessageHandler creates a new message handler.
func NewMessageHandler(msgSvc MessagingServiceInterface, logger *slog.Logger) *MessageHandler {
	return &MessageHandler{
		msgSvc: msgSvc,
		logger: logger.With("handler", "message"),
	}
}

// Send handles POST /messages — send a private message about a listing.
func (h *MessageHandler) Send(w http.ResponseWriter, r *http.Request) {
	identity := realme.IdentityFromContext(r.Context())
	if identity == nil {
		respondJSON(w, http.StatusUnauthorized, map[string]string{"error": "authentication required"})
		return
	}

	var req models.MessageRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		respondJSON(w, http.StatusBadRequest, map[string]string{"error": "invalid request body"})
		return
	}

	if req.Body == "" {
		respondJSON(w, http.StatusBadRequest, map[string]string{"error": "message body is required"})
		return
	}

	message, err := h.msgSvc.SendMessage(r.Context(), identity, &req)
	if err != nil {
		h.logger.ErrorContext(r.Context(), "send message failed", "error", err)
		respondJSON(w, http.StatusBadRequest, map[string]string{"error": err.Error()})
		return
	}

	respondJSON(w, http.StatusCreated, message)
}

// Inbox handles GET /messages — get the authenticated user's inbox.
func (h *MessageHandler) Inbox(w http.ResponseWriter, r *http.Request) {
	identity := realme.IdentityFromContext(r.Context())
	if identity == nil {
		respondJSON(w, http.StatusUnauthorized, map[string]string{"error": "authentication required"})
		return
	}

	inbox, err := h.msgSvc.GetInbox(r.Context(), identity)
	if err != nil {
		h.logger.ErrorContext(r.Context(), "get inbox failed", "error", err)
		respondJSON(w, http.StatusInternalServerError, map[string]string{"error": "failed to retrieve inbox"})
		return
	}

	respondJSON(w, http.StatusOK, inbox)
}

// Conversation handles GET /messages/conversation/{listingId}/{otherUserId}.
func (h *MessageHandler) Conversation(w http.ResponseWriter, r *http.Request) {
	identity := realme.IdentityFromContext(r.Context())
	if identity == nil {
		respondJSON(w, http.StatusUnauthorized, map[string]string{"error": "authentication required"})
		return
	}

	listingIDStr := chi.URLParam(r, "listingId")
	listingID, err := uuid.Parse(listingIDStr)
	if err != nil {
		respondJSON(w, http.StatusBadRequest, map[string]string{"error": "invalid listing id"})
		return
	}

	otherUserID := chi.URLParam(r, "otherUserId")
	if otherUserID == "" {
		respondJSON(w, http.StatusBadRequest, map[string]string{"error": "other user id is required"})
		return
	}

	messages, err := h.msgSvc.GetConversation(r.Context(), identity, listingID, otherUserID)
	if err != nil {
		h.logger.ErrorContext(r.Context(), "get conversation failed", "error", err)
		respondJSON(w, http.StatusInternalServerError, map[string]string{"error": "failed to retrieve conversation"})
		return
	}

	respondJSON(w, http.StatusOK, map[string]interface{}{"messages": messages})
}