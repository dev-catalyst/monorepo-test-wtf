import { Injectable, Logger } from '@nestjs/common';

import * as Sentry from '@sentry/node';
import axios, { AxiosError, AxiosResponse } from 'axios';
import crypto from 'node:crypto';

import { Utilities } from '../../../common/infrastructure/helpers/utilities';
import { Merchant } from '../../../merchant/domain/entities/merchant.entity';
import { IHttpWebhookService } from '../../application/services/http-webhook-service.interface';

@Injectable()
export class HttpWebhookService implements IHttpWebhookService {
  private readonly _logger = new Logger(HttpWebhookService.name);
  async call<TResponse>(
    merchant: Merchant,
    query: object,
  ): Promise<AxiosResponse<TResponse>> {
    const headers = this.generateSignature(merchant, query);

    try {
      return await axios.post(merchant.webhookUrl, query, {
        headers,
        timeout: 3_000,
      });
    } catch (e) {
      const errorData = (e as AxiosError).response?.data;
      this._logger.warn(
        `Merchant ID: ${merchant.merchantId}; Webhook call failed: ${JSON.stringify(errorData)}`,
      );
      Sentry.captureException({
        message: `Webhook failed for merchant ${merchant.merchantId}`,
        client: {
          ...headers,
        },
        local: {
          query,
        },
      });
      return {
        data: {
          balance: 0,
          error_code: 'INTERNAL_ERROR',
          error_description: `${JSON.stringify(errorData)}`,
        },
      } as AxiosResponse;
    }
  }

  private generateSignature(
    merchant: Merchant,
    payload: object,
  ): Record<string, string> {
    const timestamp = Math.floor(Date.now() / 1000);
    const nonce = crypto.randomBytes(16).toString('hex');
    const headers = {
      'x-merchant-id': merchant.merchantId,
      'x-timestamp': timestamp.toString(),
      'x-nonce': nonce,
    };

    const signature = Utilities.getMerchantSignature(
      merchant,
      timestamp.toString(),
      { ...payload, ...headers },
    );

    return {
      ...headers,
      'x-sign': signature,
    };
  }
}
