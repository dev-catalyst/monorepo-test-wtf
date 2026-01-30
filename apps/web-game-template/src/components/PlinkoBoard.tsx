'use client';

import { useEffect, useRef } from 'react';

import { type PlinkoRound, usePlinkoStore } from '../store/usePlinkoStore';
import styles from './PlinkoBoard.module.css';

// Board constants
const ROWS = 12;
const PEG_RADIUS = 4;
const PEG_COLOR = '#6366f1';
const SLOT_HEIGHT = 32;
const SLOT_GAP = 3;
const SLOT_RADIUS = 4;

// Physics constants
const GRAVITY = 0.15;
const BALL_RADIUS = 6;
const DAMPING = 0.5;
const COLLISION_DIST = PEG_RADIUS + BALL_RADIUS + 1;
const BALL_COLOR = '#f8fafc';

const MULTIPLIERS = [110, 41, 10, 5, 3, 1.5, 1, 0.5, 1, 1.5, 3, 5, 10, 41, 110];

const SLOT_COLORS = [
  '#ef4444',
  '#f97316',
  '#f59e0b',
  '#eab308',
  '#a3e635',
  '#4ade80',
  '#34d399',
  '#6ee7b7',
  '#34d399',
  '#4ade80',
  '#a3e635',
  '#eab308',
  '#f59e0b',
  '#f97316',
  '#ef4444',
];

// --- Layout ---

interface Peg {
  x: number;
  y: number;
}

interface Slot {
  x: number;
  y: number;
  w: number;
  centerX: number;
}

export interface BoardLayout {
  w: number;
  h: number;
  pegs: Peg[];
  slots: Slot[];
  pegAreaTop: number;
  slotRowY: number;
  boardPadding: number;
  boardWidth: number;
}

function computeLayout(w: number, h: number): BoardLayout {
  const slotCount = MULTIPLIERS.length;
  const boardPadding = 16;
  const boardWidth = w - boardPadding * 2;
  const slotWidth = (boardWidth - (slotCount - 1) * SLOT_GAP) / slotCount;

  const pegAreaTop = 24;
  const pegAreaBottom = h - SLOT_HEIGHT - 16;
  const pegAreaHeight = pegAreaBottom - pegAreaTop;
  const rowSpacing = pegAreaHeight / (ROWS + 1);

  const pegs: Peg[] = [];
  for (let row = 0; row < ROWS; row++) {
    const pegCount = row + 3;
    const y = pegAreaTop + (row + 1) * rowSpacing;
    const totalPegWidth = (pegCount - 1) * (boardWidth / (slotCount - 1));
    const startX = w / 2 - totalPegWidth / 2;

    for (let col = 0; col < pegCount; col++) {
      const x =
        pegCount === 1
          ? w / 2
          : startX + col * (totalPegWidth / (pegCount - 1));
      pegs.push({ x, y });
    }
  }

  const slotRowY = h - SLOT_HEIGHT - 8;
  const slots: Slot[] = [];
  for (let i = 0; i < slotCount; i++) {
    const x = boardPadding + i * (slotWidth + SLOT_GAP);
    slots.push({ x, y: slotRowY, w: slotWidth, centerX: x + slotWidth / 2 });
  }

  return { w, h, pegs, slots, pegAreaTop, slotRowY, boardPadding, boardWidth };
}

// --- Physics ---

function stepBall(
  ball: { x: number; y: number; vx: number; vy: number },
  layout: BoardLayout,
): {
  x: number;
  y: number;
  vx: number;
  vy: number;
  landed: boolean;
  slotIndex: number;
} {
  let { x, y, vx, vy } = ball;

  vy += GRAVITY;
  x += vx;
  y += vy;

  for (const peg of layout.pegs) {
    const dx = x - peg.x;
    const dy = y - peg.y;
    const dist = Math.sqrt(dx * dx + dy * dy);

    if (dist < COLLISION_DIST && dist > 0) {
      const nx = dx / dist;
      const ny = dy / dist;

      const overlap = COLLISION_DIST - dist;
      x += nx * overlap;
      y += ny * overlap;

      const dot = vx * nx + vy * ny;
      vx -= 2 * dot * nx;
      vy -= 2 * dot * ny;

      vx *= DAMPING;
      vy *= DAMPING;
      vx += (Math.random() - 0.5) * 0.8;
    }
  }

  const leftWall = layout.boardPadding + BALL_RADIUS;
  const rightWall = layout.w - layout.boardPadding - BALL_RADIUS;
  if (x < leftWall) {
    x = leftWall;
    vx = Math.abs(vx) * DAMPING;
  }
  if (x > rightWall) {
    x = rightWall;
    vx = -Math.abs(vx) * DAMPING;
  }

  let landed = false;
  let slotIndex = 0;

  if (y >= layout.slotRowY) {
    landed = true;
    y = layout.slotRowY - BALL_RADIUS;
    vy = 0;
    vx = 0;

    let minDist = Infinity;
    for (let i = 0; i < layout.slots.length; i++) {
      const d = Math.abs(x - layout.slots[i].centerX);
      if (d < minDist) {
        minDist = d;
        slotIndex = i;
      }
    }
    x = layout.slots[slotIndex].centerX;
  }

  return { x, y, vx, vy, landed, slotIndex };
}

// --- Drawing ---

