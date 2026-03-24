import { SetMetadata } from '@nestjs/common';

import { Request } from 'express';

import {
  type ActorType,
  type AuditAction,
  type ResourceType,
} from '@wtfstudios/common';

export const AUDIT_METADATA_KEY = 'auditConfig';

export interface AuditConfig {
  action: AuditAction;
  resourceType: ResourceType;
  /** Extract the resource ID from the request and/or response. */
  extractResourceId?: (req: Request, res: unknown) => string;
  /** Extract the actor ID from the request (defaults to merchantId or 'system'). */
  extractActorId?: (req: Request) => string;
  /** Override the default actor type derived from guards. */
  actorType?: ActorType;
  /** When true, the response body is captured as after_state. */
  captureAfterState?: boolean;
}

export const Audit = (config: AuditConfig) =>
  SetMetadata(AUDIT_METADATA_KEY, config);
