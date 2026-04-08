import SVGIcon from '@/components/svg-icon';
import { COLORS, RISK_LEVELS } from '@/lib/constants';
import { useLadyboyStore } from '@/store/useLadyboyStore';

import styles from './RiskSelector.module.css';

export default function RiskSelector({
  disabled = false,
  fullWidth = false,
}: {
  disabled?: boolean;
  fullWidth?: boolean;
}) {
  const currentRisk = useLadyboyStore((s) => s.currentRisk);
  const onRiskChange = useLadyboyStore((s) => s.setRisk);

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
      className={`${styles.wrapper} ${fullWidth ? styles.wrapperFullWidth : ''} ${disabled ? 'disabled' : ''}`}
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
            className={styles.svgArrowCustomClass}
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
            <div className={styles.riskTopText}>DIFFICULTY</div>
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
            className={styles.svgArrowCustomClass}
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
