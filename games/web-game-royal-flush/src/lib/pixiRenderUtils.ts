import * as PIXI from 'pixi.js';

import { ANIMATION, BONUS_MODE } from './constants';
import { getMultiplierColor } from './gameLogic';

export class PixiGameRenderer {
  app: PIXI.Application;

  // Containers
  backgroundContainer: PIXI.Container;
  bowlContainer: PIXI.Container;
  itemsContainer: PIXI.Container;
  particlesContainer: PIXI.Container;
  multiplierContainer: PIXI.Container;
  toiletSeatContainer: PIXI.Container;

  // Sprites and Graphics
  bgSprite: PIXI.Sprite | null = null;
  toiletSeatSprite: PIXI.Sprite | null = null;
  waterSprite: PIXI.Sprite | null = null;
  waterMask: PIXI.Graphics | null = null;
  bowlClipMask: PIXI.Graphics; // Container-level clip – keeps ALL bowl content inside the water circle
  bowlGraphics: PIXI.Graphics;
  bowlBorderGraphics: PIXI.Graphics; // Cached static border
  multiplierGraphics: PIXI.Graphics;
  multiplierText: PIXI.Text;
  winnerText: PIXI.Text;
  multiplierValueText: PIXI.Text;
  amountText: PIXI.Text;

  // Particle optimization
  particleTexture: PIXI.Texture | null = null;

  vortexAngle = 0;
  spinSpeedOverride: number | undefined = undefined;
  itemInsideCircle = false;
  itemInsideBowl = false;
  circleFreezeUntil = 0;
  maxRadius = 0;
  centerX = 0;
  centerY = 0;
  isMobile = false;

  // Impact effect state (Effect C)
  impactFlashAlpha = 0;
  impactFlashColor = 0x000000;
  impactScaleBoost = 0;

  constructor(app: PIXI.Application) {
    this.app = app;

    // Create containers in correct Z-order
    this.backgroundContainer = new PIXI.Container();
    this.bowlContainer = new PIXI.Container();
    this.itemsContainer = new PIXI.Container();
    this.particlesContainer = new PIXI.Container();
    this.multiplierContainer = new PIXI.Container();
    this.toiletSeatContainer = new PIXI.Container();

    // Add containers to stage in order
    this.app.stage.addChild(this.backgroundContainer);
    this.app.stage.addChild(this.bowlContainer);
    this.app.stage.addChild(this.itemsContainer);
    this.app.stage.addChild(this.multiplierContainer);
    this.app.stage.addChild(this.toiletSeatContainer);
    this.app.stage.addChild(this.particlesContainer); // Particles on top for visibility

    // Create graphics objects
    this.bowlGraphics = new PIXI.Graphics();
    this.bowlContainer.addChild(this.bowlGraphics);

    // Create static bowl border graphics (drawn once)
    this.bowlBorderGraphics = new PIXI.Graphics();
    this.bowlContainer.addChild(this.bowlBorderGraphics);

    // Bowl container clip mask – prevents water / border ring from showing
    // through the transparent outer edges of the toilet seat PNG.
    // This must be added to the stage (not bowlContainer) so PixiJS can
    // use it as a stencil mask for the container.
    this.bowlClipMask = new PIXI.Graphics();
    this.app.stage.addChild(this.bowlClipMask);
    this.bowlContainer.mask = this.bowlClipMask;

    this.multiplierGraphics = new PIXI.Graphics();
    this.multiplierContainer.addChild(this.multiplierGraphics);

    // Create multiplier text
    this.multiplierText = new PIXI.Text({
      text: '',
      style: {
        fontFamily: 'ClashDisplay, sans-serif',
        fontSize: 40,
        fontWeight: '600',
        fill: '#ffffff',
        align: 'center',
      },
    });
    this.multiplierText.anchor.set(0.5);
    this.multiplierContainer.addChild(this.multiplierText);

    // Create POO bonus text objects
    this.winnerText = new PIXI.Text({
      text: '',
      style: {
        fontFamily: 'ClashDisplay, sans-serif',
        fontSize: 24,
        fontWeight: '600',
        fill: '#ffffff',
        align: 'center',
      },
    });
    this.winnerText.anchor.set(0.5);
    this.winnerText.visible = false;
    this.multiplierContainer.addChild(this.winnerText);

    this.multiplierValueText = new PIXI.Text({
      text: '',
      style: {
        fontFamily: 'ClashDisplay, sans-serif',
        fontSize: 48,
        fontWeight: '700',
        fill: '#FFED28',
        align: 'center',
      },
    });
    this.multiplierValueText.anchor.set(0.5);
    this.multiplierValueText.visible = false;
    this.multiplierContainer.addChild(this.multiplierValueText);

    this.amountText = new PIXI.Text({
      text: '',
      style: {
        fontFamily: 'ClashDisplay, sans-serif',
        fontSize: 32,
        fontWeight: '600',
        fill: '#ffffff',
        align: 'center',
      },
    });
    this.amountText.anchor.set(0.5);
    this.amountText.visible = false;
    this.multiplierContainer.addChild(this.amountText);

    // Create particle texture once (optimization)
    this.createParticleTexture();
  }

