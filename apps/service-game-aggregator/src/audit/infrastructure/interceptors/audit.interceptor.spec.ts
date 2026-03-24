import { CallHandler, ExecutionContext } from '@nestjs/common';
import { ModuleRef, Reflector } from '@nestjs/core';

import { lastValueFrom, of, throwError } from 'rxjs';

import { AuditAction, AuditStatus, ResourceType } from '@wtfstudios/common';

import { ServiceToken } from '../../../common/di-tokens';
import type { IAuditService } from '../../application/services/audit.service.interface';
import { type AuditConfig } from '../decorators/audit.decorator';
import { AuditInterceptor } from './audit.interceptor';

const flushPromises = () => new Promise(process.nextTick);

describe('AuditInterceptor', () => {
  let interceptor: AuditInterceptor;
  let reflector: jest.Mocked<Reflector>;
  let moduleRef: jest.Mocked<Pick<ModuleRef, 'resolve'>>;
  let auditService: jest.Mocked<IAuditService> & { isEnabled: boolean };
  let eventDispatcher: { register: jest.Mock; dispatchEvents: jest.Mock };
  let MockEventClass: jest.Mock;

  const serviceName = 'service-game-aggregator';

  beforeEach(() => {
    reflector = {
      get: jest.fn(),
    } as any;

    eventDispatcher = {
      register: jest.fn(),
      dispatchEvents: jest.fn(),
    };

    moduleRef = {
      resolve: jest.fn().mockResolvedValue(eventDispatcher),
    } as any;

    auditService = {
      isEnabled: true,
      isAsync: true,
      log: jest.fn(),
      logAsync: jest.fn(),
    } as any;

    MockEventClass = jest.fn();

    interceptor = new AuditInterceptor(
      reflector,
      moduleRef as unknown as ModuleRef,
      auditService,
      serviceName,
      MockEventClass,
    );
  });

  const createMockContext = (
    overrides: {
      type?: string;
      params?: Record<string, string>;
      ip?: string;
      merchant?: { id: string } | undefined;
    } = {},
  ): ExecutionContext => {
    const request = {
      params: overrides.params ?? {},
      ip: overrides.ip ?? '127.0.0.1',
      merchant: overrides.merchant,
    };

    return {
      getHandler: () => jest.fn(),
      getType: () => overrides.type ?? 'http',
      switchToHttp: () => ({
        getRequest: () => request,
      }),
    } as unknown as ExecutionContext;
  };

  const createCallHandler = (
    response: unknown = { id: 'res-1' },
  ): CallHandler => ({
    handle: () => of(response),
  });

  const defaultAuditConfig: AuditConfig = {
    action: AuditAction.TRANSACTION_CREATED,
    resourceType: ResourceType.TRANSACTION,
  };

  describe('pass-through (no audit)', () => {
    it('should pass through when no @Audit() metadata is present', async () => {
      reflector.get.mockReturnValue(undefined);
      const context = createMockContext();
      const callHandler = createCallHandler();

      const result = await lastValueFrom(
        interceptor.intercept(context, callHandler),
      );
      expect(result).toEqual({ id: 'res-1' });
      expect(auditService.logAsync).not.toHaveBeenCalled();
    });

    it('should pass through for non-HTTP context types', async () => {
      reflector.get.mockReturnValue(defaultAuditConfig);
      const context = createMockContext({ type: 'rpc' });
      const callHandler = createCallHandler();

      const result = await lastValueFrom(
        interceptor.intercept(context, callHandler),
      );
      expect(result).toEqual({ id: 'res-1' });
      expect(auditService.logAsync).not.toHaveBeenCalled();
    });

    it('should pass through when audit is disabled', async () => {
      reflector.get.mockReturnValue(defaultAuditConfig);
      Object.defineProperty(auditService, 'isEnabled', { get: () => false });
      const context = createMockContext();
      const callHandler = createCallHandler();

      const result = await lastValueFrom(
        interceptor.intercept(context, callHandler),
      );
      expect(result).toEqual({ id: 'res-1' });
      expect(auditService.logAsync).not.toHaveBeenCalled();
    });
  });

  describe('success path', () => {
    it('should call logAsync with SUCCESS status on successful response', async () => {
      reflector.get.mockReturnValue(defaultAuditConfig);
      const context = createMockContext({ merchant: { id: 'merchant-1' } });
      const callHandler = createCallHandler();

      await lastValueFrom(interceptor.intercept(context, callHandler));
      await flushPromises();

      expect(auditService.logAsync).toHaveBeenCalledWith(
        expect.objectContaining({
          service: serviceName,
          action: AuditAction.TRANSACTION_CREATED,
          resourceType: ResourceType.TRANSACTION,
          actorType: 'MERCHANT',
          actorId: 'merchant-1',
          merchantId: 'merchant-1',
          status: AuditStatus.SUCCESS,
          durationMs: expect.any(Number),
          ipAddress: '127.0.0.1',
        }),
        eventDispatcher,
        MockEventClass,
      );
    });

    it('should resolve actorType to SYSTEM when no merchant is present', async () => {
      reflector.get.mockReturnValue(defaultAuditConfig);
      const context = createMockContext();
      const callHandler = createCallHandler();

      await lastValueFrom(interceptor.intercept(context, callHandler));
      await flushPromises();

      expect(auditService.logAsync).toHaveBeenCalledWith(
        expect.objectContaining({
          actorType: 'SYSTEM',
          actorId: 'system',
        }),
        eventDispatcher,
        MockEventClass,
      );
    });

    it('should use actorType override from config', async () => {
      reflector.get.mockReturnValue({
        ...defaultAuditConfig,
        actorType: 'ADMIN',
      });
      const context = createMockContext();
      const callHandler = createCallHandler();

      await lastValueFrom(interceptor.intercept(context, callHandler));
      await flushPromises();

      expect(auditService.logAsync).toHaveBeenCalledWith(
        expect.objectContaining({
          actorType: 'ADMIN',
        }),
        eventDispatcher,
        MockEventClass,
      );
    });

    it('should use extractResourceId when provided', async () => {
      reflector.get.mockReturnValue({
        ...defaultAuditConfig,
        extractResourceId: (req: any) => req.params['sessionId'],
      });
      const context = createMockContext({
        params: { sessionId: 'session-abc' },
      });
      const callHandler = createCallHandler();

      await lastValueFrom(interceptor.intercept(context, callHandler));
      await flushPromises();

      expect(auditService.logAsync).toHaveBeenCalledWith(
        expect.objectContaining({
          resourceId: 'session-abc',
        }),
        eventDispatcher,
        MockEventClass,
      );
    });

    it('should use extractActorId when provided', async () => {
      reflector.get.mockReturnValue({
        ...defaultAuditConfig,
        extractActorId: () => 'custom-actor',
      });
      const context = createMockContext();
      const callHandler = createCallHandler();

      await lastValueFrom(interceptor.intercept(context, callHandler));
      await flushPromises();

      expect(auditService.logAsync).toHaveBeenCalledWith(
        expect.objectContaining({
          actorId: 'custom-actor',
        }),
        eventDispatcher,
        MockEventClass,
      );
    });

    it('should capture afterState when captureAfterState is true', async () => {
      reflector.get.mockReturnValue({
        ...defaultAuditConfig,
        captureAfterState: true,
      });
      const context = createMockContext();
      const response = { id: 'tx-1', amount: 100 };
      const callHandler = createCallHandler(response);

      await lastValueFrom(interceptor.intercept(context, callHandler));
      await flushPromises();

      expect(auditService.logAsync).toHaveBeenCalledWith(
        expect.objectContaining({
          afterState: { id: 'tx-1', amount: 100 },
        }),
        eventDispatcher,
        MockEventClass,
      );
    });

    it('should not capture afterState when captureAfterState is false', async () => {
      reflector.get.mockReturnValue(defaultAuditConfig);
      const context = createMockContext();
      const callHandler = createCallHandler();

      await lastValueFrom(interceptor.intercept(context, callHandler));
      await flushPromises();

      const entry = auditService.logAsync.mock.calls[0][0];
      expect(entry.afterState).toBeUndefined();
    });

    it('should fall back to params.sessionId for resourceId', async () => {
      reflector.get.mockReturnValue(defaultAuditConfig);
      const context = createMockContext({
        params: { sessionId: 'sess-123' },
      });
      const callHandler = createCallHandler();

      await lastValueFrom(interceptor.intercept(context, callHandler));
      await flushPromises();

      expect(auditService.logAsync).toHaveBeenCalledWith(
        expect.objectContaining({
          resourceId: 'sess-123',
        }),
        eventDispatcher,
        MockEventClass,
      );
    });
  });

  describe('error path', () => {
    it('should log FAILURE status and rethrow the error', async () => {
      reflector.get.mockReturnValue(defaultAuditConfig);
      const context = createMockContext();
      const error = Object.assign(new Error('Something went wrong'), {
        status: 400,
      });
      const callHandler: CallHandler = {
        handle: () => throwError(() => error),
      };

      await expect(
        lastValueFrom(interceptor.intercept(context, callHandler)),
      ).rejects.toBe(error);
      await flushPromises();

      expect(auditService.logAsync).toHaveBeenCalledWith(
        expect.objectContaining({
          status: AuditStatus.FAILURE,
          errorCode: '400',
          errorMessage: 'Something went wrong',
        }),
        eventDispatcher,
        MockEventClass,
      );
    });

    it('should use error.code when status is not available', async () => {
      reflector.get.mockReturnValue(defaultAuditConfig);
      const context = createMockContext();
      const error = Object.assign(new Error('DB error'), {
        code: 'P2002',
      });
      const callHandler: CallHandler = {
        handle: () => throwError(() => error),
      };

      await expect(
        lastValueFrom(interceptor.intercept(context, callHandler)),
      ).rejects.toThrow();
      await flushPromises();

      expect(auditService.logAsync).toHaveBeenCalledWith(
        expect.objectContaining({
          errorCode: 'P2002',
          errorMessage: 'DB error',
        }),
        eventDispatcher,
        MockEventClass,
      );
    });

    it('should default errorCode to UNKNOWN when neither status nor code is available', async () => {
      reflector.get.mockReturnValue(defaultAuditConfig);
      const context = createMockContext();
      const callHandler: CallHandler = {
        handle: () => throwError(() => new Error('Unexpected')),
      };

      await expect(
        lastValueFrom(interceptor.intercept(context, callHandler)),
      ).rejects.toThrow();
      await flushPromises();

      expect(auditService.logAsync).toHaveBeenCalledWith(
        expect.objectContaining({
          errorCode: 'UNKNOWN',
        }),
        eventDispatcher,
        MockEventClass,
      );
    });
  });

  describe('missing event dispatcher', () => {
    it('should warn but not throw when event dispatcher is not configured', async () => {
      const moduleRefNoDispatcher = {
        resolve: jest.fn().mockResolvedValue(undefined),
      } as unknown as ModuleRef;
      const interceptorWithoutDispatcher = new AuditInterceptor(
        reflector,
        moduleRefNoDispatcher,
        auditService,
        serviceName,
      );

      reflector.get.mockReturnValue(defaultAuditConfig);
      const context = createMockContext();
      const callHandler = createCallHandler();

      const result = await lastValueFrom(
        interceptorWithoutDispatcher.intercept(context, callHandler),
      );
      await flushPromises();

      expect(result).toEqual({ id: 'res-1' });
      expect(auditService.logAsync).not.toHaveBeenCalled();
    });
  });
});
