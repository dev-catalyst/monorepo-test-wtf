# WTF Studios Monorepo

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

WTF Studios Monorepo is a microservices-based platform for game integration and league management built with NX, NestJS, Next.js, Prisma, and containerized services.

## Key Commands

### Development Setup
```bash
# Install dependencies and generate Prisma clients
npm install

# Start infrastructure services (PostgreSQL, Redis, Kafka, Zookeeper)
docker-compose up -d

# Generate Prisma clients for all databases
npm run prisma:generate

# Run database migrations
npm run prisma:migrate:dev

# For development with live code reloading in Docker
docker-compose up --build
```

### Running Applications
```bash
# NestJS Microservices
nx serve service-game-aggregator     # Game integration service (port 1180)
nx serve service-game-gateway        # Game gateway service (port 1380)
nx serve service-league-management   # League management service (port 1280)

# Next.js Web Application
nx dev web-game-integration --turbopack  # Web UI (port 3000)
```

### Testing & Quality
```bash
# Build all applications
npm run build

# Run all tests
npm run test

# Run specific tests
nx test service-game-aggregator
nx test service-league-management
nx test web-game-integration

# Run E2E tests
nx e2e service-game-aggregator-e2e
nx e2e service-league-management-e2e
nx e2e web-game-integration-e2e

# Linting
npm run lint
```

## Architecture & Multi-Database Setup

### Database Architecture
The project uses a **multi-database setup** with separate Prisma schemas and clients:

- **Game Gateway DB** (`DATABASE_URL_GAME_GATEWAY`) - Used by `service-game-gateway`
- **Integration DB** (`DATABASE_URL_AGGREGATOR`) - Used by `service-game-aggregator`
- **League DB** (`DATABASE_URL_LEAGUE`) - Used by `service-league-management`

### Prisma Client Generation
Each database has its own generated client:
- `libs/db-client-aggregator/` - Generated from `libs/prisma/client-aggregator/schema.prisma`
- `libs/db-client-game-gateway/` - Generated from `libs/prisma/client-game-gateway/schema.prisma`
- `libs/db-client-league-management/` - Generated from `libs/prisma/client-league-management/schema.prisma`

**CRITICAL**: Always run `npm run prisma:generate` after modifying any Prisma schema files.

### Service Communication
- **Kafka** for async message queuing between services
- **Redis** for caching and session management
- Services communicate via HTTP APIs and Kafka topics

## Project Structure

### Applications (`apps/`)
- `service-game-aggregator/` - NestJS microservice for game data aggregation
- `service-game-gateway/` - NestJS microservice for game gateway functionality
- `service-league-management/` - NestJS microservice for league operations
- `web-game-integration/` - Next.js web application with Tailwind CSS
- `*-e2e/` - Playwright end-to-end test suites for each application

### Libraries (`libs/`)
- `common/` - Shared utilities, types, and common functionality
- `db-client-*/` - Generated Prisma clients (DO NOT manually edit)
- `prisma/` - Database schemas and migration files

## Infrastructure Services

When developing locally, ensure these services are running via `docker-compose up -d`:

- **PostgreSQL**: localhost:1000 (creates integration, league, and gateway databases)
- **Redis**: localhost:1010
- **Kafka**: localhost:1020
- **Kafka UI**: localhost:1023
- **Zookeeper**: localhost:1030-1033 (client, peer, leader, admin ports)

## Development Workflow

1. **Database Changes**:
    - Modify schema in `libs/prisma/client-*/schema.prisma`
    - Run `npm run prisma:generate` to update clients
    - Run `npm run prisma:migrate:dev` to apply migrations

2. **Service Development**:
    - Use `nx serve <service-name>` for hot reloading
    - Services auto-restart on code changes
    - Check service health endpoints for debugging

3. **Frontend Development**:
    - Use `nx dev web-game-integration --turbopack` for fast rebuilds
    - Configured with Tailwind CSS and Redux Toolkit

## Environment Configuration

Copy `.env.example` to `.env` and configure:
- Database URLs for each service
- Kafka/Redis connection details
- Service port configurations
- External game URLs and API endpoints

## Deployment Notes

- All services include Dockerfile configurations
- Uses multi-stage builds for optimized production images
- Prisma clients are generated during build process
- Environment variables must be configured for each deployment target