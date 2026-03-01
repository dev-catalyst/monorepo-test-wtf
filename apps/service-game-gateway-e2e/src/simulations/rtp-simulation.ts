/**
 * RTP Simulation — Web UI
 *
 * Starts a web server with a dashboard to run math model simulations
 * against the game gateway API and view RTP results in real-time.
 * Stats are queried directly from the database, not kept in memory.
 *
 * Prerequisites:
 *   - Infrastructure running (postgres, redis, kafka via docker-compose)
 *   - Game gateway running (or accessible at GATEWAY_API_URL)
 *   - Aggregator API accessible at AGGREGATOR_API_URL
 *
 * Environment variables:
 *   GATEWAY_API_URL    - Gateway base URL (default: https://aggregator.fanplay.gg/gateway)
 *   AGGREGATOR_API_URL - Aggregator base URL (default: https://aggregator.fanplay.gg)
 *   MERCHANT_ID        - Merchant ID for session creation
 *   MERCHANT_SECRET    - Merchant secret key for HMAC signing
 *   GAME_ID            - Game ID for session creation
 *   PLAYER_ID          - Player ID for simulation (default: player-sim-1)
 *   WORKERS_PER_COMBO  - Parallel workers per model+risk combo (default: 1)
 *
 * Usage:
 *   npx tsx apps/service-game-gateway-e2e/src/simulations/rtp-simulation.ts
 *   Then open http://localhost:4200 in your browser
 */
import * as dotenv from 'dotenv';
import * as crypto from 'node:crypto';
import * as fs from 'node:fs';
import * as path from 'node:path';
import { PrismaPg } from '@prisma/adapter-pg';
import axios, { type AxiosInstance } from 'axios';
import {
  type IncomingMessage,
  type ServerResponse,
  createServer,
} from 'node:http';
import { Pool } from 'pg';

import { PrismaClient } from '@wtfstudios/db-client-game-gateway';

dotenv.config({ path: path.resolve(__dirname, '../../../../.env') });

// ─── Configuration ───────────────────────────────────────────────────────────

const GATEWAY_API_URL =
  // process.env.GATEWAY_API_URL ?? 'http://localhost:1380/gateway';
  process.env.GATEWAY_API_URL ?? 'https://aggregator.fanplay.gg/gateway';
const AGGREGATOR_API_URL =
  // process.env.AGGREGATOR_API_URL ?? 'http://localhost:1180/api';
  process.env.AGGREGATOR_API_URL ?? 'https://aggregator.fanplay.gg/api';

const MERCHANT_ID =
  process.env.MERCHANT_ID ?? '01f4d2b4-6d6e-4c3a-8b1e-1234567890ab';
const MERCHANT_SECRET = process.env.MERCHANT_SECRET ?? 'demo_merchant_key';
const GAME_ID = process.env.GAME_ID ?? '019c72d1-faa1-7646-a21a-2b9fb89cc73d';
const PLAYER_ID = process.env.PLAYER_ID ?? 'player-sim-1';

const WORKERS_PER_COMBO = Number(process.env.WORKERS_PER_COMBO) || 50;

const WEB_PORT = 4200;
const TARGET_RTP = 0.94;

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

const pool = new Pool({
  connectionString: process.env.DATABASE_URL_GAME_GATEWAY,
  ...(process.env.DATABASE_SSL && {
    ssl: {
      rejectUnauthorized: false,
    },
  }),
});
const prisma = new PrismaClient({ adapter: new PrismaPg(pool) });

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
  const result = await prisma.gameRound.deleteMany({});
  return result.count;
}

// ─── Aggregator Auth ────────────────────────────────────────────────────────

