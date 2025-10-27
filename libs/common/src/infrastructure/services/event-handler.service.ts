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
  private logger = new Logger(EventHandlerService.name);
  private readonly shutdownSignals = ['SIGTERM', 'SIGINT', 'SIGHUP'];
  private shuttingDown = false;

  constructor(private readonly shutdownService: ShutdownService) {}

  onApplicationBootstrap() {
    console.log('EventHandlerService initialized.');
    // this.handleEvents();
  }

  onModuleDestroy() {
    console.log('EventHandlerService destroyed.');
    // this.shutdownSignals.forEach((signal) => {
    //   process.removeListener(signal, this.handleShutdown);
    // });
    // process.removeListener('uncaughtException', this.onUncaughtException);
    // process.removeListener('unhandledRejection', this.onUnhandledRejection);
    // process.removeListener('warning', this.onWarning);
  }

  handleEvents() {
    this.shutdownSignals.forEach((signal) => {
      process.on(signal, async () => {
        if (!this.shuttingDown) {
          this.shuttingDown = true;
          await this.handleShutdown(signal);
        }
      });
    });
    process.on('uncaughtException', this.onUncaughtException.bind(this));
    process.on('unhandledRejection', this.onUnhandledRejection.bind(this));
    process.on('warning', this.onWarning.bind(this));
  }

  private onUncaughtException(err: Error) {
    this.logger.error("process.on('uncaughtException') err:", err);
  }

  private onUnhandledRejection(reason: any, p: Promise<any>) {
    this.logger.error(
      "process.on('unhandledRejection') reason:",
      reason,
      ', p:',
      p,
    );
  }

  private onWarning(warning: any) {
    this.logger.warn(
      `process.on('warning'): warning.name: ${warning.name}, warning.message: ${warning.message}`,
    );
  }

  private async handleShutdown(signal: string): Promise<void> {
    this.logger.log(`Received ${signal} signal. Initiating graceful shutdown.`);
    await this.shutdownService.handleShutdown(signal);
  }
}
