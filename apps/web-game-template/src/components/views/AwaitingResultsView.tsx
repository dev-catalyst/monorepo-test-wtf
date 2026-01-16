'use client';

import { useGameStore } from '@/store/useGameStore';

export function AwaitingResultsView() {
  const { currency, getActiveRound } = useGameStore();

  const activeRound = getActiveRound();

  return (
    <div className="awaiting-results-view p-6 text-center">
      <h2 className="text-2xl font-bold mb-4 text-gray-700">
        Processing Results...
      </h2>

      <div className="loading-indicator mb-6">
        <div className="w-16 h-16 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto" />
      </div>

      {activeRound && (
        <div className="round-info p-4 bg-gray-100 rounded-lg">
          <p className="text-sm text-gray-600">
            Round ID: {activeRound.roundId}
          </p>
          <p className="text-lg mt-2">
            Bet Amount:{' '}
            <strong>
              {activeRound.betAmount} {currency}
            </strong>
          </p>
        </div>
      )}

      <p className="text-gray-500 mt-4">
        Please wait while we process your results...
      </p>
    </div>
  );
}
