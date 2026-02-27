import { SeedController } from './seed.controller';

describe('SeedController', () => {
  let controller: SeedController;
  let mockGetActiveSeedQuery: { execute: jest.Mock };
  let mockUpdateClientSeedCommand: { execute: jest.Mock };
  let mockRotateSeedCommand: { execute: jest.Mock };

  beforeEach(() => {
    mockGetActiveSeedQuery = { execute: jest.fn() };
    mockUpdateClientSeedCommand = { execute: jest.fn() };
    mockRotateSeedCommand = { execute: jest.fn() };

    controller = new SeedController(
      mockGetActiveSeedQuery as any,
      mockUpdateClientSeedCommand as any,
      mockRotateSeedCommand as any,
    );
  });

  describe('getActiveSeed', () => {
    it('should delegate to GetActiveSeedQuery', async () => {
      const input = { hash: 'test-hash' };
      const expected = {
        has_active_seed: true,
        server_seed_hash: 'hash',
        client_seed: 'cs',
        nonce: 0,
      };
      mockGetActiveSeedQuery.execute.mockResolvedValue(expected);

      const result = await controller.getActiveSeed(input as any);

      expect(result).toEqual(expected);
      expect(mockGetActiveSeedQuery.execute).toHaveBeenCalledWith(input);
    });
  });

  describe('updateClientSeed', () => {
    it('should delegate to UpdateClientSeedCommand', async () => {
      const input = {
        hash: 'test-hash',
        client_seed: 'new-seed',
      };
      const expected = { success: true, client_seed: 'new-seed' };
      mockUpdateClientSeedCommand.execute.mockResolvedValue(expected);

      const result = await controller.updateClientSeed(input as any);

      expect(result).toEqual(expected);
      expect(mockUpdateClientSeedCommand.execute).toHaveBeenCalledWith(input);
    });
  });

  describe('rotateSeed', () => {
    it('should delegate to RotateSeedCommand', async () => {
      const input = { hash: 'test-hash' };
      const expected = {
        previous_seed: { server_seed: 'revealed' },
        new_seed: { server_seed_hash: 'new-hash' },
      };
      mockRotateSeedCommand.execute.mockResolvedValue(expected);

      const result = await controller.rotateSeed(input as any);

      expect(result).toEqual(expected);
      expect(mockRotateSeedCommand.execute).toHaveBeenCalledWith(input);
    });
  });
});
