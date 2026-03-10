import { useCallback, useRef, useState } from 'react';

import { BONUS_MODE, SOUNDS } from '@/lib/constants';

interface BonusWinData {
  multiplier: number;
  winAmount: number;
}

interface BonusModeState {
  // POO Mode
  showPooWinner: boolean;
  pooWinData: BonusWinData | null;
  pooAudioRef: React.RefObject<HTMLAudioElement | null>;
  // PEE Mode
  showPeeWinner: boolean;
  peeWinData: BonusWinData | null;
  peeAudioRef: React.RefObject<HTMLAudioElement | null>;
  // PHONE Mode
  showPhoneWinner: boolean;
  phoneWinData: BonusWinData | null;
  phoneAudioRingtoneRef: React.RefObject<HTMLAudioElement | null>;
  phoneAudioMusicRef: React.RefObject<HTMLAudioElement | null>;
  // PLUNGER Mode
  showPlungerWinner: boolean;
  plungerWinData: BonusWinData | null;
  plungerAudioRef: React.RefObject<HTMLAudioElement | null>;
  // Win Audio
  winAudioRef: React.RefObject<HTMLAudioElement | null>;
  // Actions
  triggerPooBonus: () => void;
  handlePooFinished: (outcome: number, betAmount: number) => void;
  triggerPeeBonus: () => void;
  handlePeeFinished: (outcome: number, betAmount: number) => void;
  triggerPhoneBonus: () => void;
  handlePhoneFinished: (outcome: number, betAmount: number) => void;
  triggerPlungerBonus: () => void;
  handlePlungerFinished: (outcome: number, betAmount: number) => void;
}

