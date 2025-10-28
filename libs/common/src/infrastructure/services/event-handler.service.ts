import {
  Injectable,
  Logger,
  OnApplicationBootstrap,
  OnModuleDestroy,
} from '@nestjs/common';

import { ShutdownService } from './shutdown.service';

@Injectable()
export class EventHandlerService
  implements OnApplicationBootstrap, OnModuleDestroy
{
  private readonly _logger = new Logger(EventHandlerService.name);
  private readonly _shutdownSignals = ['SIGTERM', 'SIGINT', 'SIGHUP'];
  private shuttingDown = false;

  constructor(private readonly shutdownService: ShutdownService) {}

  onApplicationBootstrap() {
    this.handleEvents();
  }

  onModuleDestroy() {
    this._logger.warn(`EventHandlerService is being destroyed.`);
    this._shutdownSignals.forEach((signal) => {
      process.removeListener(signal, this.handleShutdown);
    });
    process.removeListener('uncaughtException', this.onUncaughtException);
    process.removeListener('unhandledRejection', this.onUnhandledRejection);
    process.removeListener('warning', this.onWarning);
  }

  handleEvents() {
    this._shutdownSignals.forEach((signal) => {
      process.on(signal, async () => {
        if (!this.shuttingDown) {
          this.shuttingDown = true;
          this._logger.warn(`Received ${signal}, starting shutdown process.`);
          // await this.handleShutdown(signal);
        }
      });
    });
    process.on('uncaughtException', this.onUncaughtException.bind(this));
    process.on('unhandledRejection', this.onUnhandledRejection.bind(this));
    process.on('warning', this.onWarning.bind(this));
  }

  private onUncaughtException(err: Error) {
    this._logger.error("process.on('uncaughtException') err:", err);
  }

  private onUnhandledRejection(reason: any, p: Promise<any>) {
    this._logger.error(
      "process.on('unhandledRejection') reason:",
      reason,
      ', p:',
      p,
    );
  }

  private onWarning(warning: any) {
    this._logger.warn(
      `process.on('warning'): warning.name: ${warning.name}, warning.message: ${warning.message}`,
    );
  }

  private async handleShutdown(signal: string): Promise<void> {
    this._logger.log(
      `Received ${signal} signal. Initiating graceful shutdown.`,
    );
    await this.shutdownService.handleShutdown(signal);
  }
}
