import { IncomingMessage, Server, ServerResponse, createServer } from 'http';
import { URL } from 'url';

import {
  type MerchantRequest,
  fakeMerchantAPI,
} from './helpers/fake-merchant-api';

/**
 * Fake Merchant HTTP Server for E2E Testing
 *
 * This server simulates a real merchant backend that responds to webhook calls
 * from the Game Aggregator. It runs on port 3001 and uses the FakeMerchantAPI
 * to handle balance, bet, win, and refund requests.
 */
export class FakeMerchantServer {
  private server: Server | null = null;
  private port: number;

  constructor(port = 3001) {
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
        'Origin, X-Requested-With, Content-Type, Accept, Authorization, x-merchant-id, x-timestamp, x-nonce, x-sign',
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
          service: 'fake-merchant-api',
          port: this.port,
        });
        return;
      }

      // Main webhook endpoint that matches the E2E Merchant configuration
      if (method === 'POST' && url.pathname === '/webhook') {
        const body = await this.parseBody(req);
        const request = body as MerchantRequest;

        console.log(`[FakeMerchantServer] Received webhook request:`, request);

        // Validate required fields based on action type
        if (!request.action) {
          this.sendJson(res, 200, {
            error_code: 'INTERNAL_ERROR',
            error_description: 'Missing required field: action',
          });
          return;
        }

        if (!request.player_id) {
          this.sendJson(res, 200, {
            error_code: 'INTERNAL_ERROR',
            error_description: 'Missing required field: player_id',
          });
          return;
        }

        if (!request.session_id) {
          this.sendJson(res, 200, {
            error_code: 'INTERNAL_ERROR',
            error_description: 'Missing required field: session_id',
          });
          return;
        }

        if (!request.currency) {
          this.sendJson(res, 200, {
            error_code: 'INTERNAL_ERROR',
            error_description: 'Missing required field: currency',
          });
          return;
        }

        // Process the request using the fake merchant API
        const response = await fakeMerchantAPI.processRequest(request);

        console.log(
          `[FakeMerchantServer] Processed ${request.action} for player ${request.player_id}:`,
          response,
        );

        // Return the response (always with HTTP 200 as per merchant API spec)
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
              fakeMerchantAPI.reset();
              break;
            case 'setPlayerBalance':
              if (!params.playerId || params.balance === undefined) {
                throw new Error(
                  'setPlayerBalance requires playerId and balance',
                );
              }
              fakeMerchantAPI.setPlayerBalance(params.playerId, params.balance);
              break;
            case 'simulateError':
              fakeMerchantAPI.simulateError(params.errorType || null);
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
        const playerId = url.searchParams.get('playerId');

        try {
          if (playerId) {
            const balance = fakeMerchantAPI.getPlayerBalance(playerId);
            const history = fakeMerchantAPI.getTransactionHistory(playerId);

            this.sendJson(res, 200, {
              playerId,
              balance,
              transactionCount: history.length,
              transactions: history,
            });
          } else {
            this.sendJson(res, 200, {
              status: 'ready',
              message: 'Fake merchant server is running',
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
      console.error('[FakeMerchantServer] Error processing request:', error);

      this.sendJson(res, 200, {
        error_code: 'INTERNAL_ERROR',
        error_description: `Server error: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Start the fake merchant server
   */
  async start(): Promise<void> {
    return new Promise((resolve, reject) => {
      try {
        this.server = createServer((req, res) => {
          this.handleRequest(req, res).catch((error) => {
            console.error(
              '[FakeMerchantServer] Unhandled request error:',
              error,
            );
            this.sendJson(res, 500, {
              error_code: 'INTERNAL_ERROR',
              error_description: 'Internal server error',
            });
          });
        });

        this.server.listen(this.port, () => {
          console.log(`[FakeMerchantServer] Started on port ${this.port}`);
          console.log(
            `[FakeMerchantServer] Webhook endpoint: http://localhost:${this.port}/webhook`,
          );
          console.log(
            `[FakeMerchantServer] Health check: http://localhost:${this.port}/health`,
          );
          resolve();
        });

        this.server.on('error', (error) => {
          console.error(`[FakeMerchantServer] Failed to start:`, error);
          reject(error);
        });
      } catch (error) {
        reject(error);
      }
    });
  }

  /**
   * Stop the fake merchant server
   */
  async stop(): Promise<void> {
    return new Promise((resolve) => {
      if (this.server) {
        this.server.close(() => {
          console.log(`[FakeMerchantServer] Stopped`);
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
   * Get the webhook URL
   */
  getWebhookUrl(): string {
    return `http://localhost:${this.port}/webhook`;
  }
}

// Export singleton instance for use in tests
export const fakeMerchantServer = new FakeMerchantServer();
