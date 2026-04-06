import * as PIXI from 'pixi.js';

/**
 * AnimatedSprite - Handles frame-based sprite animations
 */
export class AnimatedSprite {
  sprite: PIXI.Sprite;
  frames: PIXI.Texture[];
  currentFrame: number;
  fps: number;
  loop: boolean;
  isPlaying: boolean;
  onComplete?: () => void;

  private frameDuration: number; // milliseconds per frame
  private elapsed: number;

  constructor(options: {
    frames: PIXI.Texture[];
    fps?: number;
    loop?: boolean;
    slow?: boolean;
    onComplete?: () => void;
  }) {
    this.frames = options.frames;
    this.fps = options.fps || 10;
    this.loop = options.loop !== undefined ? options.loop : false;
    this.onComplete = options.onComplete;

    this.currentFrame = 0;
    this.isPlaying = false;
    this.frameDuration = (options.slow ? 5000 : 1000) / this.fps;
    this.elapsed = 0;

    // Create sprite with first frame
    this.sprite = new PIXI.Sprite(this.frames[0]);
  }

  /**
   * Start or resume animation
   */
  play() {
    this.isPlaying = true;
  }

  /**
   * Pause animation
   */
  pause() {
    this.isPlaying = false;
  }

  /**
   * Stop animation and reset to first frame
   */
  stop() {
    this.isPlaying = false;
    this.currentFrame = 0;
    this.elapsed = 0;
    this.sprite.texture = this.frames[0];
  }

  /**
   * Reset animation to first frame without stopping
   */
  reset() {
    this.currentFrame = 0;
    this.elapsed = 0;
    this.sprite.texture = this.frames[0];
  }

  /**
   * Update animation based on delta time
   * Call this in your game loop (e.g., PIXI.Ticker)
   * @param deltaMS - Delta time in milliseconds
   */
  update(deltaMS: number) {
    if (!this.isPlaying || this.frames.length <= 1) return;

    this.elapsed += deltaMS;

    // Check if it's time to advance to next frame
    if (this.elapsed >= this.frameDuration) {
      this.elapsed -= this.frameDuration;
      this.currentFrame++;

      // Handle loop or end of animation
      if (this.currentFrame >= this.frames.length) {
        if (this.loop) {
          this.currentFrame = 0;
        } else {
          this.currentFrame = this.frames.length - 1;
          this.isPlaying = false;
          if (this.onComplete) {
            this.onComplete();
          }
        }
      }

      // Update sprite texture
      this.sprite.texture = this.frames[this.currentFrame];
    }
  }

  /**
   * Jump to a specific frame
   */
  gotoFrame(frameIndex: number) {
    if (frameIndex >= 0 && frameIndex < this.frames.length) {
      this.currentFrame = frameIndex;
      this.sprite.texture = this.frames[frameIndex];
      this.elapsed = 0;
    }
  }

  /**
   * Destroy the sprite and cleanup
   */
  destroy() {
    this.sprite.destroy();
  }
}
