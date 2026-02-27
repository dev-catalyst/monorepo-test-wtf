/**
 * RTP Simulation — Web UI
 *
 * Starts a web server with a dashboard to run math model simulations
 * against the game gateway API and view RTP results in real-time.
 * Stats are queried directly from the database, not kept in memory.
 *
 * Prerequisites:
 *   - Infrastructure running (postgres, redis, kafka via docker-compose)
 *   - Game gateway running: npx nx serve service-game-gateway
 *   - Port 1180 free (fake aggregator will bind to it)
 *
 * Usage:
 *   npx tsx apps/service-game-gateway-e2e/src/simulations/rtp-simulation.ts
 *   Then open http://localhost:4200 in your browser
 */
import * as dotenv from 'dotenv';
import * as crypto from 'node:crypto';
import * as fs from 'node:fs';
import * as path from 'node:path';
import axios, { type AxiosInstance } from 'axios';
import {
  type IncomingMessage,
  type ServerResponse,
  createServer,
} from 'node:http';

import { PrismaClient } from '@wtfstudios/db-client-game-gateway';

import { FakeAggregatorServer } from '../support/fake-aggregator-server';
import { fakeAggregatorAPI } from '../support/helpers/fake-aggregator-api';

dotenv.config({ path: path.resolve(__dirname, '../../../../.env') });

// ─── Configuration ───────────────────────────────────────────────────────────

const GATEWAY_HOST = process.env.HTTP_HOST ?? '127.0.0.1';
const GATEWAY_PORT = process.env.GAME_GATEWAY_HTTP_PORT ?? '1380';
const WEB_PORT = 4200;
const TARGET_RTP = 0.94;

const ENCRYPTION_KEY =
  process.env.ENCRYPTION_KEY ??
  '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef';
const ENCRYPTION_IV =
  process.env.ENCRYPTION_IV ?? '0123456789abcdef0123456789abcdef';

type ModelType = 'PLINKO_DROP' | 'FLUSH_EVENT';
type RiskLevel = 'LOW' | 'MEDIUM' | 'HIGH';

// ─── Static Assets ───────────────────────────────────────────────────────────

const ASSETS_DIR = path.join(__dirname, '.');
const CSS_PAGE = fs.readFileSync(
  path.join(ASSETS_DIR, 'rtp-simulation.css'),
  'utf-8',
);
const HTML_PAGE = fs
  .readFileSync(path.join(ASSETS_DIR, 'rtp-simulation.html'), 'utf-8')
  .replace('{{TARGET_RTP}}', (TARGET_RTP * 100).toFixed(1));

// ─── Database ────────────────────────────────────────────────────────────────

const prisma = new PrismaClient();

interface DbStatsRow {
  event_type: string;
  risk_level: string;
  rounds_played: bigint;
  total_bet: number;
  total_won: number;
  min_multiplier: number;
  max_multiplier: number;
  avg_multiplier: number;
}

interface DbDistRow {
  event_type: string;
  risk_level: string;
  multiplier: number;
  count: bigint;
}

interface StatsResult {
  model: string;
  riskLevel: string;
  roundsPlayed: number;
  totalBet: number;
  totalWon: number;
  empiricalRTP: number;
  targetRTP: number;
  deviation: number;
  minMultiplier: number;
  maxMultiplier: number;
  avgMultiplier: number;
  multiplierDistribution: { multiplier: number; count: number }[];
}

async function queryStats(): Promise<StatsResult[]> {
  const statsRows = await prisma.$queryRaw<DbStatsRow[]>`
    SELECT
      event_type,
      risk_level,
      COUNT(*)::bigint AS rounds_played,
      SUM(bet_amount)::float8 AS total_bet,
      SUM(win_amount)::float8 AS total_won,
      MIN(CASE WHEN bet_amount > 0 THEN win_amount / bet_amount ELSE 0 END)::float8 AS min_multiplier,
      MAX(CASE WHEN bet_amount > 0 THEN win_amount / bet_amount ELSE 0 END)::float8 AS max_multiplier,
      AVG(CASE WHEN bet_amount > 0 THEN win_amount / bet_amount ELSE 0 END)::float8 AS avg_multiplier
    FROM game_rounds
    WHERE event_type IS NOT NULL
      AND risk_level IS NOT NULL
      AND status = 'COMPLETED'
    GROUP BY event_type, risk_level
    ORDER BY event_type, CASE risk_level WHEN 'LOW' THEN 1 WHEN 'MEDIUM' THEN 2 WHEN 'HIGH' THEN 3 ELSE 4 END
  `;

  if (statsRows.length === 0) return [];

  const distRows = await prisma.$queryRaw<DbDistRow[]>`
    SELECT
      event_type,
      risk_level,
      ROUND((win_amount / NULLIF(bet_amount, 0))::numeric, 4)::float8 AS multiplier,
      COUNT(*)::bigint AS count
    FROM game_rounds
    WHERE event_type IS NOT NULL
      AND risk_level IS NOT NULL
      AND status = 'COMPLETED'
      AND bet_amount > 0
    GROUP BY event_type, risk_level, ROUND((win_amount / NULLIF(bet_amount, 0))::numeric, 4)
    ORDER BY event_type, CASE risk_level WHEN 'LOW' THEN 1 WHEN 'MEDIUM' THEN 2 WHEN 'HIGH' THEN 3 ELSE 4 END, multiplier
  `;

  const distMap = new Map<string, { multiplier: number; count: number }[]>();
  for (const row of distRows) {
    const key = `${row.event_type}:${row.risk_level}`;
    if (!distMap.has(key)) distMap.set(key, []);
    distMap.get(key)!.push({
      multiplier: row.multiplier,
      count: Number(row.count),
    });
  }

  return statsRows.map((row) => {
    const totalBet = row.total_bet;
    const totalWon = row.total_won;
    const empiricalRTP = totalBet > 0 ? totalWon / totalBet : 0;
    const key = `${row.event_type}:${row.risk_level}`;

    return {
      model: row.event_type,
      riskLevel: row.risk_level,
      roundsPlayed: Number(row.rounds_played),
      totalBet,
      totalWon: Math.round(totalWon * 100) / 100,
      empiricalRTP,
      targetRTP: TARGET_RTP,
      deviation: empiricalRTP - TARGET_RTP,
      minMultiplier: row.min_multiplier,
      maxMultiplier: row.max_multiplier,
      avgMultiplier: row.avg_multiplier,
      multiplierDistribution: distMap.get(key) ?? [],
    };
  });
}

