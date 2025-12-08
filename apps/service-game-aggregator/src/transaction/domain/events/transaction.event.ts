import { Event } from '@wtfstudios/common';

import { EventType } from '../../../common/domain/event.interface';
import { Transaction } from '../entities/transaction.entity';

export interface TransactionEventPayload {
  merchantId: string;
  transaction: Transaction;
}

export class TransactionEvent extends Event<
  EventType,
  TransactionEventPayload
> {
  public override eventType: EventType;
  constructor(type: EventType, payload: TransactionEventPayload) {
    super(type, payload);
    this.eventType = type;
  }
}
