import type { ShutdownLevel } from '@wtfstudios/common';

import type { PendingTransactionResult } from '../../domain/dtos/shutdown-audit.dto';

export interface IShutdownTransactionHandlerService {
  handlePendingTransactions(
    shutdownId: string,
    level: ShutdownLevel,
    gameId?: string,
    merchantId?: string,
    refundPendingBets?: boolean,
  ): Promise<PendingTransactionResult>;
}