async function resetStats(): Promise<number> {
  const result = await prisma.gameRound.deleteMany({
    where: {
      event_type: { not: null },
      risk_level: { not: null },
    },
  });
  return result.count;
}

// ─── Encryption ──────────────────────────────────────────────────────────────

function createSessionHash(session: {
  currency: string;
  game_id: string;
  player_id: string;
  merchant_id: string;
  session_id: string;
}): string {
  const key = Buffer.from(ENCRYPTION_KEY, 'hex');
  const iv = Buffer.from(ENCRYPTION_IV, 'hex');
  const cipher = crypto.createCipheriv('aes-256-cbc', key, iv);
  let encrypted = cipher.update(JSON.stringify(session), 'utf-8', 'hex');
  encrypted += cipher.final('hex');
  return encrypted;
}

// ─── Gateway API Client ─────────────────────────────────────────────────────

function createApiClient(): AxiosInstance {
  return axios.create({
    baseURL: `http://${GATEWAY_HOST}:${GATEWAY_PORT}/gateway`,
    timeout: 30000,
  });
}

// ─── Simulation Engine ──────────────────────────────────────────────────────

let abortController: AbortController | null = null;

interface ProgressEvent {
  type: 'progress' | 'error' | 'done';
  model?: string;
  riskLevel?: string;
  round?: number;
  totalRounds?: number;
  error?: string;
  completedCombinations?: number;
  totalCombinations?: number;
}

async function* runSimulationStream(
  models: ModelType[],
  riskLevels: RiskLevel[],
  rounds: number,
  betAmount: number,
  signal: AbortSignal,
): AsyncGenerator<ProgressEvent> {
  const api = createApiClient();
  const totalCombinations = models.length * riskLevels.length;
  let completedCombinations = 0;

  for (const model of models) {
    for (const riskLevel of riskLevels) {
      if (signal.aborted) return;

      const ts = Date.now();
      const sessionId = `sim-${model}-${riskLevel}-${ts}`;
      const session = {
        currency: 'USD',
        game_id: 'test-game-1',
        player_id: `player-sim-${model}-${riskLevel}-${ts}`,
        merchant_id: 'test-merchant-1',
        session_id: sessionId,
      };
      const hash = createSessionHash(session);
      fakeAggregatorAPI.setSessionBalance(sessionId, 10_000_000);

      for (let i = 0; i < rounds; i++) {
        if (signal.aborted) return;

        try {
          const playRes = await api.post('/wallet/play', {
            hash,
            amount: betAmount,
          });
          await api.post('/wallet/event', {
            hash,
            round_id: playRes.data.round_id,
            event_type: model,
            data: { risk_level: riskLevel },
          });
          await api.post('/wallet/end-round', {
            hash,
            round_id: playRes.data.round_id,
          });
        } catch (err: unknown) {
          const detail = axios.isAxiosError(err)
            ? JSON.stringify(err.response?.data?.error ?? err.message)
            : String(err);
          yield {
            type: 'error',
            model,
            riskLevel,
            error: `Round ${i + 1} failed: ${detail}`,
          };
          break;
        }

        yield {
          type: 'progress',
          model,
          riskLevel,
          round: i + 1,
          totalRounds: rounds,
          completedCombinations,
          totalCombinations,
        };
      }

      completedCombinations++;
    }
  }

  yield { type: 'done', completedCombinations, totalCombinations };
}

// ─── HTTP Server ─────────────────────────────────────────────────────────────

function parseBody(req: IncomingMessage): Promise<Record<string, unknown>> {
  return new Promise((resolve, reject) => {
    let body = '';
    req.on('data', (c: string) => (body += c));
    req.on('end', () => {
      try {
        resolve(body ? JSON.parse(body) : {});
      } catch {
        reject(new Error('Invalid JSON'));
      }
    });
    req.on('error', reject);
  });
}

