# Build stage
FROM golang:1.23-alpine AS builder

WORKDIR /app

# Install build dependencies
RUN apk add --no-cache gcc musl-dev

# Copy workspace and module files for layer cache
COPY go.work go.work.sum ./
COPY go.mod ./
COPY packages/realme-go/go.mod packages/realme-go/go.sum ./packages/realme-go/

# Download dependencies
RUN go mod download all

# Copy source
COPY . .

# Build the binary
RUN CGO_ENABLED=0 GOOS=linux go build -o /app/server ./cmd/server

# Runtime stage
FROM alpine:3.19

RUN apk add --no-cache ca-certificates tzdata

WORKDIR /app

COPY --from=builder /app/server .

EXPOSE 8080

CMD ["./server"]