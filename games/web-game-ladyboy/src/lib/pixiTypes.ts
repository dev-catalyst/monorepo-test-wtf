import * as PIXI from 'pixi.js';

/**
 * Ladyboy-specific Pixi Types
 *
 * NOTE: This file contains NEW types specific to the ladyboy game.
 * DO NOT copy implementation details from royal-flush.
 * Define game objects and animations specific to ladyboy game mechanics.
 */

// TODO: Define ladyboy-specific game object classes
// Example: LadyboyGameObject, LadyboyParticle, etc.

export class LadyboyGameObject {
  id: string;
  sprite: PIXI.Sprite;
  x: number;
  y: number;
  // TODO: Add ladyboy-specific properties

  constructor(
    id: string,
    texture: PIXI.Texture,
    // TODO: Add additional constructor parameters
  ) {
    this.id = id;
    this.sprite = new PIXI.Sprite(texture);
    this.x = 0;
    this.y = 0;
    // TODO: Initialize ladyboy-specific properties
  }

  update(): void {
    // TODO: Implement ladyboy-specific update logic
  }

  destroy(): void {
    this.sprite.destroy();
  }
}

export class LadyboyParticle {
  sprite: PIXI.Sprite;
  vx: number;
  vy: number;
  life: number;
  decay: number;

  constructor(texture: PIXI.Texture, x: number, y: number) {
    this.sprite = new PIXI.Sprite(texture);
    this.sprite.x = x;
    this.sprite.y = y;
    this.vx = (Math.random() - 0.5) * 4;
    this.vy = (Math.random() - 0.5) * 4;
    this.life = 1.0;
    this.decay = 0.02;
  }

  update(): boolean {
    this.sprite.x += this.vx;
    this.sprite.y += this.vy;
    this.life -= this.decay;
    this.sprite.alpha = this.life;

    return this.life > 0;
  }

  destroy(): void {
    this.sprite.destroy();
  }
}
