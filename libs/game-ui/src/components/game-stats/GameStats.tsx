'use client';

import { CSSProperties, useEffect } from 'react';

import { useGameClient } from '../../providers/index.js';
import { useGameStore } from '../../store/index.js';

/* ============================
   Types
============================ */

export interface GameStatsProps {
  betAmount: number;
}

/* ============================
   Styles
============================ */

const wrapperStyle: CSSProperties = {
  bottom: '1rem',
  display: 'flex',
  flexDirection: 'row',
  gap: '0.25rem',
  justifyContent: 'space-between',
};

const containerStyle: CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  gap: '0.25rem',
};

const labelStyle: CSSProperties = {
  fontWeight: 600,
  letterSpacing: '0.05em',
  textTransform: 'uppercase',
  fontSize: '13px',
  color: '#00ff00',
};

const valueStyle: CSSProperties = {
  color: 'white',
};

/* ============================
   Component
============================ */

export function GameStats({ betAmount }: GameStatsProps) {
  const balance = useGameStore((s) => s.balance);
  const client = useGameClient();
  const setBalance = useGameStore((s) => s.setBalance);

  useEffect(() => {
    client.getBalance().then((data) => {
      setBalance(data.balance);
    });
  }, []);

  return (
    <>
      <style>{`
        @media (min-width: 767px) {
          .gameUi-gameStatsWrapper {
            flex-direction: column !important;
          }
          .gameUi-gameStatsLabel {
            font-size: 1rem !important;
            line-height: 1.5rem !important;
          }
        }
      `}</style>
      <div className="gameUi-gameStatsWrapper" style={wrapperStyle}>
        {/* Bet Amount */}
        <div style={containerStyle}>
          <div className="gameUi-gameStatsLabel" style={labelStyle}>
            BET <span style={valueStyle}>${betAmount.toFixed(2)}</span>
          </div>
        </div>
        {/* Balance */}
        <div style={containerStyle}>
          <div className="gameUi-gameStatsLabel" style={labelStyle}>
            CREDIT <span style={valueStyle}>${balance?.toFixed(2)}</span>
          </div>
        </div>
      </div>
    </>
  );
}
