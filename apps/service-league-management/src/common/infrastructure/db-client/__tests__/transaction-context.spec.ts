import { Test, TestingModule } from '@nestjs/testing';

import { TransactionContext } from '../transaction-context';

describe('TransactionContext', () => {
  let module: TestingModule;

  beforeEach(async () => {
    module = await Test.createTestingModule({
      providers: [TransactionContext],
    }).compile();
  });

  it('should be defined', async () => {
    const transactionContext =
      await module.resolve<TransactionContext>(TransactionContext);
    expect(transactionContext).toBeDefined();
  });

  it('should initially have no transaction client', async () => {
    const transactionContext =
      await module.resolve<TransactionContext>(TransactionContext);
    expect(transactionContext.transactionClient).toBeNull();
    expect(transactionContext.isInTransaction).toBe(false);
  });

  it('should store transaction client when set', async () => {
    const transactionContext =
      await module.resolve<TransactionContext>(TransactionContext);
    const mockClient = { id: 'test-transaction' } as any;
    transactionContext.transactionClient = mockClient;

    expect(transactionContext.transactionClient).toBe(mockClient);
    expect(transactionContext.isInTransaction).toBe(true);
  });

  it('should clear transaction client when set to null', async () => {
    const transactionContext =
      await module.resolve<TransactionContext>(TransactionContext);
    const mockClient = { id: 'test-transaction' } as any;
    transactionContext.transactionClient = mockClient;
    transactionContext.transactionClient = null;

    expect(transactionContext.transactionClient).toBeNull();
    expect(transactionContext.isInTransaction).toBe(false);
  });
});
