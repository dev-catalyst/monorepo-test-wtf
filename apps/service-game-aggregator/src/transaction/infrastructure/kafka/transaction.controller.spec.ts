import { Test, TestingModule } from '@nestjs/testing';

import { CommandToken } from '../../../common/di-tokens';
import { TransactionControllerKafka } from './transaction.controller';

describe('TransactionControllerKafka', () => {
  let controller: TransactionControllerKafka;
  let mockRefundPendingTxCommand: { execute: jest.Mock };

  beforeEach(async () => {
    mockRefundPendingTxCommand = {
      execute: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [TransactionControllerKafka],
      providers: [
        {
          provide: CommandToken.TRANSACTION_BALANCE_REQUEST,
          useValue: { execute: jest.fn() },
        },
        {
          provide: CommandToken.TRANSACTION_BET_REQUEST,
          useValue: { execute: jest.fn() },
        },
        {
          provide: CommandToken.TRANSACTION_WIN_REQUEST,
          useValue: { execute: jest.fn() },
        },
        {
          provide: CommandToken.TRANSACTION_REFUND_REQUEST,
          useValue: { execute: jest.fn() },
        },
        {
          provide: CommandToken.REFUND_PENDING_TRANSACTIONS,
          useValue: mockRefundPendingTxCommand,
        },
      ],
    }).compile();

    controller = module.get<TransactionControllerKafka>(
      TransactionControllerKafka,
    );
  });

  describe('Game Session Events', () => {
    it('handleGameSessionExpired should refund pending transactions', async () => {
      await controller.handleGameSessionExpired({ id: 'session-123' });

      expect(mockRefundPendingTxCommand.execute).toHaveBeenCalledWith({
        sessionId: 'session-123',
      });
      expect(mockRefundPendingTxCommand.execute).toHaveBeenCalledTimes(1);
    });

    it('handleGameSessionInvalidated should refund pending transactions', async () => {
      await controller.handleGameSessionInvalidated({ id: 'session-456' });

      expect(mockRefundPendingTxCommand.execute).toHaveBeenCalledWith({
        sessionId: 'session-456',
      });
      expect(mockRefundPendingTxCommand.execute).toHaveBeenCalledTimes(1);
    });

    it('should propagate errors from refund command', async () => {
      const error = new Error('Refund failed');
      mockRefundPendingTxCommand.execute.mockRejectedValueOnce(error);

      await expect(
        controller.handleGameSessionExpired({ id: 'session-789' }),
      ).rejects.toThrow('Refund failed');
    });
  });
});