function signRequest(body: Record<string, unknown>): Record<string, string> {
  const timestamp = Date.now().toString();
  const nonce = crypto.randomBytes(16).toString('hex');

  const params: Record<string, string> = {
    'x-merchant-id': MERCHANT_ID,
    'x-timestamp': timestamp,
    'x-nonce': nonce,
  };

  // Include body params in signature (same as MerchantGuard for POST)
  for (const [key, value] of Object.entries(body)) {
    params[key] = value?.toString() ?? '';
  }

  const sortedParams = Object.keys(params)
    .sort((a, b) => a.localeCompare(b))
    .reduce(
      (acc, key) => {
        acc[key] = params[key];
        return acc;
      },
      {} as Record<string, string>,
    );

  const queryString = new URLSearchParams(sortedParams).toString();
  const sign = crypto
    .createHmac('sha1', MERCHANT_SECRET)
    .update(queryString)
    .digest('hex');

  return {
    'x-merchant-id': MERCHANT_ID,
    'x-timestamp': timestamp,
    'x-nonce': nonce,
    'x-sign': sign,
  };
}

// ─── Aggregator Session ─────────────────────────────────────────────────────

interface SessionInfo {
  hash: string;
  playerId: string;
  sessionId: string;
}

async function createAggregatorSession(): Promise<SessionInfo> {
  const uid = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const sessionId = `sim-${uid}`;
  const playerId = `${PLAYER_ID}-${uid}`;

  const body = {
    id: GAME_ID,
    player_id: playerId,
    currency: 'USD',
    session_id: sessionId,
    return_url: 'https://example.com/return',
    language: 'EN',
    is_demo: true,
  };

  const headers = signRequest(body);

  const response = await axios.post(`${AGGREGATOR_API_URL}/games/init`, body, {
    headers,
    timeout: 15000,
  });

  const launcherUrl = response.data.url as string;
  const parsed = new URL(launcherUrl);

  const hash = parsed.searchParams.get('hash');
  if (hash) {
    return { hash, playerId, sessionId };
  }

  throw new Error(
    `Aggregator returned URL without hash parameter: ${launcherUrl}`,
  );
}

// ─── Gateway API Client ─────────────────────────────────────────────────────

function createApiClient(): AxiosInstance {
  return axios.create({
    baseURL: GATEWAY_API_URL,
    timeout: 30000,
  });
}

// ─── Simulation Engine ──────────────────────────────────────────────────────

let abortController: AbortController | null = null;

type WorkerStatusType = 'connecting' | 'active' | 'error' | 'completed';

interface WorkerStatusInfo {
  workerId: string;
  workerIndex: number;
  model: string;
  riskLevel: string;
  status: WorkerStatusType;
  playerId?: string;
  sessionId?: string;
  completedRounds: number;
  totalRounds: number;
  error?: string;
}

interface ProgressEvent {
  type: 'progress' | 'error' | 'done' | 'worker-update';
  model?: string;
  riskLevel?: string;
  completedRounds?: number;
  totalRoundsAll?: number;
  error?: string;
  totalCombinations?: number;
  totalWorkers?: number;
  worker?: WorkerStatusInfo;
}

interface WorkerTask {
  model: ModelType;
  riskLevel: RiskLevel;
  roundCount: number;
  workerIndex: number;
  session: SessionInfo;
  workerId: string;
}

interface SimulationContext {
  completedRounds: number;
  totalRoundsAll: number;
  totalCombinations: number;
  totalWorkers: number;
}