export function useBonusMode(
  onWin: (outcome: number, betAmount: number) => void,
): BonusModeState {
  const [showPooWinner, setShowPooWinner] = useState(false);
  const [pooWinData, setPooWinData] = useState<BonusWinData | null>(null);
  const pooAudioRef = useRef<HTMLAudioElement | null>(null);

  const [showPeeWinner, setShowPeeWinner] = useState(false);
  const [peeWinData, setPeeWinData] = useState<BonusWinData | null>(null);
  const peeAudioRef = useRef<HTMLAudioElement | null>(null);

  const [showPhoneWinner, setShowPhoneWinner] = useState(false);
  const [phoneWinData, setPhoneWinData] = useState<BonusWinData | null>(null);
  const phoneAudioRingtoneRef = useRef<HTMLAudioElement | null>(null);
  const phoneAudioMusicRef = useRef<HTMLAudioElement | null>(null);

  const [showPlungerWinner, setShowPlungerWinner] = useState(false);
  const [plungerWinData, setPlungerWinData] = useState<BonusWinData | null>(
    null,
  );
  const plungerAudioRef = useRef<HTMLAudioElement | null>(null);

  const winAudioRef = useRef<HTMLAudioElement | null>(null);

  // Play win sound (audio must be initialized during user interaction)
  const playWinSound = useCallback(() => {
    if (winAudioRef.current) {
      winAudioRef.current.currentTime = 0;
      winAudioRef.current.play().catch(() => {
        /* Ignore autoplay errors */
      });
    }
  }, []);

  const triggerPooBonus = useCallback(() => {
    // Initialize win audio during user interaction for iOS
    if (!winAudioRef.current) {
      winAudioRef.current = new Audio(SOUNDS.WIN_SOUND);
      winAudioRef.current.volume = 0.6;
      winAudioRef.current.preload = 'auto';
    }
    if (!pooAudioRef.current) {
      pooAudioRef.current = new Audio(SOUNDS.POO_BACKGROUND_SOUNDS);
      pooAudioRef.current.loop = true;
      pooAudioRef.current.volume = 0.5;
    }
    pooAudioRef.current.play().catch(() => {
      /* Ignore autoplay errors */
    });
  }, []);

  const handlePooFinished = useCallback(
    (outcome: number, betAmount: number) => {
      if (pooAudioRef.current) {
        pooAudioRef.current.pause();
        pooAudioRef.current.currentTime = 0;
      }

      // Play win sound directly in handler for iOS compatibility
      playWinSound();

      // Store win data before showing winner
      const winAmount = outcome * betAmount;
      setPooWinData({ multiplier: outcome, winAmount });
      setShowPooWinner(true);
      onWin(outcome, betAmount);
      setTimeout(() => {
        setShowPooWinner(false);
        setPooWinData(null);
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
    if (!peeAudioRef.current) {
      peeAudioRef.current = new Audio(SOUNDS.PEE_BACKGROUND_SOUNDS);
      peeAudioRef.current.loop = true;
      peeAudioRef.current.volume = 0.5;
    }
    peeAudioRef.current.play().catch(() => {
      /* Ignore autoplay errors */
    });
  }, []);

  const handlePeeFinished = useCallback(
    (outcome: number, betAmount: number) => {
      if (peeAudioRef.current) {
        peeAudioRef.current.pause();
        peeAudioRef.current.currentTime = 0;
      }

      // Play win sound directly in handler for iOS compatibility
      playWinSound();

      // Store win data before showing winner
      const winAmount = outcome * betAmount;
      setPeeWinData({ multiplier: outcome, winAmount });
      setShowPeeWinner(true);
      onWin(outcome, betAmount);
      setTimeout(() => {
        setShowPeeWinner(false);
        setPeeWinData(null);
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
    if (!phoneAudioRingtoneRef.current) {
      phoneAudioRingtoneRef.current = new Audio(SOUNDS.PHONE_RINGTONE);
      phoneAudioRingtoneRef.current.loop = true;
      phoneAudioRingtoneRef.current.volume = 0.5;
    }
    phoneAudioRingtoneRef.current.play().catch(() => {
      /* Ignore autoplay errors */
    });
    if (!phoneAudioMusicRef.current) {
      phoneAudioMusicRef.current = new Audio(SOUNDS.PHONE_BONUS_MUSIC);
      phoneAudioMusicRef.current.loop = true;
      phoneAudioMusicRef.current.volume = 0.5;
    }
    phoneAudioMusicRef.current.play().catch(() => {
      /* Ignore autoplay errors */
    });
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

      // Store win data before showing winner
      const winAmount = outcome * betAmount;
      setPhoneWinData({ multiplier: outcome, winAmount });
      setShowPhoneWinner(true);
      onWin(outcome, betAmount);
      setTimeout(() => {
        setShowPhoneWinner(false);
        setPhoneWinData(null);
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
    if (!plungerAudioRef.current) {
      plungerAudioRef.current = new Audio(SOUNDS.PLUNGER_BACKGROUND_SOUNDS);
      plungerAudioRef.current.loop = true;
      plungerAudioRef.current.volume = 0.5;
    }
    plungerAudioRef.current.play().catch(() => {
      /* Ignore autoplay errors */
    });
  }, []);

  const handlePlungerFinished = useCallback(
    (outcome: number, betAmount: number) => {
      if (plungerAudioRef.current) {
        plungerAudioRef.current.pause();
        plungerAudioRef.current.currentTime = 0;
      }

      // Play win sound directly in handler for iOS compatibility
      playWinSound();

      // Store win data before showing winner
      const winAmount = outcome * betAmount;
      setPlungerWinData({ multiplier: outcome, winAmount });
      setShowPlungerWinner(true);
      onWin(outcome, betAmount);
      setTimeout(() => {
        setShowPlungerWinner(false);
        setPlungerWinData(null);
      }, BONUS_MODE.WINNER_DISPLAY_DURATION);
    },
    [onWin, playWinSound],
  );

  return {
    showPooWinner,
    pooWinData,
    pooAudioRef,
    showPeeWinner,
    peeWinData,
    peeAudioRef,
    showPhoneWinner,
    phoneWinData,
    phoneAudioRingtoneRef,
    phoneAudioMusicRef,
    showPlungerWinner,
    plungerWinData,
    plungerAudioRef,
    winAudioRef,
    triggerPooBonus,
    handlePooFinished,
    triggerPeeBonus,
    handlePeeFinished,
    triggerPhoneBonus,
    handlePhoneFinished,
    triggerPlungerBonus,
    handlePlungerFinished,
  };
}
