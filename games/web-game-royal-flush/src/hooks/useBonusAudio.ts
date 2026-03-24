import { useCallback, useRef } from 'react';

import { SOUNDS } from '@/lib/constants';
import { FlushBonusType } from '@/store/useRoyalFlushStore';

/** Type guard to check if an audio element is currently playing */
function isPlaying(audio: HTMLAudioElement | null): audio is HTMLAudioElement {
  return !!audio && !audio.paused && !audio.ended;
}

export function useBonusAudio() {
  const pooAudioRef = useRef<HTMLAudioElement | null>(null);
  const peeAudioRef = useRef<HTMLAudioElement | null>(null);
  const phoneRingRef = useRef<HTMLAudioElement | null>(null);
  const phoneMusicRef = useRef<HTMLAudioElement | null>(null);
  const plungerAudioRef = useRef<HTMLAudioElement | null>(null);
  const winAudioRef = useRef<HTMLAudioElement | null>(null);

  // Tracks which bonus audio elements were playing before a visibility pause
  const playingBeforePauseRef = useRef<Set<HTMLAudioElement>>(new Set());

  const initWinAudio = () => {
    if (!winAudioRef.current) {
      winAudioRef.current = new Audio(SOUNDS.WIN_SOUND);
      winAudioRef.current.volume = 0.6;
      winAudioRef.current.preload = 'auto';
    }
  };

  const playBonusSound = useCallback((type: FlushBonusType) => {
    initWinAudio();

    switch (type) {
      case 'poo':
        if (!pooAudioRef.current) {
          pooAudioRef.current = new Audio(SOUNDS.POO_BACKGROUND_SOUNDS);
          pooAudioRef.current.loop = true;
          pooAudioRef.current.volume = 0.5;
        }
        pooAudioRef.current.play();
        break;

      case 'pee':
        if (!peeAudioRef.current) {
          peeAudioRef.current = new Audio(SOUNDS.PEE_BACKGROUND_SOUNDS);
          peeAudioRef.current.loop = true;
          peeAudioRef.current.volume = 0.5;
        }
        peeAudioRef.current.play();
        break;

      case 'phone':
        if (!phoneRingRef.current) {
          phoneRingRef.current = new Audio(SOUNDS.PHONE_RINGTONE);
          phoneRingRef.current.loop = true;
          phoneRingRef.current.volume = 0.5;
        }

        if (!phoneMusicRef.current) {
          phoneMusicRef.current = new Audio(SOUNDS.PHONE_BONUS_MUSIC);
          phoneMusicRef.current.loop = true;
          phoneMusicRef.current.volume = 0.5;
        }

        phoneRingRef.current.play();
        phoneMusicRef.current.play();
        break;

      case 'plunger':
        if (!plungerAudioRef.current) {
          plungerAudioRef.current = new Audio(SOUNDS.PLUNGER_BACKGROUND_SOUNDS);
          plungerAudioRef.current.loop = true;
          plungerAudioRef.current.volume = 0.5;
        }
        plungerAudioRef.current.play();
        break;
    }
  }, []);

  const stopBonusSound = useCallback((type: FlushBonusType) => {
    switch (type) {
      case 'poo':
        pooAudioRef.current?.pause();
        pooAudioRef.current && (pooAudioRef.current.currentTime = 0);
        break;

      case 'pee':
        peeAudioRef.current?.pause();
        peeAudioRef.current && (peeAudioRef.current.currentTime = 0);
        break;

      case 'phone':
        phoneRingRef.current?.pause();
        phoneMusicRef.current?.pause();
        if (phoneRingRef.current) phoneRingRef.current.currentTime = 0;
        if (phoneMusicRef.current) phoneMusicRef.current.currentTime = 0;
        break;

      case 'plunger':
        plungerAudioRef.current?.pause();
        plungerAudioRef.current && (plungerAudioRef.current.currentTime = 0);
        break;
    }
  }, []);

  const playWinSound = useCallback(() => {
    if (!winAudioRef.current) return;
    winAudioRef.current.currentTime = 0;
    winAudioRef.current.play();
  }, []);

  // Pause all currently playing bonus audio sounds (without resetting currentTime)
  const pauseAllBonusSounds = useCallback(() => {
    const allRefs = [
      pooAudioRef,
      peeAudioRef,
      phoneRingRef,
      phoneMusicRef,
      plungerAudioRef,
      winAudioRef,
    ];

    playingBeforePauseRef.current.clear();

    for (const ref of allRefs) {
      const audio = ref.current;
      if (isPlaying(audio)) {
        playingBeforePauseRef.current.add(audio);
        audio.pause();
      }
    }
  }, []);

  // Resume only the bonus audio that was playing before the last pause
  const resumeBonusSounds = useCallback(() => {
    for (const audio of playingBeforePauseRef.current) {
      audio.play();
    }
    playingBeforePauseRef.current.clear();
  }, []);

  return {
    playBonusSound,
    stopBonusSound,
    playWinSound,
    pauseAllBonusSounds,
    resumeBonusSounds,
  };
}
