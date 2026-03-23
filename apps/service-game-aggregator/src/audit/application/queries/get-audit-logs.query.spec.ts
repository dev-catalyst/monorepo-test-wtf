import { AuditLog } from '../../domain/entities/audit-log.entity';
import { GetAuditLogsQuery } from './get-audit-logs.query';

describe('GetAuditLogsQuery', () => {
  let query: GetAuditLogsQuery;
  let mockDbContext: any;

  beforeEach(() => {
    mockDbContext = {
      auditLogRepository: {
        findWithFilters: jest.fn(),
      },
    };

    query = new GetAuditLogsQuery();
    (query as any)._dbContext = mockDbContext;
  });

  it('returns paginated audit logs', async () => {
    const mockItem = new AuditLog({
      id: 'audit-1',
      timestamp: new Date('2026-01-01'),
      service: 'game-aggregator',
      action: 'BET_PLACED',
      actorType: 'PLAYER',
      actorId: 'player-1',
      resourceType: 'TRANSACTION',
      resourceId: 'tx-1',
      requestId: 'req-1',
      status: 'SUCCESS',
    });

    mockDbContext.auditLogRepository.findWithFilters.mockResolvedValue({
      items: [mockItem],
      total: 1,
      page: 1,
      pageSize: 50,
    });

    const result = await query.execute({});

    expect(result.items).toHaveLength(1);
    expect(result.items[0]).toEqual({
      id: 'audit-1',
      timestamp: new Date('2026-01-01'),
      service: 'game-aggregator',
      action: 'BET_PLACED',
      actorType: 'PLAYER',
      actorId: 'player-1',
      resourceType: 'TRANSACTION',
      resourceId: 'tx-1',
      merchantId: undefined,
      sessionId: undefined,
      beforeState: undefined,
      afterState: undefined,
      metadata: undefined,
      ipAddress: undefined,
      requestId: 'req-1',
      durationMs: undefined,
      status: 'SUCCESS',
      errorCode: undefined,
      errorMessage: undefined,
    });
    expect(result.total).toBe(1);
    expect(result.page).toBe(1);
    expect(result.pageSize).toBe(50);
  });

  it('passes filters to the repository', async () => {
    mockDbContext.auditLogRepository.findWithFilters.mockResolvedValue({
      items: [],
      total: 0,
      page: 1,
      pageSize: 50,
    });

    await query.execute({
      service: 'game-aggregator',
      action: 'BET_PLACED',
      actorType: 'PLAYER',
      status: 'SUCCESS',
    });

    expect(
      mockDbContext.auditLogRepository.findWithFilters,
    ).toHaveBeenCalledWith(
      expect.objectContaining({
        service: 'game-aggregator',
        action: 'BET_PLACED',
        actorType: 'PLAYER',
        status: 'SUCCESS',
      }),
      { page: undefined, pageSize: undefined },
    );
  });

  it('passes pagination parameters', async () => {
    mockDbContext.auditLogRepository.findWithFilters.mockResolvedValue({
      items: [],
      total: 0,
      page: 2,
      pageSize: 10,
    });

    await query.execute({ page: 2, pageSize: 10 });

    expect(
      mockDbContext.auditLogRepository.findWithFilters,
    ).toHaveBeenCalledWith(expect.any(Object), { page: 2, pageSize: 10 });
  });

  it('converts date strings to Date objects for repository', async () => {
    mockDbContext.auditLogRepository.findWithFilters.mockResolvedValue({
      items: [],
      total: 0,
      page: 1,
      pageSize: 50,
    });

    await query.execute({
      startDate: '2026-01-01T00:00:00.000Z',
      endDate: '2026-12-31T23:59:59.999Z',
    });

    expect(
      mockDbContext.auditLogRepository.findWithFilters,
    ).toHaveBeenCalledWith(
      expect.objectContaining({
        startDate: new Date('2026-01-01T00:00:00.000Z'),
        endDate: new Date('2026-12-31T23:59:59.999Z'),
      }),
      { page: undefined, pageSize: undefined },
    );
  });

  it('maps domain entity fields to output', async () => {
    const mockItem = new AuditLog({
      id: 'audit-2',
      timestamp: new Date(),
      service: 'game-aggregator',
      action: 'SHUTDOWN_TRIGGERED',
      actorType: 'ADMIN',
      actorId: 'admin-1',
      resourceType: 'SHUTDOWN',
      resourceId: 'sd-1',
      merchantId: 'merchant-uuid',
      ipAddress: '192.0.2.1',
      requestId: 'req-2',
      durationMs: 15,
      metadata: { reason: 'maintenance' },
      status: 'SUCCESS',
    });

    mockDbContext.auditLogRepository.findWithFilters.mockResolvedValue({
      items: [mockItem],
      total: 1,
      page: 1,
      pageSize: 50,
    });

    const result = await query.execute({});

    expect(result.items[0].merchantId).toBe('merchant-uuid');
    expect(result.items[0].sessionId).toBeUndefined();
    expect(result.items[0].errorCode).toBeUndefined();
    expect(result.items[0].ipAddress).toBe('192.0.2.1');
    expect(result.items[0].durationMs).toBe(15);
  });
});
