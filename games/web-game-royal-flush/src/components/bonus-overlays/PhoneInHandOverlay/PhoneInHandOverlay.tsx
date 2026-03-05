import { useEffect, useRef } from 'react';

import { ASSETS } from '@/lib/constants';

import styles from './PhoneInHandOverlay.module.css';

interface PhoneInHandAnimationProps {
  onSequenceComplete: () => void;
}

const FRAMES = [
  ASSETS.PHONE_IN_HAND_1,
  ASSETS.PHONE_IN_HAND_2,
  ASSETS.PHONE_IN_HAND_3,
];

const T_ENTER = 700;
const T_CROSSFADE = 300;
const T_CROSSFADE_FAST = 100;
const T_HOLD = 900;
const T_EXIT = 700;

const AT_START = 16;
const AT_SWAP_1_2 = AT_START + 634;
const AT_EXIT_START = AT_START + T_ENTER + T_HOLD; // 1616ms
// const AT_COMPLETE = AT_EXIT_START + T_EXIT; // 2316ms
const AT_TRIGGER_FLUSH = AT_EXIT_START + 100;

export default function PhoneInHandAnimation({
  onSequenceComplete,
}: PhoneInHandAnimationProps) {
  const wrapperRef = useRef<HTMLDivElement>(null);
  const imgRefs = useRef<(HTMLImageElement | null)[]>([]);

  useEffect(() => {
    const wrapper = wrapperRef.current;
    if (!wrapper) return;
    const timers: ReturnType<typeof setTimeout>[] = [];

    const slide = (y: string, duration: number, easing: string) => {
      wrapper.style.transition = `transform ${duration}ms ${easing}`;
      wrapper.style.transform = `translateY(${y})`;
    };

    const fade = (el: HTMLElement | null, to: number, duration: number) => {
      if (!el) return;
      el.style.transition = `opacity ${duration}ms ease-in-out`;
      el.style.opacity = String(to);
    };

    // Initial state
    wrapper.style.transition = 'none';
    wrapper.style.transform = 'translateY(110%)';
    fade(imgRefs.current[0], 1, 0);
    fade(imgRefs.current[1], 0, 0);
    fade(imgRefs.current[2], 0, 0);

    // Slide UP
    timers.push(
      setTimeout(() => {
        slide('15%', T_ENTER, 'cubic-bezier(0.22, 1, 0.36, 1)');
      }, AT_START),
    );

    // Mid-swing Swap
    timers.push(
      setTimeout(() => {
        fade(imgRefs.current[0], 0, T_CROSSFADE_FAST);
        fade(imgRefs.current[1], 1, T_CROSSFADE_FAST);
      }, AT_SWAP_1_2),
    );

    // Slide DOWN
    timers.push(
      setTimeout(() => {
        slide('110%', T_EXIT, 'cubic-bezier(0.64, 0, 0.78, 0)');
        fade(imgRefs.current[1], 0, T_CROSSFADE);
        fade(imgRefs.current[2], 1, T_CROSSFADE);
      }, AT_EXIT_START),
    );

    // Trigger Pixi phone spawn
    timers.push(
      setTimeout(() => {
        onSequenceComplete();
      }, AT_TRIGGER_FLUSH),
    );

    return () => timers.forEach(clearTimeout);
  }, [onSequenceComplete]);

  return (
    <div className={styles.wrapperContainer}>
      <div ref={wrapperRef} className={styles.wrapper}>
        {FRAMES.map((src, i) => (
          <img
            key={src}
            ref={(el) => {
              imgRefs.current[i] = el;
            }}
            src={src}
            alt={`Phone in hand ${i + 1}`}
            className={styles.phoneImage}
            draggable={false}
          />
        ))}
      </div>
    </div>
  );
}
