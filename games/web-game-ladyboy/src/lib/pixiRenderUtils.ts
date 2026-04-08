import * as PIXI from 'pixi.js';

import { AnimatedSprite } from './AnimatedSprite';
import type { GameAssets } from './assetLoader';
import { ANIMATION, DUMMY_MULTIPLIERS } from './constants';

interface DoorData {
  multiplier: number;
  index: number;
  isLastDoor: boolean;
}

/**
 * Ladyboy Game Renderer
 *
 * Handles the door selection game with animations:
 * - Scrollable door grid
 * - Door opening animations
 * - Character animations (guy, lady, ladyboy, monkey)
 * - Multiplier coins with flip animations
 */

export class LadyboyGameRenderer {
  app: PIXI.Application;
  assets: GameAssets | null = null;

  // Containers
  backgroundContainer: PIXI.Container;
  gameContainer: PIXI.Container;
  scrollContainer: PIXI.Container; // Scrollable container for doors
  uiContainer: PIXI.Container;

  // Sprites
  lowerBgSprite: PIXI.Sprite | null = null;
  screenLeftSide: PIXI.Sprite | null = null;

  // Drag/scroll state
  private isDragging = false;
  private scrollOffset = 0;
  private minScrollOffset = 0; // Left scroll limit
  private maxScrollOffset = 0; // Right scroll limit

  // Door system
  doors: Map<
    number,
    {
      container: PIXI.Container;
      doorAnimation: AnimatedSprite;
      coinSprite: PIXI.Sprite;
      coinText: PIXI.Text;
      coinBgSprite: PIXI.Sprite | null;
      characterAnimation: AnimatedSprite | null;
      monkeyAnimation: AnimatedSprite | null;
    }
  > = new Map();

  // Guy character
  guyAnimation: AnimatedSprite | null = null;
  private guyBaseX = 0;
  private guyAnchorScrollOffset: number | null = null;
  private isWalking = false;

  // Game state
  centerX = 0;
  centerY = 0;
  isMobile = false;
  isCoinFlipping = false;
  doorData: DoorData[] = [];

  constructor(app: PIXI.Application) {
    this.app = app;

    // Create containers in correct Z-order
    this.backgroundContainer = new PIXI.Container();
    this.gameContainer = new PIXI.Container();
    this.scrollContainer = new PIXI.Container();
    this.scrollContainer.interactive = true;
    this.scrollContainer.eventMode = 'static';
    this.uiContainer = new PIXI.Container();

    // Add containers to stage
    this.app.stage.addChild(this.backgroundContainer);
    this.app.stage.addChild(this.gameContainer);
    this.gameContainer.addChild(this.scrollContainer);
    this.app.stage.addChild(this.uiContainer);

    // Setup drag/scroll events
    this.setupScrolling();

    // Start game loop
    this.app.ticker.add(this.gameLoop.bind(this));
  }

  /**
   * Initialize game with assets
   */
  initialize(assets: GameAssets) {
    this.assets = assets;

    // Load lower background
    this.lowerBgSprite = new PIXI.Sprite(
      this.isMobile ? assets.mobileLowerBg : assets.desktopLowerBg,
    );
    this.lowerBgSprite.anchor.set(0.5, 1); // Anchor at bottom center
    this.backgroundContainer.addChild(this.lowerBgSprite);

    // Load screen left side
    this.screenLeftSide = new PIXI.Sprite(assets.screenLeftSide);
    this.screenLeftSide.anchor.set(0, 0); // Anchor at top left
    this.gameContainer.addChild(this.screenLeftSide);

    // Initialize door data (5 doors minimum)
    this.doorData = DUMMY_MULTIPLIERS.map((multiplier, index) => ({
      multiplier,
      index,
      isLastDoor: index === DUMMY_MULTIPLIERS.length - 1,
    }));

    // Create doors
    this.createDoors();

    // Create guy character
    this.createGuyCharacter();
  }

