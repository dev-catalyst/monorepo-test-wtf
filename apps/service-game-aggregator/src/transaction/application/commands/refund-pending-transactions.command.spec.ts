import { Currency } from '@wtfstudios/common';

import { EventType } from '../../../common/domain/event.interface';
import { Merchant } from '../../../merchant/domain/entities/merchant.entity';
import { Transaction } from '../../domain/entities/transaction.entity';
import { TransactionAction } from '../../domain/enums/transaction-action.enum';
import { TransactionEvent } from '../../domain/events/transaction.event';
import { RefundPendingTransactionsCommand } from './refund-pending-transactions.command';

const SESSION_ID = 'session-1';
const MERCHANT_ID = 'merchant-1';

function createBet(
  overrides: Partial<{
    transactionId: string;
    roundId: string;
    amount: number;
  }> = {},
): Transaction {
  return new Transaction({
    transactionId: overrides.transactionId ?? 'bet-1',
    action: TransactionAction.BET,
    amount: overrides.amount ?? 100,
    currency: Currency.EUR,
    gameId: 'game-1',
    isRoundClosed: false,
    playerId: 'player-1',
    roundId: overrides.roundId,
    sessionId: SESSION_ID,
    externalSessionId: 'ext-session-1',
  });
}

function createSession(overrides: Partial<{ isDemo: boolean }> = {}) {
  return {
    gameSessionId: SESSION_ID,
    merchantId: MERCHANT_ID,
    isDemo: overrides.isDemo ?? false,
  };
}

function createMerchant() {
  return new Merchant({
    merchantId: MERCHANT_ID,
    name: 'Test Merchant',
    secretKey: 'secret',
    webhookUrl: 'https://example.com/webhook',
  });
}

