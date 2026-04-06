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
      characterAnimation: AnimatedSprite | null;
      monkeyAnimation: AnimatedSprite | null;
    }
  > = new Map();

  // Guy character
  guyAnimation: AnimatedSprite | null = null;

  // Game state
  centerX = 0;
  centerY = 0;
  isMobile = false;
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

      // Create multiplier coin (default: silver for regular doors, gold for last door)
      const coinTexture = data.isLastDoor
        ? assets.multiplierYellowBanana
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
        monkeyAnimation.sprite.y = -200;
        monkeyAnimation.play();
        doorContainer.addChild(monkeyAnimation.sprite);
      }

      this.scrollContainer.addChild(doorContainer);

      this.doors.set(index, {
        container: doorContainer,
        doorAnimation,
        coinSprite,
        coinText,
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

    this.scrollContainer.on('pointerdown', (event) => {
      this.isDragging = true;
      startX = event.globalX;
      startScrollX = this.scrollOffset;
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

    const isLastDoor = this.doorData[doorIndex].isLastDoor;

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

    // If last door and win, play monkey win animation
    if (isLastDoor && isWin && door.monkeyAnimation) {
      // Stop looping monkey animation
      door.monkeyAnimation.stop();

      // Play monkey win animation
      const monkeyWinAnimation = new AnimatedSprite({
        frames: this.assets.monkeyWinFrames,
        fps: ANIMATION.MONKEY_ANIMATION_FPS,
        loop: false,
        slow: true,
      });
      monkeyWinAnimation.sprite.anchor.set(0.5);
      monkeyWinAnimation.sprite.y = -200;
      monkeyWinAnimation.play();

      // Replace monkey animation
      door.monkeyAnimation.sprite.parent?.removeChild(
        door.monkeyAnimation.sprite,
      );
      door.container.addChild(monkeyWinAnimation.sprite);
      door.monkeyAnimation = monkeyWinAnimation;
    }

    // Animate guy
    console.log('[OpenDoor] About to play guy animation, isWin:', isWin);
    if (isWin) {
      await this.playGuyWalkingPass();
    } else {
      await this.playGuyWalkingFail();
    }
    console.log('[OpenDoor] Guy animation completed');
  }

  /**
   * Flip multiplier coin with color change
   */
  private async flipCoin(doorIndex: number, isWin: boolean): Promise<void> {
    const door = this.doors.get(doorIndex);
    if (!door || !this.assets) return;

    const isLastDoor = this.doorData[doorIndex].isLastDoor;

    // Determine target texture based on win/lose
    let targetTexture: PIXI.Texture;
    let targetColor: number;

    if (isLastDoor) {
      // Last door stays gold (yellow banana)
      targetTexture = this.assets.multiplierYellowBanana;
      targetColor = 0x6b4607;
    } else if (isWin) {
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

    return new Promise((resolve) => {
      const animateFlip = () => {
        const elapsed = Date.now() - startTime;
        const progress = Math.min(elapsed / flipDuration, 1);

        // Scale X for flip effect (flip from one side to another)
        const scaleX = Math.cos(progress * Math.PI);
        door.coinSprite.scale.x = scaleX;
        door.coinText.scale.x = scaleX;

        // Switch texture at midpoint (when coin is edge-on)
        if (progress > 0.5 && door.coinSprite.texture !== targetTexture) {
          door.coinSprite.texture = targetTexture;
          door.coinText.style.fill = targetColor;
        }

        if (progress < 1) {
          requestAnimationFrame(animateFlip);
        } else {
          door.coinSprite.scale.x = 1;
          door.coinText.scale.x = 1;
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

    // Reset to standing
    this.guyAnimation.frames = this.assets.guyStandingFrames;
    this.guyAnimation.loop = true;
    this.guyAnimation.reset();
    this.guyAnimation.play();
    console.log('[GuyAnimation] Reset to standing animation');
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

    // Update guy animation
    if (this.guyAnimation) {
      this.guyAnimation.update(deltaMS);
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
      this.screenLeftSide.width = topAreaHeight * aspectRatio;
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
          ? assets.multiplierYellowBanana
          : assets.multiplierSilver;
        door.coinSprite.texture = defaultTexture;
        door.coinSprite.scale.set(1);
        door.coinText.style.fill = data.isLastDoor ? 0x6b4607 : 0x37393f;
        door.coinText.scale.set(1);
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
        monkeyAnimation.sprite.y = -200;
        monkeyAnimation.play();
        door.container.addChild(monkeyAnimation.sprite);
        door.monkeyAnimation = monkeyAnimation;
      }
    });

    // Reset guy to standing animation
    if (this.guyAnimation && this.assets) {
      this.guyAnimation.stop();
      this.guyAnimation.frames = this.assets.guyStandingFrames;
      this.guyAnimation.loop = true;
      this.guyAnimation.reset();
      this.guyAnimation.play();
    }

    // Reset scroll position
    this.scrollOffset = 0;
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
