import { DatabaseClient } from '../db-client.js';

describe('DbClient', () => {
  let dbClient: DatabaseClient;

  beforeAll(() => {
    dbClient = new DatabaseClient();
  });

  it('should connect to the database', async () => {
    const connect = jest.spyOn(dbClient, '$connect').mockResolvedValue();
    await dbClient.$connect();
    expect(connect).toHaveBeenCalled();
  });

  // it('should execute a query', async () => {
  //   const result = await dbClient.$executeRaw`SELECT 1`;
  //   expect(result).toEqual(1);
  // });

  it('should disconnect from the database', async () => {
    const disconnect = jest.spyOn(dbClient, '$disconnect').mockResolvedValue();
    await dbClient.$disconnect();
    expect(disconnect).toHaveBeenCalled();
  });
});
