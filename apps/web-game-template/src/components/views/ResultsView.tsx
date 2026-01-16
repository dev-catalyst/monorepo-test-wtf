'use client';

import { RoundViewState } from '@/store/types/round.types';
import { useGameStore } from '@/store/useGameStore';

interface ResultsViewProps {
  onPlayAgain: () => void;
}

export function ResultsView({ onPlayAgain }: ResultsViewProps) {
  const { currency, balance, getActiveRound, removeRound, setActiveRound } =
    useGameStore();

  const activeRound = getActiveRound();

  if (!activeRound || activeRound.viewState !== RoundViewState.ROUND_COMPLETE) {
    return null;
  }

  const isWin = activeRound.winAmount > 0;
  const netResult = activeRound.winAmount - activeRound.betAmount;

  const handlePlayAgain = () => {
    // Remove completed round and reset to ready state
    removeRound(activeRound.roundId);
    setActiveRound(null);
    onPlayAgain();
  };

  return (
    <div className="results-view p-6 text-center">
      <h2
        className={`text-3xl font-bold mb-4 ${isWin ? 'text-green-600' : 'text-gray-600'}`}
      >
        {isWin ? 'You Won!' : 'Round Complete'}
      </h2>

      <div className="results-breakdown mb-6 p-6 bg-gray-100 rounded-lg">
        <div className="grid grid-cols-2 gap-4 text-left">
          <div>
            <p className="text-sm text-gray-600">Bet Amount</p>
            <p className="text-lg font-semibold">
              {activeRound.betAmount} {currency}
            </p>
          </div>
          <div>
            <p className="text-sm text-gray-600">Win Amount</p>
            <p
              className={`text-lg font-semibold ${isWin ? 'text-green-600' : ''}`}
            >
              {activeRound.winAmount} {currency}
            </p>
          </div>
        </div>

        <div className="mt-4 pt-4 border-t">
          <p className="text-sm text-gray-600">Net Result</p>
          <p
            className={`text-2xl font-bold ${netResult >= 0 ? 'text-green-600' : 'text-red-600'}`}
          >
            {netResult >= 0 ? '+' : ''}
            {netResult} {currency}
          </p>
        </div>
      </div>

      <div className="balance-display mb-6">
        <p className="text-sm text-gray-600">New Balance</p>
        <p className="text-xl font-bold">
          {balance} {currency}
        </p>
      </div>

      <button
        onClick={handlePlayAgain}
        className="bg-green-600 hover:bg-green-700 text-white font-bold py-3 px-8 rounded-lg"
      >
        Play Again
      </button>
    </div>
  );
}
