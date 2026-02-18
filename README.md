# WTF Studios Monorepo

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

WTF Studios Monorepo is a **Remote Gaming System (RGS)** platform for game integration and real-money gaming operations. Built with NX, NestJS, Next.js, Prisma, Kafka, and containerized services following Clean Architecture and CQRS patterns.

### RGS Architecture

```
┌─────────────────┐     ┌────────────────────────┐
│   Game Client   │────▶│  service-game-gateway  │
│ (web-game-*)    │     │       (RGS)            │
└─────────────────┘     └────────────────────────┘
        │                         │
        │                         ▼
        │               ┌─────────────────────────┐     ┌─────────────────┐
        │               │ service-game-aggregator │────▶│   Merchant API  │
        │               │    (Transaction Hub)    │     │   (Webhook)     │
        │               └─────────────────────────┘     └─────────────────┘
        │                         │
        ▼                         ▼
┌─────────────────┐     ┌──────────────────────┐
│   game-client   │     │    Kafka / Redis     │
│     (SDK)       │     │   (Message Queue)    │
└─────────────────┘     └──────────────────────┘
```

## First Time Setup

```bash
# 1. Clone the repository and install dependencies
npm install

# 2. Copy the environment file and adjust values if needed
cp .env.example .env

# 3. For web-game-integration, copy its own env file
cp apps/web-game-integration/.env.example apps/web-game-integration/.env

# 4. Start infrastructure services (PostgreSQL, Redis, Kafka, Zookeeper)
docker-compose up -d

# 5. Generate Prisma clients for all databases
npm run prisma:generate

# 6. Run database migrations
npm run prisma:migrate:dev
```

