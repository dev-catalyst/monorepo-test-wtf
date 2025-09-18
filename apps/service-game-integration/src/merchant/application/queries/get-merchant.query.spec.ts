import { ApiErrorCode } from '../../../common/domain/enums/api-error-codes.enum';
import { ResourceNotFoundException } from '../../../common/infrastructure/exceptions/api.exceptions';
import { GetMerchantQuery } from './get-merchant.query';

describe('GetMerchantQuery', () => {
  let query: GetMerchantQuery;
  let dbContext: any;

  beforeEach(() => {
    dbContext = {
      merchantRepository: {
        get: jest.fn(),
      },
    };

    query = new GetMerchantQuery();
    // 👇 manually inject mock into the protected property
    (query as any)._dbContext = dbContext;
  });

  it('returns merchant if found', async () => {
    const merchant = { merchantId: '123' };
    dbContext.merchantRepository.get.mockResolvedValue(merchant);

    const result = await query.execute({ merchantId: '123' });

    expect(result).toBe(merchant);
  });

  it('returns null if not found', async () => {
    const merchantId = 'abc';
    dbContext.merchantRepository.get.mockResolvedValue(null);

    await expect(query.execute({ merchantId })).rejects.toMatchObject(
      new ResourceNotFoundException(
        ApiErrorCode.MERCHANT_NOT_FOUND,
        `Merchant with ID ${merchantId} not found`,
        `No merchant record found for ID ${merchantId}`,
      ),
    );
  });
});
