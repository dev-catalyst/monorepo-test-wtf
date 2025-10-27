import { Injectable, Logger } from '@nestjs/common';
import { HttpAdapterHost } from '@nestjs/core';
import { ExpressAdapter } from '@nestjs/platform-express';

@Injectable()
export class ShutdownService {
  private readonly logger = new Logger(ShutdownService.name);
  private readonly shutdownWaitTimeout = 60000;

  constructor(private readonly adapterHost: HttpAdapterHost) {}

  async handleShutdown(signal: string): Promise<void> {
    this.logger.log(`Handling shutdown for ${signal} signal.`);

    const shutdownTimeout = setTimeout(() => {
      this.logger.error(
        `Graceful shutdown timed out after [${
          this.shutdownWaitTimeout / 1000
        } seconds]. Forcibly exiting.`,
      );
      process.exit(1);
    }, this.shutdownWaitTimeout);

    try {
      await this.gracefulShutdown();
      clearTimeout(shutdownTimeout);
      this.logger.log('Graceful shutdown completed.');
      process.exit(0);
    } catch (error) {
      this.logger.error('Error during graceful shutdown', error);
      clearTimeout(shutdownTimeout);
      process.exit(1);
    }
  }

  private async gracefulShutdown() {
    this.logger.log('Shutting down gracefully.');
    const promises = [];

    // Shutdown the HTTP server
    const httpAdapter = this.adapterHost.httpAdapter as ExpressAdapter;
    if (httpAdapter) {
      this.logger.log('Closing HTTP server.');
      const promise = httpAdapter.close()?.then(() => {
        this.logger.log('HTTP server closed.');
      });

      promises.push(promise);
    }

    await Promise.all(promises);
  }
}
