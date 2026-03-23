import { AuditController } from './audit.controller';

describe('AuditController', () => {
  let controller: AuditController;
  let getAuditLogsQuery: any;

  beforeEach(() => {
    getAuditLogsQuery = { execute: jest.fn() };
    controller = new AuditController(getAuditLogsQuery);
  });

  describe('getAuditLogs', () => {
    it('delegates to getAuditLogsQuery.execute with input', async () => {
      const input = {
        page: '1',
        pageSize: '20',
        service: 'game-aggregator',
      };
      const expected = {
        items: [{ id: 'audit-1', action: 'BET_PLACED' }],
        total: 1,
        page: 1,
        pageSize: 20,
      };
      getAuditLogsQuery.execute.mockResolvedValue(expected);

      const result = await controller.getAuditLogs(input as any);

      expect(getAuditLogsQuery.execute).toHaveBeenCalledWith(input);
      expect(result).toEqual(expected);
    });

    it('passes filter parameters through to the query', async () => {
      const input = {
        page: '1',
        pageSize: '50',
        actorType: 'PLAYER',
        status: 'SUCCESS',
        startDate: '2026-01-01T00:00:00.000Z',
      };
      getAuditLogsQuery.execute.mockResolvedValue({
        items: [],
        total: 0,
        page: 1,
        pageSize: 50,
      });

      await controller.getAuditLogs(input as any);

      expect(getAuditLogsQuery.execute).toHaveBeenCalledWith(input);
    });
  });
});