function sendJson(res: ServerResponse, status: number, data: unknown): void {
  res.writeHead(status, {
    'Content-Type': 'application/json',
    'Access-Control-Allow-Origin': '*',
  });
  res.end(JSON.stringify(data));
}

function handleRequest(req: IncomingMessage, res: ServerResponse): void {
  const url = new URL(req.url ?? '/', `http://localhost:${WEB_PORT}`);
  const method = req.method ?? 'GET';

  if (method === 'GET' && url.pathname === '/') {
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end(HTML_PAGE);
    return;
  }

  if (method === 'GET' && url.pathname === '/styles.css') {
    res.writeHead(200, { 'Content-Type': 'text/css; charset=utf-8' });
    res.end(CSS_PAGE);
    return;
  }

  if (method === 'POST' && url.pathname === '/api/simulate') {
    handleSimulate(req, res);
    return;
  }

  if (method === 'POST' && url.pathname === '/api/stop') {
    if (abortController) {
      abortController.abort();
      abortController = null;
    }
    sendJson(res, 200, { status: 'stopped' });
    return;
  }

  if (method === 'GET' && url.pathname === '/api/stats') {
    handleStats(res);
    return;
  }

  if (method === 'POST' && url.pathname === '/api/reset') {
    handleReset(res);
    return;
  }

  if (method === 'GET' && url.pathname === '/api/status') {
    sendJson(res, 200, {
      gateway: `http://${GATEWAY_HOST}:${GATEWAY_PORT}/gateway`,
      running: abortController !== null,
    });
    return;
  }

  sendJson(res, 404, { error: 'Not found' });
}

async function handleStats(res: ServerResponse): Promise<void> {
  try {
    const results = await queryStats();
    sendJson(res, 200, { results, running: abortController !== null });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    sendJson(res, 500, { error: msg });
  }
}

async function handleReset(res: ServerResponse): Promise<void> {
  try {
    const deleted = await resetStats();
    sendJson(res, 200, { deleted });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    sendJson(res, 500, { error: msg });
  }
}

async function handleSimulate(
  req: IncomingMessage,
  res: ServerResponse,
): Promise<void> {
  const body = await parseBody(req);
  const models = (body.models as string[]) ?? ['PLINKO_DROP', 'FLUSH_EVENT'];
  const riskLevels = (body.riskLevels as string[]) ?? ['LOW', 'MEDIUM', 'HIGH'];
  const rounds = (body.rounds as number) ?? 1000;
  const betAmount = (body.betAmount as number) ?? 10;

  if (abortController) {
    abortController.abort();
  }
  abortController = new AbortController();
  const { signal } = abortController;

  // SSE response
  res.writeHead(200, {
    'Content-Type': 'text/event-stream',
    'Cache-Control': 'no-cache',
    Connection: 'keep-alive',
    'Access-Control-Allow-Origin': '*',
  });

  const send = (event: ProgressEvent) => {
    res.write(`data: ${JSON.stringify(event)}\n\n`);
  };

  try {
    for await (const event of runSimulationStream(
      models as ModelType[],
      riskLevels as RiskLevel[],
      rounds,
      betAmount,
      signal,
    )) {
      if (signal.aborted) break;
      send(event);
    }
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    send({ type: 'error', error: msg });
  } finally {
    if (abortController?.signal === signal) {
      abortController = null;
    }
    res.end();
  }
}

// ─── Main ────────────────────────────────────────────────────────────────────

async function main(): Promise<void> {
  // Connect to database
  await prisma.$connect();
  console.log('Connected to database');

  // Start fake aggregator
  const fakeServer = new FakeAggregatorServer();
  try {
    await fakeServer.start();
    console.log(`Fake aggregator started on port ${fakeServer.getPort()}`);
  } catch {
    console.error('ERROR: Could not start fake aggregator on port 1180.');
    console.error('Make sure no other aggregator is running on that port.');
    process.exit(1);
  }

  // Verify gateway
  const api = createApiClient();
  try {
    await api.get('/wallet/balance', {
      params: { hash: 'ping' },
      validateStatus: () => true,
    });
  } catch {
    await fakeServer.stop();
    console.error(
      `ERROR: Game gateway not reachable at http://${GATEWAY_HOST}:${GATEWAY_PORT}`,
    );
    console.error('Start it with: npx nx serve service-game-gateway');
    process.exit(1);
  }

  // Start web server
  const server = createServer((req, res) => {
    handleRequest(req, res);
  });

  server.listen(WEB_PORT, () => {
    console.log(`\nRTP Simulation Dashboard: http://localhost:${WEB_PORT}\n`);
  });

  // Graceful shutdown
  const shutdown = async () => {
    console.log('\nShutting down...');
    if (abortController) abortController.abort();
    server.close();
    await fakeServer.stop();
    await prisma.$disconnect();
    process.exit(0);
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

main().catch((err) => {
  console.error('Fatal error:', err);
  process.exit(1);
});
