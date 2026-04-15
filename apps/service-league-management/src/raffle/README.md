# Raffle Module

The raffle module integrates with the [Smartico](https://smartico.ai) gamification platform to reward players with raffle tickets instead of real-money payouts.

## How It Works

When **raffle mode** is enabled (`RAFFLE_MODE_ENABLED=true`), the league management service switches from real-money settlement to a ticket-based reward model:

1. **Bet placement** — The aggregator wallet call (BET) is skipped. The player's bet is recorded, but no money is deducted.
2. **Game settlement** — The aggregator wallet call (WIN) is also skipped. Instead of crediting winnings, the system rewards raffle tickets to winning players.
3. **Ticket distribution** — Tickets are sent to Smartico, which manages the actual raffle draw and prize distribution on its platform.

### Sequence

```
Player wins game
       |
       v
LiveLeagueSettleGameCommand (raffle mode, amount > 0)
       |
       v
RewardRaffleTicketsCommand
  - Idempotency check (skip if transactionId exists)
  - Create RaffleTicket record (status: "pending")
  - Enqueue BullMQ job (SEND_RAFFLE_TICKETS_JOB)
       |
       v
RaffleProcessor (async, via BullMQ)
  - Verify record exists (guard against transaction rollback)
  - POST to Smartico API: /api/external/raffle/tickets/v1
  - On success: update status to "sent"
  - On failure: retry up to 5x with exponential backoff
  - On final failure: update status to "failed"
```

### Settlement Job

The `LiveLeagueSettleProcessor` runs as a BullMQ repeatable job (scheduled every minute by `LiveLeagueSettleScheduler`), fetching pending league rounds and settling them via the betting gateway's race results. For winning rounds in raffle mode, settlement triggers ticket rewards instead of wallet credits.

## Architecture

```
raffle/
  application/
    boundaries/
      raffle-ticket-repository.interface.ts  # Repository contract
      smartico-gateway.interface.ts          # Gateway contract
    commands/
      reward-raffle-tickets.command.ts       # CQRS command (creates record + queues job)
  domain/
    entities/
      raffle-ticket.entity.ts               # Domain entity
    types/
      smartico.types.ts                      # Smartico API payload types
  infrastructure/
    gateway/
      smartico.gateway.ts                    # HTTP client (uses NestJS HttpModule)
    persistance/
      raffle-ticket.mapper.ts               # DB <-> domain mapping
      raffle.repository.ts                   # Prisma repository
    queue/
      raffle.processor.ts                    # BullMQ worker
  raffle.module.ts                           # Module definition
```

## Smartico API

The gateway calls Smartico's raffle ticket endpoint:

```
POST /api/external/raffle/tickets/v1
Authorization: <SMARTICO_TOKEN>

{
  "eid": "<transactionId>",
  "raffle_id": <SMARTICO_RAFFLE_ID>,
  "ext_brand_id": "<SMARTICO_BRAND_ID>",
  "users": [
    {
      "ext_user_id": "<playerId>",
      "tickets_count": <RAFFLE_REWARD_TICKETS>
    }
  ]
}
```

## Database

The `raffle_tickets` table tracks every ticket reward:

| Column         | Type     | Notes                           |
|----------------|----------|---------------------------------|
| id             | TEXT PK  | UUID                            |
| player_id      | TEXT     | Indexed                         |
| race_id        | TEXT     | Indexed                         |
| tickets        | INTEGER  | Number of tickets awarded       |
| status         | TEXT     | `pending`, `sent`, or `failed`  |
| transaction_id | TEXT     | Unique, used for idempotency    |
| created_at     | DATETIME | Auto-set                        |
| updated_at     | DATETIME | Auto-updated                    |

## Configuration

| Environment Variable     | Description                          | Default                      |
|--------------------------|--------------------------------------|------------------------------|
| `RAFFLE_MODE_ENABLED`   | Enable raffle mode (disables wallet) | `false`                      |
| `RAFFLE_REWARD_TICKETS` | Tickets awarded per win              | `10`                         |
| `SMARTICO_BASE_URL`     | Smartico API base URL                | `https://apis7.smartico.ai`  |
| `SMARTICO_TOKEN`        | Smartico API auth token              | Required when raffle enabled |
| `SMARTICO_RAFFLE_ID`    | Raffle campaign ID in Smartico       | Required when raffle enabled |
| `SMARTICO_BRAND_ID`     | Brand identifier in Smartico         | Required when raffle enabled |
| `RGS_REDIS_URL`         | Redis connection for BullMQ          | Required                     |

## Idempotency

Two layers prevent duplicate ticket distribution:

1. **Database** — `transaction_id` has a UNIQUE constraint. A duplicate `RewardRaffleTicketsCommand` call with the same `transactionId` is detected and skipped.
2. **BullMQ** — The job uses `transactionId` as its `jobId`. BullMQ deduplicates jobs with the same ID.

## Error Handling

- The BullMQ processor retries up to **5 times** with **exponential backoff** (starting at 2s).
- Only the final failed attempt marks the record as `failed`.
- If the Smartico env vars (`SMARTICO_RAFFLE_ID`, `SMARTICO_BRAND_ID`) are missing, the processor throws immediately with a clear error message.
- If the DB record no longer exists (e.g., parent transaction rolled back), the processor logs a warning and skips the job.
