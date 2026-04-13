import { HttpService } from '@nestjs/axios';
import {
  Injectable,
  InternalServerErrorException,
  Logger,
} from '@nestjs/common';

import { firstValueFrom } from 'rxjs';

import { ISmarticoGateway } from '../../application/boundaries/smartico-gateway.interface';
import { ISendSmarticoTicketsInput } from '../../domain/types/smartico.types';

@Injectable()
export class SmarticoGateway implements ISmarticoGateway {
  private readonly _logger = new Logger(SmarticoGateway.name);

  constructor(private readonly _httpService: HttpService) {}

  async sendTickets(payload: ISendSmarticoTicketsInput): Promise<void> {
    try {
      await firstValueFrom(
        this._httpService.post('/api/external/raffle/tickets/v1', payload),
      );

      this._logger.log(
        `Tickets sent → eid=${payload.eid}, users=${payload.users.length}`,
      );
    } catch (err: any) {
      const errorData = err?.response?.data;

      this._logger.error(
        `Smartico error → eid=${payload.eid}`,
        errorData || err.message,
      );

      throw new InternalServerErrorException(
        errorData?.message || 'Smartico API failed',
      );
    }
  }
}
