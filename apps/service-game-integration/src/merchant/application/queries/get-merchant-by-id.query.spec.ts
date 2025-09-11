import { GetMerchantByIdQuery } from './get-merchant-by-id.query';

describe('GetMerchantByIdQuery', () => {
  let query: GetMerchantByIdQuery;
  let dbContext: any;

  beforeEach(() => {
    dbContext = {
      merchantRepository: {
        get: jest.fn(),
      },
    };

    query = new GetMerchantByIdQuery();
    // 👇 manually inject mock into the protected property
    (query as any)._dbContext = dbContext;
  });

  it('returns merchant if found', async () => {
    const merchant = { id: '123' };
    dbContext.merchantRepository.get.mockResolvedValue(merchant);

    const result = await query.execute({ merchantId: '123' });

    expect(result).toBe(merchant);
  });

  it('returns null if not found', async () => {
    dbContext.merchantRepository.get.mockResolvedValue(null);

    const result = await query.execute({ merchantId: 'abc' });

    expect(result).toBeNull();
  });
});
