# @wtfstudios/rng

Provably fair random number generation library for casino/gaming certification. Pure functions with zero framework dependencies — only `node:crypto`.

## Structure

```
libs/rng/
├── src/
│   ├── index.ts                  # Public API barrel export
│   ├── types.ts                  # GameSeedInfo, VerifiableResult, BatchVerifiableResult
│   ├── provably-fair.ts          # Pure functions — the auditable core
│   └── provably-fair.spec.ts     # 31 tests including test vectors & distribution check
├── package.json                  # Zero runtime deps (only tslib)
├── tsconfig.json / lib / spec
├── jest.config.cts / .spec.swcrc
└── eslint.config.mjs
```

## Exported Functions

| Function | Purpose |
|---|---|
| `generateServerSeed()` | 256-bit cryptographic random seed |
| `generateClientSeed()` | 128-bit cryptographic random seed |
| `hashServerSeed(seed)` | SHA-256 pre-commitment hash |
| `generateRandomNumber(server, client, nonce)` | Single provably fair number in [0,1) |
| `generateRandomNumbers(server, client, nonce, count)` | Batch generation with incremented nonces |
| `verifyRandomNumber(server, client, nonce, claimed)` | Verify single result |
| `verifyRandomNumbers(server, client, nonce, claimed[])` | Verify batch results |
| `computeCombinedHash(server, client, nonce)` | Unique fingerprint for audit trail |
| `generateVerifiableResult(server, client, nonce)` | Single result + full proof data |
| `generateVerifiableBatch(server, client, nonce, count)` | Batch results + full proof data |
| `createSeedPair(clientSeed?)` | Generate a new server+client seed pair |

## Algorithm

1. Compute `HMAC-SHA256` with `serverSeed` as key and `clientSeed:nonce` as message
2. Take the first 4 bytes (8 hex chars) of the resulting hash
3. Interpret as a 32-bit unsigned integer
4. Divide by `2^32` to normalize to `[0, 1)` range

This is deterministic: the same inputs always produce the same output, enabling independent verification by any party.

## Provably Fair Properties

- **Pre-commitment**: Server seed hash (SHA-256) is shared with the player before the game starts, proving the server cannot change the seed after the fact
- **Client verification**: Players can verify results offline using revealed seeds
- **Non-repudiation**: Server cannot change results without changing the seed/nonce
- **Cryptographic binding**: HMAC ties result to all three components (server seed, client seed, nonce)

## Usage

```typescript
import {
  createSeedPair,
  generateRandomNumber,
  generateVerifiableBatch,
  hashServerSeed,
  verifyRandomNumbers,
} from '@wtfstudios/rng';

// 1. Create a seed pair for a new player session
const { serverSeed, serverSeedHash, clientSeed } = createSeedPair();
// Share serverSeedHash with the player (pre-commitment)

// 2. Generate random numbers for a game round
const batch = generateVerifiableBatch(serverSeed, clientSeed, nonce, 12);
// batch.results = [0.123, 0.456, ...] — 12 random numbers in [0, 1)

// 3. Player verification (after seed rotation reveals serverSeed)
const isValid = verifyRandomNumbers(serverSeed, clientSeed, nonce, batch.results);
// isValid = true
```

## Design Decisions

- **Pure functions** instead of `@Injectable()` class — no framework coupling, fully auditable for SHA-256 licensing certification
- **Divides by `2^32`** (`0x100000000`) for proper `[0, 1)` range (never returns exactly `1.0`)
- **`createSeedPair()`** convenience function replaces what was previously a full CQRS command
- **Verification** uses `Number.EPSILON * 1000` instead of a magic constant
