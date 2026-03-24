import {
  ActorType,
  AuditAction,
  AuditStatus,
  ResourceType,
} from '@wtfstudios/common';

import { EventType } from '../../../common/domain/event.interface';
import { AuditLogCreatedEvent } from './audit-log-created.event';

describe('AuditLogCreatedEvent', () => {
  it('sets the correct eventType', () => {
    const event = new AuditLogCreatedEvent('evt-1', {
      service: 'game-aggregator',
      action: AuditAction.BET_PLACED,
      actorType: ActorType.PLAYER,
      actorId: 'player-1',
      resourceType: ResourceType.TRANSACTION,
      resourceId: 'tx-1',
      status: AuditStatus.SUCCESS,
    });

    expect(event.eventType).toBe(EventType.AUDIT_LOG_REQUEST);
  });

  it('stores eventId and payload', () => {
    const payload = {
      service: 'game-aggregator',
      action: AuditAction.SESSION_CREATED,
      actorType: ActorType.MERCHANT,
      actorId: 'merchant-1',
      resourceType: ResourceType.SESSION,
      resourceId: 'session-1',
      status: AuditStatus.SUCCESS,
    };

    const event = new AuditLogCreatedEvent('evt-2', payload);

    expect(event.eventId).toBe('evt-2');
    expect(event.payload).toEqual(payload);
  });

  it('freezes the payload', () => {
    const event = new AuditLogCreatedEvent('evt-3', {
      service: 'game-aggregator',
      action: AuditAction.BET_PLACED,
      actorType: ActorType.PLAYER,
      actorId: 'player-1',
      resourceType: ResourceType.TRANSACTION,
      resourceId: 'tx-1',
      status: AuditStatus.SUCCESS,
    });

    expect(Object.isFrozen(event.payload)).toBe(true);
  });
});
