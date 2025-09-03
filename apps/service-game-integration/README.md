# WTF Monorepo // service-game-integration

Service-Game-Integration Architecture

Clean Architecture Implementation

Domain-Driven Design - Separates business logic from infrastructure using layered architecture:
- domain/entities - Pure business objects (Game entity)
- application/commands - Business use cases with transaction handling
- infrastructure/api - HTTP controllers and external interfaces
- infrastructure/persistence - Database repositories

CQRS Pattern

Command Query Separation - Separates read and write operations:
- Commands handle state changes (InitGameSessionCommand)
- Queries handle data retrieval (ListGamesQuery)
- Different tokens for dependency injection (CommandToken, QueryToken)

Dependency Injection Strategy

Token-based DI - Uses custom tokens instead of class references:
- DIToken for infrastructure services
- CommandToken/QueryToken for application services
- Enables easier testing and loose coupling

Request Scoping

Per-Request Isolation - Commands are scoped to individual requests:
- @Injectable({ scope: Scope.REQUEST }) on commands
- Ensures data isolation between concurrent requests

Transaction Management

Automatic Transaction Handling - Built into command base class:
- Auto-starts transaction before command execution
- Auto-commits on success, rollbacks on failure
- Database context manages transaction lifecycle

Observability & Security

Comprehensive Logging - Multiple logging layers:
- ClsModule with request ID tracking (x-request-id header)
- HTTP request/response interceptors for ingress/egress
- Kafka message logging support
- Security service for sensitive data filtering

Cross-Cutting Concerns

Interceptor Pattern - Global request handling:
- LoggingInterceptor logs all HTTP and RPC requests
- Axios interceptors for external API calls
- Context-aware logging with per-controller loggers


