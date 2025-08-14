import { dbClient } from './db-client.js';

describe('dbClient', () => {
  it('should work', () => {
    expect(dbClient()).toEqual('db-client');
  });
});
