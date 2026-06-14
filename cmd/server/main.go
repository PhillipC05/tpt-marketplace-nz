// Command server is the HTTP entrypoint for the Verified P2P Marketplace API.
package main

import (
	"context"
	"log/slog"
	"net/http"
	"os"
	"os/signal"
	"syscall"
	"time"

	"github.com/go-chi/chi/v5"
	chimiddleware "github.com/go-chi/chi/v5/middleware"
	"github.com/jackc/pgx/v5/pgxpool"
	"github.com/redis/go-redis/v9"
	"github.com/tpt-nz/tpt-marketplace-nz/internal/expiry"
	"github.com/tpt-nz/tpt-marketplace-nz/internal/handlers"
	"github.com/tpt-nz/tpt-marketplace-nz/internal/hub"
	apimiddleware "github.com/tpt-nz/tpt-marketplace-nz/internal/middleware"
	"github.com/tpt-nz/tpt-marketplace-nz/internal/repository"
	"github.com/tpt-nz/tpt-marketplace-nz/internal/services"
	"github.com/tpt-nz/realme-go"
)

func main() {
	logger := slog.New(slog.NewJSONHandler(os.Stdout, &slog.HandlerOptions{Level: slog.LevelInfo}))
	slog.SetDefault(logger)

	cfg := loadConfig(logger)

	// Database pool
	pool, err := pgxpool.New(context.Background(), cfg.DatabaseURL)
	if err != nil {
		logger.Error("failed to create database pool", "error", err)
		os.Exit(1)
	}
	defer pool.Close()

	// Redis client (optional — rate limiting degrades gracefully if unavailable)
	var rdb *redis.Client
	if cfg.RedisURL != "" {
		opt, err := redis.ParseURL(cfg.RedisURL)
		if err != nil {
			logger.Warn("invalid REDIS_URL, rate limiting disabled", "error", err)
		} else {
			rdb = redis.NewClient(opt)
			if err := rdb.Ping(context.Background()).Err(); err != nil {
				logger.Warn("redis unavailable, rate limiting disabled", "error", err)
				rdb = nil
			} else {
				logger.Info("redis connected", "url", cfg.RedisURL)
			}
		}
	}

	// SSE notification hub
	notifHub := hub.New()

	// RealMe provider
	sessionSecret := []byte(getEnv("SESSION_SECRET", ""))
	if len(sessionSecret) == 0 {
		logger.Warn("SESSION_SECRET not set; using EntityID as JWT signing key — unsafe for production")
	}

	realMeCfg := realme.Config{
		Environment:       realme.Environment(cfg.RealMeEnvironment),
		CertFile:          cfg.RealMeCertFile,
		KeyFile:           cfg.RealMeKeyFile,
		EntityID:          cfg.RealMeEntityID,
		ACSURL:            cfg.RealMeACSURL,
		IdPMetadataFile:   cfg.RealMeIdPMetadataFile,
		IdPMetadataURL:    cfg.RealMeIdPMetadataURL,
		ForceAuthn:        true,
		AllowIDPInitiated: false,
		SessionCookieName: "tpt-marketplace-session",
		SessionMaxAge:     1800,
		SessionSecret:     sessionSecret,
	}

	realMeProvider, err := realme.NewProvider(realMeCfg)
	if err != nil {
		logger.Error("failed to create RealMe provider", "error", err)
		os.Exit(1)
	}

	// Repository, services, handlers
	listingRepo := repository.NewListingRepository(pool)

	listingSvc := services.NewListingService(listingRepo, logger)
	msgSvc := services.NewMessagingService(listingRepo, notifHub, logger)
	favSvc := services.NewFavoriteService(listingRepo, logger)

	listingHandler := handlers.NewListingHandler(listingSvc, logger)
	msgHandler := handlers.NewMessageHandler(msgSvc, logger)
	authHandler := handlers.NewAuthHandler(realMeProvider, logger)
	favHandler := handlers.NewFavoriteHandler(favSvc, logger)
	sseHandler := handlers.NewSSEHandler(notifHub, logger)

	// Rate limiter (auth endpoints only)
	var authRateLimit func(http.Handler) http.Handler
	if rdb != nil {
		rl := apimiddleware.NewRateLimiter(rdb, 20, time.Minute)
		authRateLimit = rl.Limit
	} else {
		authRateLimit = func(next http.Handler) http.Handler { return next }
	}

	// Router
	r := chi.NewRouter()
	r.Use(chimiddleware.RequestID)
	r.Use(chimiddleware.RealIP)
	r.Use(chimiddleware.Logger)
	r.Use(chimiddleware.Recoverer)
	r.Use(chimiddleware.Timeout(60 * time.Second))

	// CORS for Next.js frontend
	r.Use(func(next http.Handler) http.Handler {
		return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			w.Header().Set("Access-Control-Allow-Origin", cfg.FrontendURL)
			w.Header().Set("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS")
			w.Header().Set("Access-Control-Allow-Headers", "Content-Type, Authorization")
			w.Header().Set("Access-Control-Allow-Credentials", "true")
			if r.Method == "OPTIONS" {
				w.WriteHeader(http.StatusOK)
				return
			}
			next.ServeHTTP(w, r)
		})
	})

	// Health check
	r.Get("/health", func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Type", "application/json")
		w.WriteHeader(http.StatusOK)
		w.Write([]byte(`{"status":"ok"}`))
	})

	// RealMe auth routes (rate limited)
	r.Route("/auth", func(r chi.Router) {
		r.With(authRateLimit).Get("/login", authHandler.Login)
		r.With(authRateLimit).Get("/callback", authHandler.Callback)
		r.Get("/logout", authHandler.Logout)
		r.Get("/metadata", authHandler.Metadata)
		r.With(realMeProvider.OptionalLogin()).Get("/status", authHandler.Status)
	})

	// SSE real-time notifications (requires login)
	r.With(realMeProvider.RequireLogin()).Get("/events", sseHandler.Events)

	// Public listing routes
	r.Route("/listings", func(r chi.Router) {
		r.Get("/", listingHandler.List)
		r.Get("/categories", listingHandler.GetCategories)
		r.Get("/{id}", listingHandler.GetByID)

		r.Group(func(r chi.Router) {
			r.Use(realMeProvider.RequireLogin())
			r.Post("/", listingHandler.Create)
			r.Post("/{id}/reviews", listingHandler.CreateReview)
		})

		r.Group(func(r chi.Router) {
			r.Use(realMeProvider.RequireLogin())
			r.Put("/{id}", listingHandler.Update)
			r.Put("/{id}/status", listingHandler.UpdateStatus)
			r.Delete("/{id}", listingHandler.Delete)
		})
	})

	// My listings (protected)
	r.With(realMeProvider.RequireLogin()).Get("/my-listings", listingHandler.MyListings)

	// Favorites
	r.Route("/favorites", func(r chi.Router) {
		r.Use(realMeProvider.RequireLogin())
		r.Get("/", favHandler.List)
		r.Post("/{listingId}", favHandler.Toggle)
	})
	// Favorite status check (uses OptionalLogin so unauthenticated users get favorited:false)
	r.With(realMeProvider.OptionalLogin()).Get("/favorites/{listingId}/status", favHandler.Status)

	// Seller reputation (public)
	r.Get("/sellers/{flt}/reputation", favHandler.GetReputation)

	// Messaging routes (all require login)
	r.Route("/messages", func(r chi.Router) {
		r.Use(realMeProvider.RequireLogin())
		r.Get("/", msgHandler.Inbox)
		r.Post("/", msgHandler.Send)
		r.Get("/conversation/{listingId}/{otherUserId}", msgHandler.Conversation)
	})

	// Background jobs
	bgCtx, bgCancel := context.WithCancel(context.Background())
	defer bgCancel()
	go expiry.RunExpiry(bgCtx, listingRepo, logger)

	// Server
	addr := cfg.ListenAddr
	if addr == "" {
		addr = ":8080"
	}

	srv := &http.Server{
		Addr:         addr,
		Handler:      r,
		ReadTimeout:  15 * time.Second,
		WriteTimeout: 30 * time.Second,
		IdleTimeout:  60 * time.Second,
	}

	ctx, stop := signal.NotifyContext(context.Background(), syscall.SIGINT, syscall.SIGTERM)
	defer stop()

	go func() {
		logger.Info("server starting", "addr", addr)
		if err := srv.ListenAndServe(); err != nil && err != http.ErrServerClosed {
			logger.Error("server error", "error", err)
			os.Exit(1)
		}
	}()

	<-ctx.Done()
	bgCancel()
	logger.Info("shutting down gracefully...")

	shutdownCtx, cancel := context.WithTimeout(context.Background(), 15*time.Second)
	defer cancel()

	if err := srv.Shutdown(shutdownCtx); err != nil {
		logger.Error("shutdown error", "error", err)
		os.Exit(1)
	}

	logger.Info("server stopped")
}