  /**
   * Create all doors in a row (each 16.67% width)
   */
  private createDoors() {
    if (!this.assets) return;

    const assets = this.assets; // Local reference for type safety

    this.doorData.forEach((data, index) => {
      const doorContainer = new PIXI.Container();

      // Create door animation
      const doorAnimation = new AnimatedSprite({
        frames: assets.doorFrames,
        fps: ANIMATION.DOOR_ANIMATION_FPS,
        loop: false,
      });
      doorAnimation.sprite.anchor.set(0.5, 1); // Anchor at bottom center
      doorContainer.addChild(doorAnimation.sprite);

      // Create multiplier coin (silver for regular doors, yellow for last door)
      const coinTexture = data.isLastDoor
        ? assets.multiplierYellow
        : assets.multiplierSilver;
      const coinSprite = new PIXI.Sprite(coinTexture);
      coinSprite.anchor.set(0.5);
      // Position coin near the top of the door
      const doorTextureHeight = doorAnimation.sprite.texture.height;
      const coinY = -(doorTextureHeight * 0.85);
      coinSprite.y = coinY + 180;
      doorContainer.addChild(coinSprite);

      // Create multiplier text
      const coinText = new PIXI.Text(`${data.multiplier.toFixed(1)}x`, {
        fontFamily: 'Clash Display Variable, ClashDisplay, sans-serif',
        fontSize: 36,
        fontWeight: '600',
        fill: data.isLastDoor ? 0x6b4607 : 0x37393f,
        dropShadow: {
          color: 0xffffff,
          alpha: 0.8,
          angle: Math.PI / 4,
          distance: 1,
          blur: 0,
        },
      });
      coinText.anchor.set(0.5);
      coinText.y = coinY + 180;
      doorContainer.addChild(coinText);

      // Create rotating yellow background for last door coin
      let coinBgSprite: PIXI.Sprite | null = null;
      if (data.isLastDoor) {
        coinBgSprite = new PIXI.Sprite(assets.multiplierYellowBg);
        coinBgSprite.anchor.set(0.5);
        coinBgSprite.y = coinY + 180;
        // Insert behind coin (before coinSprite in the container)
        const coinIndex = doorContainer.getChildIndex(coinSprite);
        doorContainer.addChildAt(coinBgSprite, coinIndex);
      }

      // Create monkey animation for last door (looping)
      let monkeyAnimation: AnimatedSprite | null = null;
      if (data.isLastDoor) {
        monkeyAnimation = new AnimatedSprite({
          frames: assets.monkeyFrames,
          fps: ANIMATION.MONKEY_ANIMATION_FPS,
          loop: true,
          slow: true,
        });
        monkeyAnimation.sprite.anchor.set(0.5);
        // Position monkey on the right side of the coin, lower down
        monkeyAnimation.sprite.x = 60;
        monkeyAnimation.sprite.y = coinY + 480;
        monkeyAnimation.play();
        doorContainer.addChild(monkeyAnimation.sprite);
      }

      this.scrollContainer.addChild(doorContainer);

      this.doors.set(index, {
        container: doorContainer,
        doorAnimation,
        coinSprite,
        coinText,
        coinBgSprite,
        characterAnimation: null,
        monkeyAnimation,
      });
    });
  }

  /**
   * Create guy character with standing animation
   */
  private createGuyCharacter() {
    if (!this.assets) return;

    this.guyAnimation = new AnimatedSprite({
      frames: this.assets.guyStandingFrames,
      fps: ANIMATION.CHARACTER_ANIMATION_FPS,
      loop: true,
      slow: true,
    });
    this.guyAnimation.sprite.anchor.set(0.5, 1);
    this.guyAnimation.play();
    this.gameContainer.addChild(this.guyAnimation.sprite);
  }

  /**
   * Setup drag/scroll functionality for door row
   */
  private setupScrolling() {
    let startX = 0;
    let startScrollX = 0;

    // Show grab cursor to hint that dragging is possible
    this.scrollContainer.cursor = 'grab';

    this.scrollContainer.on('pointerdown', (event) => {
      this.isDragging = true;
      startX = event.globalX;
      startScrollX = this.scrollOffset;
      this.scrollContainer.cursor = 'grabbing';
    });

    this.scrollContainer.on('pointermove', (event) => {
      if (!this.isDragging) return;

      const delta = event.globalX - startX;
      const newScrollOffset = startScrollX + delta;

      // Apply scroll limits during drag
      this.scrollOffset = Math.max(
        this.minScrollOffset,
        Math.min(this.maxScrollOffset, newScrollOffset),
      );
    });

    const endDrag = () => {
      this.isDragging = false;
      this.scrollContainer.cursor = 'grab';
    };

    this.scrollContainer.on('pointerup', endDrag);
    this.scrollContainer.on('pointerupoutside', endDrag);
  }

  /**
   * Close a previously opened door and hide its character
   */
  closeDoor(doorIndex: number): void {
    const door = this.doors.get(doorIndex);
    if (!door) return;

    // Reset door animation to first frame (closed)
    door.doorAnimation.stop();

    // Remove and destroy character animation
    if (door.characterAnimation) {
      door.characterAnimation.stop();
      door.characterAnimation.sprite.parent?.removeChild(
        door.characterAnimation.sprite,
      );
      door.characterAnimation.destroy();
      door.characterAnimation = null;
    }

    // Mark passed door with yellowBanana coin and hide multiplier text.
    // closeDoor is only called for doors the player has already passed,
    // so all closed doors get the "completed" banana styling.
    const data = this.doorData[doorIndex];
    if (this.assets && data && !data.isLastDoor) {
      door.coinSprite.texture = this.assets.multiplierYellowBanana;
      door.coinText.visible = false;
    }
  }

