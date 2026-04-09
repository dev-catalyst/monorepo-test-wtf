import SVGIcon from '@/components/svg-icon';
import { COLORS, RISK_LEVELS } from '@/lib/constants';
import { useFlushStore } from '@/store/useRoyalFlushStore';

import styles from './RiskSelector.module.css';

export default function RiskSelector({
  disabled = false,
  fullWidth = false,
}: {
  disabled?: boolean;
  fullWidth?: boolean;
}) {
  const currentRisk = useFlushStore((s) => s.currentRisk);
  const onRiskChange = useFlushStore((s) => s.setRisk);

  const handleCycleRisk = (direction: 'next' | 'prev') => {
    const currentIndex = RISK_LEVELS.indexOf(currentRisk);
    const nextIndex =
      direction === 'next'
        ? (currentIndex + 1) % RISK_LEVELS.length
        : (currentIndex - 1 + RISK_LEVELS.length) % RISK_LEVELS.length;
    onRiskChange(RISK_LEVELS[nextIndex]);
  };

  return (
    <div
      className={`${styles.wrapper} ${fullWidth ? styles.wrapperFullWidth : ''} ${disabled ? styles.wrapperDisabled : ''}`}
    >
      <div
        className={styles.riskLevelButtonWrapper}
        style={{
          border: `2px solid ${COLORS[currentRisk]}`,
        }}
      >
        <div className={styles.riskLevelButtonContainer}>
          {/* Left Arrow */}
          <button
            onClick={() => handleCycleRisk('prev')}
            disabled={disabled}
            aria-label="Previous risk"
            className={styles.arrowButton}
          >
            <SVGIcon
              name="leftArrow"
              style={{
                color: COLORS[currentRisk],
                fill: COLORS[currentRisk],
              }}
              customClass={styles.svgArrowCustomClass}
            />
          </button>

          <div className={styles.btnTextRow}>
            <div className={styles.riskTopText}>Risk</div>
            <div
              className={styles.riskText}
              style={{ color: COLORS[currentRisk] }}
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
            className={styles.arrowButton}
          >
            <SVGIcon
              name="rightArrow"
              style={{
                color: COLORS[currentRisk],
                fill: COLORS[currentRisk],
              }}
              customClass={styles.svgArrowCustomClass}
            />
          </button>
        </div>
      </div>
    </div>
  );
}
