# Contributing to TPT Marketplace NZ

Thanks for your interest in contributing. This is an open-source project — bug reports, fixes, and improvements are welcome.

## Getting Started

1. Fork the repository and clone your fork.
2. Follow the **Quick Start** steps in [README.md](README.md) to run the project locally.
3. Create a feature branch from `main`:
   ```bash
   git checkout -b feat/your-feature
   ```

## Development Setup

### Prerequisites

- Go 1.23+
- Node.js 18+
- Docker (for PostgreSQL, Redis, NATS via `docker compose up`)
- RealMe mock IdP for local auth (included at `packages/realme-go/testenv/`)

### Running locally

```bash
# Start infrastructure
docker compose up -d db

# Generate SP certificate (first time only)
mkdir -p certs
openssl req -x509 -nodes -days 365 -newkey rsa:2048 \
  -keyout certs/sp.key -out certs/sp.crt \
  -subj "/CN=localhost" -addext "subjectAltName=DNS:localhost"

# Copy and fill in environment variables
cp .env.example .env

# Run database migration
psql $DATABASE_URL -f migrations/001_init.sql

# Start mock RealMe IdP
go run ./packages/realme-go/testenv/ -addr :8081

# Start Go API
go run ./cmd/server

# Start Next.js frontend (separate terminal)
cd web && npm install && npm run dev
```

### Running tests

```bash
# Go tests
go test ./...

# Frontend type-check
cd web && npm run build
```

## Code Style

- **Go**: Standard `gofmt` formatting. Run `golangci-lint run` before submitting (config at `.golangci.yml`).
- **TypeScript**: `strict: true` is enforced. No `any` casts without a comment explaining why.
- No new comments unless the reasoning is non-obvious from the code.

## Pull Requests

- Keep PRs focused — one concern per PR.
- Include a clear description of what changed and why.
- If you're fixing a bug, reference any relevant issue.
- All Go code must build cleanly: `go build ./...`
- Frontend must type-check cleanly: `cd web && npm run build`

## RealMe Integration

This project integrates with the New Zealand Government's RealMe identity service. The `packages/realme-go` directory contains the SAML 2.0 SP implementation. When modifying auth flows:

- Test against the local mock IdP first (`packages/realme-go/testenv/`).
- Do not commit real RealMe certificates or private keys — they are `.gitignore`d.
- The ITE (Integration Test Environment) requires registration with the Department of Internal Affairs.

## License

By contributing, you agree that your contributions will be licensed under the [MIT License](LICENSE).
