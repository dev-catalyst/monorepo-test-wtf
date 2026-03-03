import { useEffect, useRef } from 'react';

interface UseGameAudioOptions {
  volume?: number;
  loop?: boolean;
}

export function useGameAudio(
  soundPath: string,
  options: UseGameAudioOptions = {},
) {
  const { volume = 0.6, loop = false } = options;
  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    const audio = new Audio(soundPath);
    audio.volume = volume;
    audio.loop = loop;
    audioRef.current = audio;

    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
    };
  }, [soundPath, volume, loop]);

  const play = () => {
    if (audioRef.current) {
      audioRef.current.currentTime = 0;
      audioRef.current.play();
    }
  };

  const pause = () => {
    if (audioRef.current && !audioRef.current.paused) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
    }
  };

  const playLoop = () => {
    if (audioRef.current && audioRef.current.paused) {
      audioRef.current.play().catch(console.error);
    }
  };

  const pauseLoop = () => {
    if (audioRef.current && !audioRef.current.paused) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
    }
  };

  return { audioRef, play, pause, playLoop, pauseLoop };
}