  /**
   * Walk guy character to a specific door with camera tracking
   */
  private async walkGuyToDoor(doorIndex: number): Promise<void> {
    if (!this.assets || !this.guyAnimation) return;

    const door = this.doors.get(doorIndex);
    if (!door) return;

    // Disable scroll-anchor so the game loop doesn't fight with walk interpolation
    this.guyAnchorScrollOffset = null;
    this.isWalking = true;

    const assets = this.assets;
    const guyAnim = this.guyAnimation;

    const canvasWidth = this.app.screen.width;
    const screenLeftWidth = this.screenLeftSide?.width || 0;
    const availableWidth = canvasWidth - screenLeftWidth;

    // Calculate door's global X position (in scrollContainer space)
    const doorLocalX = door.container.x;
    const doorScaledWidth =
      door.doorAnimation.sprite.texture.width * door.container.scale.x;

    // Target scroll offset to keep the door visible and centered
    const targetScrollOffset = Math.max(
      this.minScrollOffset,
      Math.min(this.maxScrollOffset, -(doorLocalX - availableWidth / 2)),
    );

    // Guy target X: just to the left of the door in screen space
    // Door screen X after scroll = screenLeftWidth + targetScrollOffset + doorLocalX
    // Guy should stop at the left edge of the door
    const doorScreenX = screenLeftWidth + targetScrollOffset + doorLocalX;
    const guyTargetX = doorScreenX - doorScaledWidth * 0.45;

    // Starting positions
    const startGuyX = guyAnim.sprite.x;
    const startScrollOffset = this.scrollOffset;

    // Save original slow frameDuration, use normal speed for walking
    const originalFrameDuration = guyAnim.frameDuration;
    guyAnim.stop();
    guyAnim.frames = assets.guyWalkingFrames;
    guyAnim.frameDuration = 1200 / guyAnim.fps; // Normal speed for walking
    guyAnim.loop = true;
    guyAnim.reset();
    guyAnim.play();

    const duration = ANIMATION.GUY_WALK_DURATION;
    const startTime = Date.now();

    return new Promise((resolve) => {
      const animate = () => {
        const elapsed = Date.now() - startTime;
        const progress = Math.min(elapsed / duration, 1);

        // Ease-out cubic for smooth deceleration
        const eased = 1 - Math.pow(1 - progress, 3);

        // Interpolate guy position
        guyAnim.sprite.x = startGuyX + (guyTargetX - startGuyX) * eased;

        // Interpolate scroll offset (camera tracking)
        this.scrollOffset =
          startScrollOffset + (targetScrollOffset - startScrollOffset) * eased;

        if (progress < 1) {
          requestAnimationFrame(animate);
        } else {
          // Switch back to standing with original slow speed
          guyAnim.stop();
          guyAnim.frames = assets.guyStandingFrames;
          guyAnim.frameDuration = originalFrameDuration;
          guyAnim.loop = true;
          guyAnim.reset();
          guyAnim.play();

          // Anchor guy position to current scroll so he moves with doors on drag
          this.guyBaseX = guyAnim.sprite.x;
          this.guyAnchorScrollOffset = this.scrollOffset;
          this.isWalking = false;
          resolve();
        }
      };

      animate();
    });
  }

