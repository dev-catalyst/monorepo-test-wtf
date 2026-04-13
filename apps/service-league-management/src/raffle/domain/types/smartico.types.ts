// smartico.types.ts

export interface ISmarticoUserTicket {
  ext_user_id: string;
  tickets_count: number;
}

export interface ISendSmarticoTicketsInput {
  eid: string;
  raffle_id: number;
  ext_brand_id: string;
  users: ISmarticoUserTicket[];
}
