import { useCallback, useRef, useState } from 'react';

import { BONUS_MODE, SOUNDS } from '@/lib/constants';

interface BonusModeState {
  // POO Mode
  showTurdTime: boolean;
  isPooMode: boolean;
  showPooVisuals: boolean;
  showPooWinner: boolean;
  pooAudioRef: React.RefObject<HTMLAudioElement | null>;
  // PEE Mode
  showWeeeBonus: boolean;
  isPeeMode: boolean;
  showPeeVisuals: boolean;
  showPeeWinner: boolean;
  peeAudioRef: React.RefObject<HTMLAudioElement | null>;
  // PHONE Mode
  showBootyCall: boolean;
  isPhoneMode: boolean;
  showPhoneVisuals: boolean;
  showPhoneWinner: boolean;
  phoneAudioRingtoneRef: React.RefObject<HTMLAudioElement | null>;
  phoneAudioMusicRef: React.RefObject<HTMLAudioElement | null>;
  // PLUNGER Mode
  showPlungerRush: boolean;
  isPlungerMode: boolean;
  showPlungerVisuals: boolean;
  showPlungerWinner: boolean;
  plungerAudioRef: React.RefObject<HTMLAudioElement | null>;
  // Win Audio
  winAudioRef: React.RefObject<HTMLAudioElement | null>;
  // Actions
  triggerPooBonus: () => void;
  startPooMode: () => void;
  handlePooFinished: (outcome: number, betAmount: number) => void;
  triggerPeeBonus: () => void;
  startPeeMode: () => void;
  handlePeeFinished: (outcome: number, betAmount: number) => void;
  triggerPhoneBonus: () => void;
  startPhoneMode: () => void;
  handlePhoneFinished: (outcome: number, betAmount: number) => void;
  triggerPlungerBonus: () => void;
  startPlungerMode: () => void;
  handlePlungerFinished: (outcome: number, betAmount: number) => void;
}

