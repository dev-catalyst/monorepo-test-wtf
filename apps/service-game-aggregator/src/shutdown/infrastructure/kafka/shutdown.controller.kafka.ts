import { Controller, Inject, UseFilters } from '@nestjs/common';
import { EventPattern } from '@nestjs/microservices';

import { KafkaExceptionFilter, MessageQueuePayload } from '@wtfstudios/common';

import { CommandToken } from '../../../common/di-tokens';
import { EventType } from '../../../common/domain/event.interface';
import type { IClearShutdownCacheCommand } from '../../application/commands/clear-shutdown-cache.command';
import type { ISetShutdownCacheCommand } from '../../application/commands/set-shutdown-cache.command';
import type { ShutdownInitPayload } from '../../domain/events/shutdown-init.event';
import type { ShutdownLiftedPayload } from '../../domain/events/shutdown-lifted.event';

@Controller()
@UseFilters(KafkaExceptionFilter)
export class ShutdownControllerKafka {
  constructor(
    @Inject(CommandToken.SET_SHUTDOWN_CACHE)
    private readonly _setShutdownCacheCommand: ISetShutdownCacheCommand,
    @Inject(CommandToken.CLEAR_SHUTDOWN_CACHE)
    private readonly _clearShutdownCacheCommand: IClearShutdownCacheCommand,
  ) {}

  @EventPattern(EventType.SHUTDOWN_INITIALIZED)
  async handleShutdownInitialized(
    @MessageQueuePayload() payload: ShutdownInitPayload,
  ): Promise<void> {
    await this._setShutdownCacheCommand.execute(payload);
  }

  @EventPattern(EventType.SHUTDOWN_LIFTED)
  async handleShutdownLifted(
    @MessageQueuePayload() payload: ShutdownLiftedPayload,
  ): Promise<void> {
    await this._clearShutdownCacheCommand.execute(payload);
  }
}
