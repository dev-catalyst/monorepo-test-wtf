'use client';

import { useEffect, useState } from 'react';

import SVGIcon from '@/components/svg-icon';
import { useAssets } from '@/context/AssetContext';

import HowToPlay from '../HowToPlay';
import styles from './SettingsSidebar.module.css';

export default function SettingsSidebar() {
  const [isSidebarOpen, setSidebarOpen] = useState(false);
  const [isHowToPlayOpen, setHowToPlayOpen] = useState(false);
  const [isMusicPlaying, setIsMusicPlaying] = useState(true);

  const { sounds } = useAssets();

  const toggleSidebar = () => setSidebarOpen((v) => !v);

  const openHowToPlay = () => setHowToPlayOpen(true);
  const closeHowToPlay = () => setHowToPlayOpen(false);

  const toggleMusic = () => {
    const music = sounds.backgroundMusic;

    if (music.paused) {
      music
        .play()
        .then(() => {
          setIsMusicPlaying(true);
        })
        .catch(() => {
          // Autoplay blocked by browser policy
          setIsMusicPlaying(false);
        });
    } else {
      music.pause();
      setIsMusicPlaying(false);
    }
  };

  // Sync state if music starts elsewhere
  useEffect(() => {
    const music = sounds.backgroundMusic;
    setIsMusicPlaying(!music.paused);
  }, [sounds.backgroundMusic]);

  return (
    <>
      {/* TOP LEFT BUTTONS */}
      <div className={styles.topLeftContainer}>
        <button className={styles.iconButton} onClick={toggleSidebar}>
          <SVGIcon name="menu" />
        </button>

        <button className={styles.iconButton} onClick={openHowToPlay}>
          <SVGIcon name="info" />
        </button>
      </div>

      {/* SIDEBAR */}
      <div className={`${styles.sidebar} ${isSidebarOpen ? styles.open : ''}`}>
        <button
          onClick={() => setSidebarOpen(false)}
          className={styles.closeButton}
        >
          <SVGIcon name="closeIcon" />
        </button>

        <button onClick={toggleMusic} className={styles.menuButton}>
          <SVGIcon name={isMusicPlaying ? 'soundIcon' : 'enableSoundIcon'} />
          <span className={styles.menuLabel}>Soundfx</span>
        </button>

        <button className={styles.menuButton}>
          <SVGIcon name="musicIcon" />
          <span className={styles.menuLabel}>Music</span>
        </button>

        <button className={styles.menuButton}>
          <SVGIcon name="settingsIcon" />
          <span className={styles.menuLabel}>Settings</span>
        </button>
      </div>

      <HowToPlay isOpen={isHowToPlayOpen} onClose={closeHowToPlay} />
    </>
  );
}
