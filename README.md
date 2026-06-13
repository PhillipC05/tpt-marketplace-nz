# TPT Marketplace NZ - Verified P2P Marketplace

A peer-to-peer marketplace application with RealMe-based verified identity. Buyers and sellers transact
with confidence knowing all users are authenticated via RealMe, with high-value categories
(vehicles, property, services) requiring verified identity.

## Features

- **RealMe Authentication**: All users must log in via RealMe. High-value categories require verified (RealMe Verified) identity.
- **Category Gates**: Vehicles, Property, and Services categories are flagged as high-value and require verified seller identity.
- **Browse & Search**: Full-text search across listings with filters for category, region, and price range.
- **Private Messaging**: Authenticated buyers can contact sellers via an in-app messaging system.
- **Reviews & Ratings**: Verified buyers can leave reviews on listings.
- **Pagination**: Results are paginated with 20 listings per page.

## Tech Stack

- **Backend**: Go with chi router, pgx for PostgreSQL
- **Frontend**: Next.js 14 with TypeScript
- **Auth**: RealMe SAML integration via `realme-go`
- **Database**: PostgreSQL with full-text search support

## Quick Start

### Prerequisites

- Go 1.23+
- Node.js 18+
- PostgreSQL 15+
- RealMe certificates (or mock IdP for development)

### Backend

```bash
# Set the database URL
export DATABASE_URL="postgres://tptnz:tptnz_dev@localhost:5432/tptnz?sslmode=disable"

# Run database migrations
psql $DATABASE_URL -f migrations/001_init.sql

# Start the API server
go run ./cmd/server
```

The API server starts on `http://localhost:8080`.

### Frontend

```bash
cd web

# Install dependencies
npm install

# Start the development server
NEXT_PUBLIC_API_URL=http://localhost:8080 npm run dev
```

The frontend starts on `http://localhost:3000`.

## API Endpoints

### Authentication

| Method | Path              | Description                |
|--------|-------------------|----------------------------|
| GET    | /health           | Health check               |
| GET    | /auth/login       | Initiate RealMe login      |
| GET    | /auth/callback    | RealMe SAML callback       |
| GET    | /auth/logout      | Logout                     |
| GET    | /auth/metadata    | SAML metadata              |
| GET    | /auth/status      | Current auth status        |

### Listings

| Method | Path                       | Description                       |
|--------|----------------------------|-----------------------------------|
| GET    | /listings                  | Browse/search listings            |
| GET    | /listings/categories       | Get available categories          |
| GET    | /listings/{id}             | Get listing details               |
| POST   | /listings                  | Create listing (auth required)    |
| PUT    | /listings/{id}/status      | Update listing status (owner)     |
| DELETE | /listings/{id}             | Delete listing (owner)            |
| POST   | /listings/{id}/reviews     | Add review (auth required)        |
| GET    | /my-listings               | Get user's listings (auth)        |

### Messages

| Method | Path                                               | Description                     |
|--------|----------------------------------------------------|---------------------------------|
| GET    | /messages                                          | Get inbox (auth required)       |
| POST   | /messages                                          | Send message (auth required)    |
| GET    | /messages/conversation/{listingId}/{otherUserId}   | Get conversation thread         |

## Verification Gates

The marketplace implements a tiered verification system:

1. **Browse**: No authentication required - anyone can view listings.
2. **Create Listings**: Requires RealMe login (any assurance level).
3. **High-Value Categories**: Vehicles, Property, and Services require RealMe Verified identity (Assurance Level 3+).
4. **Messaging**: Requires RealMe login to send or receive messages.
5. **Reviews**: Requires RealMe login to leave reviews.

## High-Value Categories

The following categories require verified identity:

| Category   | Icon | Requires Verification |
|------------|------|----------------------|
| Vehicles   | 🚗   | Yes                  |
| Property   | 🏠   | Yes                  |
| Services   | 🔧   | Yes                  |
| Electronics| 💻   | No                   |
| Agriculture| 🌾   | No                   |
| Jobs       | 💼   | No                   |
| Other      | 📦   | No                   |

## RealMe Registration

To use this app with real RealMe identities (ITE or Production environments),
you must register a Service Provider with the Department of Internal Affairs.

### MTS (Messaging Test Site) — Development

1. Generate a self-signed certificate and key:
   ```bash
   mkdir -p certs
   openssl req -x509 -nodes -days 365 -newkey rsa:2048 \
     -keyout certs/sp.key -out certs/sp.crt \
     -subj "/CN=localhost" -addext "subjectAltName=DNS:localhost"
   ```

2. In MTS, no formal registration is needed — use the mock IdP in
   `packages/realme-go/testenv/` for local development.

3. Start the mock IdP:
   ```bash
   cd packages/realme-go
   go run ./testenv/ -addr :8081
   ```

4. Configure the app to use the mock IdP:
   ```bash
   REALME_IDP_METADATA_URL=http://localhost:8081/metadata
   ```

### ITE (Integration Test Environment) — Pre-Production

1. Log in to the [RealMe Developer Portal](https://developers.realme.govt.nz/)
   and register a new service.
2. Submit your SP metadata XML (available at `GET /auth/metadata`) to DIA.
3. DIA will provide the ITE IdP metadata URL.
4. Generate a proper certificate (not self-signed) using the naming convention:
   `ite.{service-name}.{org-domain}.nz`
5. Configure environment variables:
   ```bash
   REALME_ENVIRONMENT=ite
   REALME_CERT_FILE=certs/ite.sp.crt
   REALME_KEY_FILE=certs/ite.sp.key
   REALME_IDP_METADATA_URL=<DIA-provided-ITE-url>
   ```

### Production

Follow the ITE steps above, substituting:
```bash
REALME_ENVIRONMENT=production
REALME_CERT_FILE=certs/prod.sp.crt
REALME_KEY_FILE=certs/prod.sp.key
REALME_IDP_METADATA_URL=<DIA-provided-prod-url>
```

## License

See the [LICENSE](../../LICENSE) file for details.