// Package middleware provides HTTP middleware for the marketplace API.
package middleware

import (
	"context"
	"fmt"
	"net/http"
	"time"

	"github.com/redis/go-redis/v9"
)

// RateLimiter holds a Redis client and rate-limit configuration.
type RateLimiter struct {
	rdb     *redis.Client
	limit   int
	window  time.Duration
}

// NewRateLimiter creates a sliding-window rate limiter.
// limit: max requests per window; window: rolling duration.
func NewRateLimiter(rdb *redis.Client, limit int, window time.Duration) *RateLimiter {
	return &RateLimiter{rdb: rdb, limit: limit, window: window}
}

// Limit returns a middleware that enforces the sliding-window limit per IP.
func (rl *RateLimiter) Limit(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		ip := r.RemoteAddr
		if xff := r.Header.Get("X-Forwarded-For"); xff != "" {
			ip = xff
		}

		key := fmt.Sprintf("rl:%s", ip)
		now := time.Now().UnixMilli()
		windowStart := now - rl.window.Milliseconds()

		ctx := context.Background()
		pipe := rl.rdb.Pipeline()
		pipe.ZRemRangeByScore(ctx, key, "0", fmt.Sprintf("%d", windowStart))
		pipe.ZAdd(ctx, key, redis.Z{Score: float64(now), Member: now})
		pipe.ZCard(ctx, key)
		pipe.Expire(ctx, key, rl.window*2)

		cmds, err := pipe.Exec(ctx)
		if err != nil {
			// If Redis is down, fail open rather than blocking legitimate users.
			next.ServeHTTP(w, r)
			return
		}

		count := cmds[2].(*redis.IntCmd).Val()
		if count > int64(rl.limit) {
			w.Header().Set("Retry-After", fmt.Sprintf("%.0f", rl.window.Seconds()))
			http.Error(w, `{"error":"too many requests"}`, http.StatusTooManyRequests)
			return
		}

		next.ServeHTTP(w, r)
	})
}
