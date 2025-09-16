import { Injectable } from '@nestjs/common';

import axios, { AxiosResponse } from 'axios';
import crypto from 'crypto';

import { ApiErrorCode } from '../../../common/domain/enums/api-error-codes.enum';
import { BusinessLogicException } from '../../../common/infrastructure/exceptions/api.exceptions';
import { Utilities } from '../../../common/infrastructure/helpers/utilities';
import { Merchant } from '../../../merchant/domain/entities/merchant.entity';
import { IHttpWebhookService } from '../../application/services/http-webhook-service.interface';

@Injectable()
export class HttpWebhookService implements IHttpWebhookService {
  async call<TResponse>(
    merchant: Merchant,
    query: object,
  ): Promise<AxiosResponse<TResponse>> {
    const headers = this.generateSignature(merchant, query);

    try {
      return await axios.post(merchant.webhookUrl, query, { headers });
    } catch (e) {
      throw new BusinessLogicException(
        ApiErrorCode.INTERNAL_SERVICE_ERROR,
        `Webhook call to merchant ID ${merchant.merchantId} failed`,
        `${(e as Error).message}`,
      );
    }
  }

  private generateSignature(
    merchant: Merchant,
    payload: object,
  ): Record<string, string> {
    const timestamp = Math.floor(Date.now() / 1000);
    const nonce = crypto.randomBytes(16).toString('hex');
    const headers = {
      ...payload,
      'x-merchant-id': merchant.merchantId,
      'x-timestamp': timestamp.toString(),
      'x-nonce': nonce,
    };

    const signature = Utilities.getMerchantSignature(merchant, payload);

    return {
      ...headers,
      'x-sign': signature,
    };
  }
}
