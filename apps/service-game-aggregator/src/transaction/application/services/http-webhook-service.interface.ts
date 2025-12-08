import { AxiosResponse } from 'axios';

import { Merchant } from '../../../merchant/domain/entities/merchant.entity';

export interface IHttpWebhookService {
  call<TResponse>(
    merchant: Merchant,
    query: unknown,
  ): Promise<AxiosResponse<TResponse>>;
}
