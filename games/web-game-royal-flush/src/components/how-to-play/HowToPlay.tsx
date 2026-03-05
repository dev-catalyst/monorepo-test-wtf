import SVGIcon from '@/components/svg-icon';

import styles from './HowToPlay.module.css';

interface HowToPlayProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function HowToPlay({ isOpen, onClose }: HowToPlayProps) {
  if (!isOpen) return null;

  return (
    <div className={styles.overlay}>
      {/* Backdrop */}
      <div className={styles.backdrop} onClick={onClose} />

      {/* Modal */}
      <div className={styles.modal}>
        {/* Close Button */}
        <button onClick={onClose} className={styles.closeButton}>
          <SVGIcon name="closeIcon" />
        </button>

        {/* Title */}
        <h2 className={styles.title}>Royal Flush</h2>

        <div className={styles.container}>
          {/* How to Play */}
          <div className={styles.section}>
            <h3 className={styles.subtitle}>How to play</h3>

            <p className={styles.text}>
              Lorem ipsum dolor sit amet consectetur. Nulla convallis sed quam
              quibusdam consectetur element vitae. Velit in placerat auctor sit
              placerat. Neque aliqu bibendum ultrices sed viverra nec. Nam. Amet
              sodales lectus mi dis lectus velit.
            </p>

            <p className={styles.text}>
              Enim mollis commodo magna est dellend quis enim bandit. Placerat
              at sed ultrices auctor ultrices mi quis. Commodo faucibus placerat
              turpis ligula.
            </p>
          </div>

          {/* Payouts */}
          <div className={styles.section}>
            <h3 className={styles.subtitle}>Payouts</h3>

            <p className={styles.text}>
              Placerat eu fermentum donec a duple aliquam ord diam scelerisque.
              Integer neque cursus arcu aliquam non proin molis. Tortor nibh sit
              sed facilisis a bibendum.
            </p>

            <p className={styles.text}>
              Euismod facilisi leo facilisi dictum sit. Sapien tempus facilisi
              aliquet duis at sed posuere sit pellentesque.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