  /**
   * Open door with animation
   */
  async openDoor(doorIndex: number, isWin: boolean): Promise<void> {
    console.log('[OpenDoor] Starting door', doorIndex, 'isWin:', isWin);
    const door = this.doors.get(doorIndex);
    if (!door || !this.assets) {
      console.error('[OpenDoor] Missing door or assets');
      return;
    }

    // Close previous door and hide its character
    if (doorIndex > 0) {
      this.closeDoor(doorIndex - 1);
    }

    // Walk guy to the door with camera tracking
    await this.walkGuyToDoor(doorIndex);

    const isLastDoor = this.doorData[doorIndex].isLastDoor;

    // --- LAST DOOR: special sequence ---
    if (isLastDoor) {
      if (isWin) {
        // Move monkey down to lower position, then play win animation once
        if (door.monkeyAnimation) {
          // Move monkey down before win animation
          door.monkeyAnimation.sprite.y = door.coinSprite.y + 440;
          door.monkeyAnimation.stop();

          const monkeyWinAnimation = new AnimatedSprite({
            frames: this.assets.monkeyWinFrames,
            fps: ANIMATION.MONKEY_ANIMATION_FPS,
            loop: false,
            slow: false,
          });
          monkeyWinAnimation.sprite.anchor.set(0.5);
          monkeyWinAnimation.sprite.x = 60;
          monkeyWinAnimation.sprite.y = door.coinSprite.y + 440;
          monkeyWinAnimation.play();

          // Replace monkey animation, destroying the old instance to avoid leaks
          const previousMonkeyAnimation = door.monkeyAnimation;
          previousMonkeyAnimation.sprite.parent?.removeChild(
            previousMonkeyAnimation.sprite,
          );
          previousMonkeyAnimation.destroy();
          door.container.addChild(monkeyWinAnimation.sprite);
          door.monkeyAnimation = monkeyWinAnimation;

          // Wait until the monkey reaches the last frame (release pose),
          // then launch the beer bottle immediately — don't wait for
          // the full animation to end first, to avoid a visible gap.
          const lastFrame = this.assets.monkeyWinFrames.length - 1;
          await new Promise<void>((resolve) => {
            const checkFrame = () => {
              if (monkeyWinAnimation.currentFrame >= lastFrame) {
                resolve();
              } else {
                requestAnimationFrame(checkFrame);
              }
            };
            checkFrame();
          });
        }

        // Beer bottle throwing animation (overlaps with monkey's last frame)
        await this.playBeerBottleThrow(door);
      }

      // Door open animation
      door.doorAnimation.reset();
      door.doorAnimation.play();
      await this.waitForAnimation(door.doorAnimation);

      // Hide monkey before coin flip
      if (door.monkeyAnimation) {
        door.monkeyAnimation.stop();
        door.monkeyAnimation.sprite.visible = false;
      }

      // Flip coin
      await this.flipCoin(doorIndex, isWin);

      // Show character (lady-of-the-night or ladyboy)
      const characterFrames = isWin
        ? this.assets.ladyFrames
        : this.assets.ladyboyFrames;

      const characterAnimation = new AnimatedSprite({
        frames: characterFrames,
        fps: ANIMATION.CHARACTER_ANIMATION_FPS,
        loop: true,
        slow: true,
      });
      characterAnimation.sprite.anchor.set(0.5, 1);
      characterAnimation.sprite.y = 0;

      const doorHeight = door.doorAnimation.sprite.height;
      const characterScale =
        (doorHeight * 0.6) / characterAnimation.sprite.texture.height;
      characterAnimation.sprite.scale.set(characterScale);

      characterAnimation.play();
      door.container.addChild(characterAnimation.sprite);
      door.characterAnimation = characterAnimation;

      // Guy reaction
      console.log('[OpenDoor] About to play guy animation, isWin:', isWin);
      if (isWin) {
        await this.playGuyWalkingPass();
      } else {
        await this.playGuyWalkingFail();
      }
      console.log('[OpenDoor] Guy animation completed');
      return;
    }

    // --- REGULAR DOOR: existing flow ---

    // Play door opening animation (variant-1 to variant-4)
    door.doorAnimation.reset();
    door.doorAnimation.play();

    // Wait for door to open
    await this.waitForAnimation(door.doorAnimation);

    // Show character (lady or ladyboy) coming out of door
    const characterFrames = isWin
      ? this.assets.ladyFrames
      : this.assets.ladyboyFrames;

    const characterAnimation = new AnimatedSprite({
      frames: characterFrames,
      fps: ANIMATION.CHARACTER_ANIMATION_FPS,
      loop: true,
      slow: true,
    });
    characterAnimation.sprite.anchor.set(0.5, 1);
    characterAnimation.sprite.y = 0;

    // Scale character to match guy size (60% of door height)
    const doorHeight = door.doorAnimation.sprite.height;
    const characterScale =
      (doorHeight * 0.6) / characterAnimation.sprite.texture.height;
    characterAnimation.sprite.scale.set(characterScale);

    characterAnimation.play();

    door.container.addChild(characterAnimation.sprite);
    door.characterAnimation = characterAnimation;

    // Flip coin to show result
    await this.flipCoin(doorIndex, isWin);

    // Animate guy
    console.log('[OpenDoor] About to play guy animation, isWin:', isWin);
    if (isWin) {
      await this.playGuyWalkingPass();

      // Smoothly fade out the lady-of-the-night after a short delay
      await new Promise((r) => setTimeout(r, 1500));
      if (door.characterAnimation) {
        await this.fadeOutAndRemove(door.characterAnimation);
        door.characterAnimation = null;
      }
    } else {
      await this.playGuyWalkingFail();
    }
    console.log('[OpenDoor] Guy animation completed');
  }

