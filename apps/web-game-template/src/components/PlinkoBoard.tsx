'use client';

import { useEffect, useRef } from 'react';

import { usePlinkoStore } from '@/store/usePlinkoStore';
import type Matter from 'matter-js';
import type { Application, Container, Graphics } from 'pixi.js';

import styles from './PlinkoBoard.module.css';

// ---------------------------------------------------------------------------
// Board constants
// ---------------------------------------------------------------------------

const ROWS = 12;
const PEG_RADIUS = 8;
const PEG_COLOR = 0x6366f1;
const SLOT_HEIGHT = 32;
const SLOT_GAP = 3;
const SLOT_RADIUS = 4;
const BALL_RADIUS = 8;
const BALL_COLOR = 0xf8fafc;

const MULTIPLIERS = [110, 41, 10, 5, 3, 1.5, 1, 0.5, 1, 1.5, 3, 5, 10, 41, 110];

const SLOT_COLORS = [
  0xef4444, 0xf97316, 0xf59e0b, 0xeab308, 0xa3e635, 0x4ade80, 0x34d399,
  0x6ee7b7, 0x34d399, 0x4ade80, 0xa3e635, 0xeab308, 0xf59e0b, 0xf97316,
  0xef4444,
];

// ---------------------------------------------------------------------------
// Matter.js physics constants
// ---------------------------------------------------------------------------

const PEG_RESTITUTION = 0.5;
const BALL_RESTITUTION = 0.5;
const BALL_FRICTION = 0.1;
const BALL_FRICTION_AIR = 0.01;

// ---------------------------------------------------------------------------
// Layout
// ---------------------------------------------------------------------------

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

// ---------------------------------------------------------------------------
// Peg row grouping & guided-path computation
// ---------------------------------------------------------------------------

function getPegsByRow(pegs: Peg[]): Peg[][] {
  const rows: Peg[][] = [];
  let idx = 0;
  for (let row = 0; row < ROWS; row++) {
    const count = row + 3;
    rows.push(pegs.slice(idx, idx + count));
    idx += count;
  }
  return rows;
}

/**
 * Given a target slot, compute the ball's starting X and the gap index
 * the ball should pass through at every peg row (the "tunnel path").
 *
 * Gap indexing for a row with N pegs (indices 0…N-1):
 *   gap 0       – left of peg 0
 *   gap k (1…N-1) – between peg k-1 and peg k
 *   gap N       – right of peg N-1
 */
function computeGuidePath(
  targetSlot: number,
  layout: BoardLayout,
): { startX: number; gapPath: number[] } {
  const pegsByRow = getPegsByRow(layout.pegs);
  const targetX = layout.slots[targetSlot].centerX;
  const S = layout.boardWidth / (MULTIPLIERS.length - 1);
  const w = layout.w;

  // The ball shifts ±S/2 per row. Offset start when the target is
  // further than ROWS × S/2 from the centre.
  let startX = w / 2;
  const maxOffset = ROWS * (S / 2);
  const neededOffset = targetX - startX;
  if (Math.abs(neededOffset) > maxOffset) {
    startX = targetX - Math.sign(neededOffset) * maxOffset;
  }

  const gapPath: number[] = [];
  let ballX = startX;

  for (let row = 0; row < ROWS; row++) {
    const rowPegs = pegsByRow[row];

    // Closest peg to the ball's current horizontal position
    let closestIdx = 0;
    let closestDist = Math.abs(rowPegs[0].x - ballX);
    for (let i = 1; i < rowPegs.length; i++) {
      const d = Math.abs(rowPegs[i].x - ballX);
      if (d < closestDist) {
        closestDist = d;
        closestIdx = i;
      }
    }

    const peg = rowPegs[closestIdx];

    // Edge case: ball is far from every peg (extreme edge gap)
    if (closestDist > S * 0.6) {
      const gapIdx = ballX < rowPegs[0].x ? 0 : rowPegs.length;
      gapPath.push(gapIdx);
      continue;
    }

    const leftX = peg.x - S / 2;
    const rightX = peg.x + S / 2;

    const remainingRows = ROWS - row - 1;
    const maxRemaining = remainingRows * (S / 2);

    const canLeft = Math.abs(targetX - leftX) <= maxRemaining + 1;
    const canRight = Math.abs(targetX - rightX) <= maxRemaining + 1;

    let goRight: boolean;
    if (canLeft && canRight) {
      // Both reachable – bias toward target for a natural-looking path
      const bias = targetX > peg.x ? 0.65 : 0.35;
      goRight = Math.random() < bias;
    } else if (canRight) {
      goRight = true;
    } else if (canLeft) {
      goRight = false;
    } else {
      // Last row (or fp edge-case): neither side is "reachable" within
      // tolerance – just pick whichever is closer to the target.
      goRight = Math.abs(rightX - targetX) < Math.abs(leftX - targetX);
    }

    // left of peg = gap at closestIdx, right of peg = gap at closestIdx+1
    gapPath.push(goRight ? closestIdx + 1 : closestIdx);
    ballX = goRight ? rightX : leftX;
  }

  return { startX, gapPath };
}

