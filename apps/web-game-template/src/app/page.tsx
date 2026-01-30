import { GameWrapper } from '@/components/GameWrapper';

export default async function Index() {
  const gameClientURL =
    process.env.GAME_GATEWAY_URL || 'http://localhost:1380/gateway';

  return <GameWrapper url={gameClientURL} />;
}