function drawFrame(
  ctx: CanvasRenderingContext2D,
  layout: BoardLayout,
  rounds: PlinkoRound[],
) {
  ctx.clearRect(0, 0, layout.w, layout.h);

  // Pegs
  for (const peg of layout.pegs) {
    ctx.beginPath();
    ctx.arc(peg.x, peg.y, PEG_RADIUS, 0, Math.PI * 2);
    ctx.fillStyle = PEG_COLOR;
    ctx.fill();
  }

  // Slots
  for (let i = 0; i < layout.slots.length; i++) {
    const slot = layout.slots[i];
    const hasResult = rounds.some(
      (r) =>
        (r.status === 'landed' || r.status === 'completed') &&
        r.slotIndex === i,
    );

    ctx.beginPath();
    ctx.roundRect(slot.x, slot.y, slot.w, SLOT_HEIGHT, SLOT_RADIUS);
    ctx.fillStyle = SLOT_COLORS[i];
    ctx.fill();

    if (hasResult) {
      ctx.strokeStyle = '#f8fafc';
      ctx.lineWidth = 2;
      ctx.stroke();
    }

    ctx.fillStyle = '#0f172a';
    const fontSize = Math.min(11, slot.w * 0.4);
    ctx.font = `bold ${fontSize}px Inter, system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`${MULTIPLIERS[i]}x`, slot.centerX, slot.y + SLOT_HEIGHT / 2);
  }

  // Balls
  for (const round of rounds) {
    if (round.status === 'completed' && round.winAmount !== null) continue;

    const { x, y } = round.ball;

    ctx.beginPath();
    ctx.arc(x, y, BALL_RADIUS + 3, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(248, 250, 252, 0.15)';
    ctx.fill();

    ctx.beginPath();
    ctx.arc(x, y, BALL_RADIUS, 0, Math.PI * 2);
    ctx.fillStyle = BALL_COLOR;
    ctx.fill();
  }

  // Win labels
  for (const round of rounds) {
    if (
      round.status === 'completed' &&
      round.winAmount !== null &&
      round.slotIndex !== null
    ) {
      const slot = layout.slots[round.slotIndex];
      ctx.fillStyle = '#10b981';
      ctx.font = 'bold 14px Inter, system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`+${round.winAmount}`, slot.centerX, slot.y - 20);
    }
  }
}

// --- Component ---

interface LocalBall {
  x: number;
  y: number;
  vx: number;
  vy: number;
}

export function PlinkoBoard() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const layoutRef = useRef<BoardLayout | null>(null);
  const animFrameRef = useRef<number>(0);

  // Local ball physics state — updated directly each frame, no React dependency
  const ballsRef = useRef<Map<string, LocalBall>>(new Map());

  // Resize
  useEffect(() => {
    const canvas = canvasRef.current;
    const wrapper = wrapperRef.current;
    if (!canvas || !wrapper) return;

    const resize = () => {
      const dpr = window.devicePixelRatio || 1;
      const rect = wrapper.getBoundingClientRect();
      canvas.width = rect.width * dpr;
      canvas.height = rect.height * dpr;
      const ctx = canvas.getContext('2d');
      if (ctx) ctx.scale(dpr, dpr);
      layoutRef.current = computeLayout(rect.width, rect.height);
    };

    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(wrapper);
    return () => observer.disconnect();
  }, []);

  // Animation loop — physics + draw only
  useEffect(() => {
    const tick = () => {
      const canvas = canvasRef.current;
      const layout = layoutRef.current;
      if (!canvas || !layout) {
        animFrameRef.current = requestAnimationFrame(tick);
        return;
      }

      const ctx = canvas.getContext('2d');
      if (!ctx) {
        animFrameRef.current = requestAnimationFrame(tick);
        return;
      }

      const dpr = window.devicePixelRatio || 1;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      // Read store directly — bypass React render cycle
      const store = usePlinkoStore.getState();
      const allRounds = Object.values(store.rounds);

      for (const round of allRounds) {
        if (round.status !== 'dropping') continue;

        // Initialise or retrieve local ball state
        let ball = ballsRef.current.get(round.roundId);
        if (!ball) {
          ball = {
            x: layout.w / 2,
            y: layout.pegAreaTop - BALL_RADIUS * 2,
            vx: 0,
            vy: 0,
          };
        }

        const result = stepBall(ball, layout);

        if (result.landed) {
          ballsRef.current.set(round.roundId, {
            x: layout.slots[result.slotIndex].centerX,
            y: result.y,
            vx: 0,
            vy: 0,
          });
          store.landRound(round.roundId, result.slotIndex);
        } else {
          ballsRef.current.set(round.roundId, {
            x: result.x,
            y: result.y,
            vx: result.vx,
            vy: result.vy,
          });
        }
      }

      // Clean up local balls for rounds that are gone or completed
      for (const id of ballsRef.current.keys()) {
        const round = store.rounds[id];
        if (!round || round.status === 'completed') {
          ballsRef.current.delete(id);
        }
      }

      // Draw using local ball positions for accurate rendering
      const drawRounds = allRounds.map((r) => {
        const localBall = ballsRef.current.get(r.roundId);
        return localBall ? { ...r, ball: localBall } : r;
      });
      drawFrame(ctx, layout, drawRounds);

      animFrameRef.current = requestAnimationFrame(tick);
    };

    animFrameRef.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(animFrameRef.current);
  }, []);

  return (
    <div ref={wrapperRef} className={styles.wrapper}>
      <canvas ref={canvasRef} className={styles.canvas} />
    </div>
  );
}
