import Image from 'next/image';

import { ASSETS } from '@/lib/constants';

import styles from './WinnerPopup.module.css';

interface WinnerPopupProps {
  winAmount: number;
  multiplier?: number;
  onClose: () => void;
}

export default function WinnerPopup({
  winAmount,
  multiplier,
  onClose,
}: WinnerPopupProps) {
  return (
    <div className={styles.overlay}>
      <div className={styles.popup}>
        <Image
          src={ASSETS.WINNER_POPUP_MODAL_BG}
          alt={'Winner Popup Background'}
          width={400}
          height={400}
          className={styles.popupBg}
        />
        <div className={styles.content}>
          <Image
            src={ASSETS.MULTIPLIER_YELLOW_BANANA}
            alt={'Gold coin'}
            width={400}
            height={400}
            className={styles.coin}
          />
          <div className={styles.title}>You Won</div>
          <div className={styles.amount}>${winAmount.toFixed(2)}</div>
          {multiplier && (
            <div className={styles.multiplier}>{multiplier.toFixed(0)}x</div>
          )}
          <button className={styles.okButton} onClick={onClose}>
            OK
          </button>
        </div>
      </div>
    </div>
  );
}
