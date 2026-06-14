# Changelog — TPT Marketplace NZ

All notable changes are documented here.
Format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).
This project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

---

## [Unreleased]

### Added
- `PUT /listings/{id}` — full listing update endpoint (owner-only).
- `OptionalLogin()` middleware in `realme-go` — reads session without redirecting unauthenticated users.
- `/my-listings` frontend page — seller dashboard with status management and delete.
- `/listings/[id]/edit` frontend page — pre-populated edit form with image URL management.
- Auth-aware navbar — shows username (✓ if RealMe Verified), My Listings, Messages, Create Listing, and Logout when authenticated.
- Image URL input fields on the create listing form (up to 5 URLs).
- Review submission form on listing detail page (star rating + comment, gated to eligible users).
- `web/lib/api.ts` — single source of truth for the API base URL.
- `web/lib/categories.ts` — single source of truth for category metadata (icon, description, highValue flag).
- `SESSION_SECRET` environment variable support in `realme-go` for HMAC-signed session cookies.
- DB constraints: `price >= 0` check, `UNIQUE(author_id, listing_id)` on reviews, `sender_id <> receiver_id` on messages.
- Composite indexes: `(seller_flt, status)` on listings, partial unread-messages index.
- `.env.example` documenting all environment variables.
- `CONTRIBUTING.md` for open-source contributors.

### Fixed
- Missing `pg_trgm` extension in `001_init.sql` — GIN trigram indexes would fail on a fresh database.
- BOM characters in `go.mod` and `go.work` — the Go toolchain rejected both files, breaking all builds.
- Phantom `nz-common` dependency in `go.mod` — directory did not exist; removed from require block and replace directive.
- Message sender comparison bug — frontend compared `senderId === "me"` instead of against the real user FLT from `/auth/status`.
- Search filter `useEffect` dependency array — `searchTerm`, `priceMin`, `priceMax` were missing; filters required a manual click to apply.
- Null-unsafe image array access in `ListingCard` — changed to optional chaining (`images?.length`).
- `imagesJSON` marshal error was silently swallowed in `listing_repo.go`.
- Variable redeclaration (`:=` → `=`) in `listing_repo.go` after error variable was already declared.
- `/auth/status` was behind `RequireLogin()` middleware, causing redirects for unauthenticated frontend status checks.
- Dockerfile referenced `../nz-common` and `../realme-go` from parent directory; `realme-go` lives at `packages/realme-go` within the repo.
- LICENSE link in README pointed to `../../LICENSE` (wrong path).

### Changed
- Dockerfile rewritten to use Go workspace (`go.work`) correctly; removed stale parent-directory COPY instructions.
- `realme-go` session store now uses `SESSION_SECRET` env var when set, falling back to `EntityID` only in dev/test.

---

## [0.1.0] — 2026-05-17

### Added
- Initial implementation: core models, services, handlers, and infrastructure.
- RealMe SAML 2.0 integration (MTS environment) via `packages/realme-go`.
- PostgreSQL schema with full-text trigram search support.
- Browse and search listings with category, region, and price filters.
- Private messaging between authenticated users.
- Reviews and ratings on listings.
- Docker Compose local development setup (PostgreSQL, Redis, NATS).
- Next.js 14 TypeScript frontend with listings browse, detail, create, and messages pages.

[Unreleased]: https://github.com/tpt-nz/tpt-marketplace-nz/compare/v0.1.0...HEAD
[0.1.0]: https://github.com/tpt-nz/tpt-marketplace-nz/releases/tag/v0.1.0