/**
 * Build tunnel walls that trace peg-to-peg lines across rows.
 *
 * Each wall segment is an angled rectangle connecting a boundary-peg in
 * row r to the corresponding boundary-peg in row r+1. Together the left
 * and right segments form a corridor the ball is funnelled through.
 *
 * An initial funnel above the first peg row guides the ball from its
 * drop position into the correct gap, and a final segment extends from
 * the last peg row down to the slot area.
 */
function createGuideWallBodies(
  gapPath: number[],
  startX: number,
  targetSlot: number,
  layout: BoardLayout,
  M: typeof Matter,
  engine: Matter.Engine,
  collisionCategory: number,
  PIXI?: typeof import('pixi.js'),
): { bodies: Matter.Body[]; gfx: Container | null } {
  const pegsByRow = getPegsByRow(layout.pegs);
  const wallThickness = BALL_RADIUS;
  const bodies: Matter.Body[] = [];
  const container = PIXI ? new PIXI.Container() : null;

  /** Create one angled wall segment between two points. */
  function addWall(x1: number, y1: number, x2: number, y2: number) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const len = Math.sqrt(dx * dx + dy * dy);
    if (len < 1) return;

    const cx = (x1 + x2) / 2;
    const cy = (y1 + y2) / 2;
    const angle = Math.atan2(dy, dx) - Math.PI / 2;

    const body = M.Bodies.rectangle(cx, cy, wallThickness, len, {
      isStatic: true,
      label: 'guide',
      angle,
      restitution: 0.3,
      friction: 0,
      collisionFilter: {
        category: collisionCategory,
        mask: collisionCategory,
      },
    });
    bodies.push(body);

    if (PIXI && container) {
      const g = new PIXI.Graphics();
      g.rect(-wallThickness / 2, -len / 2, wallThickness, len).fill({
        color: 0xffffff,
        alpha: 0.1,
      });
      g.position.set(cx, cy);
      g.rotation = angle;
      container.addChild(g);
    }
  }

  // ------------------------------------------------------------------
  // 1. Initial funnel: drop position → first peg row
  // ------------------------------------------------------------------
  {
    const row0Pegs = pegsByRow[0];
    const gap0 = gapPath[0];
    const dropY = layout.pegAreaTop - BALL_RADIUS * 2;

    const funnelSpread = BALL_RADIUS * 3;

    // Left side
    if (gap0 > 0) {
      addWall(
        startX - funnelSpread,
        dropY,
        row0Pegs[gap0 - 1].x,
        row0Pegs[gap0 - 1].y,
      );
    }
    // Right side
    if (gap0 < row0Pegs.length) {
      addWall(startX + funnelSpread, dropY, row0Pegs[gap0].x, row0Pegs[gap0].y);
    }
  }

  // ------------------------------------------------------------------
  // 2. Row-to-row segments: connect boundary pegs across consecutive rows
  // ------------------------------------------------------------------
  for (let row = 0; row < ROWS - 1; row++) {
    const curPegs = pegsByRow[row];
    const nextPegs = pegsByRow[row + 1];
    const gapCur = gapPath[row];
    const gapNext = gapPath[row + 1];

    // Left wall: left-boundary peg in row r → left-boundary peg in row r+1
    // Walls overlap with the peg centres so there are no gaps at junctions.
    if (gapCur > 0 && gapNext > 0) {
      const p1 = curPegs[gapCur - 1];
      const p2 = nextPegs[gapNext - 1];
      addWall(p1.x, p1.y, p2.x, p2.y);
    }

    // Right wall: right-boundary peg in row r → right-boundary peg in row r+1
    if (gapCur < curPegs.length && gapNext < nextPegs.length) {
      const p1 = curPegs[gapCur];
      const p2 = nextPegs[gapNext];
      addWall(p1.x, p1.y, p2.x, p2.y);
    }
  }

  // ------------------------------------------------------------------
  // 3. Final segment: last peg row → target slot (funnel to slot edges)
  // ------------------------------------------------------------------
  {
    const lastPegs = pegsByRow[ROWS - 1];
    const gapLast = gapPath[ROWS - 1];
    const slot = layout.slots[targetSlot];
    const slotLeft = slot.x;
    const slotRight = slot.x + slot.w;

    // Left wall: from last-row boundary peg → target slot left edge
    if (gapLast > 0) {
      const p = lastPegs[gapLast - 1];
      addWall(p.x, p.y, slotLeft, layout.slotRowY);
    }
    // Right wall: from last-row boundary peg → target slot right edge
    if (gapLast < lastPegs.length) {
      const p = lastPegs[gapLast];
      addWall(p.x, p.y, slotRight, layout.slotRowY);
    }
  }

  if (bodies.length > 0) {
    M.Composite.add(engine.world, bodies);
  }
  return { bodies, gfx: container };
}