describe('RefundPendingTransactionsCommand', () => {
  let command: RefundPendingTransactionsCommand;
  let dbContext: any;
  let eventDispatcher: any;

  beforeEach(() => {
    dbContext = {
      gameSessionRepository: { get: jest.fn() },
      merchantRepository: { get: jest.fn() },
      transactionRepository: {
        list: jest.fn(),
        create: jest.fn(),
      },
      transactionClient: null,
      startTransaction: jest.fn(),
      commitTransaction: jest.fn(),
      rollbackTransaction: jest.fn(),
    };

    eventDispatcher = {
      register: jest.fn(),
      dispatchEvents: jest.fn(),
    };

    command = new RefundPendingTransactionsCommand();
    (command as any)._dbContext = dbContext;
    (command as any)._eventDispatcher = eventDispatcher;
  });

  it('returns early when the session does not exist', async () => {
    dbContext.gameSessionRepository.get.mockResolvedValue(null);

    await command.execute({ sessionId: SESSION_ID });

    expect(dbContext.transactionRepository.list).not.toHaveBeenCalled();
    expect(dbContext.startTransaction).not.toHaveBeenCalled();
    expect(eventDispatcher.register).not.toHaveBeenCalled();
  });

  it('returns early when there are no BET transactions', async () => {
    dbContext.gameSessionRepository.get.mockResolvedValue(createSession());
    dbContext.transactionRepository.list.mockResolvedValueOnce([]); // BET

    await command.execute({ sessionId: SESSION_ID });

    expect(dbContext.startTransaction).not.toHaveBeenCalled();
    expect(dbContext.transactionRepository.create).not.toHaveBeenCalled();
    expect(eventDispatcher.register).not.toHaveBeenCalled();
  });

  it('returns early when all BET transactions are already settled', async () => {
    const bet = createBet({ transactionId: 'bet-1' });
    const refund = new Transaction({
      transactionId: 'refund-1',
      action: TransactionAction.REFUND,
      amount: 100,
      currency: Currency.EUR,
      gameId: 'game-1',
      isRoundClosed: true,
      playerId: 'player-1',
      sessionId: SESSION_ID,
      externalSessionId: 'ext-session-1',
      betTransactionId: 'bet-1',
    });

    dbContext.gameSessionRepository.get.mockResolvedValue(createSession());
    dbContext.transactionRepository.list
      .mockResolvedValueOnce([bet]) // BET
      .mockResolvedValueOnce([refund]) // REFUND
      .mockResolvedValueOnce([]); // WIN

    await command.execute({ sessionId: SESSION_ID });

    expect(dbContext.startTransaction).not.toHaveBeenCalled();
    expect(dbContext.transactionRepository.create).not.toHaveBeenCalled();
    expect(eventDispatcher.register).not.toHaveBeenCalled();
  });

  it('refunds pending bets for a demo session without registering events', async () => {
    const bet = createBet({ transactionId: 'bet-1', roundId: 'round-1' });

    dbContext.gameSessionRepository.get.mockResolvedValue(
      createSession({ isDemo: true }),
    );
    dbContext.transactionRepository.list
      .mockResolvedValueOnce([bet])
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([]);
    dbContext.transactionRepository.create.mockImplementation(
      async (tx: Transaction) => tx,
    );

    await command.execute({ sessionId: SESSION_ID });

    expect(dbContext.merchantRepository.get).not.toHaveBeenCalled();
    expect(dbContext.transactionRepository.create).toHaveBeenCalledTimes(1);
    expect(eventDispatcher.register).not.toHaveBeenCalled();
  });

  it('inserts refunds and registers one event per bet for a non-demo session', async () => {
    const round1Bet1 = createBet({
      transactionId: 'bet-1',
      roundId: 'round-1',
    });
    const round1Bet2 = createBet({
      transactionId: 'bet-2',
      roundId: 'round-1',
    });
    const round2Bet1 = createBet({
      transactionId: 'bet-3',
      roundId: 'round-2',
    });

    dbContext.gameSessionRepository.get.mockResolvedValue(createSession());
    dbContext.transactionRepository.list
      .mockResolvedValueOnce([round1Bet1, round1Bet2, round2Bet1])
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([]);
    dbContext.merchantRepository.get.mockResolvedValue(createMerchant());

    let createCount = 0;
    dbContext.transactionRepository.create.mockImplementation(
      async (tx: Transaction) => {
        createCount++;
        // Echo the input but with a synthetic id so we can assert the event payload references it.
        return new Transaction({
          transactionId: `refund-${createCount}`,
          action: TransactionAction.REFUND,
          amount: tx.amount,
          currency: tx.currency,
          gameId: tx.gameId,
          isRoundClosed: tx.isRoundClosed,
          playerId: tx.playerId,
          roundId: tx.roundId,
          sessionId: tx.sessionId,
          externalSessionId: tx.externalSessionId,
          betTransactionId: tx.betTransactionId,
        });
      },
    );

    await command.execute({ sessionId: SESSION_ID });

    expect(dbContext.transactionRepository.create).toHaveBeenCalledTimes(3);
    expect(eventDispatcher.register).toHaveBeenCalledTimes(3);

    // Round 1: first bet not closed, second bet (last in round) closed.
    const round1Inserts = dbContext.transactionRepository.create.mock.calls
      .map((c: [Transaction]) => c[0])
      .filter((tx: Transaction) => tx.roundId === 'round-1');
    expect(round1Inserts).toHaveLength(2);
    expect(round1Inserts[0].isRoundClosed).toBe(false);
    expect(round1Inserts[1].isRoundClosed).toBe(true);

    // Round 2: single bet, must be closed.
    const round2Inserts = dbContext.transactionRepository.create.mock.calls
      .map((c: [Transaction]) => c[0])
      .filter((tx: Transaction) => tx.roundId === 'round-2');
    expect(round2Inserts).toHaveLength(1);
    expect(round2Inserts[0].isRoundClosed).toBe(true);

    // Each event is a TRANSACTION_REFUND_REQUEST referencing the merchant and a refund tx.
    const events = eventDispatcher.register.mock.calls.map(
      (c: [TransactionEvent]) => c[0],
    );
    for (const event of events) {
      expect(event).toBeInstanceOf(TransactionEvent);
      expect(event.eventType).toBe(EventType.TRANSACTION_REFUND_REQUEST);
      expect(event.payload.merchantId).toBe(MERCHANT_ID);
      expect(event.payload.transaction.action).toBe(TransactionAction.REFUND);
    }
  });

  it('does not register events when an insert fails mid-loop', async () => {
    const bet1 = createBet({ transactionId: 'bet-1', roundId: 'round-1' });
    const bet2 = createBet({ transactionId: 'bet-2', roundId: 'round-2' });

    dbContext.gameSessionRepository.get.mockResolvedValue(createSession());
    dbContext.transactionRepository.list
      .mockResolvedValueOnce([bet1, bet2])
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([]);
    dbContext.merchantRepository.get.mockResolvedValue(createMerchant());

    dbContext.transactionRepository.create
      .mockResolvedValueOnce(
        new Transaction({
          transactionId: 'refund-1',
          action: TransactionAction.REFUND,
          amount: 100,
          currency: Currency.EUR,
          gameId: 'game-1',
          isRoundClosed: true,
          playerId: 'player-1',
          roundId: 'round-1',
          sessionId: SESSION_ID,
          externalSessionId: 'ext-session-1',
          betTransactionId: 'bet-1',
        }),
      )
      .mockRejectedValueOnce(new Error('boom'));

    await expect(command.execute({ sessionId: SESSION_ID })).rejects.toThrow(
      'boom',
    );

    // The first iteration buffered an event locally but never flushed it
    // because the second insert threw before the post-loop register loop ran.
    expect(eventDispatcher.register).not.toHaveBeenCalled();
  });
});
