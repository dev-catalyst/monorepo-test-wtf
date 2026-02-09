export class LiveLeagueRoundEntity {
  id?: string;
  gameRoundId!: string;
  merchantId!: string;
  gameId!: string;
  sessionId!: string;
  playerId!: string;
  betAmount!: number;
  raceId!: string;
  betId!: string;
  gameSlug!: string;
  createdAt?: Date;
  updatedAt?: Date;

  constructor(init?: Partial<LiveLeagueRoundEntity>) {
    Object.assign(this, init);
  }
}
