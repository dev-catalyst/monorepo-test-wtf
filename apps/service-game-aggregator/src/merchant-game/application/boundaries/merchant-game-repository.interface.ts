import { MerchantGame } from '../../domain/entities/merchant-game.entity';

export interface IMerchantGameRepository {
  get(merchantId: string, gameId: string): Promise<MerchantGame | null>;

  upsert(config: MerchantGame): Promise<MerchantGame | null>;
}
