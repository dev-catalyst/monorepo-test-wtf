import { InjectQueue } from '@nestjs/bullmq';
import { BadRequestException, Injectable, Logger } from '@nestjs/common';

import { Queue } from 'bullmq';
import { randomUUID } from 'node:crypto';

import { Command } from '../../../common/application/command.interface';
import { DIToken } from '../../../common/di-tokens';
import { RaffleTicket } from '../../domain/entities/raffle-ticket.entity';
import { SEND_RAFFLE_TICKETS_JOB } from '../../infrastructure/queue/raffle.processor';

// INPUT
export interface RewardRaffleTicketsInput {
  playerId: string;
  raceId: string;
  tickets: number;
  transactionId: string;
}

// OUTPUT
export interface RewardRaffleTicketsOutput {
  success: boolean;
  skipped?: boolean;
}

@Injectable()
export class RewardRaffleTicketsCommand extends Command<
  RewardRaffleTicketsInput,
  RewardRaffleTicketsOutput
> {
  private readonly _logger = new Logger(RewardRaffleTicketsCommand.name);

  constructor(
    @InjectQueue(DIToken.JOB_DISPATCHER)
    private readonly _queue: Queue,
  ) {
    super();
  }

  protected async implementation(): Promise<RewardRaffleTicketsOutput> {
    const { playerId, raceId, tickets, transactionId } = this._input;

    // Validation
    if (!tickets || tickets <= 0) {
      throw new BadRequestException('Reward tickets must be greater than zero');
    }

    // Basic guard
    if (!playerId || !transactionId) {
      this._logger.warn(`Invalid input → ${JSON.stringify(this._input)}`);
      throw new BadRequestException('Invalid reward input');
    }

    // Idempotency check
    const existing = await this._dbContext.raffleRepository.get({
      playerId,
      transactionId,
    });

    if (existing) {
      this._logger.debug(`Skipping duplicate reward → ${transactionId}`);
      return { success: true, skipped: true };
    }

    // Create DB record
    const log = await this._dbContext.raffleRepository.create(
      new RaffleTicket({
        id: randomUUID(),
        playerId,
        raceId,
        tickets,
        transactionId,
      }),
    );

    // Queue job
    await this._queue.add(
      SEND_RAFFLE_TICKETS_JOB,
      {
        logId: log.id,
        playerId,
        tickets,
        transactionId,
      },
      {
        jobId: transactionId,
        attempts: 5,
        backoff: {
          type: 'exponential',
          delay: 2000,
        },
        removeOnComplete: true,
      },
    );

    this._logger.log(`JOB_DISPATCHER; Raffle job queued → ${transactionId}`);

    return { success: true };
  }
}