// ---------------------------------------------------------------------------
// Active ball tracking
// ---------------------------------------------------------------------------

interface ActiveBall {
  roundId: string;
  body: Matter.Body;
  gfx: Container;
  landed: boolean;
  guideBodies: Matter.Body[];
  guideGfx: Container | null;
  collisionCategory: number;
}

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export function PlinkoBoard() {
  const containerRef = useRef<HTMLDivElement>(null);

  // Refs that persist across the component lifecycle
  const pixiAppRef = useRef<Application | null>(null);
  const matterEngineRef = useRef<Matter.Engine | null>(null);
  const layoutRef = useRef<BoardLayout | null>(null);
  const activeBallsRef = useRef<Map<string, ActiveBall>>(new Map());

  // Pixi containers
  const pegContainerRef = useRef<Container | null>(null);
  const slotContainerRef = useRef<Container | null>(null);
  const ballContainerRef = useRef<Container | null>(null);
  const winLabelContainerRef = useRef<Container | null>(null);

  // Slot border highlights and sensor references
  const slotBordersRef = useRef<Graphics[]>([]);
  const slotSensorsRef = useRef<Matter.Body[]>([]);

  // Peg bounce animation tracking: per-ball map of pegIndex → progress
  const pegGfxRef = useRef<Container[]>([]);
  const pegBounceRef = useRef<Map<string, Map<number, number>>>(new Map());

  // Collision category allocator — one bit per concurrent ball
  const collisionBitsRef = useRef<Set<number>>(new Set());

  // Win label cache: roundId → Text object
  const winLabelsRef = useRef<Map<string, import('pixi.js').Text>>(new Map());

  useEffect(() => {
    let destroyed = false;
    let resizeObserver: ResizeObserver | null = null;

    // Stash dynamic imports at init scope so cleanup can reference them
    let MatterMod: typeof Matter | null = null;

    async function init() {
      const [PIXI, MatterImport] = await Promise.all([
        import('pixi.js'),
        import('matter-js'),
      ]);

      if (destroyed || !containerRef.current) return;

      MatterMod = MatterImport.default ?? MatterImport;
      const M = MatterMod as typeof Matter;

      const wrapper = containerRef.current;
      const rect = wrapper.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;

      // ---- Pixi Application ------------------------------------------------
      const app = new PIXI.Application();
      await app.init({
        width: rect.width,
        height: rect.height,
        backgroundAlpha: 0,
        antialias: true,
        resolution: window.devicePixelRatio || 1,
        autoDensity: true,
      });

      if (destroyed) {
        app.destroy(true);
        return;
      }

      wrapper.appendChild(app.canvas as HTMLCanvasElement);
      pixiAppRef.current = app;

      // ---- Matter.js Engine -------------------------------------------------
      const engine = M.Engine.create({ gravity: { x: 0, y: 1, scale: 0.001 } });
      matterEngineRef.current = engine;

      // ---- Build the scene --------------------------------------------------
      const layout = computeLayout(rect.width, rect.height);
      layoutRef.current = layout;

      buildScene(layout, app, engine, PIXI as typeof import('pixi.js'), M);

      // ---- Collision detection for landing ----------------------------------
      M.Events.on(engine, 'collisionStart', (event) => {
        for (const pair of event.pairs) {
          handleCollision(pair, M);
          handlePegBounce(pair);
        }
      });

      // ---- Game loop via Pixi ticker ----------------------------------------
      app.ticker.add((ticker) => {
        const currentLayout = layoutRef.current;
        if (!currentLayout) return;
        M.Engine.update(engine, ticker.deltaMS);
        syncBalls(currentLayout, PIXI as typeof import('pixi.js'), M);
        updatePegBounces(ticker.deltaMS);
        updateWinLabels(currentLayout, PIXI as typeof import('pixi.js'));
        updateSlotHighlights();
      });

      // ---- Resize observer --------------------------------------------------
      resizeObserver = new ResizeObserver((entries) => {
        for (const entry of entries) {
          const { width, height } = entry.contentRect;
          if (width > 0 && height > 0) {
            handleResize(
              width,
              height,
              app,
              engine,
              PIXI as typeof import('pixi.js'),
              M,
            );
          }
        }
      });
      resizeObserver.observe(wrapper);
    }

    init();

    return () => {
      destroyed = true;
      resizeObserver?.disconnect();

      if (matterEngineRef.current && MatterMod) {
        MatterMod.Engine.clear(matterEngineRef.current);
      }
      if (pixiAppRef.current) {
        pixiAppRef.current.destroy(true, { children: true });
      }

      activeBallsRef.current.clear();
      pixiAppRef.current = null;
      matterEngineRef.current = null;
      layoutRef.current = null;
    };
  }, []);

  // -----------------------------------------------------------------------
  // Scene builder
  // -----------------------------------------------------------------------

  function buildScene(
    layout: BoardLayout,
    app: Application,
    engine: Matter.Engine,
    PIXI: typeof import('pixi.js'),
    M: typeof Matter,
  ) {
    // Clear existing – destroy children to free GPU resources/textures
    for (const child of app.stage.children) {
      child.destroy({ children: true });
    }
    app.stage.removeChildren();
    M.Composite.clear(engine.world, false);

    // --- Matter static bodies ---
    const pegBodies = layout.pegs.map((p, i) =>
      M.Bodies.circle(p.x, p.y, PEG_RADIUS, {
        isStatic: true,
        restitution: PEG_RESTITUTION,
        friction: 0,
        label: `peg-${i}`,
      }),
    );

    const wallThickness = 20;
    const walls = [
      // Left wall
      M.Bodies.rectangle(
        layout.boardPadding - wallThickness / 2,
        layout.h / 2,
        wallThickness,
        layout.h,
        { isStatic: true, label: 'wall' },
      ),
      // Right wall
      M.Bodies.rectangle(
        layout.w - layout.boardPadding + wallThickness / 2,
        layout.h / 2,
        wallThickness,
        layout.h,
        { isStatic: true, label: 'wall' },
      ),
      // Floor
      M.Bodies.rectangle(
        layout.w / 2,
        layout.slotRowY + SLOT_HEIGHT + 20,
        layout.w,
        20,
        { isStatic: true, label: 'floor' },
      ),
    ];

    // Slot sensors (trigger landing detection)
    const slotSensors = layout.slots.map((slot, i) =>
      M.Bodies.rectangle(
        slot.centerX,
        layout.slotRowY + SLOT_HEIGHT / 2,
        slot.w,
        SLOT_HEIGHT,
        { isStatic: true, isSensor: true, label: `slot-${i}` },
      ),
    );
    slotSensorsRef.current = slotSensors;

    // Slot dividers (thin static bodies between slots)
    const dividers: Matter.Body[] = [];
    for (let i = 0; i < layout.slots.length - 1; i++) {
      const s = layout.slots[i];
      const sn = layout.slots[i + 1];
      const dx = (s.x + s.w + sn.x) / 2;
      dividers.push(
        M.Bodies.rectangle(
          dx,
          layout.slotRowY + SLOT_HEIGHT / 2,
          SLOT_GAP,
          SLOT_HEIGHT * 0.8,
          {
            isStatic: true,
            label: 'divider',
            restitution: 0.3,
          },
        ),
      );
    }

    M.Composite.add(engine.world, [
      ...pegBodies,
      ...walls,
      ...slotSensors,
      ...dividers,
    ]);

    // --- Pixi graphics ---

    // Pegs
    const pegContainer = new PIXI.Container();
    const pegGfxList: Container[] = [];
    for (const peg of layout.pegs) {
      const g = new PIXI.Graphics();
      g.circle(0, 0, PEG_RADIUS).fill(PEG_COLOR);
      g.position.set(peg.x, peg.y);
      pegContainer.addChild(g);
      pegGfxList.push(g);
    }
    app.stage.addChild(pegContainer);
    pegContainerRef.current = pegContainer;
    pegGfxRef.current = pegGfxList;
    pegBounceRef.current.clear();

    // Slots
    const slotContainer = new PIXI.Container();
    const borders: Graphics[] = [];
    for (let i = 0; i < layout.slots.length; i++) {
      const slot = layout.slots[i];

      // Background
      const bg = new PIXI.Graphics();
      bg.roundRect(0, 0, slot.w, SLOT_HEIGHT, SLOT_RADIUS).fill(SLOT_COLORS[i]);
      bg.position.set(slot.x, slot.y);
      slotContainer.addChild(bg);

      // Highlight border (hidden by default)
      const border = new PIXI.Graphics();
      border.roundRect(0, 0, slot.w, SLOT_HEIGHT, SLOT_RADIUS).stroke({
        width: 2,
        color: 0xf8fafc,
      });
      border.position.set(slot.x, slot.y);
      border.visible = false;
      slotContainer.addChild(border);
      borders.push(border);

      // Multiplier text
      const fontSize = Math.min(11, slot.w * 0.4);
      const text = new PIXI.Text({
        text: `${MULTIPLIERS[i]}x`,
        style: {
          fontFamily: 'Inter, system-ui, sans-serif',
          fontSize,
          fontWeight: 'bold',
          fill: 0x0f172a,
        },
      });
      text.anchor.set(0.5, 0.5);
      text.position.set(slot.centerX, slot.y + SLOT_HEIGHT / 2);
      slotContainer.addChild(text);
    }
    app.stage.addChild(slotContainer);
    slotContainerRef.current = slotContainer;
    slotBordersRef.current = borders;

    // Ball container
    const ballContainer = new PIXI.Container();
    app.stage.addChild(ballContainer);
    ballContainerRef.current = ballContainer;

    // Win-label container
    const winLabelContainer = new PIXI.Container();
    app.stage.addChild(winLabelContainer);
    winLabelContainerRef.current = winLabelContainer;
  }

  // -----------------------------------------------------------------------
  // Collision handler — detect ball landing in a slot
  // -----------------------------------------------------------------------

  function handleCollision(pair: Matter.Pair, M: typeof Matter) {
    const { bodyA, bodyB } = pair;

    let ballBody: Matter.Body | null = null;
    let sensorLabel: string | null = null;

    if (bodyA.label?.startsWith('ball-') && bodyB.label?.startsWith('slot-')) {
      ballBody = bodyA;
      sensorLabel = bodyB.label;
    } else if (
      bodyB.label?.startsWith('ball-') &&
      bodyA.label?.startsWith('slot-')
    ) {
      ballBody = bodyB;
      sensorLabel = bodyA.label;
    }

    if (!ballBody || !sensorLabel) return;

    const roundId = ballBody.label.replace('ball-', '');
    const detectedSlot = parseInt(sensorLabel.replace('slot-', ''), 10);
    const activeBall = activeBallsRef.current.get(roundId);
    if (!activeBall || activeBall.landed) return;

    const layout = layoutRef.current;
    if (!layout) return;

    // Use the predetermined target slot when available
    const store = usePlinkoStore.getState();
    const round = store.rounds[roundId];
    const slotIndex = round?.targetSlot ?? detectedSlot;

    // Mark as landed locally to avoid double-processing
    activeBall.landed = true;

    // Stop the ball and snap to target slot center
    M.Body.setStatic(ballBody, true);
    M.Body.setPosition(ballBody, {
      x: layout.slots[slotIndex].centerX,
      y: layout.slotRowY - BALL_RADIUS,
    });

    // Sync Pixi graphics
    activeBall.gfx.position.set(
      layout.slots[slotIndex].centerX,
      layout.slotRowY - BALL_RADIUS,
    );

    // Remove guide walls – they are no longer needed
    const engineRef = matterEngineRef.current;
    if (engineRef) {
      for (const gb of activeBall.guideBodies) {
        M.Composite.remove(engineRef.world, gb);
      }
      activeBall.guideBodies = [];
    }
    if (activeBall.guideGfx) {
      activeBall.guideGfx.destroy({ children: true });
      activeBall.guideGfx = null;
    }

    // Notify the store
    store.landRound(roundId, slotIndex);
  }

  // -----------------------------------------------------------------------
  // Peg bounce animation
  // -----------------------------------------------------------------------

  function handlePegBounce(pair: Matter.Pair) {
    const { bodyA, bodyB } = pair;

    // Identify the ball in the collision pair
    let ballBody: Matter.Body | null = null;
    let otherBody: Matter.Body | null = null;

    if (bodyA.label?.startsWith('ball-')) {
      ballBody = bodyA;
      otherBody = bodyB;
    } else if (bodyB.label?.startsWith('ball-')) {
      ballBody = bodyB;
      otherBody = bodyA;
    }

    if (!ballBody || !otherBody) return;

    // Skip sensor collisions (slot landing)
    if (otherBody.isSensor) return;

    // Find the closest peg to the ball's position
    const layout = layoutRef.current;
    if (!layout) return;

    const bx = ballBody.position.x;
    const by = ballBody.position.y;

    let closestIdx = -1;
    let closestDist = Infinity;
    for (let i = 0; i < layout.pegs.length; i++) {
      const p = layout.pegs[i];
      const dx = p.x - bx;
      const dy = p.y - by;
      const dist = dx * dx + dy * dy;
      if (dist < closestDist) {
        closestDist = dist;
        closestIdx = i;
      }
    }

    if (closestIdx >= 0) {
      const roundId = ballBody.label.replace('ball-', '');
      const allBounces = pegBounceRef.current;
      let ballBounces = allBounces.get(roundId);
      if (!ballBounces) {
        ballBounces = new Map();
        allBounces.set(roundId, ballBounces);
      }
      ballBounces.set(closestIdx, 0);
    }
  }

  function updatePegBounces(deltaMS: number) {
    const allBounces = pegBounceRef.current;
    const pegGfx = pegGfxRef.current;
    if (allBounces.size === 0) return;

    const duration = 200; // ms

    // Collect maximum scale per peg across all balls
    const pegMaxScale = new Map<number, number>();

    for (const [roundId, bounces] of allBounces) {
      for (const [pegIndex, progress] of bounces) {
        const next = progress + deltaMS / duration;
        if (next >= 1) {
          bounces.delete(pegIndex);
        } else {
          bounces.set(pegIndex, next);
          const scale = 1 + 0.5 * Math.sin(next * Math.PI);
          const prev = pegMaxScale.get(pegIndex) ?? 1;
          pegMaxScale.set(pegIndex, Math.max(prev, scale));
        }
      }
      if (bounces.size === 0) {
        allBounces.delete(roundId);
      }
    }

    // Apply the combined scale only to pegs that are (or were) bouncing
    for (const [i, s] of pegMaxScale) {
      if (pegGfx[i]) pegGfx[i].scale.set(s, s);
    }
    // Reset pegs that just finished all their bounces
    for (let i = 0; i < pegGfx.length; i++) {
      if (!pegMaxScale.has(i) && pegGfx[i].scale.x !== 1) {
        pegGfx[i].scale.set(1, 1);
      }
    }
  }

  // -----------------------------------------------------------------------
  // Sync Pixi ball graphics to Matter body positions
  // -----------------------------------------------------------------------

  function syncBalls(
    layout: BoardLayout,
    PIXI: typeof import('pixi.js'),
    M: typeof Matter,
  ) {
    const store = usePlinkoStore.getState();
    const allRounds = Object.values(store.rounds);
    const activeBalls = activeBallsRef.current;
    const engine = matterEngineRef.current;
    const ballContainer = ballContainerRef.current;
    if (!engine || !ballContainer) return;

    // Create new balls for rounds that just entered 'dropping'
    for (const round of allRounds) {
      if (round.status !== 'dropping') continue;
      if (activeBalls.has(round.roundId)) continue;

      // Allocate a unique collision category for this ball
      const usedBits = collisionBitsRef.current;
      let collisionCategory = 0x0002;
      for (let bit = 1; bit <= 30; bit++) {
        const cat = 1 << bit;
        if (!usedBits.has(cat)) {
          collisionCategory = cat;
          break;
        }
      }
      usedBits.add(collisionCategory);

      // Compute guided path when a target slot is known
      let dropX = layout.w / 2;
      let guideBodies: Matter.Body[] = [];
      let guideGfx: Container | null = null;

      if (round.targetSlot != null) {
        const path = computeGuidePath(round.targetSlot, layout);
        dropX = path.startX;
        const guide = createGuideWallBodies(
          path.gapPath,
          path.startX,
          round.targetSlot,
          layout,
          M,
          engine,
          collisionCategory,
          PIXI,
        );
        guideBodies = guide.bodies;
        guideGfx = guide.gfx;
        if (guideGfx) ballContainer.addChild(guideGfx);
      }

      const body = M.Bodies.circle(
        dropX,
        layout.pegAreaTop - BALL_RADIUS * 2,
        BALL_RADIUS,
        {
          restitution: BALL_RESTITUTION,
          friction: BALL_FRICTION,
          frictionAir: BALL_FRICTION_AIR,
          label: `ball-${round.roundId}`,
          collisionFilter: {
            category: collisionCategory,
            mask: 0x0001 | collisionCategory,
          },
        },
      );

      // Small velocity with bias toward target for natural look
      const targetX =
        round.targetSlot != null
          ? layout.slots[round.targetSlot].centerX
          : layout.w / 2;
      const bias = targetX > dropX ? 0.4 : targetX < dropX ? -0.4 : 0;
      M.Body.setVelocity(body, {
        x: bias + (Math.random() - 0.5) * 0.5,
        y: 0,
      });

      M.Composite.add(engine.world, body);

      // Pixi graphics: glow + solid circle
      const gfx = new PIXI.Container();

      const glow = new PIXI.Graphics();
      glow.circle(0, 0, BALL_RADIUS + 3).fill({ color: 0xf8fafc, alpha: 0.15 });
      gfx.addChild(glow);

      const solid = new PIXI.Graphics();
      solid.circle(0, 0, BALL_RADIUS).fill(BALL_COLOR);
      gfx.addChild(solid);

      gfx.position.set(body.position.x, body.position.y);
      ballContainer.addChild(gfx);

      activeBalls.set(round.roundId, {
        roundId: round.roundId,
        body,
        gfx,
        landed: false,
        guideBodies,
        guideGfx,
        collisionCategory,
      });
    }

    // Update positions for active balls
    for (const [, ball] of activeBalls) {
      if (!ball.landed) {
        ball.gfx.position.set(ball.body.position.x, ball.body.position.y);
      }
    }

    // Clean up completed/removed rounds
    for (const [roundId, ball] of activeBalls) {
      const round = store.rounds[roundId];
      if (!round || round.status === 'completed') {
        M.Composite.remove(engine.world, ball.body);
        for (const gb of ball.guideBodies) {
          M.Composite.remove(engine.world, gb);
        }
        if (ball.guideGfx) {
          ball.guideGfx.destroy({ children: true });
        }
        ballContainer.removeChild(ball.gfx);
        ball.gfx.destroy();
        collisionBitsRef.current.delete(ball.collisionCategory);
        pegBounceRef.current.delete(roundId);
        activeBalls.delete(roundId);
      }
    }
  }

  // -----------------------------------------------------------------------
  // Win labels
  // -----------------------------------------------------------------------

  function updateWinLabels(
    layout: BoardLayout,
    PIXI: typeof import('pixi.js'),
  ) {
    const container = winLabelContainerRef.current;
    if (!container) return;

    const store = usePlinkoStore.getState();
    const allRounds = Object.values(store.rounds);
    const cache = winLabelsRef.current;

    // Collect which rounds should have labels
    const activeRoundIds = new Set<string>();
    for (const round of allRounds) {
      if (
        round.status === 'completed' &&
        round.winAmount !== null &&
        round.slotIndex !== null
      ) {
        activeRoundIds.add(round.roundId);

        // Create label if not cached
        if (!cache.has(round.roundId)) {
          const slot = layout.slots[round.slotIndex];
          const text = new PIXI.Text({
            text: `+${round.winAmount}`,
            style: {
              fontFamily: 'Inter, system-ui, sans-serif',
              fontSize: 14,
              fontWeight: 'bold',
              fill: 0x10b981,
            },
          });
          text.anchor.set(0.5, 0.5);
          text.position.set(slot.centerX, slot.y - 20);
          container.addChild(text);
          cache.set(round.roundId, text);
        }
      }
    }

    // Remove and destroy labels for rounds no longer active
    for (const [roundId, text] of cache) {
      if (!activeRoundIds.has(roundId)) {
        container.removeChild(text);
        text.destroy();
        cache.delete(roundId);
      }
    }
  }

  // -----------------------------------------------------------------------
  // Slot highlight borders
  // -----------------------------------------------------------------------

  function updateSlotHighlights() {
    const borders = slotBordersRef.current;
    if (borders.length === 0) return;

    const store = usePlinkoStore.getState();
    const allRounds = Object.values(store.rounds);

    // Determine which slots have a landed/completed ball
    const activeSlots = new Set<number>();
    for (const round of allRounds) {
      if (
        (round.status === 'landed' || round.status === 'completed') &&
        round.slotIndex !== null
      ) {
        activeSlots.add(round.slotIndex);
      }
    }

    for (let i = 0; i < borders.length; i++) {
      borders[i].visible = activeSlots.has(i);
    }
  }

  // -----------------------------------------------------------------------
  // Resize
  // -----------------------------------------------------------------------

  function handleResize(
    width: number,
    height: number,
    app: Application,
    engine: Matter.Engine,
    PIXI: typeof import('pixi.js'),
    M: typeof Matter,
  ) {
    app.renderer.resize(width, height);

    const newLayout = computeLayout(width, height);
    layoutRef.current = newLayout;

    // Clear all active balls – they will restart from the beginning
    const activeBalls = activeBallsRef.current;
    for (const [roundId, ball] of activeBalls) {
      M.Composite.remove(engine.world, ball.body);
      for (const gb of ball.guideBodies) {
        M.Composite.remove(engine.world, gb);
      }
      collisionBitsRef.current.delete(ball.collisionCategory);
      pegBounceRef.current.delete(roundId);
      // Graphics will be destroyed by buildScene
    }
    activeBalls.clear();

    // Clear win labels cache – they will be recreated with new positions
    winLabelsRef.current.clear();

    buildScene(newLayout, app, engine, PIXI, M);
  }

  // -----------------------------------------------------------------------
  // Render
  // -----------------------------------------------------------------------

  return <div ref={containerRef} className={styles.wrapper} />;
}
