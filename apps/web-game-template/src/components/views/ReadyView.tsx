'use client';

import { useState } from 'react';

import { useGameStore } from '@/store/useGameStore';

import { GameClient } from '@wtfstudios/game-client';

interface ReadyViewProps {
  client: GameClient;
  /** Compact mode for embedding in multi-round layout */
  compact?: boolean;
}

export function ReadyView({ client, compact = false }: ReadyViewProps) {
  const [betAmount, setBetAmount] = useState<number>(100);
  const [isPlacing, setIsPlacing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const { balance, sessionId, currency, startRound, setBalance } =
    useGameStore();

  const handlePlaceBet = async () => {
    if (!sessionId || betAmount <= 0) return;
    if (balance !== null && betAmount > balance) {
      setError('Insufficient balance');
      return;
    }

    setIsPlacing(true);
    setError(null);

    try {
      const response = await client.placeBet({
        session_id: sessionId,
        amount: betAmount,
      });

      // Update balance from response
      setBalance(response.balance);

      // Start round in store
      startRound(response.round_id, betAmount);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to place bet');
    } finally {
      setIsPlacing(false);
    }
  };

  if (compact) {
    return (
      <div className="ready-view">
        <div className="flex items-center gap-2 mb-3">
          <input
            type="number"
            value={betAmount}
            onChange={(e) => setBetAmount(Number(e.target.value))}
            min={1}
            max={balance ?? undefined}
            className="border rounded px-3 py-2 w-24 text-center text-sm"
            disabled={isPlacing}
          />
          <span className="text-sm text-gray-500">{currency}</span>
        </div>

        {error && <p className="text-red-500 text-sm mb-2">{error}</p>}

        <button
          onClick={handlePlaceBet}
          disabled={isPlacing || !balance || betAmount > balance}
          className="w-full bg-green-600 hover:bg-green-700 disabled:bg-gray-400
                     text-white font-medium py-2 px-4 rounded text-sm"
        >
          {isPlacing ? 'Placing...' : 'Place Bet'}
        </button>
      </div>
    );
  }

  return (
    <div className="ready-view text-center">
      <div className="bet-controls mb-4">
        <label className="block mb-2 text-sm text-gray-600">Bet Amount:</label>
        <div className="flex items-center justify-center gap-2">
          <input
            type="number"
            value={betAmount}
            onChange={(e) => setBetAmount(Number(e.target.value))}
            min={1}
            max={balance ?? undefined}
            className="border rounded px-4 py-2 w-32 text-center"
            disabled={isPlacing}
          />
          <span className="text-gray-500">{currency}</span>
        </div>
      </div>

      {error && <p className="text-red-500 mb-4">{error}</p>}

      <button
        onClick={handlePlaceBet}
        disabled={isPlacing || !balance || betAmount > balance}
        className="bg-green-600 hover:bg-green-700 disabled:bg-gray-400
                   text-white font-bold py-3 px-8 rounded-lg"
      >
        {isPlacing ? 'Placing Bet...' : 'Place Bet'}
      </button>
    </div>
  );
}
