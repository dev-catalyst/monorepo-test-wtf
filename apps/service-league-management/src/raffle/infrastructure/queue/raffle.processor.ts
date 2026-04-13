import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Inject, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

import { Job } from 'bullmq';

import { DIToken } from '../../../common/di-tokens';
import { DatabaseClient } from '../../../common/infrastructure/db-client/db-client';
import { type ISmarticoGateway } from '../../application/boundaries/smartico-gateway.interface';

export const SEND_RAFFLE_TICKETS_JOB = 'send-raffle-tickets';

interface SendRaffleTicketsJob {
  logId: string;
  playerId: string;
  tickets: number;
  transactionId: string;
}

@Processor(DIToken.JOB_DISPATCHER)
export class RaffleProcessor extends WorkerHost {
  private readonly _logger = new Logger(RaffleProcessor.name);

  constructor(
    @Inject(DIToken.SMARTICO_GATEWAY)
    private readonly _smarticoGateway: ISmarticoGateway,

    private readonly _dbClient: DatabaseClient,
    private readonly _configService: ConfigService,
  ) {
    super();
  }

  async process(job: Job<SendRaffleTicketsJob>): Promise<void> {
    if (job.name !== SEND_RAFFLE_TICKETS_JOB) {
      return;
    }

    const { logId, playerId, tickets, transactionId } = job.data;

    if (!logId || !playerId || !transactionId) {
      this._logger.warn(
        `JOB_DISPATCHER; Invalid job payload → ${JSON.stringify(job.data)}`,
      );
      return;
    }

    const smarticoRaffleId =
      this._configService.get<string>('SMARTICO_RAFFLE_ID');
    const smarticoBrandId =
      this._configService.get<string>('SMARTICO_BRAND_ID');

    if (!smarticoRaffleId || !smarticoBrandId) {
      this._logger.error(
        'JOB_DISPATCHER; Missing SMARTICO_RAFFLE_ID or SMARTICO_BRAND_ID env vars',
      );
      throw new Error('Missing Smartico configuration');
    }

    // Guard against transaction rollback race: verify the record still exists
    const record = await this._dbClient.raffleTicket.findUnique({
      where: { id: logId },
    });

    if (!record) {
      this._logger.warn(
        `JOB_DISPATCHER; Record not found (likely rolled back) → ${transactionId}`,
      );
      return;
    }

    try {
      await this._smarticoGateway.sendTickets({
        eid: transactionId,
        raffle_id: Number(smarticoRaffleId),
        ext_brand_id: smarticoBrandId,
        users: [
          {
            ext_user_id: playerId,
            tickets_count: tickets,
          },
        ],
      });

      await this._dbClient.raffleTicket.update({
        where: { id: logId },
        data: { status: 'sent', updated_at: new Date() },
      });

      this._logger.log(`JOB_DISPATCHER; Tickets sent → ${transactionId}`);
    } catch (err) {
      this._logger.error(
        `JOB_DISPATCHER; Smartico failed → ${transactionId} (attempt ${
          job.attemptsMade + 1
        })`,
        err,
      );

      const maxAttempts = job.opts.attempts ?? 1;
      const isLastAttempt = job.attemptsMade + 1 >= maxAttempts;

      if (isLastAttempt) {
        await this._dbClient.raffleTicket.update({
          where: { id: logId },
          data: { status: 'failed', updated_at: new Date() },
        });

        this._logger.error(`JOB_DISPATCHER; Final failure → ${transactionId}`);
      }

      throw err;
    }
  }
}
