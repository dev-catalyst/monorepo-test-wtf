import { Event, EventType } from '../../../common/domain/event.interface';
import { Transaction } from '../entities/transaction.entity';

export interface TransactionEventPayload {
  transaction: Transaction;
  merchantId: string;
}

export class TransactionEvent extends Event<TransactionEventPayload> {
  eventType = EventType.TRANSACTION_BALANCE_REQUEST;
}