  createParticleTexture(): void {
    const graphics = new PIXI.Graphics();
    graphics.circle(0, 0, 5);
    graphics.fill({ color: 0xffffff, alpha: 1 });

    // Generate texture with proper bounds
    const bounds = new PIXI.Rectangle(-5, -5, 10, 10);
    this.particleTexture = this.app.renderer.generateTexture({
      target: graphics,
      resolution: 2,
      frame: bounds,
    });
    graphics.destroy();
  }

  loadBackgroundImage(texture: PIXI.Texture): void {
    if (this.bgSprite) {
      this.bgSprite.destroy();
    }
    this.bgSprite = new PIXI.Sprite(texture);
    this.backgroundContainer.addChild(this.bgSprite);
    this.resizeBackground();
  }

  loadToiletSeat(texture: PIXI.Texture): void {
    if (this.toiletSeatSprite) {
      this.toiletSeatSprite.destroy();
    }
    this.toiletSeatSprite = new PIXI.Sprite(texture);
    this.toiletSeatSprite.anchor.set(0.5);
    this.toiletSeatContainer.addChild(this.toiletSeatSprite);
    this.resizeToiletSeat();
  }

  loadWaterImage(texture: PIXI.Texture): void {
    if (this.waterSprite) {
      this.waterSprite.destroy();
    }
    this.waterSprite = new PIXI.Sprite(texture);
    this.waterSprite.anchor.set(0.5);

    // Create mask for water
    if (!this.waterMask) {
      this.waterMask = new PIXI.Graphics();
      this.bowlContainer.addChild(this.waterMask);
    }

    this.bowlContainer.addChild(this.waterSprite);
  }

  private resizeBackground(): void {
    if (!this.bgSprite) return;

    const canvasWidth = this.app.screen.width;
    const canvasHeight = this.app.screen.height;
    const imgRatio = this.bgSprite.texture.width / this.bgSprite.texture.height;
    const canvasRatio = canvasWidth / canvasHeight;

    let renderW: number, renderH: number, renderX: number, renderY: number;

    if (canvasRatio > imgRatio) {
      renderW = canvasWidth;
      renderH = canvasWidth / imgRatio;
      renderX = 0;
      renderY = (canvasHeight - renderH) / 2;
    } else {
      renderH = canvasHeight;
      renderW = canvasHeight * imgRatio;
      renderY = 0;
      renderX = (canvasWidth - renderW) / 2;
    }

    this.bgSprite.width = renderW;
    this.bgSprite.height = renderH;
    this.bgSprite.x = renderX;
    this.bgSprite.y = renderY;
  }

  private resizeToiletSeat(): void {
    if (!this.toiletSeatSprite) return;

    const canvasWidth = this.app.screen.width;
    const canvasHeight = this.app.screen.height;
    const imgRatio =
      this.toiletSeatSprite.texture.width /
      this.toiletSeatSprite.texture.height;

    let renderW: number;
    let renderH: number;

    if (this.isMobile) {
      // Scale seat so the top/bottom of the rim always sit just outside the
      // canvas boundary (1.12× height).  This guarantees:
      //  – the bowl's vertical inner edges are ~0.3 % off-screen (always hidden)
      //  – the bowl's horizontal inner edges scale proportionally with the seat
      // No width-scaling branch needed – the bowlClipMask handles horizontal overflow.
      renderH = canvasHeight * 1.12;
      renderW = renderH * imgRatio;
    } else {
      // Desktop: original simple height-fit
      renderH = canvasHeight;
      renderW = renderH * imgRatio;
    }

    this.toiletSeatSprite.width = renderW;
    this.toiletSeatSprite.height = renderH;
    this.toiletSeatSprite.x = canvasWidth / 2;
    this.toiletSeatSprite.y = canvasHeight / 2;
  }

