import { UnauthorizedException } from '@nestjs/common';

import { GetMerchantQuery } from '../../../merchant/application/queries/get-merchant.query';
import { Merchant } from '../../../merchant/domain/entities/merchant.entity';
import { Utilities } from '../helpers/utilities';
import { MerchantGuard } from './merchant.guard';

describe('MerchantGuard', () => {
  let guard: MerchantGuard;
  let query: GetMerchantQuery;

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
    const merchant = { id: '123', secretKey: 'secret' };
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
    const merchant = { id: '123', secretKey: 'secret' };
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
    const merchant = { merchantId: '123', secretKey: 'secret' } as Merchant;
    (query.execute as jest.Mock).mockResolvedValue(merchant);

    const queryParams = { foo: 'bar', some: 'param' };
    const timestamp = Math.floor(Date.now() / 1000);
    const headers = {
      'x-merchant-id': merchant.merchantId,
      'x-timestamp': timestamp.toString(),
      'x-nonce': 'n1',
    };

    const signature = Utilities.getMerchantSignature(
      merchant,
      timestamp.toString(),
      {
        ...headers,
        ...queryParams,
      },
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
    const merchant = { merchantId: '456', secretKey: 'secret2' } as Merchant;
    (query.execute as jest.Mock).mockResolvedValue(merchant);

    const timestamp = Math.floor(Date.now() / 1000);
    const headers = {
      'x-merchant-id': merchant.merchantId,
      'x-timestamp': timestamp.toString(),
      'x-nonce': 'n2',
    };
    const body = { foo: 'bar', amount: '10' };

    const signature = Utilities.getMerchantSignature(
      merchant,
      timestamp.toString(),
      {
        ...headers,
        ...body,
      },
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
