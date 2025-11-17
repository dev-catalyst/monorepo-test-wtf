import type {
  BetRequest,
  BetResponse,
  WinnerPayout,
} from '../../domain/types/bet-request.interface';
import type {
  AuthCredentials,
  BettingAuth,
  TokenRefresh,
} from '../../domain/types/betting-auth.interface';

export interface IBettingGateway {
  authenticate(credentials: AuthCredentials): Promise<BettingAuth>;
  refreshToken(refreshToken: string): Promise<TokenRefresh>;
  placeBet(request: BetRequest): Promise<BetResponse>;
  getRaceResult(raceId: string): Promise<WinnerPayout[] | null>;
}