  resize(isMobile: boolean): void {
    const canvasWidth = this.app.screen.width;
    const canvasHeight = this.app.screen.height;

    this.centerX = canvasWidth / 2;
    this.centerY = canvasHeight / 2;

    this.isMobile = isMobile;

    if (isMobile) {
      // Derived from pixel-accurate measurement of the toilet-seat.png bowl opening:
      //   Bowl horizontal semi-axis = 340 px out of 686 px image width
      //   Seat rendered width       = canvasHeight × 1.12 × (686 / 590)
      //   Bowl horizontal radius    = seatRenderW × (340 / 686)
      //                             = canvasHeight × 1.12 × (340 / 590)
      //                             ≈ canvasHeight × 0.645
      // Using the horizontal axis (not the smaller vertical) is safe because
      // resizeToiletSeat scales the seat to 1.12× canvas height, which always
      // pushes the bowl's vertical inner edges ~0.3 % off-screen.
      this.maxRadius = canvasHeight * 0.645;
    } else {
      this.maxRadius = Math.min(canvasWidth, canvasHeight) * 0.52;
    }

    this.resizeBackground();
    this.resizeToiletSeat();

    // Ensure water is visible by setting initial size
    if (this.waterSprite) {
      this.waterSprite.width = this.maxRadius * 2;
      this.waterSprite.height = this.maxRadius * 2;
      this.waterSprite.x = this.centerX;
      this.waterSprite.y = this.centerY;
    }

    // Draw static bowl border once (optimization)
    this.drawStaticBowlBorder();
  }

  // Draw bowl border once, not every frame
  drawStaticBowlBorder(): void {
    this.bowlBorderGraphics.clear();

    // Bowl border
    this.bowlBorderGraphics.circle(this.centerX, this.centerY, this.maxRadius);
    this.bowlBorderGraphics.stroke({ width: 12, color: 0x222222 });
  }

  drawBowl(centerX: number, centerY: number, spinSpeed?: number): void {
    // Use custom spin speed if provided (for plunger animation), otherwise default
    this.vortexAngle +=
      spinSpeed !== undefined ? spinSpeed : ANIMATION.VORTEX_ROTATION_SPEED;

    // Update container-level clip mask every frame so it tracks the bowl circle.
    // This is the primary guard: nothing inside bowlContainer can render
    // outside this circle, so the dark border ring and water can never bleed
    // through the transparent outer areas of the toilet seat PNG.
    this.bowlClipMask.clear();
    this.bowlClipMask.circle(centerX, centerY, this.maxRadius);
    this.bowlClipMask.fill(0xffffff);

    // Draw water with rotation
    if (this.waterSprite && this.waterMask) {
      this.waterSprite.x = centerX;
      this.waterSprite.y = centerY;
      this.waterSprite.rotation = this.vortexAngle;
      this.waterSprite.width = this.maxRadius * 2;
      this.waterSprite.height = this.maxRadius * 2;

      // Update circular mask for water
      this.waterMask.clear();
      this.waterMask.circle(centerX, centerY, this.maxRadius);
      this.waterMask.fill(0xffffff);
      this.waterSprite.mask = this.waterMask;
    }

    // Draw drain only (border is static, drawn once in resize)
    this.bowlGraphics.clear();
    const drainRadius = this.maxRadius * 0.2;
    this.bowlGraphics.circle(centerX, centerY, drainRadius);
    this.bowlGraphics.fill({ color: 0x000000, alpha: 0.8 });
  }

