import { GameClient } from '../../../client';
import { useBalancePolling } from '../../hooks';

export interface BalanceProps {
  /** Current balance value */
  balance: number | null;
  /** Currency code (e.g., 'USD', 'EUR') */
  currency: string | null;
  /** Game client instance for fetching balance */
  client: GameClient;
  /** Callback when balance is updated from polling */
  onBalanceUpdate: (balance: number) => void;
  /** Optional CSS class name for styling */
  className?: string;
  /** Label text displayed above the balance */
  label?: string;
}

/**
 * Balance display component with built-in polling.
 * Automatically fetches balance updates every 30 seconds.
 */
export function Balance({
  balance,
  currency,
  client,
  onBalanceUpdate,
  className,
  label = 'Balance',
}: BalanceProps) {
  useBalancePolling({
    client,
    onBalanceUpdate,
  });

  const isLoading = balance === null;

  return (
    <div className={className}>
      <p className="text-sm text-gray-500">{label}</p>
      {isLoading ? (
        <div className="h-7 w-24 bg-gray-200 animate-pulse rounded" />
      ) : (
        <p className="text-lg font-semibold">
          {balance} {currency}
        </p>
      )}
    </div>
  );
}