  /**
   * Play beer bottle throwing animation on the last door.
   * The bottle starts from the monkey's hand, arcs towards the door
   * with rotation and scale growth, then disappears on impact.
   */
  private async playBeerBottleThrow(door: {
    container: PIXI.Container;
    doorAnimation: AnimatedSprite;
    coinSprite: PIXI.Sprite;
    coinText: PIXI.Text;
    coinBgSprite: PIXI.Sprite | null;
    characterAnimation: AnimatedSprite | null;
    monkeyAnimation: AnimatedSprite | null;
  }): Promise<void> {
    if (!this.assets) return;

    const bottle = new PIXI.Sprite(this.assets.beerBottle);
    bottle.anchor.set(0.5);

    // Monkey center is at (60, coinSprite.y + 440).
    // The monkey's throwing hand (end of win anim) extends to the upper-left.
    // Offset from monkey center: roughly (-40, -60) to match the release point.
    const monkeyCenterX = 60;
    const monkeyCenterY = door.coinSprite.y + 440;
    const startX = monkeyCenterX - 40; // hand extends left
    const startY = monkeyCenterY - 60; // hand is above center

    // End at the screen center so the bottle appears to land mid-screen
    const endX = 0;
    const endY = -door.doorAnimation.sprite.height * 0.3;

    bottle.x = startX;
    bottle.y = startY;

    // Start very small (matching the bottle size in the monkey's hand)
    // and grow during flight as if thrown toward the viewer/door
    const startScale = 0.15;
    const endScale = this.isMobile ? 0.3 : 0.6;
    bottle.scale.set(startScale);

    // Initial rotation to match the bottle angle as held in monkey's hand
    const startRotation = -0.5; // ~-30° to match in-hand angle
    const endRotation = (-144.419 * Math.PI) / 180; // -144.419deg final angle
    bottle.rotation = startRotation;

    // Add to app stage (topmost layer) so bottle renders above all sprites.
    // Convert start position from door-local to global coordinates.
    const globalStart = door.container.toGlobal({ x: startX, y: startY });
    // End position: center of the screen (X), keep door-relative Y
    const doorEndGlobal = door.container.toGlobal({ x: endX, y: endY });
    const globalEnd = {
      x: this.app.screen.width / 2,
      y: doorEndGlobal.y,
    };
    bottle.x = globalStart.x;
    bottle.y = globalStart.y;
    this.app.stage.addChild(bottle);

    const duration = ANIMATION.BEER_BOTTLE_THROW_DURATION;
    const startTime = Date.now();
    // Parabolic arc height (negative = upward)
    const arcHeight = -150;

    return new Promise((resolve) => {
      const animate = () => {
        const elapsed = Date.now() - startTime;
        const progress = Math.min(elapsed / duration, 1);

        // Ease-out cubic for natural throw deceleration
        const eased = 1 - Math.pow(1 - progress, 3);

        // Interpolate in global coordinates
        bottle.x = globalStart.x + (globalEnd.x - globalStart.x) * eased;

        // Parabolic arc for Y
        const linearY = globalStart.y + (globalEnd.y - globalStart.y) * eased;
        const arcOffset = arcHeight * 4 * eased * (1 - eased);
        bottle.y = linearY + arcOffset;

        // Scale grows from in-hand size to full thrown size
        const currentScale = startScale + (endScale - startScale) * eased;
        bottle.scale.set(currentScale);

        // Rotation: interpolate from start angle to -144.419deg
        bottle.rotation = startRotation + (endRotation - startRotation) * eased;

        // Fade out in the last 20%
        if (progress > 0.8) {
          bottle.alpha = 1 - (progress - 0.8) / 0.2;
        }

        if (progress < 1) {
          requestAnimationFrame(animate);
        } else {
          bottle.parent?.removeChild(bottle);
          bottle.destroy();
          resolve();
        }
      };

      animate();
    });
  }

  /**
   * Flip multiplier coin with color change
   */
  private async flipCoin(doorIndex: number, isWin: boolean): Promise<void> {
    const door = this.doors.get(doorIndex);
    if (!door || !this.assets) return;

    // Determine target texture based on win/lose
    let targetTexture: PIXI.Texture;
    let targetColor: number;

    if (isWin) {
      // Win: flip to green
      targetTexture = this.assets.multiplierGreen;
      targetColor = 0x05391c;
    } else {
      // Lose: flip to red
      targetTexture = this.assets.multiplierRed;
      targetColor = 0xff0000; // Red
    }

    // Flip animation using scale
    const flipDuration = ANIMATION.COIN_FLIP_DURATION;
    const startTime = Date.now();

    // Disable pulse scale during flip so it doesn't interfere
    this.isCoinFlipping = true;

    // Hide text during flip
    door.coinText.visible = false;

    return new Promise((resolve) => {
      const animateFlip = () => {
        const elapsed = Date.now() - startTime;
        const progress = Math.min(elapsed / flipDuration, 1);

        // Scale X for flip effect (flip from one side to another)
        const scaleX = Math.cos(progress * Math.PI);
        door.coinSprite.scale.x = scaleX;

        // Switch texture at midpoint (when coin is edge-on)
        if (progress > 0.5 && door.coinSprite.texture !== targetTexture) {
          door.coinSprite.texture = targetTexture;
          door.coinText.style.fill = targetColor;
        }

        if (progress < 1) {
          requestAnimationFrame(animateFlip);
        } else {
          door.coinSprite.scale.x = 1;
          this.isCoinFlipping = false;
          // Only show text again if not a loss (red coin hides text)
          if (isWin) {
            door.coinText.visible = true;
          }
          resolve();
        }
      };

      animateFlip();
    });
  }

