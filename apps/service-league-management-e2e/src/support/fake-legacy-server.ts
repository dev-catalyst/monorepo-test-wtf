import { IncomingMessage, Server, ServerResponse, createServer } from 'http';
import { URL } from 'url';

import { fakeLegacyAPI } from './helpers/fake-legacy-api';

/**
 * Fake Legacy Betting API Server for E2E Testing
 *
 * Simulates the Legacy Betting Gateway that the live-league module calls.
 * Runs on port 1181 by default.
 */
export class FakeLegacyServer {
  private server: Server | null = null;
  private readonly port: number;

  constructor(port = 1181) {
    this.port = port;
  }

  private parseBody(req: IncomingMessage): Promise<any> {
    return new Promise((resolve, reject) => {
      let body = '';
      req.on('data', (chunk) => {
        body += chunk.toString();
      });
      req.on('end', () => {
        try {
          resolve(body ? JSON.parse(body) : {});
        } catch {
          reject(new Error('Invalid JSON body'));
        }
      });
      req.on('error', reject);
    });
  }

  private sendJson(res: ServerResponse, statusCode: number, data: any): void {
    res.writeHead(statusCode, {
      'Content-Type': 'application/json',
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
      'Access-Control-Allow-Headers':
        'Origin, X-Requested-With, Content-Type, Accept, Authorization',
    });
    res.end(JSON.stringify(data));
  }

  private async handleRequest(
    req: IncomingMessage,
    res: ServerResponse,
  ): Promise<void> {
    const url = new URL(req.url || '', `http://localhost:${this.port}`);
    const method = req.method?.toUpperCase();

    if (method === 'OPTIONS') {
      this.sendJson(res, 200, { status: 'ok' });
      return;
    }

    try {
      // Health check
      if (method === 'GET' && url.pathname === '/health') {
        this.sendJson(res, 200, {
          status: 'ok',
          service: 'fake-legacy-api',
          port: this.port,
        });
        return;
      }

      // Test config — must be before other POST handlers
      if (method === 'POST' && url.pathname === '/test-config') {
        const body = await this.parseBody(req);
        const { action, ...params } = body;
        try {
          switch (action) {
            case 'reset':
              fakeLegacyAPI.reset();
              break;
            case 'setUser':
              fakeLegacyAPI.setUser(
                params.merchantId,
                params.playerId,
                params.walletAddress,
              );
              break;
            case 'setRaceResult':
              fakeLegacyAPI.setRaceResult(params.raceId, params.result);
              break;
            case 'simulateError':
              fakeLegacyAPI.simulateError(params.errorType || null);
              break;
            default:
              throw new Error(`Unknown config action: ${action}`);
          }
          this.sendJson(res, 200, {
            status: 'success',
            message: `${action} completed`,
          });
        } catch (error) {
          this.sendJson(res, 400, {
            status: 'error',
            message: error instanceof Error ? error.message : 'Unknown error',
          });
        }
        return;
      }

      // Test state
      if (method === 'GET' && url.pathname === '/test-state') {
        this.sendJson(res, 200, {
          status: 'ready',
          betHistory: fakeLegacyAPI.getBetHistory(),
        });
        return;
      }

      // POST /user/casino/auth/:merchantId — authenticate
      const authMatch = url.pathname.match(/^\/user\/casino\/auth\/(.+)$/);
      if (method === 'POST' && authMatch) {
        const merchantId = authMatch[1];
        const body = await this.parseBody(req);
        const { playerId } = body;

        const authResult = fakeLegacyAPI.authenticate(merchantId, playerId);
        if (!authResult) {
          this.sendJson(res, 401, {
            message: 'Authentication failed',
            status: 'error',
          });
          return;
        }

        this.sendJson(res, 200, authResult);
        return;
      }

      // POST /user/casino/refresh-token — refresh token
      if (method === 'POST' && url.pathname === '/user/casino/refresh-token') {
        this.sendJson(res, 200, {
          message: 'Success',
          status: 'success',
          data: {
            accessToken: `refreshed-access-${Date.now()}`,
            refreshToken: `refreshed-refresh-${Date.now()}`,
          },
        });
        return;
      }

      // POST /bet — place a bet
      if (method === 'POST' && url.pathname === '/bet') {
        const body = await this.parseBody(req);
        try {
          const result = fakeLegacyAPI.placeBet(body);
          this.sendJson(res, 200, result);
        } catch (error) {
          this.sendJson(res, 400, {
            status: 'error',
            message: error instanceof Error ? error.message : 'Bet failed',
          });
        }
        return;
      }

      // GET /bet/prediction-market — get race results
      if (method === 'GET' && url.pathname === '/bet/prediction-market') {
        const raceId = url.searchParams.get('predMarketIds') || '';
        const result = fakeLegacyAPI.getPredictionMarket(raceId);
        this.sendJson(res, 200, result);
        return;
      }

      this.sendJson(res, 404, {
        error: 'Not Found',
        message: `${method} ${url.pathname} not found`,
      });
    } catch (error) {
      this.sendJson(res, 500, {
        status: 'error',
        message:
          error instanceof Error ? error.message : 'Internal server error',
      });
    }
  }

  async start(): Promise<void> {
    return new Promise((resolve, reject) => {
      try {
        this.server = createServer((req, res) => {
          this.handleRequest(req, res).catch(() => {
            this.sendJson(res, 500, {
              status: 'error',
              message: 'Internal server error',
            });
          });
        });
        this.server.listen(this.port, () => resolve());
        this.server.on('error', reject);
      } catch (error) {
        reject(error);
      }
    });
  }

  async stop(): Promise<void> {
    return new Promise((resolve) => {
      if (this.server) {
        this.server.close(() => {
          this.server = null;
          resolve();
        });
      } else {
        resolve();
      }
    });
  }

  isRunning(): boolean {
    return this.server !== null;
  }
  getPort(): number {
    return this.port;
  }
}

export const fakeLegacyServer = new FakeLegacyServer();
