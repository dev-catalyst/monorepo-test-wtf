import { IncomingMessage, Server, ServerResponse, createServer } from 'http';
import { URL } from 'url';

import {
  type AggregatorRequest,
  fakeAggregatorAPI,
} from './helpers/fake-aggregator-api';

export class FakeAggregatorServer {
  private server: Server | null = null;
  private readonly port: number;

  constructor(port = 1180) {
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
      if (method === 'GET' && url.pathname === '/health') {
        this.sendJson(res, 200, {
          status: 'ok',
          service: 'fake-aggregator-api',
          port: this.port,
        });
        return;
      }

      // Test config — must be before generic POST handler
      if (method === 'POST' && url.pathname === '/test-config') {
        const body = await this.parseBody(req);
        const { action, ...params } = body;
        try {
          switch (action) {
            case 'reset':
              fakeAggregatorAPI.reset();
              break;
            case 'setSessionBalance':
              if (!params.sessionId || params.balance === undefined)
                throw new Error(
                  'setSessionBalance requires sessionId and balance',
                );
              fakeAggregatorAPI.setSessionBalance(
                params.sessionId,
                params.balance,
              );
              break;
            case 'simulateError':
              fakeAggregatorAPI.simulateError(params.errorType || null);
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
        const sessionId = url.searchParams.get('sessionId');
        if (sessionId) {
          this.sendJson(res, 200, {
            sessionId,
            balance: fakeAggregatorAPI.getSessionBalance(sessionId),
            transactionCount:
              fakeAggregatorAPI.getTransactionHistory(sessionId).length,
            transactions: fakeAggregatorAPI.getTransactionHistory(sessionId),
          });
        } else {
          this.sendJson(res, 200, { status: 'ready' });
        }
        return;
      }

      // Generic POST — aggregator API endpoint (any path)
      if (method === 'POST') {
        const body = await this.parseBody(req);
        const request = body as AggregatorRequest;

        if (!request.action) {
          this.sendJson(res, 200, {
            status: 'error',
            error_code: 'INTERNAL_ERROR',
            error_description: 'Missing required field: action',
            balance: 0,
          });
          return;
        }
        if (!request.session_id) {
          this.sendJson(res, 200, {
            status: 'error',
            error_code: 'INTERNAL_ERROR',
            error_description: 'Missing required field: session_id',
            balance: 0,
          });
          return;
        }

        const response = await fakeAggregatorAPI.processRequest(request);
        this.sendJson(res, 200, response);
        return;
      }

      this.sendJson(res, 404, {
        error: 'Not Found',
        message: `${method} ${url.pathname} not found`,
      });
    } catch (error) {
      this.sendJson(res, 200, {
        status: 'error',
        error_code: 'INTERNAL_ERROR',
        error_description: `Server error: ${error instanceof Error ? error.message : 'Unknown error'}`,
        balance: 0,
      });
    }
  }

  async start(): Promise<void> {
    return new Promise((resolve, reject) => {
      try {
        this.server = createServer((req, res) => {
          this.handleRequest(req, res).catch((error) => {
            this.sendJson(res, 500, {
              status: 'error',
              error_code: 'INTERNAL_ERROR',
              error_description: 'Internal server error',
              balance: 0,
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
  getBaseUrl(): string {
    return `http://localhost:${this.port}/api/transactions/wtf`;
  }
}

export const fakeAggregatorServer = new FakeAggregatorServer();
