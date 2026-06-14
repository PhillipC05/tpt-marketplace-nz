// Package expiry runs a background job that marks stale listings as expired.
package expiry

import (
	"context"
	"log/slog"
	"time"
)

// Repo is the subset of ListingRepository used by the expiry job.
type Repo interface {
	ExpireListings(ctx context.Context) (int64, error)
	RefreshSellerReputation(ctx context.Context) error
}

// RunExpiry starts a ticker-based loop that expires listings and refreshes the
// seller reputation view every hour. It stops when ctx is cancelled.
func RunExpiry(ctx context.Context, repo Repo, logger *slog.Logger) {
	tick := time.NewTicker(time.Hour)
	defer tick.Stop()

	run := func() {
		n, err := repo.ExpireListings(ctx)
		if err != nil {
			logger.ErrorContext(ctx, "expiry: expire listings failed", "error", err)
		} else if n > 0 {
			logger.InfoContext(ctx, "expiry: listings expired", "count", n)
		}

		if err := repo.RefreshSellerReputation(ctx); err != nil {
			logger.WarnContext(ctx, "expiry: refresh reputation view failed", "error", err)
		}
	}

	// Run immediately on startup so stale data is cleaned before traffic arrives.
	run()

	for {
		select {
		case <-ctx.Done():
			return
		case <-tick.C:
			run()
		}
	}
}