  /**
   * Play guy walking pass animation (win)
   */
  private async playGuyWalkingPass(): Promise<void> {
    console.log('[GuyAnimation] Starting playGuyWalkingPass');
    if (!this.assets || !this.guyAnimation) {
      console.error('[GuyAnimation] Missing assets or guyAnimation', {
        hasAssets: !!this.assets,
        hasGuyAnimation: !!this.guyAnimation,
      });
      return;
    }

    this.guyAnimation.stop();
    this.guyAnimation.frames = this.assets.guyWalkingPassFrames;
    this.guyAnimation.loop = false;
    this.guyAnimation.reset();
    this.guyAnimation.play();
    console.log('[GuyAnimation] Playing guyWalkingPass animation');

    await this.waitForAnimation(this.guyAnimation);
    console.log('[GuyAnimation] guyWalkingPass animation completed');

    // Reset to standing
    this.guyAnimation.frames = this.assets.guyStandingFrames;
    this.guyAnimation.loop = true;
    this.guyAnimation.reset();
    this.guyAnimation.play();
    console.log('[GuyAnimation] Reset to standing animation');
  }

  /**
   * Play guy walking fail animation (lose)
   */
  private async playGuyWalkingFail(): Promise<void> {
    console.log('[GuyAnimation] Starting playGuyWalkingFail');
    if (!this.assets || !this.guyAnimation) {
      console.error('[GuyAnimation] Missing assets or guyAnimation', {
        hasAssets: !!this.assets,
        hasGuyAnimation: !!this.guyAnimation,
      });
      return;
    }

    this.guyAnimation.stop();
    this.guyAnimation.frames = this.assets.guyWalkingFailFrames;
    this.guyAnimation.loop = false;
    this.guyAnimation.reset();
    this.guyAnimation.play();
    console.log('[GuyAnimation] Playing guyWalkingFail animation');

    await this.waitForAnimation(this.guyAnimation);
    console.log('[GuyAnimation] guyWalkingFail animation completed');

    // Stay on last fail frame — game reset will restore standing
  }

  /**
   * Fade out an animated sprite over a duration, then remove and destroy it
   */
  private fadeOutAndRemove(
    animation: AnimatedSprite,
    duration = 500,
  ): Promise<void> {
    const startTime = Date.now();
    return new Promise((resolve) => {
      const fade = () => {
        const elapsed = Date.now() - startTime;
        const progress = Math.min(elapsed / duration, 1);
        animation.sprite.alpha = 1 - progress;

        if (progress < 1) {
          requestAnimationFrame(fade);
        } else {
          animation.stop();
          animation.sprite.parent?.removeChild(animation.sprite);
          animation.destroy();
          resolve();
        }
      };
      fade();
    });
  }

  /**
   * Wait for animation to complete
   */
  private waitForAnimation(animation: AnimatedSprite): Promise<void> {
    return new Promise((resolve) => {
      const originalCallback = animation.onComplete;
      animation.onComplete = () => {
        if (originalCallback) originalCallback();
        resolve();
      };
    });
  }

  /**
   * Game loop - updates all animations
   */
  private gameLoop(ticker: PIXI.Ticker) {
    const deltaMS = ticker.deltaMS;

    // Update scroll position (offset by screen left side width)
    const screenLeftWidth = this.screenLeftSide?.width || 0;
    this.scrollContainer.x = screenLeftWidth + this.scrollOffset;

    // Scroll the left-side panel with the doors so the whole scene moves together
    if (this.screenLeftSide) {
      this.screenLeftSide.x = this.scrollOffset;
    }

    // Update guy animation
    if (this.guyAnimation) {
      this.guyAnimation.update(deltaMS);

      // Keep guy anchored to door position during scroll/drag
      if (this.isWalking) {
        // Walk in progress — don't override position
      } else if (this.guyAnchorScrollOffset !== null) {
        this.guyAnimation.sprite.x =
          this.guyBaseX + (this.scrollOffset - this.guyAnchorScrollOffset);
      } else {
        // Pre-game: guy stands on screenLeftSide, scroll together
        this.guyAnimation.sprite.x = screenLeftWidth / 2 + this.scrollOffset;
      }
    }

    // Update all door animations
    this.doors.forEach((door) => {
      door.doorAnimation.update(deltaMS);
      if (door.characterAnimation) {
        door.characterAnimation.update(deltaMS);
      }
      if (door.monkeyAnimation) {
        door.monkeyAnimation.update(deltaMS);
      }
      // Rotate yellow background on last door
      if (door.coinBgSprite) {
        door.coinBgSprite.rotation += 0.01;
      }
      // Pulse scale on last door coin (only when not flipping)
      if (door.coinBgSprite && door.coinSprite && !this.isCoinFlipping) {
        const time = Date.now() / 1000;
        const pulse = 1 + Math.sin(time * 2) * 0.05;
        door.coinSprite.scale.set(pulse);
        door.coinText.scale.set(pulse);
      }
    });
  }

