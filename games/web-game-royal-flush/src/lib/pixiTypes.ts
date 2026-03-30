import * as PIXI from 'pixi.js';

import { ANIMATION, BONUS_MODE, FLOATER, RISK_LEVELS } from './constants';

// Derive RiskLevel type from RISK_LEVELS constant array
export type RiskLevel = (typeof RISK_LEVELS)[number];

export type GameMode = 'manual' | 'auto';

export interface GameState {
  balance: number;
  isAuto: boolean;
  autoCount: number;
  currentRisk: RiskLevel;
  activeItems: PixiFloater[];
  particles: PixiParticle[];
  vortexAngle: number;
  lastWinMultiplier: number;
  displayMultiplier: number;
  lastMultiplierUpdate: number;
  maxRadius: number;
  videoPlaying: boolean;
  videoAlpha: number;
  logoAlpha: number;
}

export interface NotificationPill {
  multiplier: number;
  winAmount: number;
  borderColor: string;
}

export class PixiFloater {
  id: string;
  sprite: PIXI.Sprite;
  angle: number;
  radius: number;
  speed: number;
  inwardSpeed: number;
  wobblePhase: number;
  wobbleSpeed: number;
  wobbleAmplitude: number;
  rotationSpeed: number;
  outcome: number;
  betAmount: number;
  finished: boolean;
  size: number;
  isMobile: boolean;
  isPoo: boolean;
  isPhone: boolean;

  constructor(
    id: string,
    multiplierOutcome: number,
    betAmount: number,
    maxRadius: number,
    texture: PIXI.Texture,
    isMobileOrTablet?: boolean,
    isMobile?: boolean,
    customSize?: number,
    isPoo?: boolean,
    isPhone?: boolean,
  ) {
    this.id = id;
    this.size = customSize || (isMobile ? FLOATER.SIZE_MOBILE : FLOATER.SIZE);
    this.isMobile = isMobile || false;
    this.isPoo = isPoo || false;
    this.isPhone = isPhone || false;
    this.angle = Math.random() * Math.PI * 2;

    // Add random starting radius variation for different entry points
    const radiusVariation = 0.95 + Math.random() * 0.1; // 0.95 to 1.05
    this.radius =
      maxRadius *
      (isMobile
        ? FLOATER.INITIAL_RADIUS_MULTIPLIER_MOBILE
        : FLOATER.INITIAL_RADIUS_MULTIPLIER) *
      radiusVariation;

    // Create sprite
    this.sprite = new PIXI.Sprite(texture);
    this.sprite.anchor.set(0.5);
    this.sprite.width = this.size;
    this.sprite.height = this.size;

    // Significantly randomize movement parameters for diverse spiral paths
    const speedVariation = (Math.random() - 0.5) * 2 * FLOATER.SPEED_VARIATION;
    const inwardVariation = Math.random() * FLOATER.INWARD_SPEED_VARIATION;

    // POO and PHONE items move slower and more circularly for dramatic effect
    if (this.isPoo || this.isPhone) {
      const speedMultiplier = this.isPoo
        ? BONUS_MODE.POO_SPEED_MULTIPLIER
        : BONUS_MODE.PHONE_SPEED_MULTIPLIER;

      this.speed = (FLOATER.BASE_SPEED + speedVariation) * speedMultiplier;
      this.inwardSpeed =
        (FLOATER.BASE_INWARD_SPEED + inwardVariation) * speedMultiplier;
      this.wobbleAmplitude = FLOATER.WOBBLE_AMPLITUDE * 0.8; // Reduced wobble for wider circular path
    } else {
      // Normal items use standard speed
      this.speed = FLOATER.BASE_SPEED + speedVariation;
      this.inwardSpeed = FLOATER.BASE_INWARD_SPEED + inwardVariation;
      this.wobbleAmplitude =
        FLOATER.WOBBLE_AMPLITUDE +
        (Math.random() - 0.5) * 2 * FLOATER.WOBBLE_AMPLITUDE_VARIATION;
    }

    this.wobblePhase = Math.random() * Math.PI * 2;
    this.wobbleSpeed =
      FLOATER.WOBBLE_INCREMENT +
      (Math.random() - 0.5) * 2 * FLOATER.WOBBLE_SPEED_VARIATION;

    // Random rotation speed (can spin clockwise or counter-clockwise)
    this.rotationSpeed =
      FLOATER.ROTATION_SPEED_MIN +
      Math.random() * (FLOATER.ROTATION_SPEED_MAX - FLOATER.ROTATION_SPEED_MIN);

    this.outcome = multiplierOutcome;
    this.betAmount = betAmount;
    this.finished = false;
  }

  update(centerX: number, centerY: number): void {
    this.angle += this.speed;
    this.radius -= this.inwardSpeed;
    this.wobblePhase += this.wobbleSpeed;
    this.sprite.rotation += this.rotationSpeed;

    if (this.radius < FLOATER.FINISH_RADIUS) {
      this.finished = true;
    }

    // Update sprite position
    const wobble = Math.sin(this.wobblePhase) * this.wobbleAmplitude;
    const x = centerX + Math.cos(this.angle) * (this.radius + wobble);
    const y = centerY + Math.sin(this.angle) * (this.radius + wobble);

    this.sprite.x = x;
    this.sprite.y = y;

    // Fade out when behind multiplier circle
    if (this.radius < ANIMATION.ITEM_FADE_THRESHOLD) {
      const fadeAlpha = this.radius / ANIMATION.ITEM_FADE_THRESHOLD;
      this.sprite.alpha = Math.max(
        this.isMobile ? FLOATER.FADE_MIN_ALPHA_MOBILE : FLOATER.FADE_MIN_ALPHA,
        fadeAlpha,
      );
    } else {
      this.sprite.alpha = 1;
    }
  }

  destroy(): void {
    this.sprite.destroy();
  }
}

// Optimized Particle using Sprite (much faster than Graphics)
export class PixiParticle {
  sprite: PIXI.Sprite;
  vx: number;
  vy: number;
  life: number;
  decay: number;

  constructor(
    x: number,
    y: number,
    color: number,
    texture: PIXI.Texture,
    scale = 0.75,
  ) {
    // Use a shared texture instead of creating Graphics
    this.sprite = new PIXI.Sprite(texture);
    this.sprite.anchor.set(0.5);
    this.sprite.x = x;
    this.sprite.y = y;
    this.sprite.tint = color;
    this.sprite.scale.set(scale);

    const angle = Math.random() * Math.PI * 2;
    const speed = Math.random() * 3 + 1;
    this.vx = Math.cos(angle) * speed;
    this.vy = Math.sin(angle) * speed;
    this.life = 1.0;
    this.decay = Math.random() * 0.03 + 0.01;
  }

  update(): boolean {
    this.sprite.x += this.vx;
    this.sprite.y += this.vy;
    this.life -= this.decay;
    this.sprite.alpha = this.life;

    return this.life > 0;
  }

  destroy(): void {
    if (this.sprite && !this.sprite.destroyed) {
      this.sprite.destroy();
    }
  }
}
