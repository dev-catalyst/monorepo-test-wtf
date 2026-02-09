import { Currency } from '@wtfstudios/common';

import { TransactionAction } from '../enums/transaction-action.enum';

export class Transaction {
  private readonly _transactionId!: string;
  private readonly _action: TransactionAction;
  private readonly _amount: number = 0;
  private readonly _currency: Currency;
  private readonly _gameId: string;
  private readonly _isRoundClosed: boolean;
  private readonly _playerId: string;
  private readonly _roundId?: string;
  private readonly _sessionId: string;
  private readonly _externalSessionId: string;
  private readonly _externalTransactionId?: string;
  private readonly _betTransactionId?: string;

  constructor({
    transactionId,
    action,
    amount,
    betTransactionId,
    currency,
    gameId,
    isRoundClosed,
    playerId,
    roundId,
    sessionId,
    externalSessionId,
    externalTransactionId,
  }: {
    transactionId?: string;
    action: TransactionAction;
    amount: number;
    betTransactionId?: string;
    currency: Currency;
    gameId: string;
    isRoundClosed: boolean;
    playerId: string;
    roundId?: string;
    sessionId: string;
    externalSessionId: string;
    externalTransactionId?: string;
  }) {
    if (transactionId) {
      this._transactionId = transactionId;
    }
    this._action = action;
    this._amount = amount || 0;
    this._betTransactionId = betTransactionId;
    this._currency = currency;
    this._gameId = gameId;
    this._isRoundClosed = isRoundClosed;
    this._playerId = playerId;
    this._roundId = roundId;
    this._sessionId = sessionId;
    this._externalSessionId = externalSessionId;
    this._externalTransactionId = externalTransactionId;
  }

  get transactionId(): string {
    return this._transactionId;
  }

  get action(): TransactionAction {
    return this._action;
  }

  get amount(): number {
    return this._amount;
  }

  get betTransactionId(): string | undefined {
    return this._betTransactionId;
  }

  get currency(): Currency {
    return this._currency;
  }

  get gameId(): string {
    return this._gameId;
  }

  get isRoundClosed(): boolean {
    return this._isRoundClosed;
  }

  get playerId(): string {
    return this._playerId;
  }

  get roundId(): string | undefined {
    return this._roundId;
  }

  get sessionId(): string {
    return this._sessionId;
  }

  get externalSessionId(): string {
    return this._externalSessionId;
  }

  get externalTransactionId(): string | undefined {
    return this._externalTransactionId;
  }
}