  /**
   * Resize canvas and adjust game elements
   */
  resize(isMobile: boolean): void {
    const canvasWidth = this.app.screen.width;
    const canvasHeight = this.app.screen.height;

    this.centerX = canvasWidth / 2;
    this.centerY = canvasHeight / 2;
    this.isMobile = isMobile;

    // Update lower background if mobile state changed
    if (this.lowerBgSprite && this.assets) {
      const newTexture = isMobile
        ? this.assets.mobileLowerBg
        : this.assets.desktopLowerBg;
      if (this.lowerBgSprite.texture !== newTexture) {
        this.lowerBgSprite.texture = newTexture;
      }
    }

    this.resizeLowerBackground();
    this.resizeGameElements();
  }

  /**
   * Resize game elements (screen left side, doors, guy character)
   */
  private resizeGameElements(): void {
    const canvasWidth = this.app.screen.width;
    const canvasHeight = this.app.screen.height;
    const topAreaHeight = canvasHeight * 0.761; // 76.1% height

    // Position screen left side
    if (this.screenLeftSide) {
      this.screenLeftSide.x = 0;
      this.screenLeftSide.y = 0;
      this.screenLeftSide.height = topAreaHeight;
      // Maintain aspect ratio
      const aspectRatio =
        this.screenLeftSide.texture.width / this.screenLeftSide.texture.height;
      let leftWidth = topAreaHeight * aspectRatio;

      // On mobile, cap screenLeftSide width to 30% of canvas width
      if (this.isMobile) {
        leftWidth = Math.min(leftWidth, canvasWidth * 0.3);
      }

      this.screenLeftSide.width = leftWidth;
    }

    const screenLeftWidth = this.screenLeftSide?.width || 0;

    // Position scrollContainer at top, will be offset by screenLeftWidth
    this.scrollContainer.y = 0;

    // Calculate door size to fill 76.1% height
    let totalDoorsWidth = 0;

    // Position and scale doors to fill the full height
    this.doors.forEach((door, index) => {
      // Scale door to fill 76.1% height
      const doorTextureHeight = door.doorAnimation.sprite.texture.height;
      const doorTextureWidth = door.doorAnimation.sprite.texture.width;
      const scale = topAreaHeight / doorTextureHeight;

      // Calculate actual door width after scaling
      const scaledDoorWidth = doorTextureWidth * scale;

      // Position door
      door.container.x = totalDoorsWidth + scaledDoorWidth / 2;
      door.container.y = topAreaHeight; // Anchor at bottom
      door.container.scale.set(scale);

      totalDoorsWidth += scaledDoorWidth;
    });

    // Position scroll container to start after screen left side
    const availableWidth = canvasWidth - screenLeftWidth;

    // Calculate scroll limits based on overflow percentage
    this.maxScrollOffset = 0; // Can't scroll right
    this.minScrollOffset = 0; // Default: no scroll needed

    if (totalDoorsWidth > availableWidth) {
      // Doors extend beyond screen
      const overflowWidth = totalDoorsWidth - availableWidth;
      this.minScrollOffset = -overflowWidth; // Can scroll left by the overflow amount
    }

    // Clamp scroll offset to limits
    this.scrollOffset = Math.max(
      this.minScrollOffset,
      Math.min(this.maxScrollOffset, this.scrollOffset),
    );

    // Position and scale guy character in screen left side area
    if (this.guyAnimation) {
      // Scale guy to fit within screen left side (about 60% of area)
      const guyTextureHeight = this.guyAnimation.sprite.texture.height;
      const guyScale = (topAreaHeight * 0.6) / guyTextureHeight;
      this.guyAnimation.sprite.scale.set(guyScale);

      this.guyAnimation.sprite.x = screenLeftWidth / 2;
      this.guyAnimation.sprite.y = topAreaHeight;
    }
  }

  /**
   * Resize lower background to fill bottom 24.4% area
   */
  private resizeLowerBackground(): void {
    if (!this.lowerBgSprite) return;

    const canvasWidth = this.app.screen.width;
    const canvasHeight = this.app.screen.height;
    const lowerAreaHeight = canvasHeight * 0.244; // 24.4% height

    // Position at bottom
    this.lowerBgSprite.x = canvasWidth / 2;
    this.lowerBgSprite.y = canvasHeight;

    // Scale to fill width and height
    this.lowerBgSprite.width = canvasWidth;
    this.lowerBgSprite.height = lowerAreaHeight;
  }

