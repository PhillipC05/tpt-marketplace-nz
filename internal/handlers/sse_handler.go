package handlers

import (
	"log/slog"
	"net/http"

	"github.com/tpt-nz/tpt-marketplace-nz/internal/hub"
	"github.com/tpt-nz/realme-go"
)

// SSEHandler serves Server-Sent Events for real-time notifications.
type SSEHandler struct {
	hub    *hub.Hub
	logger *slog.Logger
}

// NewSSEHandler creates a new SSEHandler.
func NewSSEHandler(h *hub.Hub, logger *slog.Logger) *SSEHandler {
	return &SSEHandler{hub: h, logger: logger.With("handler", "sse")}
}

// Events handles GET /events — SSE stream for the authenticated user.
func (h *SSEHandler) Events(w http.ResponseWriter, r *http.Request) {
	identity := realme.IdentityFromContext(r.Context())
	if identity == nil {
		http.Error(w, `{"error":"authentication required"}`, http.StatusUnauthorized)
		return
	}

	h.logger.InfoContext(r.Context(), "sse client connected", "userFlt", identity.FLT)
	h.hub.ServeSSE(identity.FLT, w, r)
	h.logger.InfoContext(r.Context(), "sse client disconnected", "userFlt", identity.FLT)
}