// Config holds all application configuration.
type Config struct {
	ListenAddr            string
	DatabaseURL           string
	FrontendURL           string
	RedisURL              string
	RealMeEnvironment     string
	RealMeCertFile        string
	RealMeKeyFile         string
	RealMeEntityID        string
	RealMeACSURL          string
	RealMeIdPMetadataFile string
	RealMeIdPMetadataURL  string
}

func loadConfig(logger *slog.Logger) *Config {
	cfg := &Config{
		ListenAddr:            getEnv("LISTEN_ADDR", ":8080"),
		DatabaseURL:           getEnv("DATABASE_URL", "postgres://tptnz:tptnz_dev@localhost:5432/tptnz?sslmode=disable"),
		FrontendURL:           getEnv("FRONTEND_URL", "http://localhost:3000"),
		RedisURL:              getEnv("REDIS_URL", ""),
		RealMeEnvironment:     getEnv("REALME_ENVIRONMENT", "mts"),
		RealMeCertFile:        getEnv("REALME_CERT_FILE", "certs/sp.crt"),
		RealMeKeyFile:         getEnv("REALME_KEY_FILE", "certs/sp.key"),
		RealMeEntityID:        getEnv("REALME_ENTITY_ID", "http://localhost:8080/auth/metadata"),
		RealMeACSURL:          getEnv("REALME_ACS_URL", "http://localhost:8080/auth/callback"),
		RealMeIdPMetadataFile: getEnv("REALME_IDP_METADATA_FILE", ""),
		RealMeIdPMetadataURL:  getEnv("REALME_IDP_METADATA_URL", ""),
	}

	if cfg.RealMeIdPMetadataFile == "" && cfg.RealMeIdPMetadataURL == "" {
		cfg.RealMeIdPMetadataURL = "http://localhost:8081/metadata"
		logger.Warn("no RealMe IdP metadata configured, using mock IdP URL", "url", cfg.RealMeIdPMetadataURL)
	}

	return cfg
}

func getEnv(key, fallback string) string {
	if val := os.Getenv(key); val != "" {
		return val
	}
	return fallback
}