async function runWorker(
  task: WorkerTask,
  betAmount: number,
  ctx: SimulationContext,
  signal: AbortSignal,
  onEvent: (event: ProgressEvent) => void,
): Promise<void> {
  const { model, riskLevel, roundCount, session, workerId } = task;
  const api = createApiClient();
  let workerRounds = 0;

  const emitWorkerUpdate = (status: WorkerStatusType, error?: string) => {
    onEvent({
      type: 'worker-update',
      worker: {
        workerId,
        workerIndex: task.workerIndex,
        model,
        riskLevel,
        status,
        completedRounds: workerRounds,
        totalRounds: roundCount,
        playerId: session.playerId,
        sessionId: session.sessionId,
        error,
      },
    });
  };

  emitWorkerUpdate('active');

  for (let i = 0; i < roundCount; i++) {
    if (signal.aborted) {
      emitWorkerUpdate('completed');
      return;
    }

    const MAX_RETRIES = 3;
    let succeeded = false;
    for (let attempt = 0; attempt < MAX_RETRIES; attempt++) {
      try {
        const playRes = await api.post('/wallet/play', {
          hash: session.hash,
          amount: betAmount,
        });
        await new Promise((resolve) => {
          setTimeout(resolve, Math.random() * 1000);
        });
        await api.post('/wallet/event', {
          hash: session.hash,
          round_id: playRes.data.round_id,
          event_type: model,
          data: { risk_level: riskLevel },
        });
        await new Promise((resolve) => {
          setTimeout(resolve, Math.random() * 2000);
        });
        await api.post('/wallet/end-round', {
          hash: session.hash,
          round_id: playRes.data.round_id,
        });
        succeeded = true;
        break;
      } catch (err: unknown) {
        if (attempt < MAX_RETRIES - 1) {
          const delay = (attempt + 1) * 1000;
          await new Promise((r) => setTimeout(r, delay));
          continue;
        }
        const detail = axios.isAxiosError(err)
          ? JSON.stringify(err.response?.data?.error ?? err.message)
          : String(err);
        emitWorkerUpdate(
          'error',
          `Round ${i + 1} failed after ${MAX_RETRIES} attempts: ${detail}`,
        );
        onEvent({
          type: 'error',
          model,
          riskLevel,
          error: `Worker ${task.workerIndex} round ${i + 1} failed: ${detail}`,
        });
      }
    }
    if (!succeeded) break;

    workerRounds++;
    ctx.completedRounds++;

    if (workerRounds % 10 === 0 || workerRounds === roundCount) {
      emitWorkerUpdate('active');
    }

    onEvent({
      type: 'progress',
      model,
      riskLevel,
      completedRounds: ctx.completedRounds,
      totalRoundsAll: ctx.totalRoundsAll,
      totalCombinations: ctx.totalCombinations,
      totalWorkers: ctx.totalWorkers,
    });
  }

  emitWorkerUpdate('completed');
}

