import { ISendSmarticoTicketsInput } from '../../domain/types/smartico.types';

export interface ISmarticoGateway {
  sendTickets(payload: ISendSmarticoTicketsInput): Promise<void>;
}
