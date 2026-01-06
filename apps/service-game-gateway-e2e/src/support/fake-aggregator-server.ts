import { IncomingMessage, Server, ServerResponse, createServer } from 'http';
import { URL } from 'url';

import {
  type AggregatorRequest,
  fakeAggregatorAPI,
} from './helpers/fake-aggregator-api';

/**
 * Fake Aggregator HTTP Server for E2E Testing
 *
 * This server simulates the Game Aggregator service that responds to calls
 * from the Game Gateway. It runs on port 3002 and uses the FakeAggregatorAPI
 * to handle balance, bet, and win requests.
 */
export class FakeAggregatorServer {
  private server: Server | null = null;
  private readonly port: number;

  constructor(port = 1180) {
    this.port = port;
  }

  /**
   * Parse JSON body from request
   */
  private parseBody(req: IncomingMessage): Promise<any> {
    return new Promise((resolve, reject) => {
      let body = '';

      req.on('data', (chunk) => {
        body += chunk.toString();
      });

      req.on('end', () => {
        try {
          if (body) {
            resolve(JSON.parse(body));
          } else {
            resolve({});
          }
        } catch (error) {
          reject(new Error('Invalid JSON body'));
        }
      });

      req.on('error', reject);
    });
  }

  /**
   * Send JSON response
   */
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

  /**
   * Handle incoming HTTP requests
   */
  private async handleRequest(
    req: IncomingMessage,
    res: ServerResponse,
  ): Promise<void> {
    const url = new URL(req.url || '', `http://localhost:${this.port}`);
    const method = req.method?.toUpperCase();

    // Handle CORS preflight
    if (method === 'OPTIONS') {
      this.sendJson(res, 200, { status: 'ok' });
      return;
    }

    try {
      // Health check endpoint
      if (method === 'GET' && url.pathname === '/health') {
        this.sendJson(res, 200, {
          status: 'ok',
          service: 'fake-aggregator-api',
          port: this.port,
        });
        return;
      }

      // Main aggregator endpoint - accepts any POST request
      if (method === 'POST') {
        const body = await this.parseBody(req);
        const request = body as AggregatorRequest;

        // console.log(`[FakeAggregatorServer] Received request:`, request);

        // Validate required fields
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

        // Process the request using the fake aggregator API
        const response = await fakeAggregatorAPI.processRequest(request);

        // console.log(
        //   `[FakeAggregatorServer] Processed ${request.action} for session ${request.session_id}:`,
        //   response,
        // );

        // Return the response (always with HTTP 200 as per aggregator API spec)
        this.sendJson(res, 200, response);
        return;
      }

      // Test configuration endpoint
      if (method === 'POST' && url.pathname === '/test-config') {
        const body = await this.parseBody(req);
        const { action, ...params } = body;

        try {
          switch (action) {
            case 'reset':
              fakeAggregatorAPI.reset();
              break;
            case 'setSessionBalance':
              if (!params.sessionId || params.balance === undefined) {
                throw new Error(
                  'setSessionBalance requires sessionId and balance',
                );
              }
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

      // Test state endpoint
      if (method === 'GET' && url.pathname === '/test-state') {
        const sessionId = url.searchParams.get('sessionId');

        try {
          if (sessionId) {
            const balance = fakeAggregatorAPI.getSessionBalance(sessionId);
            const history = fakeAggregatorAPI.getTransactionHistory(sessionId);

            this.sendJson(res, 200, {
              sessionId,
              balance,
              transactionCount: history.length,
              transactions: history,
            });
          } else {
            this.sendJson(res, 200, {
              status: 'ready',
              message: 'Fake aggregator server is running',
            });
          }
        } catch (error) {
          this.sendJson(res, 500, {
            status: 'error',
            message: error instanceof Error ? error.message : 'Unknown error',
          });
        }
        return;
      }

      // 404 for unknown endpoints
      this.sendJson(res, 404, {
        error: 'Not Found',
        message: `${method} ${url.pathname} not found`,
      });
    } catch (error) {
      console.error('[FakeAggregatorServer] Error processing request:', error);

      this.sendJson(res, 200, {
        status: 'error',
        error_code: 'INTERNAL_ERROR',
        error_description: `Server error: ${error instanceof Error ? error.message : 'Unknown error'}`,
        balance: 0,
      });
    }
  }

  /**
   * Start the fake aggregator server
   */
  async start(): Promise<void> {
    return new Promise((resolve, reject) => {
      try {
        this.server = createServer((req, res) => {
          this.handleRequest(req, res).catch((error) => {
            console.error(
              '[FakeAggregatorServer] Unhandled request error:',
              error,
            );
            this.sendJson(res, 500, {
              status: 'error',
              error_code: 'INTERNAL_ERROR',
              error_description: 'Internal server error',
              balance: 0,
            });
          });
        });

        this.server.listen(this.port, () => {
          // console.log(`[FakeAggregatorServer] Started on port ${this.port}`);
          // console.log(
          //   `[FakeAggregatorServer] API endpoint: http://localhost:${this.port}/`,
          // );
          // console.log(
          //   `[FakeAggregatorServer] Health check: http://localhost:${this.port}/health`,
          // );
          resolve();
        });

        this.server.on('error', (error) => {
          console.error(`[FakeAggregatorServer] Failed to start:`, error);
          reject(error);
        });
      } catch (error) {
        reject(error);
      }
    });
  }

  /**
   * Stop the fake aggregator server
   */
  async stop(): Promise<void> {
    return new Promise((resolve) => {
      if (this.server) {
        this.server.close(() => {
          console.log(`[FakeAggregatorServer] Stopped`);
          this.server = null;
          resolve();
        });
      } else {
        resolve();
      }
    });
  }

  /**
   * Check if the server is running
   */
  isRunning(): boolean {
    return this.server !== null;
  }

  /**
   * Get the server port
   */
  getPort(): number {
    return this.port;
  }

  /**
   * Get the base URL
   */
  getBaseUrl(): string {
    return `http://localhost:${this.port}/api/transactions/wtf`;
  }
}

// Export singleton instance for use in tests
export const fakeAggregatorServer = new FakeAggregatorServer();
