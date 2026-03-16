import { Test, TestingModule } from '@nestjs/testing';

import { ServiceToken } from '../../../common/di-tokens';
import { SecurityController } from './security.controller';

describe('SecurityController', () => {
  let controller: SecurityController;

  const authTrackerMock = {
    getBlockedIdentifiers: jest.fn(),
    unblock: jest.fn(),
    getFailureHistory: jest.fn(),
  };

  beforeEach(async () => {
    jest.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      controllers: [SecurityController],
      providers: [
        {
          provide: ServiceToken.AUTH_FAILURE_TRACKER,
          useValue: authTrackerMock,
        },
      ],
    })
      .overrideGuard(
        require('../../../common/infrastructure/guards/admin.guard').AdminGuard,
      )
      .useValue({ canActivate: () => true })
      .compile();

    controller = module.get<SecurityController>(SecurityController);
  });

  describe('getBlockedIdentifiers', () => {
    it('should return list of blocked identifiers', async () => {
      const blocked = [
        {
          identifier: 'merchant:m1:192.0.2.1',
          record: {
            reason: 'Auto-blocked',
            blockedAt: '2026-03-06T00:00:00.000Z',
            blockedUntil: '2026-03-06T00:15:00.000Z',
          },
        },
      ];
      authTrackerMock.getBlockedIdentifiers.mockResolvedValue(blocked);

      const result = await controller.getBlockedIdentifiers();

      expect(result).toEqual(blocked);
      expect(authTrackerMock.getBlockedIdentifiers).toHaveBeenCalledTimes(1);
    });

    it('should return empty array when nothing is blocked', async () => {
      authTrackerMock.getBlockedIdentifiers.mockResolvedValue([]);

      const result = await controller.getBlockedIdentifiers();

      expect(result).toEqual([]);
    });
  });

  describe('unblock', () => {
    it('should unblock the given identifier and return success message', async () => {
      authTrackerMock.unblock.mockResolvedValue(undefined);

      const result = await controller.unblock('merchant:m1:192.0.2.1');

      expect(result).toEqual({
        message: "Identifier 'merchant:m1:192.0.2.1' has been unblocked.",
      });
      expect(authTrackerMock.unblock).toHaveBeenCalledWith(
        'merchant:m1:192.0.2.1',
      );
    });
  });

  describe('getFailureHistory', () => {
    it('should return failure history for the given identifier', async () => {
      const history = [
        {
          timestamp: 1000,
          metadata: { ip: '192.0.2.1', endpoint: '/api/game' },
        },
        {
          timestamp: 2000,
          metadata: { ip: '192.0.2.1', endpoint: '/api/game' },
        },
      ];
      authTrackerMock.getFailureHistory.mockResolvedValue(history);

      const result = await controller.getFailureHistory(
        'merchant:m1:192.0.2.1',
      );

      expect(result).toEqual(history);
      expect(authTrackerMock.getFailureHistory).toHaveBeenCalledWith(
        'merchant:m1:192.0.2.1',
      );
    });

    it('should return empty array when no failures exist', async () => {
      authTrackerMock.getFailureHistory.mockResolvedValue([]);

      const result = await controller.getFailureHistory(
        'merchant:m1:192.0.2.1',
      );

      expect(result).toEqual([]);
    });
  });
});
