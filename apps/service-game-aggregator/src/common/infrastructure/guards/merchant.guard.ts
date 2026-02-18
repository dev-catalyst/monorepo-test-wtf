import {
  CanActivate,
  ExecutionContext,
  Inject,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';

import * as Sentry from '@sentry/node';
import { Request } from 'express';

import { GetMerchantByIdQueryInput } from '../../../merchant/application/queries/dto/get-merchant-by-id.dto';
import { type IGetMerchantByIdQuery } from '../../../merchant/application/queries/get-merchant.query';
import { QueryToken } from '../../di-tokens';
import { Utilities } from '../helpers/utilities';

@Injectable()
export class MerchantGuard implements CanActivate {
  constructor(
    @Inject(QueryToken.GET_MERCHANT)
    private readonly _findMerchantById: IGetMerchantByIdQuery,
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

    // Attach merchant info to request
    // @ts-expect-error - We know this is safe to do
    request['merchant'] = merchant;

    return true;
  }
}
