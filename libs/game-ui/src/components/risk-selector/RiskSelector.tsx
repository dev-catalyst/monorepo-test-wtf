'use client';

import { CSSProperties } from 'react';

import { SVGIcon } from '../svg-icon/index.js';

/* ============================
   Types
============================ */

export interface RiskSelectorProps {
  currentRisk: string;
  onRiskChange: (risk: string) => void;
  riskLevels: string[];
  colors: Record<string, string>;
  label?: string;
  disabled?: boolean;
  fullWidth?: boolean;
}

/* ============================
   Styles
============================ */

const wrapperStyle: CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  gap: '0.5rem',
};

const wrapperDisabledStyle: CSSProperties = {
  cursor: 'not-allowed',
  opacity: 0.2,
};

const riskLevelButtonWrapperStyle: CSSProperties = {
  overflow: 'hidden',
  position: 'relative',
  fontSize: '1rem',
  lineHeight: '1.5rem',
  padding: '0.5rem 6px',
  borderRadius: '10px',
  width: 'fit-content',
  background: 'rgba(0, 0, 0, 0.6)',
  minWidth: '80px',
};

const riskLevelButtonContainerStyle: CSSProperties = {
  display: 'flex',
  justifyContent: 'space-between',
  alignItems: 'center',
};

const arrowButtonStyle: CSSProperties = {
  background: 'none',
  border: 'none',
  padding: 0,
  cursor: 'pointer',
  display: 'flex',
  alignItems: 'center',
};

const arrowButtonDisabledStyle: CSSProperties = {
  cursor: 'not-allowed',
};

const btnTextRowStyle: CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  flexDirection: 'column',
  gap: '2px',
};

const riskTopTextStyle: CSSProperties = {
  color: '#fff',
  textAlign: 'center',
  fontSize: '10px',
  fontStyle: 'normal',
  fontWeight: 600,
  lineHeight: '120%',
  textTransform: 'uppercase',
};

const riskTextStyle: CSSProperties = {
  fontSize: '16px',
  fontStyle: 'normal',
  fontWeight: 600,
  lineHeight: '100%',
  textTransform: 'uppercase',
  color: '#fff',
};

const fullWidthStyle: CSSProperties = {
  minWidth: '100%',
  width: '100%',
};

/* ============================
   Component
============================ */

export function RiskSelector({
  currentRisk,
  onRiskChange,
  riskLevels,
  colors,
  label = 'Risk',
  disabled = false,
  fullWidth = false,
}: RiskSelectorProps) {
  const handleCycleRisk = (direction: 'next' | 'prev') => {
    const currentIndex = riskLevels.indexOf(currentRisk);
    const nextIndex =
      direction === 'next'
        ? (currentIndex + 1) % riskLevels.length
        : (currentIndex - 1 + riskLevels.length) % riskLevels.length;
    onRiskChange(riskLevels[nextIndex]);
  };

  const riskColor = colors[currentRisk] ?? '#fff';

  const combinedWrapperStyle: CSSProperties = {
    ...wrapperStyle,
    ...(fullWidth ? fullWidthStyle : {}),
    ...(disabled ? wrapperDisabledStyle : {}),
  };

  const combinedButtonWrapperStyle: CSSProperties = {
    ...riskLevelButtonWrapperStyle,
    border: `2px solid ${riskColor}`,
    ...(fullWidth ? fullWidthStyle : {}),
  };

  return (
    <>
      <style>{`
        .gameUi-svgArrow {
          width: 1.25rem;
          height: 1.25rem;
          animation: gameUi-smallBounce 2s ease-in-out infinite;
        }
        .gameUi-riskText {
          animation: gameUi-pulse 2s ease-in-out infinite;
        }
        @media (min-width: 767px) {
          .gameUi-riskButtonWrapper {
            min-width: 100px !important;
            padding-top: 12px !important;
            padding-bottom: 12px !important;
            padding-left: 10px !important;
            padding-right: 10px !important;
          }
          .gameUi-svgArrow {
            width: 1.5rem;
            height: 1.5rem;
          }
        }
        @keyframes gameUi-pulse {
          50% { opacity: 0.5; }
        }
        @keyframes gameUi-smallBounce {
          0%, 100% { transform: translateY(0); }
          50% { transform: translateY(-5px); }
        }
      `}</style>
      <div style={combinedWrapperStyle}>
        <div
          className="gameUi-riskButtonWrapper"
          style={combinedButtonWrapperStyle}
        >
          <div style={riskLevelButtonContainerStyle}>
            {/* Left Arrow */}
            <button
              onClick={() => handleCycleRisk('prev')}
              disabled={disabled}
              aria-label="Previous risk"
              style={{
                ...arrowButtonStyle,
                ...(disabled ? arrowButtonDisabledStyle : {}),
              }}
            >
              <SVGIcon
                name="leftArrow"
                style={{
                  color: riskColor,
                  fill: riskColor,
                }}
                customClass="gameUi-svgArrow"
              />
            </button>

            <div style={btnTextRowStyle}>
              <div style={riskTopTextStyle}>{label}</div>
              <div
                className="gameUi-riskText"
                style={{ ...riskTextStyle, color: riskColor }}
              >
                {currentRisk === 'low'
                  ? 'LOW'
                  : currentRisk === 'medium'
                    ? 'MED'
                    : 'HIGH'}
              </div>
            </div>

            {/* Right Arrow */}
            <button
              onClick={() => handleCycleRisk('next')}
              disabled={disabled}
              aria-label="Next risk"
              style={{
                ...arrowButtonStyle,
                ...(disabled ? arrowButtonDisabledStyle : {}),
              }}
            >
              <SVGIcon
                name="rightArrow"
                style={{
                  color: riskColor,
                  fill: riskColor,
                }}
                customClass="gameUi-svgArrow"
              />
            </button>
          </div>
        </div>
      </div>
    </>
  );
}