export function useBonusMode(
  onWin: (outcome: number, betAmount: number) => void,
): BonusModeState {
  const [showTurdTime, setShowTurdTime] = useState(false);
  const [isPooMode, setIsPooMode] = useState(false);
  const [showPooVisuals, setShowPooVisuals] = useState(false);
  const [showPooWinner, setShowPooWinner] = useState(false);
  const pooAudioRef = useRef<HTMLAudioElement | null>(null);

  const [showWeeeBonus, setShowWeeeBonus] = useState(false);
  const [isPeeMode, setIsPeeMode] = useState(false);
  const [showPeeVisuals, setShowPeeVisuals] = useState(false);
  const [showPeeWinner, setShowPeeWinner] = useState(false);
  const peeAudioRef = useRef<HTMLAudioElement | null>(null);

  const [showBootyCall, setShowBootyCall] = useState(false);
  const [isPhoneMode, setIsPhoneMode] = useState(false);
  const [showPhoneVisuals, setShowPhoneVisuals] = useState(false);
  const [showPhoneWinner, setShowPhoneWinner] = useState(false);
  const phoneAudioRingtoneRef = useRef<HTMLAudioElement | null>(null);
  const phoneAudioMusicRef = useRef<HTMLAudioElement | null>(null);

  const [showPlungerRush, setShowPlungerRush] = useState(false);
  const [isPlungerMode, setIsPlungerMode] = useState(false);
  const [showPlungerVisuals, setShowPlungerVisuals] = useState(false);
  const [showPlungerWinner, setShowPlungerWinner] = useState(false);
  const plungerAudioRef = useRef<HTMLAudioElement | null>(null);

  const winAudioRef = useRef<HTMLAudioElement | null>(null);

  // Play win sound (audio must be initialized during user interaction)
  const playWinSound = useCallback(() => {
    if (winAudioRef.current) {
      winAudioRef.current.currentTime = 0;
      winAudioRef.current.play();
    }
  }, []);

  const triggerPooBonus = useCallback(() => {
    // Initialize win audio during user interaction for iOS
    if (!winAudioRef.current) {
      winAudioRef.current = new Audio(SOUNDS.WIN_SOUND);
      winAudioRef.current.volume = 0.6;
      winAudioRef.current.preload = 'auto';
    }
    setShowTurdTime(true);
    if (!pooAudioRef.current) {
      pooAudioRef.current = new Audio(SOUNDS.POO_BACKGROUND_SOUNDS);
      pooAudioRef.current.loop = true;
      pooAudioRef.current.volume = 0.5;
    }
    pooAudioRef.current.play();
  }, []);

  const startPooMode = useCallback(() => {
    setShowTurdTime(false);
    setIsPooMode(true);
    setShowPooVisuals(true);
  }, []);

  const handlePooFinished = useCallback(
    (outcome: number, betAmount: number) => {
      if (pooAudioRef.current) {
        pooAudioRef.current.pause();
        pooAudioRef.current.currentTime = 0;
      }

      // Play win sound directly in handler for iOS compatibility
      playWinSound();

      setShowPooVisuals(true);
      setShowPooWinner(true);
      onWin(outcome, betAmount);
      setTimeout(() => {
        setShowPooWinner(false);
        setShowPooVisuals(false);
        setIsPooMode(false);
      }, BONUS_MODE.WINNER_DISPLAY_DURATION);
    },
    [onWin, playWinSound],
  );

  const triggerPeeBonus = useCallback(() => {
    // Initialize win audio during user interaction for iOS
    if (!winAudioRef.current) {
      winAudioRef.current = new Audio(SOUNDS.WIN_SOUND);
      winAudioRef.current.volume = 0.6;
      winAudioRef.current.preload = 'auto';
    }
    setShowWeeeBonus(true);
    if (!peeAudioRef.current) {
      peeAudioRef.current = new Audio(SOUNDS.PEE_BACKGROUND_SOUNDS);
      peeAudioRef.current.loop = true;
      peeAudioRef.current.volume = 0.5;
    }
    peeAudioRef.current.play();
  }, []);

  const startPeeMode = useCallback(() => {
    setShowWeeeBonus(false);
    setIsPeeMode(true);
    setShowPeeVisuals(true);
  }, []);

  const handlePeeFinished = useCallback(
    (outcome: number, betAmount: number) => {
      if (peeAudioRef.current) {
        peeAudioRef.current.pause();
        peeAudioRef.current.currentTime = 0;
      }

      // Play win sound directly in handler for iOS compatibility
      playWinSound();

      setShowPeeVisuals(true);
      setShowPeeWinner(true);
      onWin(outcome, betAmount);
      setTimeout(() => {
        setShowPeeWinner(false);
        setShowPeeVisuals(false);
        setIsPeeMode(false);
      }, BONUS_MODE.WINNER_DISPLAY_DURATION);
    },
    [onWin, playWinSound],
  );

  const triggerPhoneBonus = useCallback(() => {
    // Initialize win audio during user interaction for iOS
    if (!winAudioRef.current) {
      winAudioRef.current = new Audio(SOUNDS.WIN_SOUND);
      winAudioRef.current.volume = 0.6;
      winAudioRef.current.preload = 'auto';
    }
    setShowBootyCall(true);
    if (!phoneAudioRingtoneRef.current) {
      phoneAudioRingtoneRef.current = new Audio(SOUNDS.PHONE_RINGTONE);
      phoneAudioRingtoneRef.current.loop = true;
      phoneAudioRingtoneRef.current.volume = 0.5;
    }
    phoneAudioRingtoneRef.current.play();
    if (!phoneAudioMusicRef.current) {
      phoneAudioMusicRef.current = new Audio(SOUNDS.PHONE_BONUS_MUSIC);
      phoneAudioMusicRef.current.loop = true;
      phoneAudioMusicRef.current.volume = 0.5;
    }
    phoneAudioMusicRef.current.play();
  }, []);

  const startPhoneMode = useCallback(() => {
    setShowBootyCall(false);
    setIsPhoneMode(true);
    setShowPhoneVisuals(true);
  }, []);

  const handlePhoneFinished = useCallback(
    (outcome: number, betAmount: number) => {
      if (phoneAudioRingtoneRef.current) {
        phoneAudioRingtoneRef.current.pause();
        phoneAudioRingtoneRef.current.currentTime = 0;
      }
      if (phoneAudioMusicRef.current) {
        phoneAudioMusicRef.current.pause();
        phoneAudioMusicRef.current.currentTime = 0;
      }

      // Play win sound directly in handler for iOS compatibility
      playWinSound();

      setShowPhoneVisuals(true);
      setShowPhoneWinner(true);
      onWin(outcome, betAmount);
      setTimeout(() => {
        setShowPhoneWinner(false);
        setShowPhoneVisuals(false);
        setIsPhoneMode(false);
      }, BONUS_MODE.WINNER_DISPLAY_DURATION);
    },
    [onWin, playWinSound],
  );

  const triggerPlungerBonus = useCallback(() => {
    // Initialize win audio during user interaction for iOS
    if (!winAudioRef.current) {
      winAudioRef.current = new Audio(SOUNDS.WIN_SOUND);
      winAudioRef.current.volume = 0.6;
      winAudioRef.current.preload = 'auto';
    }
    setShowPlungerRush(true);
    if (!plungerAudioRef.current) {
      plungerAudioRef.current = new Audio(SOUNDS.PLUNGER_BACKGROUND_SOUNDS);
      plungerAudioRef.current.loop = true;
      plungerAudioRef.current.volume = 0.5;
    }
    plungerAudioRef.current.play();
  }, []);

  const startPlungerMode = useCallback(() => {
    setShowPlungerRush(false);
    setIsPlungerMode(true);
    setShowPlungerVisuals(true);
  }, []);

  const handlePlungerFinished = useCallback(
    (outcome: number, betAmount: number) => {
      if (plungerAudioRef.current) {
        plungerAudioRef.current.pause();
        plungerAudioRef.current.currentTime = 0;
      }

      // Play win sound directly in handler for iOS compatibility
      playWinSound();

      setShowPlungerVisuals(true);
      setShowPlungerWinner(true);
      onWin(outcome, betAmount);
      setTimeout(() => {
        setShowPlungerWinner(false);
        setShowPlungerVisuals(false);
        setIsPlungerMode(false);
      }, BONUS_MODE.WINNER_DISPLAY_DURATION);
    },
    [onWin, playWinSound],
  );

  return {
    showTurdTime,
    isPooMode,
    showPooVisuals,
    showPooWinner,
    pooAudioRef,
    showWeeeBonus,
    isPeeMode,
    showPeeVisuals,
    showPeeWinner,
    peeAudioRef,
    showBootyCall,
    isPhoneMode,
    showPhoneVisuals,
    showPhoneWinner,
    phoneAudioRingtoneRef,
    phoneAudioMusicRef,
    showPlungerRush,
    isPlungerMode,
    showPlungerVisuals,
    showPlungerWinner,
    plungerAudioRef,
    winAudioRef,
    triggerPooBonus,
    startPooMode,
    handlePooFinished,
    triggerPeeBonus,
    startPeeMode,
    handlePeeFinished,
    triggerPhoneBonus,
    startPhoneMode,
    handlePhoneFinished,
    triggerPlungerBonus,
    startPlungerMode,
    handlePlungerFinished,
  };
}
