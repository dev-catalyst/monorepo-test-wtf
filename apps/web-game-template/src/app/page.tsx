import { GameWrapper } from '@/components/GameClient';

import {
  GameClient,
  LatestRound,
  LatestRoundResponse,
} from '@wtfstudios/game-client';

interface PageProps {
  searchParams: Promise<{ hash?: string }>;
}

function mapLatestRound(
  response?: LatestRoundResponse,
): LatestRound | undefined {
  if (!response) return undefined;
  return {
    status: response.status,
    roundId: response.round_id,
    betAmount: response.bet_amount,
    winAmount: response.win_amount,
    isRoundClosed: response.is_round_closed,
  };
}

export default async function Index({ searchParams }: PageProps) {
  const { hash } = await searchParams;
  const gameClientURL =
    process.env.GAME_GATEWAY_URL || 'http://localhost:1380/gateway';

  try {
    const client = new GameClient({
      hash: hash || '',
      url: gameClientURL,
    });

    const {
      currency,
      session_id: sessionId,
      latest_round,
    } = await client.authenticate();

    const latestRound = mapLatestRound(latest_round);

    // Fetch initial balance
    const { balance } = await client.getBalance();

    return (
      <div>
        <div className="wrapper">
          <div className="container mx-auto p-4">
            <GameWrapper
              currency={currency}
              sessionId={sessionId}
              latestRound={latestRound}
              balance={balance}
              hash={hash || ''}
              gameClientURL={gameClientURL}
              title="Game Template"
            />
          </div>
        </div>
      </div>
    );
  } catch (error) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-red-600">
            Game Initialization Error
          </h1>
          <p className="mt-2 text-gray-600">
            {error instanceof Error
              ? error.message
              : 'Failed to initialize the game'}
          </p>
        </div>
      </div>
    );
  }
}
