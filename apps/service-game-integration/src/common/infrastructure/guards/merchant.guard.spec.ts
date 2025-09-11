import { UnauthorizedException } from '@nestjs/common';

import { GetMerchantByIdQuery } from '../../../merchant/application/queries/get-merchant-by-id.query';
import { generateSignature } from '../../../merchant/domain/utils/signature.util';
import { MerchantGuard } from './merchant.guard';

describe('MerchantGuard', () => {
  let guard: MerchantGuard;
  let query: GetMerchantByIdQuery;

  beforeEach(() => {
    query = { execute: jest.fn() } as any;
    guard = new MerchantGuard(query);
  });

  it('throws Unauthorized if no key is provided', async () => {
    const context: any = {
      switchToHttp: () => ({
        getRequest: () => ({ headers: {} }),
      }),
    };

    await expect(guard.canActivate(context)).rejects.toThrow(
      UnauthorizedException,
    );
  });

  it('throws Unauthorized if merchant not found', async () => {
    (query.execute as jest.Mock).mockResolvedValue(null);

    const context: any = {
      switchToHttp: () => ({
        getRequest: () => ({
          headers: {
            'x-merchant-key': 'abc',
            'x-merchant-id': 'm1',
            'x-timestamp': '123',
            'x-nonce': 'n1',
            'x-sign': 'invalid',
          },
        }),
      }),
    };

    await expect(guard.canActivate(context)).rejects.toThrow(
      UnauthorizedException,
    );
  });

  it('throws Unauthorized if signature is invalid', async () => {
    const merchant = { id: '123', merchantKey: 'secret' };
    (query.execute as jest.Mock).mockResolvedValue(merchant);

    const req: any = {
      method: 'GET',
      query: { foo: 'bar' },
      headers: {
        'x-merchant-id': merchant.id,
        'x-timestamp': '123',
        'x-nonce': 'n1',
        'x-sign': 'wrong-signature',
      },
    };

    const context: any = {
      switchToHttp: () => ({ getRequest: () => req }),
    };

    await expect(guard.canActivate(context)).rejects.toThrow(
      UnauthorizedException,
    );
  });

  it('throws Unauthorized if signature header is missing', async () => {
    const merchant = { id: '123', merchantKey: 'secret' };
    (query.execute as jest.Mock).mockResolvedValue(merchant);

    const req = {
      method: 'GET',
      query: { foo: 'bar' },
      headers: {
        'x-merchant-id': merchant.id,
        'x-timestamp': '123',
        'x-nonce': 'n1',
        // ❌ missing x-sign
      },
    };

    const context: any = {
      switchToHttp: () => ({ getRequest: () => req }),
    };

    await expect(guard.canActivate(context)).rejects.toThrow(
      UnauthorizedException,
    );
  });

  it('returns true and attaches merchant if valid (GET request)', async () => {
    const merchant = { id: '123', merchantKey: 'secret' };
    (query.execute as jest.Mock).mockResolvedValue(merchant);

    const queryParams = { foo: 'bar', some: 'param' };
    const headers = {
      'x-merchant-id': merchant.id,
      'x-timestamp': '123',
      'x-nonce': 'n1',
    };

    const signature = generateSignature(
      { ...headers, ...queryParams },
      merchant.merchantKey,
    );

    const req: any = {
      method: 'GET',
      query: queryParams,
      headers: {
        ...headers,
        'x-sign': signature,
      },
    };

    const context: any = {
      switchToHttp: () => ({ getRequest: () => req }),
    };

    const result = await guard.canActivate(context);

    expect(result).toBe(true);
    expect(req.merchant).toEqual(merchant);
  });

  it('returns true and attaches merchant if valid (POST request)', async () => {
    const merchant = { id: '456', merchantKey: 'secret2' };
    (query.execute as jest.Mock).mockResolvedValue(merchant);

    const headers = {
      'x-merchant-id': merchant.id,
      'x-timestamp': '456',
      'x-nonce': 'n2',
    };
    const body = { foo: 'bar', amount: '10' };

    const signature = generateSignature(
      { ...headers, ...body },
      merchant.merchantKey,
    );

    const req: any = {
      method: 'POST',
      body,
      headers: {
        ...headers,
        'x-sign': signature,
      },
    };

    const context: any = {
      switchToHttp: () => ({ getRequest: () => req }),
    };

    const result = await guard.canActivate(context);

    expect(result).toBe(true);
    expect(req.merchant).toEqual(merchant);
  });
});
