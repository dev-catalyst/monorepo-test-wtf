import { RaffleTicket } from '../../domain/entities/raffle-ticket.entity';

export interface IRaffleTicketRepository {
  create(args: RaffleTicket): Promise<RaffleTicket>;
  get(args: Partial<RaffleTicket>): Promise<RaffleTicket | null>;
  getLatest(args: Partial<RaffleTicket>): Promise<RaffleTicket | null>;
  update(args: Partial<RaffleTicket>): Promise<RaffleTicket>;
}
