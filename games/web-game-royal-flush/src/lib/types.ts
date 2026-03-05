import { ANIMATION, FLOATER, RISK_LEVELS } from './constants';

export type RiskLevel = (typeof RISK_LEVELS)[number];

export type GameMode = 'manual' | 'auto';

export interface GameState {
  balance: number;
  isAuto: boolean;
  autoCount: number;
  currentRisk: RiskLevel;
  activeItems: Floater[];
  particles: Particle[];
  vortexAngle: number;
  lastWinMultiplier: number;
  displayMultiplier: number;
  lastMultiplierUpdate: number;
  maxRadius: number;
  videoPlaying: boolean;
  videoAlpha: number;
  logoAlpha: number;
}

export interface FloaterData {
  angle: number;
  radius: number;
  useImage: boolean;
  sprite: HTMLImageElement | null;
  emoji: string;
  speed: number;
  inwardSpeed: number;
  wobblePhase: number;
  wobbleSpeed: number;
  wobbleAmplitude: number;
  rotation: number;
  rotationSpeed: number;
  outcome: number;
  betAmount: number;
  finished: boolean;
}

export interface ParticleData {
  x: number;
  y: number;
  color: string;
  vx: number;
  vy: number;
  life: number;
  decay: number;
}

export interface GameAssets {
  bgImage: HTMLImageElement;
  waterImage: HTMLImageElement;
  logoImage: HTMLImageElement;
  itemImages: HTMLImageElement[];
  introVideo: HTMLVideoElement | null;
}

export interface NotificationPill {
  multiplier: number;
  winAmount: number;
  borderColor?: string;
}

export class Floater implements FloaterData {
  angle: number;
  radius: number;
  useImage: boolean;
  sprite: HTMLImageElement | null;
  emoji: string;
  speed: number;
  inwardSpeed: number;
  wobblePhase: number;
  wobbleSpeed: number;
  wobbleAmplitude: number;
  rotation: number;
  rotationSpeed: number;
  outcome: number;
  betAmount: number;
  finished: boolean;
  size: number;
  isMobile: boolean;

  constructor(
    multiplierOutcome: number,
    betAmount: number,
    maxRadius: number,
    itemImages: HTMLImageElement[],
    emojis: string[],
    isMobileOrTablet?: boolean,
    isMobile?: boolean,
  ) {
    this.size = isMobile ? FLOATER.SIZE_MOBILE : FLOATER.SIZE;
    this.isMobile = isMobile || false;
    this.angle = Math.random() * Math.PI * 2;
    // Add random starting radius variation for different entry points
    const radiusVariation = 0.95 + Math.random() * 0.1; // 0.95 to 1.05
    this.radius =
      maxRadius *
      (isMobile
        ? FLOATER.INITIAL_RADIUS_MULTIPLIER_MOBILE
        : FLOATER.INITIAL_RADIUS_MULTIPLIER) *
      radiusVariation;
    this.useImage = false;
    this.sprite = null;
    this.emoji = emojis[Math.floor(Math.random() * emojis.length)];

    if (itemImages.length > 0) {
      const randImg = itemImages[Math.floor(Math.random() * itemImages.length)];
      if (randImg.complete && randImg.naturalWidth !== 0) {
        this.sprite = randImg;
        this.useImage = true;
      }
    }

    // Significantly randomize movement parameters for diverse spiral paths
    const speedVariation = (Math.random() - 0.5) * 2 * FLOATER.SPEED_VARIATION;
    const inwardVariation = Math.random() * FLOATER.INWARD_SPEED_VARIATION;

    // Create more extreme path variations
    this.speed = FLOATER.BASE_SPEED + speedVariation;
    this.inwardSpeed = FLOATER.BASE_INWARD_SPEED + inwardVariation;
    this.wobblePhase = Math.random() * Math.PI * 2;
    this.wobbleSpeed =
      FLOATER.WOBBLE_INCREMENT +
      (Math.random() - 0.5) * 2 * FLOATER.WOBBLE_SPEED_VARIATION;
    this.wobbleAmplitude =
      FLOATER.WOBBLE_AMPLITUDE +
      (Math.random() - 0.5) * 2 * FLOATER.WOBBLE_AMPLITUDE_VARIATION;

    // Random rotation speed (can spin clockwise or counter-clockwise)
    this.rotation = Math.random() * Math.PI * 2;
    this.rotationSpeed =
      FLOATER.ROTATION_SPEED_MIN +
      Math.random() * (FLOATER.ROTATION_SPEED_MAX - FLOATER.ROTATION_SPEED_MIN);

    this.outcome = multiplierOutcome;
    this.betAmount = betAmount;
    this.finished = false;
  }

  update(): void {
    this.angle += this.speed;
    this.radius -= this.inwardSpeed;
    // Maintain constant speed - no slowdown
    this.wobblePhase += this.wobbleSpeed;
    this.rotation += this.rotationSpeed;

    if (this.radius < FLOATER.FINISH_RADIUS) {
      this.finished = true;
    }
  }

  draw(ctx: CanvasRenderingContext2D, centerX: number, centerY: number): void {
    const wobble = Math.sin(this.wobblePhase) * this.wobbleAmplitude;
    const x = centerX + Math.cos(this.angle) * (this.radius + wobble);
    const y = centerY + Math.sin(this.angle) * (this.radius + wobble);

    ctx.save();

    // Fade out when behind multiplier circle
    if (this.radius < ANIMATION.ITEM_FADE_THRESHOLD) {
      const fadeAlpha = this.radius / ANIMATION.ITEM_FADE_THRESHOLD;
      ctx.globalAlpha = Math.max(
        this.isMobile ? FLOATER.FADE_MIN_ALPHA_MOBILE : FLOATER.FADE_MIN_ALPHA,
        fadeAlpha,
      );
    }

    ctx.translate(x, y);
    ctx.rotate(this.rotation);

    if (this.useImage && this.sprite) {
      const halfSize = this.size / 2;
      ctx.drawImage(this.sprite, -halfSize, -halfSize, this.size, this.size);
    } else {
      ctx.font = FLOATER.FONT_SIZE;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(this.emoji, 0, 0);
    }
    ctx.restore();
  }
}

export class Particle implements ParticleData {
  x: number;
  y: number;
  color: string;
  vx: number;
  vy: number;
  life: number;
  decay: number;

  constructor(x: number, y: number, color: string) {
    this.x = x;
    this.y = y;
    this.color = color;
    const angle = Math.random() * Math.PI * 2;
    const speed = Math.random() * 3 + 1;
    this.vx = Math.cos(angle) * speed;
    this.vy = Math.sin(angle) * speed;
    this.life = 1.0;
    this.decay = Math.random() * 0.03 + 0.01;
  }

  update(): void {
    this.x += this.vx;
    this.y += this.vy;
    this.life -= this.decay;
  }

  draw(ctx: CanvasRenderingContext2D, centerX: number, centerY: number): void {
    ctx.globalAlpha = this.life;
    ctx.fillStyle = this.color;
    ctx.beginPath();
    ctx.arc(centerX + this.x, centerY + this.y, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1.0;
  }
}
