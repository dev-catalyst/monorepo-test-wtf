import { UnauthorizedException } from '@nestjs/common';

import { AuthBlockedException } from '@wtfstudios/common';

import { GetMerchantQuery } from '../../../merchant/application/queries/get-merchant.query';
import { Merchant } from '../../../merchant/domain/entities/merchant.entity';
import { Utilities } from '../helpers/utilities';
import { MerchantGuard } from './merchant.guard';

describe('MerchantGuard', () => {
  let guard: MerchantGuard;
  let query: GetMerchantQuery;
  let authTracker: {
    isBlocked: jest.Mock;
    recordFailure: jest.Mock;
    clearFailures: jest.Mock;
  };

  beforeEach(() => {
    query = { execute: jest.fn() } as any;
    authTracker = {
      isBlocked: jest.fn().mockResolvedValue(null),
      recordFailure: jest.fn().mockResolvedValue(undefined),
      clearFailures: jest.fn().mockResolvedValue(undefined),
    };
    guard = new MerchantGuard(query, authTracker as any);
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

  it('throws AuthBlockedException when identifier is blocked', async () => {
    const merchant = { id: '123', secretKey: 'secret' };
    (query.execute as jest.Mock).mockResolvedValue(merchant);

    authTracker.isBlocked.mockResolvedValue({
      reason: 'Auto-blocked after 5 failed attempts',
      blockedAt: '2026-03-06T00:00:00.000Z',
      blockedUntil: '2026-03-06T00:15:00.000Z',
    });

    const req: any = {
      ip: '192.0.2.1',
      method: 'GET',
      query: {},
      headers: {
        'x-merchant-id': merchant.id,
        'x-timestamp': '123',
        'x-nonce': 'n1',
        'x-sign': 's',
      },
    };

    const mockResponse = { setHeader: jest.fn() };
    const context: any = {
      switchToHttp: () => ({
        getRequest: () => req,
        getResponse: () => mockResponse,
      }),
    };

    await expect(guard.canActivate(context)).rejects.toThrow(
      AuthBlockedException,
    );
    expect(mockResponse.setHeader).toHaveBeenCalledWith(
      'Retry-After',
      expect.any(Number),
    );
  });

  it('throws Unauthorized if signature is invalid and records failure', async () => {
    const merchant = { id: '123', secretKey: 'secret' };
    (query.execute as jest.Mock).mockResolvedValue(merchant);

    const req: any = {
      ip: '192.0.2.1',
      url: '/api/game',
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

    expect(authTracker.recordFailure).toHaveBeenCalledWith(
      'merchant:123:192.0.2.1',
      expect.objectContaining({
        ip: '192.0.2.1',
        errorCode: 'INVALID_SIGNATURE',
      }),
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

  it('returns true and clears failures on valid GET request', async () => {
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
      ip: '192.0.2.1',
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
    expect(authTracker.clearFailures).toHaveBeenCalledWith(
      'merchant:123:192.0.2.1',
    );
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
      ip: '192.0.2.1',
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
