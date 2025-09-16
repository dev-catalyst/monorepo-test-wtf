import { AxiosResponse } from 'axios';

export interface IHttpWebhookService {
  call<TResponse>(
    merchant: any,
    query: unknown,
  ): Promise<AxiosResponse<TResponse>>;
}
