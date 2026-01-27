'use client';

import { ReactNode } from 'react';

import { GameClient } from '@wtfstudios/game-client';

import { useGameStore } from '../../store';

export interface PlayingViewProps {
  client: GameClient;
  onEndRound: () => void;
  /** Optional custom game content to render */
  children?: ReactNode;
}

export function PlayingView({ onEndRound, children }: PlayingViewProps) {
  const { currency, balance, getActiveRound } = useGameStore();

  const activeRound = getActiveRound();

  if (!activeRound) {
    return <div>No active round</div>;
  }

  return (
    <div className="playing-view p-6 text-center">
      <h2 className="text-2xl font-bold mb-4">Round in Progress</h2>

      <div className="round-info mb-6 p-4 bg-gray-100 rounded-lg">
        <p className="text-sm text-gray-600">Round ID: {activeRound.roundId}</p>
        <p className="text-lg mt-2">
          Bet Amount:{' '}
          <strong>
            {activeRound.betAmount} {currency}
          </strong>
        </p>
        <p className="text-sm text-gray-600 mt-1">
          Current Balance: {balance} {currency}
        </p>
      </div>

      {/* Custom game content or default placeholder */}
      {children ? (
        <div className="game-content mb-6">{children}</div>
      ) : (
        <div className="game-area mb-6 p-8 border-2 border-dashed border-gray-300 rounded-lg">
          <p className="text-gray-500">Game content goes here</p>
        </div>
      )}

      <button
        onClick={onEndRound}
        className="bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 px-8 rounded-lg"
      >
        End Round
      </button>
    </div>
  );
}
