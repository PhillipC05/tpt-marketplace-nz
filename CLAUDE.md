# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

### Backend (Go)

```bash
# Run the API server
go run ./cmd/server

# Build binary
make build          # outputs to bin/tpt-marketplace-nz

# Tests
make test           # go test ./...
make test-race      # with race detector
go test ./internal/services/...   # single package

# Lint / vet
make lint           # golangci-lint run ./...
make vet            # go vet ./...

# Local infra (PostgreSQL, Redis, NATS via Docker)
make dev            # docker compose up -d
make stop           # docker compose down

# Database migration
psql $DATABASE_URL -f migrations/001_init.sql
psql $DATABASE_URL -f migrations/002_features.sql
# Or via Atlas:
make migrate        # atlas schema apply
```

### Frontend (Next.js)

```bash
cd web
npm install
npm run dev         # dev server on :3000
npm run build       # production build + type-check
npm run lint        # ESLint
```

### RealMe mock IdP (required for local auth)

```bash
go run ./packages/realme-go/testenv/ -addr :8081
```

## Architecture

This is a **Go + Next.js monorepo** managed as a Go workspace (`go.work`).

```
cmd/server/          — main entrypoint; wires all layers
internal/
  models/            — shared domain types (Listing, Message, Review, Favorite, SellerReputation)
  repository/        — direct SQL via pgx (listing_repo.go, favorite_repo.go)
  services/          — business logic (listing.go, messaging.go, favorite_service.go)
  handlers/          — HTTP handlers (listing.go, favorite_handler.go, sse_handler.go, etc.)
  hub/               — SSE notification hub (in-memory pub/sub, no external dep)
  middleware/        — Redis sliding-window rate limiter (ratelimit.go)
  expiry/            — hourly background job to expire listings + refresh reputation view
migrations/          — plain SQL (001_init.sql, 002_features.sql)
packages/realme-go/  — local SAML 2.0 SP library (separate Go module)
web/                 — Next.js 14 App Router frontend
  app/               — pages (listings, messages, favorites, my-listings, etc.)
  components/        — ListingCard, NzMap, SellerVerifiedBadge
  lib/               — api.ts (API base URL), categories.ts (single source of truth)
```

### Key data flows

**Auth**: Every protected action goes through `realme.RequireLogin()` chi middleware, which reads the HMAC-signed JWT cookie (key: `SESSION_SECRET` env var). Unauthenticated state checks use `realme.OptionalLogin()` (used on `/auth/status` and `/favorites/{id}/status`).

**Listings stack**: `handlers/listing.go` → `services/listing.go` → `repository/listing_repo.go`. The service enforces verification gates (high-value categories require `identity.IsVerified()`). The repo uses a `scanListings()` helper used by both `listing_repo.go` and `favorite_repo.go`.

**Real-time messaging**: When `MessagingService.SendMessage()` completes, it calls `hub.Notify(receiverFLT, event)`. Connected SSE clients receive the push via `GET /events` (requires login). The frontend uses `EventSource` with reconnect logic.

**Listing expiry**: `expiry.RunExpiry()` runs as a background goroutine from `main.go`. It fires on startup and every hour: marks active listings past `expires_at` as `expired`, then refreshes the `seller_reputation` materialized view.

**Seller reputation**: A PostgreSQL materialized view (`seller_reputation`) aggregates avg rating + count per seller FLT. It's queried by `GET /sellers/{flt}/reputation` and refreshed by the expiry job. Also refreshed after any new review in a real deployment (manual `REFRESH MATERIALIZED VIEW CONCURRENTLY seller_reputation`).

**Favorites**: Toggle via `POST /favorites/{listingId}` (add/remove). The browse page pre-fetches the user's favorites set on mount and passes `isFavorited` + `onToggleFavorite` down to each `ListingCard`.

**Region map**: `NzMap` component uses Leaflet loaded via dynamic import (`ssr: false`). Markers are coloured by listing count from the current search results; clicking a marker applies a region filter.

**Category metadata**: `vehicles`, `property`, and `services` listings capture structured fields (make/model/year/km; bedrooms/bathrooms; serviceType/availability) stored as a `metadata JSONB` column. The create and edit forms conditionally render these fields.

### Environment variables

See `.env.example` for all variables. Critical ones:

| Variable | Purpose |
|---|---|
| `DATABASE_URL` | PostgreSQL connection string |
| `SESSION_SECRET` | HMAC key for JWT cookies (≥32 bytes; falls back to EntityID in dev) |
| `REDIS_URL` | Optional; enables auth rate limiting (20 req/min per IP) |
| `REALME_*` | SAML SP config (cert, key, IdP metadata URL, environment) |
| `NEXT_PUBLIC_API_URL` | Frontend → API base URL |

### Pre-existing test failures

`internal/services/listing_test.go` references `realme.AssuranceHigh` (undefined) and has a mock type mismatch. These pre-date all other changes and do not affect `go build ./...` or production.

### Go workspace

The repo uses `go.work` with two modules: the main module at `.` and `./packages/realme-go`. The `realme-go` package is a local SAML 2.0 SP implementation — it is **not** published to a registry. Do not add `nz-common` or similar external local modules back; they were phantom dependencies.