> **Note**: The default values in `.env.example` are configured for local development and work out of the box with `docker-compose`. For production, generate new encryption keys — see [Security Configuration](#security-configuration).

## Key Commands

### Development
```bash
# Start infrastructure services
docker-compose up -d

# Generate Prisma clients (required after schema changes)
npm run prisma:generate

# Run database migrations
npm run prisma:migrate:dev

# For development with live code reloading in Docker
docker-compose up --build
```

### Running Applications
```bash
# NestJS Microservices
nx serve service-game-aggregator     # Transaction aggregator service (port 1180)
nx serve service-game-gateway        # RGS gateway service (port 1380)

# Next.js Web Applications
nx dev web-game-template --turbopack  # Game template (port 3000)
nx dev web-game-integration --turbopack  # Game integration UI (port 3000)
```

### Testing & Quality
```bash
# Build all applications
npm run build

# Run all tests
npm run test

# Run specific tests
nx test service-game-aggregator
nx test service-game-gateway
nx test game-client

# Linting
npm run lint
```

### Running E2E Tests

E2E tests run against a **locally-served** application backed by Dockerized infrastructure. Nx serves the application locally so the test harness's fake merchant server on `localhost:3001` is reachable by the service.

Application services have a `profiles: ["services"]` tag in `docker-compose.yml`, so `docker compose up -d` only starts infrastructure. Use `docker compose --profile services up -d` when you need the full stack in Docker.

**Step 1: Install dependencies**
```bash
npm ci
```

**Step 2: Create environment file**
```bash
cp .env.example .env
```

**Step 3: Start infrastructure** (PostgreSQL, Redis, Kafka, Zookeeper + DB migrations)
```bash
docker compose up -d
```

**Step 4: Run e2e tests**
```bash
NODE_OPTIONS="--no-experimental-strip-types" npx nx run service-game-aggregator-e2e:e2e
```

> **Why `--no-experimental-strip-types`?** Node 24+ executes `.ts` files natively. When Jest loads `jest.config.ts`, Node detects ESM syntax and reparses it as an ES module, where `__dirname` is not available. This flag disables native TypeScript execution so Jest handles transpilation via SWC instead.

**Cleanup:**
```bash
docker compose down
```

## Architecture & Multi-Database Setup

### Database Architecture
The project uses a **multi-database setup** with separate Prisma schemas and clients:

| Database | Environment Variable | Service |
|----------|---------------------|---------|
| Aggregator DB | `DATABASE_URL_AGGREGATOR` | service-game-aggregator |
| Gateway DB | `DATABASE_URL_GAME_GATEWAY` | service-game-gateway |
| League DB | `DATABASE_URL_LEAGUE` | service-league-management (deprecated) |

### Prisma Client Generation
Each database has its own generated client:
- `libs/db-client-aggregator/` - Generated from `libs/prisma/client-aggregator/schema.prisma`
- `libs/db-client-game-gateway/` - Generated from `libs/prisma/client-game-gateway/schema.prisma`
- `libs/db-client-league-management/` - Generated from `libs/prisma/client-league-management/schema.prisma`

**CRITICAL**: Always run `npm run prisma:generate` after modifying any Prisma schema files.

### Service Communication
- **Kafka** for async message queuing between services (transaction events)
- **Redis** for caching (configured, ready for use)
- **HTTP** for synchronous service-to-service and merchant webhook calls
- **HMAC-SHA256** for merchant request authentication

## Project Structure

### Applications (`apps/`)

| Application | Description | Port |
|-------------|-------------|------|
| `service-game-aggregator/` | Transaction aggregator - handles merchant webhooks, transaction processing | 1180 |
| `service-game-gateway/` | RGS Gateway - session management, wallet operations, game rounds | 1380 |
| `service-league-management/` | League operations (deprecated - functionality moving to aggregator) | 1280 |
| `web-game-template/` | Next.js 16 + React 19 game template for building RGS-integrated games | 3000 |
| `web-game-integration/` | Next.js web application for game integration management | 3000 |
| `*-e2e/` | Playwright end-to-end test suites for each application | - |

### Libraries (`libs/`)

| Library | Description |
|---------|-------------|
| `game-client/` | **RGS Client SDK** - TypeScript client for game-to-RGS communication |
| `game-client/react` | React hooks and components (Balance, useBalancePolling, useBet) |
| `common/` | Shared utilities, types, decorators, and infrastructure code |
| `db-client-*/` | Generated Prisma clients (DO NOT manually edit) |
| `prisma/` | Database schemas and migration files |

### Game Client SDK (`@wtfstudios/game-client`)

The game-client library provides everything needed to integrate a game with the RGS:

```typescript
import { GameClient } from '@wtfstudios/game-client';
import { Balance, useBalancePolling } from '@wtfstudios/game-client/react';

// Initialize client
const client = new GameClient({
  hash: sessionHash,  // Encrypted session token from URL
  url: rgsUrl         // service-game-gateway URL
});

// Authenticate session
const session = await client.authenticate();

// Place bet
const betResult = await client.placeBet({ amount: 10 });

// End round with win
const roundResult = await client.endRound({
  round_id: betResult.round_id,
  win_amount: 50
});

// Get balance
const balance = await client.getBalance();
```

## Security Configuration

The RGS uses AES-256-CBC encryption for session tokens:

```bash
# .env configuration
ENCRYPTION_ALGORITHM=aes-256-cbc
ENCRYPTION_KEY=<32-byte-hex-key>  # Generate: node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
ENCRYPTION_IV=<16-byte-hex-iv>    # Generate: node -e "console.log(require('crypto').randomBytes(16).toString('hex'))"
IS_SESSION_ENCRYPTED=true         # Enable in production
```

Merchant webhook authentication uses HMAC-SHA256 signatures with headers:
- `x-merchant-id` - Merchant identifier
- `x-timestamp` - Request timestamp
- `x-nonce` - Unique request identifier
- `x-sign` - HMAC signature

## Infrastructure Services

When developing locally, ensure these services are running via `docker-compose up -d`:

| Service | Local Port | Description |
|---------|------------|-------------|
| PostgreSQL | 1000 | Creates aggregator, gateway, and league databases |
| Redis | 1010 | Caching and session storage |
| Kafka | 1020 | Message queue for async events |
| Kafka UI | 1023 | Web UI for Kafka monitoring |
| Zookeeper | 1030-1033 | Kafka coordination (client, peer, leader, admin) |

## Development Workflow

1. **Database Changes**:
   - Modify schema in `libs/prisma/client-*/schema.prisma`
   - Run `npm run prisma:generate` to update clients
   - Run `npm run prisma:migrate:dev` to apply migrations

2. **Service Development**:
   - Use `nx serve <service-name>` for hot reloading
   - Services auto-restart on code changes
   - Check service health endpoints: `GET /health`

3. **Game Development**:
   - Use `web-game-template` as a starting point
   - Import `@wtfstudios/game-client` for RGS integration
   - Use React components from `@wtfstudios/game-client/react`

4. **Frontend Development**:
   - Use `nx dev <app-name> --turbopack` for fast rebuilds
   - Configured with Tailwind CSS

## Environment Configuration

Copy `.env.example` to `.env` and configure:

```bash
# Database URLs
DATABASE_URL_AGGREGATOR=postgresql://postgres:password@127.0.0.1:1000/aggregator
DATABASE_URL_GAME_GATEWAY=postgresql://postgres:password@127.0.0.1:1000/gateway

# Service URLs
GAME_AGGREGATOR_URL=http://localhost:1180/api/transactions/wtf
GAME_GATEWAY_URL=http://localhost:1380/gateway

# Kafka
KAFKA_BROKERS=127.0.0.1:1020
KAFKA_GROUP_ID=wtfstudios

# Redis
RGS_REDIS_URL=redis://:@127.0.0.1:1010

# Security (generate new keys for production!)
ENCRYPTION_KEY=<your-32-byte-hex-key>
ENCRYPTION_IV=<your-16-byte-hex-iv>
```

## API Endpoints

### service-game-gateway (RGS)

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/wallet/authenticate` | POST | Validate session hash, return session details |
| `/wallet/balance` | GET | Get player balance from merchant |
| `/wallet/play` | POST | Place a bet, create game round |
| `/wallet/end-round` | POST | Complete round with win amount |
| `/wallet/event` | POST | Track game events |
| `/health` | GET | Service health check |

### service-game-aggregator

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/transactions/wtf` | POST | Process transaction requests (BET, WIN, BALANCE, REFUND) |
| `/api/merchants` | CRUD | Merchant management |
| `/api/games` | CRUD | Game configuration |
| `/api/sessions` | POST | Create game sessions |
| `/health` | GET | Service health check |

## Deployment Notes

- All services include Dockerfile configurations
- Uses multi-stage builds for optimized production images
- Prisma clients are generated during build process
- Environment variables must be configured for each deployment target
- Kafka UI connects to local, staging, and production clusters

## Deprecated

- `service-league-management` - League functionality is being consolidated into other services