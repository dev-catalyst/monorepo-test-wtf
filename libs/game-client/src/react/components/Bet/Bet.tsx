'use client';

import { useId, useState } from 'react';

import { GameClient } from '../../../client';

export interface BetPlacedResult {
  roundId: string;
  betAmount: number;
  transactionId: string;
  balance: number;
}

export interface BetProps {
  /** Current balance for validation */
  balance: number | null;
  /** Currency code for display */
  currency: string | null;
  /** Game client instance for API calls */
  client: GameClient;
  /** Success callback when bet is placed */
  onBetPlaced: (result: BetPlacedResult) => void;
  /** Balance update callback */
  onBalanceUpdate: (balance: number) => void;
  /** Optional error callback */
  onError?: (error: Error) => void;
  /** Optional CSS class */
  className?: string;
  /** Compact mode (default: false) */
  compact?: boolean;
  /** Default bet amount (default: 100) */
  defaultAmount?: number;
  /** Min bet amount (default: 1) */
  minAmount?: number;
  /** Max bet amount (defaults to balance) */
  maxAmount?: number;
  /** Input label (default: 'Bet Amount:') */
  label?: string;
  /** Button text (default: 'Place Bet') */
  buttonText?: string;
  /** Loading text (default: 'Placing...') */
  buttonTextPlacing?: string;
  /** Disable component */
  disabled?: boolean;
}

/**
 * Bet component with input, validation, and API integration.
 * Handles the complete bet placement flow including validation and error handling.
 */
export function Bet({
  balance,
  currency,
  client,
  onBetPlaced,
  onBalanceUpdate,
  onError,
  className,
  compact = false,
  defaultAmount = 100,
  minAmount = 1,
  maxAmount,
  label = 'Bet Amount:',
  buttonText = 'Place Bet',
  buttonTextPlacing = 'Placing...',
  disabled = false,
}: BetProps) {
  const [betAmount, setBetAmount] = useState<number>(defaultAmount);
  const [isPlacing, setIsPlacing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const id = useId();
  const inputId = `${id}-bet-input`;
  const errorId = `${id}-bet-error`;

  const effectiveMaxAmount = maxAmount ?? balance ?? undefined;

  const validateBet = (): string | null => {
    if (isNaN(betAmount)) {
      return 'Please enter a valid bet amount';
    }
    if (betAmount <= 0) {
      return 'Bet amount must be greater than 0';
    }
    if (betAmount < minAmount) {
      return `Minimum bet amount is ${minAmount}`;
    }
    if (balance !== null && betAmount > balance) {
      return 'Insufficient balance';
    }
    if (maxAmount !== undefined && betAmount > maxAmount) {
      return `Maximum bet amount is ${maxAmount}`;
    }
    return null;
  };

  const handlePlaceBet = async () => {
    const validationError = validateBet();
    if (validationError) {
      setError(validationError);
      return;
    }

    setIsPlacing(true);
    setError(null);

    try {
      const response = await client.placeBet({
        amount: betAmount,
      });

      // Update balance from response
      onBalanceUpdate(response.balance);

      // Call success callback with result
      onBetPlaced({
        roundId: response.round_id,
        betAmount,
        transactionId: response.transaction_id,
        balance: response.balance,
      });
    } catch (err) {
      const errorMessage =
        err instanceof Error ? err.message : 'Failed to place bet';
      setError(errorMessage);
      onError?.(err instanceof Error ? err : new Error(errorMessage));
    } finally {
      setIsPlacing(false);
    }
  };

  const isButtonDisabled =
    disabled || isPlacing || balance === null || betAmount > (balance ?? 0);

  if (compact) {
    return (
      <div className={className}>
        <div className="flex items-center gap-2 mb-3">
          <input
            id={inputId}
            type="number"
            value={betAmount}
            onChange={(e) => setBetAmount(Number(e.target.value))}
            min={minAmount}
            max={effectiveMaxAmount}
            className="border rounded px-3 py-2 w-24 text-center text-sm"
            disabled={disabled || isPlacing}
            aria-label={label}
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? errorId : undefined}
          />
          <span className="text-sm text-gray-500">{currency}</span>
        </div>

        {error && (
          <p
            id={errorId}
            role="alert"
            aria-live="polite"
            className="text-red-500 text-sm mb-2"
          >
            {error}
          </p>
        )}

        <button
          onClick={handlePlaceBet}
          disabled={isButtonDisabled}
          className="w-full bg-green-600 hover:bg-green-700 disabled:bg-gray-400
                     text-white font-medium py-2 px-4 rounded text-sm"
        >
          {isPlacing ? buttonTextPlacing : buttonText}
        </button>
      </div>
    );
  }

  return (
    <div className={className}>
      <div className="bet-controls mb-4">
        <label htmlFor={inputId} className="block mb-2 text-sm text-gray-600">
          {label}
        </label>
        <div className="flex items-center justify-center gap-2">
          <input
            id={inputId}
            type="number"
            value={betAmount}
            onChange={(e) => setBetAmount(Number(e.target.value))}
            min={minAmount}
            max={effectiveMaxAmount}
            className="border rounded px-4 py-2 w-32 text-center"
            disabled={disabled || isPlacing}
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? errorId : undefined}
          />
          <span className="text-gray-500">{currency}</span>
        </div>
      </div>

      {error && (
        <p
          id={errorId}
          role="alert"
          aria-live="polite"
          className="text-red-500 mb-4"
        >
          {error}
        </p>
      )}

      <button
        onClick={handlePlaceBet}
        disabled={isButtonDisabled}
        className="bg-green-600 hover:bg-green-700 disabled:bg-gray-400
                   text-white font-bold py-3 px-8 rounded-lg"
      >
        {isPlacing ? buttonTextPlacing : buttonText}
      </button>
    </div>
  );
}