  drawMultiplier(
    centerX: number,
    centerY: number,
    displayMultiplier: number,
    activeItemsCount: number,
    lastWinMultiplier: number,
    hasPlacedFirstBet: boolean,
    isMobile?: boolean,
    isTablet?: boolean,
    showWinnerDisplay?: boolean,
    pooItem?: { outcome: number; betAmount: number } | null,
  ): void {
    this.multiplierGraphics.clear();

    // Only show READY if no bet has ever been placed
    if (!hasPlacedFirstBet && activeItemsCount === 0) {
      const circleRadius = this.maxRadius * 0.15; // reduced from 0.2 to 0.15 (around 25%)

      // Draw black background with 80% opacity
      this.multiplierGraphics.circle(centerX, centerY, circleRadius);
      this.multiplierGraphics.fill({ color: 0x000000, alpha: 0.6 });

      // Draw circle border
      this.multiplierGraphics.circle(centerX, centerY, circleRadius);
      this.multiplierGraphics.stroke({ width: 4, color: 0x333333 });

      this.multiplierText.text = 'READY';
      this.multiplierText.style.fontSize = isMobile ? 16 : 20;
      this.multiplierText.style.fill = 'rgba(255, 255, 255, 0.5)';
      this.multiplierText.x = centerX;
      this.multiplierText.y = centerY;
      this.multiplierText.visible = true;
      this.winnerText.visible = false;
      this.multiplierValueText.visible = false;
      this.amountText.visible = false;
      return;
    }

    // Pulsating scale effect
    const pulseTime = Date.now() / 400;
    const pulseAmplitude = this.itemInsideBowl ? 0.15 : 0.08;
    const pulseScale =
      1.08 - pulseAmplitude + Math.sin(pulseTime) * pulseAmplitude;

    const col = parseInt(
      getMultiplierColor(displayMultiplier).replace('#', ''),
      16,
    );
    const colHex = getMultiplierColor(displayMultiplier);

    // REMOVED OUTER GLOW BUT KEEPING IT AS COMMENT
    // Draw outer glow - decreased size by 15% to match new multiplier circle size
    // added pulse scale to avoid background leak when multiplier circle is small
    // const glowRadius = (isMobile ? FLOATER.SIZE_MOBILE : FLOATER.SIZE) * 0.75;
    //     this.multiplierGraphics.circle(centerX, centerY, glowRadius * pulseScale);
    //     this.multiplierGraphics.fill({
    //       color: col,
    //       alpha: colHex === COLORS.low ? 0.2 : 0.3, // slightly increase glow opacity for pink color (low risk state) to improve visibility
    //     });

    // Use larger circle for winner display
    const baseCircleRadius = this.maxRadius * 0.225;
    let circleRadius: number;
    if (showWinnerDisplay && pooItem) {
      circleRadius = baseCircleRadius * 1.8; // 80% larger circle for winner display
    } else {
      circleRadius = baseCircleRadius * 0.9; // 10% smaller when no item
    }

    // REMOVED COLOURED BG BUT KEEPING IT AS COMMENT
    // const baseBgAlpha = colHex === COLORS.low ? 0.6 : 0.7; // slightly increase bgAlpha for pink color (low risk state) to improve visibility
    // Draw black background — increase opacity when an item is closer to center
    // const bgAlpha = this.itemInsideCircle
    //   ? 0.9
    //   : this.itemInsideBowl
    //     ? 0.5
    //     : baseBgAlpha;
    // this.multiplierGraphics.circle(centerX, centerY, circleRadius * pulseScale);
    // this.multiplierGraphics.fill({ color: 0x000000, alpha: bgAlpha });
    // Draw colored circle background with opacity
    // this.multiplierGraphics.circle(centerX, centerY, circleRadius * pulseScale);
    // this.multiplierGraphics.fill({ color: col, alpha: 0.25 });

    const isLit = this.impactFlashAlpha > 0;

    // Black base fill, matches ready-state look when not lit
    this.multiplierGraphics.circle(centerX, centerY, circleRadius * pulseScale);
    this.multiplierGraphics.fill({ color: 0x000000, alpha: 0.6 });

    // When an item hits the center, light up the bg with the multiplier color.
    // Alpha rides impactFlashAlpha so the tint fades back to black automatically.
    if (isLit) {
      this.multiplierGraphics.circle(
        centerX,
        centerY,
        circleRadius * pulseScale,
      );
      this.multiplierGraphics.fill({
        color: this.impactFlashColor,
        alpha: this.impactFlashAlpha * 0.6,
      });
    }

    // Border: multiplier color while lit, gray otherwise (ready-state look)
    const borderColor = isLit ? this.impactFlashColor : 0x333333;
    const borderWidth =
      showWinnerDisplay && pooItem
        ? 8
        : isLit
          ? 4 + this.impactFlashAlpha * ANIMATION.IMPACT_BORDER_EXTRA_WIDTH
          : 4;
    this.multiplierGraphics.circle(centerX, centerY, circleRadius * pulseScale);
    this.multiplierGraphics.stroke({ width: borderWidth, color: borderColor });

    // Show POO bonus display or normal multiplier
    if (showWinnerDisplay && pooItem) {
      // Hide normal multiplier text
      this.multiplierText.visible = false;

      // Enhanced scale for winner display
      const winnerScale = pulseScale * BONUS_MODE.WINNER_TEXT_SCALE;

      // Show WINNER text
      this.winnerText.visible = true;
      this.winnerText.text = 'WINNER';
      this.winnerText.style.fontSize = isMobile ? 20 : 35;
      this.winnerText.style.fill = '#ffffff';
      this.winnerText.x = centerX;
      this.winnerText.y = centerY - (isMobile ? 40 : 80);
      this.winnerText.scale.set(winnerScale);

      // Show multiplier value
      this.multiplierValueText.visible = true;
      this.multiplierValueText.text = pooItem.outcome.toFixed(1) + 'x';
      this.multiplierValueText.style.fontSize = isMobile ? 36 : 70;
      this.multiplierValueText.style.fill = colHex;
      this.multiplierValueText.style.dropShadow = {
        alpha: 1,
        angle: 0,
        blur: 0,
        color: colHex,
        distance: 0,
      };
      this.multiplierValueText.x = centerX;
      this.multiplierValueText.y = centerY;
      this.multiplierValueText.scale.set(winnerScale);

      // Show amount
      this.amountText.visible = true;
      const winAmount = pooItem.betAmount * pooItem.outcome;
      this.amountText.text = '$' + winAmount.toFixed(2);
      this.amountText.style.fontSize = isMobile ? 20 : 35;
      this.amountText.style.fill = '#ffffff';
      this.amountText.x = centerX;
      this.amountText.y = centerY + (isMobile ? 36 : 100);
      this.amountText.scale.set(winnerScale);
    } else {
      // Normal multiplier display
      this.multiplierText.visible = true;
      this.winnerText.visible = false;
      this.multiplierValueText.visible = false;
      this.amountText.visible = false;

      this.multiplierText.text = displayMultiplier.toFixed(2) + 'x';
      const [baseFontSize, bowlFontSize] = isMobile
        ? [24, 28]
        : isTablet
          ? [28, 32]
          : [32, 40];
      let fontSize = this.itemInsideBowl ? bowlFontSize : baseFontSize;

      const isFrozen = Date.now() <= this.circleFreezeUntil;

      // Impact: boost font size for the entire freeze duration
      if (isFrozen) {
        fontSize = Math.round(fontSize * ANIMATION.IMPACT_FONT_SCALE);
      }

      this.multiplierText.style.fontSize = fontSize;
      this.multiplierText.style.fill = col;

      // Impact: glow effect during scale boost, no glow otherwise
      const glowBlur =
        this.impactScaleBoost > ANIMATION.IMPACT_GLOW_THRESHOLD
          ? ANIMATION.IMPACT_GLOW_MAX_BLUR * this.impactScaleBoost
          : 0;
      this.multiplierText.style.dropShadow = {
        alpha: 1,
        angle: 0,
        blur: glowBlur,
        color: colHex,
        distance: 0,
      };

      this.multiplierText.x = centerX;
      this.multiplierText.y = centerY;

      // During freeze: no idle pulsation, only decaying impact boost.
      // Otherwise: normal pulsation + any residual boost.
      const boostScale = 1 + this.impactScaleBoost;
      this.multiplierText.scale.set(
        isFrozen ? boostScale : pulseScale * boostScale,
      );
    }
  }

  triggerImpact(color: number): void {
    this.impactFlashAlpha = 1.0;
    this.impactFlashColor = color;
    this.impactScaleBoost = ANIMATION.IMPACT_SCALE_BOOST;
  }

  updateImpactDecay(): void {
    if (this.impactFlashAlpha > 0) {
      this.impactFlashAlpha -= ANIMATION.IMPACT_FLASH_DECAY;
      if (this.impactFlashAlpha < 0) this.impactFlashAlpha = 0;
    }
    if (this.impactScaleBoost > 0) {
      this.impactScaleBoost *= ANIMATION.IMPACT_SCALE_DECAY;
      if (this.impactScaleBoost < ANIMATION.IMPACT_SCALE_CLEAR_THRESHOLD)
        this.impactScaleBoost = 0;
    }
  }

  hideMultiplier(): void {
    // Clear the multiplier graphics
    this.multiplierGraphics.clear();
    // Hide all text elements
    this.multiplierText.visible = false;
    this.winnerText.visible = false;
    this.multiplierValueText.visible = false;
    this.amountText.visible = false;
  }

  destroy(): void {
    this.app.destroy(true, { children: true, texture: true });
  }
}