async function runSimulation(
  models: ModelType[],
  riskLevels: RiskLevel[],
  rounds: number,
  betAmount: number,
  workersPerCombo: number,
  signal: AbortSignal,
  onEvent: (event: ProgressEvent) => void,
): Promise<void> {
  const totalCombinations = models.length * riskLevels.length;

  // Phase 1: Create sessions in parallel with concurrency limit
  const MAX_CONCURRENT = 500;
  const tasks: WorkerTask[] = [];
  const pendingTasks: {
    model: ModelType;
    riskLevel: RiskLevel;
    roundCount: number;
    workerIndex: number;
    workerId: string;
  }[] = [];

  for (const model of models) {
    for (const riskLevel of riskLevels) {
      const baseRounds = Math.floor(rounds / workersPerCombo);
      const remainder = rounds % workersPerCombo;
      for (let w = 0; w < workersPerCombo; w++) {
        const workerId = `${model}-${riskLevel}-${w}`;
        const roundCount = baseRounds + (w < remainder ? 1 : 0);
        pendingTasks.push({
          model,
          riskLevel,
          roundCount,
          workerIndex: w,
          workerId,
        });
      }
    }
  }

  const executing = new Set<Promise<void>>();
  for (const pt of pendingTasks) {
    if (signal.aborted) break;

    onEvent({
      type: 'worker-update',
      worker: {
        workerId: pt.workerId,
        workerIndex: pt.workerIndex,
        model: pt.model,
        riskLevel: pt.riskLevel,
        status: 'connecting',
        completedRounds: 0,
        totalRounds: pt.roundCount,
      },
    });

    const p = createAggregatorSession()
      .then((session) => {
        tasks.push({
          model: pt.model,
          riskLevel: pt.riskLevel,
          roundCount: pt.roundCount,
          workerIndex: pt.workerIndex,
          session,
          workerId: pt.workerId,
        });
        onEvent({
          type: 'worker-update',
          worker: {
            workerId: pt.workerId,
            workerIndex: pt.workerIndex,
            model: pt.model,
            riskLevel: pt.riskLevel,
            status: 'active',
            completedRounds: 0,
            totalRounds: pt.roundCount,
            playerId: session.playerId,
            sessionId: session.sessionId,
          },
        });
      })
      .catch((err: unknown) => {
        const detail = axios.isAxiosError(err)
          ? JSON.stringify(err.response?.data ?? err.message)
          : String(err);
        onEvent({
          type: 'worker-update',
          worker: {
            workerId: pt.workerId,
            workerIndex: pt.workerIndex,
            model: pt.model,
            riskLevel: pt.riskLevel,
            status: 'error',
            completedRounds: 0,
            totalRounds: pt.roundCount,
            error: `Session creation failed: ${detail}`,
          },
        });
        onEvent({
          type: 'error',
          model: pt.model,
          riskLevel: pt.riskLevel,
          error: `Worker ${pt.workerIndex} failed to create session: ${detail}`,
        });
      })
      .finally(() => {
        executing.delete(p);
      });
    executing.add(p);
    if (executing.size >= MAX_CONCURRENT) {
      await Promise.race(executing);
    }
  }
  await Promise.all(executing);

  if (tasks.length === 0) {
    onEvent({ type: 'done', completedRounds: 0, totalRoundsAll: 0 });
    return;
  }

  // Phase 2: Run workers with concurrency limit to avoid overwhelming the gateway
  const ctx: SimulationContext = {
    completedRounds: 0,
    totalRoundsAll: tasks.reduce((sum, t) => sum + t.roundCount, 0),
    totalCombinations,
    totalWorkers: tasks.length,
  };

  const runningWorkers = new Set<Promise<void>>();
  for (const task of tasks) {
    if (signal.aborted) break;
    const p = runWorker(task, betAmount, ctx, signal, onEvent).then(() =>
      runningWorkers.delete(p),
    );
    runningWorkers.add(p);
    if (runningWorkers.size >= MAX_CONCURRENT) {
      await Promise.race(runningWorkers);
    }
  }
  await Promise.all(runningWorkers);

  onEvent({
    type: 'done',
    completedRounds: ctx.completedRounds,
    totalRoundsAll: ctx.totalRoundsAll,
    totalCombinations,
    totalWorkers: ctx.totalWorkers,
  });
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
      gateway: GATEWAY_API_URL,
      aggregator: AGGREGATOR_API_URL,
      merchant: MERCHANT_ID,
      player: PLAYER_ID,
      workersPerCombo: WORKERS_PER_COMBO,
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
  const workersPerCombo = (body.workersPerCombo as number) ?? WORKERS_PER_COMBO;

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
    await runSimulation(
      models as ModelType[],
      riskLevels as RiskLevel[],
      rounds,
      betAmount,
      workersPerCombo,
      signal,
      send,
    );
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
  console.log('Configuration:');
  console.log(`  Gateway:    ${GATEWAY_API_URL}`);
  console.log(`  Aggregator: ${AGGREGATOR_API_URL}`);
  console.log(`  Merchant:   ${MERCHANT_ID}`);
  console.log(`  Secret:     ${MERCHANT_SECRET ? '***' : '(not set)'}`);
  console.log(`  Game:       ${GAME_ID}`);
  console.log(`  Player:     ${PLAYER_ID}`);
  console.log(`  Workers:    ${WORKERS_PER_COMBO} per combo`);
  console.log();

  // Connect to database
  await prisma.$connect();
  console.log('Connected to database');

  // Verify aggregator is reachable (simple GET, no session creation)
  try {
    await axios.get(AGGREGATOR_API_URL, {
      timeout: 5000,
      validateStatus: () => true,
    });
    console.log(`Aggregator reachable at ${AGGREGATOR_API_URL}`);
  } catch {
    console.error(`ERROR: Aggregator not reachable at ${AGGREGATOR_API_URL}`);
    process.exit(1);
  }

  // Verify gateway is reachable
  try {
    await axios.get(`${GATEWAY_API_URL}/wallet/balance`, {
      params: { hash: 'ping' },
      timeout: 5000,
      validateStatus: () => true,
    });
    console.log(`Gateway reachable at ${GATEWAY_API_URL}`);
  } catch {
    console.error(`ERROR: Game gateway not reachable at ${GATEWAY_API_URL}`);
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
