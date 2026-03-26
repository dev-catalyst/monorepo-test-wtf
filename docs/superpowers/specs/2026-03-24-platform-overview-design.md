# WTF Studios — Remote Gaming Platform

## The Problem

Building real-money games is one of the hardest challenges in online entertainment. Every new game typically means rebuilding payments, player sessions, security, and compliance from the ground up. Regulations demand that every outcome is provably fair and every transaction is fully auditable. Integrating with casino operators (merchants) requires handling multiple currencies, signed communications, and real-time balance tracking. The result: months of engineering before a single player ever sees the game.

## Our Solution

WTF Studios built a platform that handles all the hard parts — money movement, session management, fairness verification, security, and merchant integration — so game creators only focus on what matters: the game itself. Using our ready-made toolkit, a new game can go from concept to production in days, not months. Everything a real-money game needs is already built, tested, and running.

## How It Works

The platform is made up of three layers, each with a clear responsibility:

### The Wallet Engine

This is the financial backbone of the platform. Every bet, every win, every balance check flows through here. It communicates directly with casino operators using secure, signed messages — ensuring that money moves correctly and every transaction is recorded for compliance. If something goes wrong, it handles refunds and emergency shutdowns automatically.

### The Session Hub

When a player opens a game, the Session Hub takes over. It authenticates the player using encrypted session tokens, manages the lifecycle of each game round (bet placed, game played, outcome settled), and enforces rate limits and security checks in real time. It also manages the cryptographic seeds that make every game outcome independently verifiable.

### The Game Toolkit

This is what game developers actually use. It is a set of ready-made building blocks — a client library, UI components, and a starter template — that handle all communication with the platform. A developer wraps their game in our provider, calls simple methods like "place bet" and "end round," and the toolkit handles authentication, balance updates, and event tracking behind the scenes.

## How the Pieces Connect

*Diagram brief for designer:*

Create a layered left-to-right flow with three distinct zones separated by clear boundaries:

```
┌── Casino Side ──────┐     ┌── WTF Studios Cloud ──────────┐     ┌── Partner Side ──┐
│                      │     │                                │     │                   │
│  👤 Players          │     │   Session Hub                  │     │  Partner Game A   │
│                      │     │   Wallet Engine                │     │  Partner Game B   │
│  Casino Platform A  ─┼────→│                                │←───┼─ (use our API)    │
│  Casino Platform B  ─┼────→│   🎮 Our Game 1               │     │                   │
│  Casino Platform C  ─┼────→│   🎮 Our Game 2               │     └───────────────────┘
│                      │     │   (built with Game Toolkit)    │
└──────────────────────┘     └────────────────────────────────┘
```

**Casino Side (left zone):**
- Multiple casino platforms shown as separate cards/blocks
- Player icons sitting inside/above the casino blocks — casinos are the entry point for players
- Each casino connects to the WTF Cloud via arrows labeled "requests game"

**WTF Studios Cloud (center zone):**
- Enclosed in a clear cloud/container boundary labeled "WTF Studios Cloud"
- **Session Hub** at the top — icon: shield. Label: "Authentication, rounds, fairness"
- **Wallet Engine** below it — icon: vault/ledger. Label: "Transactions, compliance, audit"
- **Our Games** at the bottom — shown as 2-3 game cards. Label: "Built with Game Toolkit"
- Internal arrows from Session Hub → Wallet Engine labeled "processes money"

**Partner Side (right zone):**
- 1-2 partner game blocks shown outside the cloud boundary
- Connected back to the cloud via arrows labeled "connects via API"
- Label: "Third-party games using our SDK"

**Key visual notes:**
- Casinos load games in iframes on their side — a small "iframe" indicator on the casino-to-game connection conveys this
- Arrows from casinos into the cloud should feel like the primary flow (thicker/bolder)
- The cloud boundary is the most important visual element — it shows what WTF manages
- Clean, modern style. Dark black background, green text color consistent iconography, no technical jargon beyond "API" and "SDK"

## Why This Matters

### Launch Games in Days, Not Months

Our Game Toolkit provides everything a developer needs out of the box — authentication, payments, balance tracking, UI components, and a starter template. Building a new game means focusing on gameplay and visuals, not plumbing. Our first production game — a poker-style card game with rich animations — was built entirely on the platform, proving the toolkit delivers. The platform handles the rest.

### Provably Fair by Design

Every game outcome is generated using cryptographic seeds that players can independently verify after the fact. This is not an add-on — it is built into the core of the platform. Every random number can be mathematically proven to be fair. This level of transparency builds trust with players and satisfies regulators.

### Enterprise-Grade Security and Compliance

Player sessions are encrypted end-to-end. All communication with casino operators is signed with HMAC-SHA256 cryptographic signatures. Every transaction is logged with a full audit trail. Rate limiting, shutdown controls, and refund handling are built in. The platform is designed to meet the strictest regulatory requirements from day one.

### Multi-Merchant, Multi-Currency from Day One

The platform supports multiple casino operators simultaneously, each with their own configuration, currencies, and bet limits. Adding a new operator is a configuration change, not a code change. This means faster partnerships and broader market reach without additional engineering effort.

### Scales Independently

Each layer of the platform — the Wallet Engine, the Session Hub, and each game — operates independently. If one game sees a surge in players, it scales on its own without affecting other games or the transaction layer. The system uses event-driven communication so that components stay independent and resilient under load.

## The Bottom Line

WTF Studios does not just build games — it built the factory. Every new game launches faster, every operator integrates easier, and every player gets provably fair outcomes. The hard problems are solved once, and every game built on the platform inherits those solutions automatically.