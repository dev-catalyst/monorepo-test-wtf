# WTF Studios Monorepo

A monorepo containing microservices and web applications for game integration and league management.

## 🏗️ Architecture

This project uses:

- **NX** for monorepo management
- **Prisma** for database management with multi-database setup
- **Docker** with docker-compose for local development
- **Kafka** for message queuing
- **Redis** for caching
- **PostgreSQL** for data persistence

## 📁 Project Structure

### Applications

- **`apps/service-game-integration/`** - NestJS microservice for game integration
- **`apps/service-league-management/`** - NestJS microservice for league management
- **`apps/web-game-integration/`** - Next.js web application for game integration UI

### E2E Tests

- **`apps/service-game-integration-e2e/`** - End-to-end tests for game integration service
- **`apps/service-league-management-e2e/`** - End-to-end tests for league management service
- **`apps/web-game-integration-e2e/`** - Playwright E2E tests for web application

### Libraries

- **`libs/common/`** - Shared utilities and common functionality
- **`libs/db-client-integration/`** - Generated Prisma client for integration database
- **`libs/db-client-league-management/`** - Generated Prisma client for league database
- **`libs/prisma/`** - Database schemas and migrations

## 🚀 Getting Started

### Prerequisites

- Node.js 18+
- Docker and Docker Compose
- PostgreSQL (via Docker)

### 1. Install Dependencies

```bash
npm install
```

### 2. Environment Setup

Copy the example environment file and configure it:

```bash
cp .env.example .env
```

Edit `.env` with your specific configuration values.

### 3. Start Infrastructure Services

Start PostgreSQL, Redis, Kafka, and other infrastructure services:

```bash
docker-compose up -d
```

### 4. Database Setup

Generate Prisma clients and run migrations:

```bash
# Generate Prisma clients
npm run prisma:generate

# Run database migrations
npm run prisma:migrate:dev
```

## 🔧 Development Commands

### Build & Test

```bash
# Build all applications
npm run build

# Run tests for all projects
npm run test

# Run linting
npm run lint
```

### Running Applications

#### NX Development Commands

```bash
# Game Integration Service
nx serve service-game-integration

# League Management Service
nx serve service-league-management

# Web Game Integration (Next.js)
nx dev web-game-integration --turbopack

# Run E2E tests
nx e2e service-game-integration-e2e
nx e2e service-league-management-e2e
nx e2e web-game-integration-e2e
```

#### Docker Development

Run the complete stack including services:

```bash
# Start all services
docker-compose up

# Start specific service
docker-compose up service-game-integration
```

### Database Operations

```bash
# Generate Prisma clients
npm run prisma:generate

# Run migrations in development
npm run prisma:migrate:dev

# Deploy migrations to production
npm run prisma:migrate:deploy
```

## 🔗 Service Ports

When running locally:

- **PostgreSQL**: `localhost:1000`
- **Redis**: `localhost:1001`
- **Kafka**: `localhost:1092` (check `.env` for `KAFKA_LOCAL_PORT`)
- **Kafka UI**: `localhost:1090` (check `.env` for `KAFKA_UI_LOCAL_SERVER_PORT`)
- **Zookeeper**: `localhost:2181` (check `.env` for `ZOOKEEPER_LOCAL_CLIENT_PORT`)
- **Game Integration Service**: `localhost:1180` (check `.env` for `GAME_INTEGRATION_HTTP_PORT`)
- **League Management Service**: `localhost:1280` (check `.env` for `LEAGUE_MANAGEMENT_HTTP_PORT`)
- **Web Game Integration**: `localhost:3000` (Next.js default)

## 🗄️ Database Configuration

The project uses a multi-database setup:

- **Integration Database**: Used by `service-game-integration`
- **League Database**: Used by `service-league-management`

Each database has its own Prisma schema and generated client located in the `libs/` directory.

## 🧪 Testing

```bash
# Run unit tests
nx test service-game-integration
nx test service-league-management
nx test web-game-integration

# Run E2E tests
nx e2e service-game-integration-e2e
nx e2e service-league-management-e2e
nx e2e web-game-integration-e2e
```

## 📦 Available Scripts

| Script                          | Description                            |
| ------------------------------- | -------------------------------------- |
| `npm run build`                 | Build all applications                 |
| `npm run test`                  | Run all tests                          |
| `npm run lint`                  | Run linting across all projects        |
| `npm run prisma:generate`       | Generate all Prisma clients            |
| `npm run prisma:migrate:dev`    | Run database migrations in development |
| `npm run prisma:migrate:deploy` | Deploy migrations to production        |

## 🐳 Docker Support

All services include Dockerfile configurations for containerized deployment. The docker-compose.yml provides a complete local development environment.

## 🔧 Development Tips

1. **NX Commands**: Use `nx` commands for better performance and caching
2. **Database Changes**: Always run `npm run prisma:generate` after schema changes
3. **Infrastructure**: Ensure Docker services are running before starting applications
4. **Environment Variables**: Check `.env.example` for required configuration
