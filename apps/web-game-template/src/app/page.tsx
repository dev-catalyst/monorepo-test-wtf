import { GameWrapper } from '@/components/GameWrapper';

import { GameClient } from '@wtfstudios/game-client';

interface PageProps {
  searchParams: Promise<{ hash?: string }>;
}

export default async function Index({ searchParams }: PageProps) {
  const { hash } = await searchParams;

  try {
    const client = new GameClient({
      hash: hash || '',
      url: process.env.GAME_GATEWAY_URL || 'http://localhost:1380/gateway',
    });

    const {
      currency,
      game_id: gameId,
      player_id: playerId,
      merchant_id: merchantId,
      session_id: sessionId,
    } = await client.authenticate();

    /*
     * Replace the elements below with your own.
     *
     * Note: The corresponding styles are in the ./index.tailwind file.
     */
    return (
      <div>
        <div className="wrapper">
          <div className="container mx-auto p-4">
            <GameWrapper
              currency={currency}
              gameId={gameId}
              playerId={playerId}
              merchantId={merchantId}
              sessionId={sessionId}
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
