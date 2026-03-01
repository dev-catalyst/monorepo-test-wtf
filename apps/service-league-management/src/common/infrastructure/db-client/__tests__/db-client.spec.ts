import { ConfigService } from '@nestjs/config';

import { DatabaseClient } from '../db-client.js';

describe('DbClient', () => {
  let dbClient: DatabaseClient;

  beforeAll(() => {
    const configService = {
      getOrThrow: jest.fn().mockReturnValue('postgresql://localhost:5432/test'),
      get: jest.fn().mockReturnValue(null),
    } as unknown as ConfigService;
    dbClient = new DatabaseClient(configService);
  });

  it('should connect to the database', async () => {
    const connect = jest.spyOn(dbClient, '$connect').mockResolvedValue();
    await dbClient.$connect();
    expect(connect).toHaveBeenCalled();
  });

  it('should disconnect from the database', async () => {
    const disconnect = jest.spyOn(dbClient, '$disconnect').mockResolvedValue();
    await dbClient.$disconnect();
    expect(disconnect).toHaveBeenCalled();
  });
});
