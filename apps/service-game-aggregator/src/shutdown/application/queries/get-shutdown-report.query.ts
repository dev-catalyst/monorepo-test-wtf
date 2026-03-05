import { Injectable, Scope } from '@nestjs/common';

import { IsNotEmpty, IsUUID } from 'class-validator';

import { ApiErrorCode, ResourceNotFoundException } from '@wtfstudios/common';

import { Query } from '../../../common/application/query.interface';
import type { ShutdownReport } from '../../domain/dtos/shutdown-audit.dto';

export class GetShutdownReportQueryInput {
  @IsNotEmpty()
  @IsUUID()
  shutdownId!: string;
}

export type GetShutdownReportQueryOutput = ShutdownReport;

export interface IGetShutdownReportQuery {
  execute(
    input: GetShutdownReportQueryInput,
  ): Promise<GetShutdownReportQueryOutput>;
}

@Injectable({ scope: Scope.REQUEST })
export class GetShutdownReportQuery
  extends Query<GetShutdownReportQueryInput, GetShutdownReportQueryOutput>
  implements IGetShutdownReportQuery
{
  constructor() {
    super();
  }

  protected async implementation(): Promise<GetShutdownReportQueryOutput> {
    const foundShutdown = await this._dbContext.shutdownRepository.findById(
      this._input.shutdownId,
    );

    if (!foundShutdown) {
      throw new ResourceNotFoundException(
        ApiErrorCode.SHUTDOWN_NOT_FOUND,
        `Shutdown not found: ${this._input.shutdownId}`,
        `No shutdown record found with ID ${this._input.shutdownId}`,
      );
    }

    // Get audit logs
    const auditLogs =
      await this._dbContext.shutdownAuditRepository.findByShutdownId(
        this._input.shutdownId,
      );

    // Get affected transactions
    const affectedTxs =
      await this._dbContext.shutdownAffectedTxRepository.findByShutdownId(
        this._input.shutdownId,
      );

    // Calculate summary statistics
    const blockedTxs = affectedTxs.filter((t) => t.status === 'BLOCKED');
    const refundedTxs = affectedTxs.filter((t) => t.status === 'REFUNDED');

    const affectedPlayerIds = new Set(affectedTxs.map((t) => t.player_id));
    const affectedMerchantIds = new Set(affectedTxs.map((t) => t.merchant_id));

    return {
      shutdown: foundShutdown,
      auditLogs,
      summary: {
        blockedTransactions: blockedTxs.length,
        refundedTransactions: refundedTxs.length,
        totalBlockedAmount: this.sumAmounts(blockedTxs),
        totalRefundedAmount: this.sumAmounts(refundedTxs),
        affectedPlayers: affectedPlayerIds.size,
        affectedMerchants: affectedMerchantIds.size,
      },
      affectedTransactions: affectedTxs,
    };
  }

  private sumAmounts(
    transactions: Array<{ amount: { toNumber(): number } }>,
  ): number {
    return transactions.reduce(
      (sum, tx) =>
        sum + (tx.amount.toNumber ? tx.amount.toNumber() : Number(tx.amount)),
      0,
    );
  }
}
