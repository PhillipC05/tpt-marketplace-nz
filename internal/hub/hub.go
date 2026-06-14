// Package hub manages SSE (Server-Sent Events) connections for real-time notifications.
package hub

import (
	"encoding/json"
	"fmt"
	"net/http"
	"sync"
)

// Event is a message pushed to a connected SSE client.
type Event struct {
	Type string      `json:"type"`
	Data interface{} `json:"data"`
}

// Hub holds all active SSE connections keyed by user FLT.
type Hub struct {
	mu      sync.RWMutex
	clients map[string][]chan Event
}

// New creates a ready Hub.
func New() *Hub {
	return &Hub{clients: make(map[string][]chan Event)}
}

// Subscribe registers a channel for a user and returns a cleanup function.
func (h *Hub) Subscribe(userFLT string) (chan Event, func()) {
	ch := make(chan Event, 8)
	h.mu.Lock()
	h.clients[userFLT] = append(h.clients[userFLT], ch)
	h.mu.Unlock()

	return ch, func() {
		h.mu.Lock()
		defer h.mu.Unlock()
		list := h.clients[userFLT]
		for i, c := range list {
			if c == ch {
				h.clients[userFLT] = append(list[:i], list[i+1:]...)
				break
			}
		}
		close(ch)
	}
}

// Notify pushes an event to all connections for a user. Non-blocking — drops if buffer full.
func (h *Hub) Notify(userFLT string, evt Event) {
	h.mu.RLock()
	list := h.clients[userFLT]
	h.mu.RUnlock()
	for _, ch := range list {
		select {
		case ch <- evt:
		default:
		}
	}
}

// ServeSSE is the http.HandlerFunc for GET /events. The caller must set the user FLT.
func (h *Hub) ServeSSE(userFLT string, w http.ResponseWriter, r *http.Request) {
	flusher, ok := w.(http.Flusher)
	if !ok {
		http.Error(w, "streaming not supported", http.StatusInternalServerError)
		return
	}

	w.Header().Set("Content-Type", "text/event-stream")
	w.Header().Set("Cache-Control", "no-cache")
	w.Header().Set("X-Accel-Buffering", "no")

	ch, unsub := h.Subscribe(userFLT)
	defer unsub()

	// Send a connected confirmation
	fmt.Fprintf(w, "event: connected\ndata: {}\n\n")
	flusher.Flush()

	for {
		select {
		case <-r.Context().Done():
			return
		case evt, ok := <-ch:
			if !ok {
				return
			}
			b, _ := json.Marshal(evt)
			fmt.Fprintf(w, "event: %s\ndata: %s\n\n", evt.Type, b)
			flusher.Flush()
		}
	}
}
