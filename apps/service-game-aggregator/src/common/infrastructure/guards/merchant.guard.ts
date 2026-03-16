import {
  CanActivate,
  ExecutionContext,
  Inject,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';

import * as Sentry from '@sentry/node';
import { Request, Response } from 'express';

import {
  AuthBlockedException,
  AuthFailureTrackerService,
} from '@wtfstudios/common';

import { GetMerchantByIdQueryInput } from '../../../merchant/application/queries/dto/get-merchant-by-id.dto';
import { type IGetMerchantByIdQuery } from '../../../merchant/application/queries/get-merchant.query';
import { QueryToken, ServiceToken } from '../../di-tokens';
import { Utilities } from '../helpers/utilities';

@Injectable()
export class MerchantGuard implements CanActivate {
  constructor(
    @Inject(QueryToken.GET_MERCHANT)
    private readonly _findMerchantById: IGetMerchantByIdQuery,
    @Inject(ServiceToken.AUTH_FAILURE_TRACKER)
    private readonly _authTracker: AuthFailureTrackerService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request: Request = context.switchToHttp().getRequest();

    const merchantId = request.headers['x-merchant-id'] as string;
    const merchantTimestamp = request.headers['x-timestamp'] as string;
    const nonce = request.headers['x-nonce'] as string;
    const clientSign = request.headers['x-sign'] as string;

    if (!merchantId) {
      throw new UnauthorizedException('Missing Merchant ID');
    }

    // Fetch merchant from DB using merchant ID
    const merchant = await this._findMerchantById.execute({
      merchantId,
    } satisfies GetMerchantByIdQueryInput);

    if (!merchant) {
      throw new UnauthorizedException('Invalid Merchant ID');
    }

    const ip: string = request.ip ?? 'unknown';
    const identifier = `merchant:${merchantId}:${ip}`;

    const blockRecord = await this._authTracker.isBlocked(identifier);
    if (blockRecord) {
      Sentry.captureException({
        message: 'Blocked merchant auth attempt',
        merchantId,
        ip,
        blockedUntil: blockRecord.blockedUntil,
      });
      const retryAfterSeconds = Math.max(
        0,
        Math.ceil(
          (new Date(blockRecord.blockedUntil).getTime() - Date.now()) / 1000,
        ),
      );
      const response = context.switchToHttp().getResponse<Response>();
      response.setHeader('Retry-After', retryAfterSeconds);
      throw new AuthBlockedException(
        blockRecord.blockedUntil,
        blockRecord.reason,
      );
    }

    if (!merchantTimestamp || !nonce || !clientSign) {
      throw new UnauthorizedException('Missing authentication headers');
    }

    if (Number.parseInt(merchantTimestamp) > Date.now() + 5 * 1000) {
      throw new UnauthorizedException('Request time is expired');
    }

    const headersToSign: Record<string, string> = {
      'x-merchant-id': merchantId,
      'x-timestamp': merchantTimestamp,
      'x-nonce': nonce,
    };

    // Include request params if required by protocol
    if (request.method === 'GET') {
      Object.assign(headersToSign, request.query as Record<string, string>);
    } else if (request.body && typeof request.body === 'object') {
      Object.assign(headersToSign, request.body);
    }

    const signature = Utilities.getMerchantSignature(
      merchant,
      merchantTimestamp,
      headersToSign,
    );

    const valid = signature === clientSign;

    if (!valid) {
      await this._authTracker.recordFailure(identifier, {
        ip,
        endpoint: request.url,
        errorCode: 'INVALID_SIGNATURE',
      });

      Sentry.captureException({
        message: 'Invalid merchant signature',
        client: {
          'x-merchant-id': merchantId,
          'x-timestamp': merchantTimestamp,
          'x-nonce': nonce,
          'x-sign': clientSign,
        },
        local: {
          signature,
        },
      });
      throw new UnauthorizedException('Invalid signature');
    }

    await this._authTracker.clearFailures(identifier);

    // Attach merchant info to request
    // @ts-expect-error - We know this is safe to do
    request['merchant'] = merchant;

    return true;
  }
}
