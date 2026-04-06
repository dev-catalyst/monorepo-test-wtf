import SVGIcon from '@/components/svg-icon';
import { COLORS, RISK_LEVELS } from '@/lib/constants';
import { useLadyboyStore } from '@/store/useLadyboyStore';

import styles from './RiskSelector.module.css';

export default function RiskSelector({
  disabled = false,
}: {
  disabled?: boolean;
}) {
  const currentRisk = useLadyboyStore((s) => s.currentRisk);
  const onRiskChange = useLadyboyStore((s) => s.setRisk);

  const handleCycleRisk = () => {
    const currentIndex = RISK_LEVELS.indexOf(currentRisk);
    const nextIndex = (currentIndex + 1) % RISK_LEVELS.length;
    onRiskChange(RISK_LEVELS[nextIndex]);
  };

  return (
    <div
      className={styles.wrapper}
      style={{
        opacity: disabled ? 0.2 : 1,
        cursor: disabled ? 'not-allowed' : 'pointer',
      }}
    >
      <button
        onClick={handleCycleRisk}
        disabled={disabled}
        className={styles.riskLevelButtonWrapper}
        style={{
          border: `2px solid ${COLORS[currentRisk]}`,
        }}
      >
        <div className={styles.riskLevelButtonContainer}>
          {/* Left Arrow */}
          <SVGIcon
            name="leftArrow"
            style={{
              color: COLORS[currentRisk],
              fill: COLORS[currentRisk],
            }}
            customClass={styles.svgArrowCustomClass}
          />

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
          <SVGIcon
            name="rightArrow"
            style={{
              color: COLORS[currentRisk],
              fill: COLORS[currentRisk],
            }}
            customClass={styles.svgArrowCustomClass}
          />
        </div>
      </button>
    </div>
  );
}
