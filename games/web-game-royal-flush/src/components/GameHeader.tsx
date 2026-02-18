'use client';

import Image from 'next/image';

import { ASSETS } from '@/lib/constants';

import styles from './GameHeader.module.css';

export function GameHeader() {
  return (
    <header className={styles.header}>
      <div className={styles.logoContainer}>
        <Image
          src={ASSETS.LOGO}
          alt="Royal Flush"
          width={260}
          height={130}
          className={styles.logo}
          priority
        />
      </div>
    </header>
  );
}
