import { RiskLevelBetLimits } from '@wtfstudios/common';

export class MerchantGame {
  merchantId!: string;
  gameId!: string;
  minBet!: number;
  maxBet!: number;
  betLimits?: RiskLevelBetLimits;
  isEnabled?: boolean;

  constructor(props: MerchantGame) {
    Object.assign(this, props);
  }
}
