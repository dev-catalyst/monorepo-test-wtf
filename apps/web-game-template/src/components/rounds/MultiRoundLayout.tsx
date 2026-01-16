'use client';

import { ReactNode } from 'react';

import { GameRoundState, RoundViewState } from '@/store/types/round.types';
import { useGameStore } from '@/store/useGameStore';

import { RoundCard } from './RoundCard';

/**
 * Slot configuration for displaying rounds
 */
export interface RoundSlot {
  /** Which round states to show in this slot */
  states: RoundViewState[];
  /** Maximum number of rounds to show (undefined = unlimited) */
  maxRounds?: number;
  /** Use compact card style */
  compact?: boolean;
  /** Custom title for the slot */
  title?: string;
  /** Show even if no rounds match */
  showEmpty?: boolean;
  /** Custom empty state message */
  emptyMessage?: string;
}

/**
 * Layout configuration for multi-round display
 */
export interface LayoutConfig {
  /** Slots to display */
  slots: RoundSlot[];
  /** Layout direction */
  direction?: 'row' | 'column';
  /** Gap between slots */
  gap?: 'sm' | 'md' | 'lg';
  /** Show "New Round" button */
  showNewRoundButton?: boolean;
}

interface MultiRoundLayoutProps {
  config: LayoutConfig;
  onEndRound: (roundId: string) => void;
  onDismissRound: (roundId: string) => void;
  onStartNewRound?: () => void;
  renderNewRoundSlot?: () => ReactNode;
}

export function MultiRoundLayout({
  config,
  onEndRound,
  onDismissRound,
  onStartNewRound,
  renderNewRoundSlot,
}: MultiRoundLayoutProps) {
  const { getAllRounds } = useGameStore();
  const allRounds = getAllRounds();

  const gapClass = {
    sm: 'gap-2',
    md: 'gap-4',
    lg: 'gap-6',
  }[config.gap ?? 'md'];

  const directionClass = config.direction === 'row' ? 'flex-row' : 'flex-col';

  // Get rounds for a specific slot
  const getRoundsForSlot = (slot: RoundSlot): GameRoundState[] => {
    const filtered = allRounds.filter((r) => slot.states.includes(r.viewState));
    if (slot.maxRounds) {
      return filtered.slice(0, slot.maxRounds);
    }
    return filtered;
  };

  // Check if we can start a new round
  const canStartNewRound = true; //config.showNewRoundButton && onStartNewRound;

  return (
    <div className={`flex ${directionClass} ${gapClass}`}>
      {/* New Round Slot */}
      {canStartNewRound && renderNewRoundSlot && (
        <div className="flex-1 min-w-[280px]">{renderNewRoundSlot()}</div>
      )}

      {config.slots.map((slot, index) => {
        const rounds = getRoundsForSlot(slot);
        const shouldShow = rounds.length > 0 || slot.showEmpty;

        if (!shouldShow) return null;

        return (
          <RoundSlotContainer
            key={index}
            slot={slot}
            rounds={rounds}
            onEndRound={onEndRound}
            onDismissRound={onDismissRound}
          />
        );
      })}
    </div>
  );
}

interface RoundSlotContainerProps {
  slot: RoundSlot;
  rounds: GameRoundState[];
  onEndRound: (roundId: string) => void;
  onDismissRound: (roundId: string) => void;
}

function RoundSlotContainer({
  slot,
  rounds,
  onEndRound,
  onDismissRound,
}: RoundSlotContainerProps) {
  return (
    <div className="flex-1 min-w-[280px]">
      {slot.title && (
        <h3 className="text-sm font-medium text-gray-500 mb-2">{slot.title}</h3>
      )}

      {rounds.length === 0 && slot.showEmpty && (
        <div className="p-4 border border-dashed border-gray-300 rounded-lg text-center text-gray-500">
          {slot.emptyMessage ?? 'No rounds'}
        </div>
      )}

      <div className="space-y-2">
        {rounds.map((round) => (
          <RoundCard
            key={round.roundId}
            round={round}
            isCompact={slot.compact}
            onEndRound={onEndRound}
            onDismiss={onDismissRound}
          />
        ))}
      </div>
    </div>
  );
}

// Preset layout configurations
export const LAYOUT_PRESETS = {
  /**
   * Single column showing all rounds
   */
  singleColumn: {
    slots: [
      {
        states: [
          RoundViewState.ROUND_ACTIVE,
          RoundViewState.AWAITING_RESULTS,
          RoundViewState.ROUND_COMPLETE,
        ],
        title: 'All Rounds',
      },
    ],
    direction: 'column' as const,
  },

  /**
   * Two columns: Active rounds | Completed rounds
   */
  activeAndCompleted: {
    slots: [
      {
        states: [RoundViewState.ROUND_ACTIVE, RoundViewState.AWAITING_RESULTS],
        title: 'Active Rounds',
        showEmpty: true,
        emptyMessage: 'No active rounds',
      },
      {
        states: [RoundViewState.ROUND_COMPLETE],
        title: 'Completed',
        compact: true,
        maxRounds: 5,
      },
    ],
    direction: 'column' as const,
    showNewRoundButton: true,
  },

  /**
   * Three columns: New Round | In Progress | Results
   */
  fullPipeline: {
    slots: [
      {
        states: [RoundViewState.ROUND_ACTIVE],
        title: 'In Progress',
        showEmpty: true,
        emptyMessage: 'No rounds in progress',
      },
      {
        states: [RoundViewState.AWAITING_RESULTS],
        title: 'Processing',
        showEmpty: true,
        emptyMessage: 'No pending results',
      },
      {
        states: [RoundViewState.ROUND_COMPLETE],
        title: 'Completed',
        compact: true,
        maxRounds: 3,
      },
    ],
    direction: 'row' as const,
    showNewRoundButton: true,
  },
} satisfies Record<string, LayoutConfig>;
