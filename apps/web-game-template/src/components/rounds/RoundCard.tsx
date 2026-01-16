'use client';

import { GameRoundState, RoundViewState } from '@/store/types/round.types';
import { useGameStore } from '@/store/useGameStore';

interface RoundCardProps {
  round: GameRoundState;
  onEndRound?: (roundId: string) => void;
  onDismiss?: (roundId: string) => void;
  isCompact?: boolean;
}

export function RoundCard({
  round,
  onEndRound,
  onDismiss,
  isCompact = false,
}: RoundCardProps) {
  const { currency, activeRoundId, setActiveRound } = useGameStore();
  const isActive = activeRoundId === round.roundId;

  const handleSetActive = () => {
    if (!isActive) {
      setActiveRound(round.roundId);
    }
  };

  const baseClasses = `
    rounded-lg border transition-all cursor-pointer
    ${isActive ? 'border-blue-500 ring-2 ring-blue-200' : 'border-gray-200 hover:border-gray-300'}
    ${isCompact ? 'p-3' : 'p-4'}
  `;

  switch (round.viewState) {
    case RoundViewState.ROUND_ACTIVE:
      return (
        <div className={`${baseClasses} bg-blue-50`} onClick={handleSetActive}>
          <RoundHeader
            title="In Progress"
            roundId={round.roundId}
            isActive={isActive}
            statusColor="text-blue-600"
          />
          <div className={isCompact ? 'mt-2' : 'mt-3'}>
            <p className="text-sm text-gray-600">
              Bet:{' '}
              <span className="font-semibold">
                {round.betAmount} {currency}
              </span>
            </p>
          </div>
          {!isCompact && onEndRound && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                onEndRound(round.roundId);
              }}
              className="mt-3 w-full bg-blue-600 hover:bg-blue-700 text-white font-medium py-2 px-4 rounded"
            >
              End Round
            </button>
          )}
        </div>
      );

    case RoundViewState.AWAITING_RESULTS:
      return (
        <div
          className={`${baseClasses} bg-yellow-50`}
          onClick={handleSetActive}
        >
          <RoundHeader
            title="Processing..."
            roundId={round.roundId}
            isActive={isActive}
            statusColor="text-yellow-600"
          />
          <div
            className={`${isCompact ? 'mt-2' : 'mt-3'} flex items-center gap-2`}
          >
            <div className="w-4 h-4 border-2 border-yellow-600 border-t-transparent rounded-full animate-spin" />
            <span className="text-sm text-gray-600">Awaiting results...</span>
          </div>
        </div>
      );

    case RoundViewState.ROUND_COMPLETE: {
      const isWin = round.winAmount > 0;
      const netResult = round.winAmount - round.betAmount;
      return (
        <div
          className={`${baseClasses} ${isWin ? 'bg-green-50' : 'bg-gray-50'}`}
          onClick={handleSetActive}
        >
          <RoundHeader
            title={isWin ? 'Won!' : 'Completed'}
            roundId={round.roundId}
            isActive={isActive}
            statusColor={isWin ? 'text-green-600' : 'text-gray-600'}
          />
          <div className={isCompact ? 'mt-2 space-y-1' : 'mt-3 space-y-2'}>
            <div className="flex justify-between text-sm">
              <span className="text-gray-600">Bet:</span>
              <span className="font-medium">
                {round.betAmount} {currency}
              </span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-gray-600">Won:</span>
              <span className={`font-medium ${isWin ? 'text-green-600' : ''}`}>
                {round.winAmount} {currency}
              </span>
            </div>
            {!isCompact && (
              <div className="flex justify-between text-sm pt-2 border-t">
                <span className="text-gray-600">Net:</span>
                <span
                  className={`font-bold ${netResult >= 0 ? 'text-green-600' : 'text-red-600'}`}
                >
                  {netResult >= 0 ? '+' : ''}
                  {netResult} {currency}
                </span>
              </div>
            )}
          </div>
          {!isCompact && onDismiss && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                onDismiss(round.roundId);
              }}
              className="mt-3 w-full bg-gray-200 hover:bg-gray-300 text-gray-700 font-medium py-2 px-4 rounded"
            >
              Dismiss
            </button>
          )}
        </div>
      );
    }

    default:
      return null;
  }
}

interface RoundHeaderProps {
  title: string;
  roundId: string;
  isActive: boolean;
  statusColor: string;
}

function RoundHeader({
  title,
  roundId,
  isActive,
  statusColor,
}: RoundHeaderProps) {
  return (
    <div className="flex items-center justify-between">
      <div className="flex items-center gap-2">
        <span className={`font-semibold ${statusColor}`}>{title}</span>
        {isActive && (
          <span className="text-xs bg-blue-100 text-blue-700 px-2 py-0.5 rounded">
            Active
          </span>
        )}
      </div>
      <span className="text-xs text-gray-400 font-mono">
        ...{roundId.slice(-8)}
      </span>
    </div>
  );
}