  /**
   * Reset all doors to initial closed state
   * Closes all doors, removes characters, resets coins to default
   */
  resetAllDoors(): void {
    if (!this.assets) return;

    const assets = this.assets;

    this.doors.forEach((door, index) => {
      // Reset door animation to closed (first frame)
      door.doorAnimation.stop();

      // Remove and destroy character animation
      if (door.characterAnimation) {
        door.characterAnimation.stop();
        door.characterAnimation.sprite.parent?.removeChild(
          door.characterAnimation.sprite,
        );
        door.characterAnimation.destroy();
        door.characterAnimation = null;
      }

      // Reset coin to default texture and color
      const data = this.doorData[index];
      if (data) {
        const defaultTexture = data.isLastDoor
          ? assets.multiplierYellow
          : assets.multiplierSilver;
        door.coinSprite.texture = defaultTexture;
        door.coinSprite.scale.set(1);
        door.coinText.style.fill = data.isLastDoor ? 0x6b4607 : 0x37393f;
        door.coinText.scale.set(1);
        door.coinText.visible = true;
      }

      // Reset monkey animation on last door
      if (data?.isLastDoor && door.monkeyAnimation) {
        door.monkeyAnimation.stop();
        door.monkeyAnimation.sprite.parent?.removeChild(
          door.monkeyAnimation.sprite,
        );
        door.monkeyAnimation.destroy();

        // Recreate original looping monkey
        const monkeyAnimation = new AnimatedSprite({
          frames: assets.monkeyFrames,
          fps: ANIMATION.MONKEY_ANIMATION_FPS,
          loop: true,
          slow: true,
        });
        monkeyAnimation.sprite.anchor.set(0.5);
        // Position monkey on the right side of the coin, lower down
        monkeyAnimation.sprite.x = 60;
        monkeyAnimation.sprite.y = door.coinSprite.y + 300;
        monkeyAnimation.play();
        door.container.addChild(monkeyAnimation.sprite);
        door.monkeyAnimation = monkeyAnimation;
      }
    });

    // Reset guy to standing animation and initial position
    if (this.guyAnimation && this.assets) {
      this.guyAnimation.stop();
      this.guyAnimation.frames = this.assets.guyStandingFrames;
      this.guyAnimation.loop = true;
      this.guyAnimation.reset();
      this.guyAnimation.play();

      // Reset guy position back to screen left side center
      const screenLeftWidth = this.screenLeftSide?.width || 0;
      this.guyAnimation.sprite.x = screenLeftWidth / 2;
      this.guyAnchorScrollOffset = null;
    }

    // Reset scroll position
    this.scrollOffset = 0;
  }

  /**
   * Play tuktuk animation: drives from left to right with bumpy road bounce
   */
  async playTuktukAnimation(): Promise<void> {
    if (!this.assets) return;

    const canvasWidth = this.app.screen.width;
    const canvasHeight = this.app.screen.height;
    const topAreaHeight = canvasHeight * 1.1;

    // Create tuktuk sprite
    const tuktuk = new PIXI.Sprite(this.assets.tuktuk);
    tuktuk.anchor.set(0.5, 1);

    // Scale tuktuk to ~40% of top area height
    const tuktukScale = (topAreaHeight * 0.9) / tuktuk.texture.height;
    tuktuk.scale.set(tuktukScale);

    // Start off-screen left
    const tuktukWidth = tuktuk.texture.width * tuktukScale;
    tuktuk.x = -tuktukWidth;
    tuktuk.y = topAreaHeight;

    this.app.stage.addChild(tuktuk);

    // Animate from left to right
    const duration = 3500; // ms
    const startX = -tuktukWidth;
    const endX = canvasWidth + tuktukWidth;
    const bounceAmplitude = 6; // pixels
    const bounceFrequency = 12; // oscillations during the full animation
    const startTime = Date.now();

    return new Promise((resolve) => {
      const animate = () => {
        const elapsed = Date.now() - startTime;
        const progress = Math.min(elapsed / duration, 1);

        // Linear horizontal movement
        tuktuk.x = startX + (endX - startX) * progress;

        // Subtle sine-wave vertical bounce for bumpy road effect
        tuktuk.y =
          topAreaHeight +
          Math.sin(progress * bounceFrequency * Math.PI * 2) * bounceAmplitude;

        if (progress < 1) {
          requestAnimationFrame(animate);
        } else {
          // Remove tuktuk from stage
          tuktuk.parent?.removeChild(tuktuk);
          tuktuk.destroy();
          resolve();
        }
      };

      animate();
    });
  }

  /**
   * Cleanup and destroy renderer
   */
  destroy(): void {
    // Clean up all animations
    this.doors.forEach((door) => {
      door.doorAnimation.destroy();
      door.characterAnimation?.destroy();
      door.monkeyAnimation?.destroy();
    });

    if (this.guyAnimation) {
      this.guyAnimation.destroy();
    }

    this.app.destroy(true, { children: true, texture: true });
  }
}
