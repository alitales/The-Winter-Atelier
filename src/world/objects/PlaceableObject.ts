import {
  Container,
  Graphics,
  Sprite,
  type Texture,
  type Ticker,
} from 'pixi.js';

import type {
  GridPosition,
} from '../isometric/IsometricCoordinates';

import type {
  DecorationStyle,
} from '../../data/objects/ObjectCatalog';

interface ScreenPosition {
  x: number;
  y: number;
}

interface AnimatedLight {
  graphic: Graphics;
  phase: number;
  speed: number;
}

interface RisingPuff {
  graphic: Graphics;
  offset: number;
  xDrift: number;
  riseSpan: number;
}

export class PlaceableObject {
  readonly container = new Container();

  private readonly sprite: Sprite;
  private readonly shadow = new Graphics();

  private readonly glowLayer = new Container();
  private readonly decorationLayer = new Container();
  private readonly selectionGraphic = new Graphics();

  private readonly ticker: Ticker;
  private readonly baseAlpha: number;

  private readonly animatedLights: AnimatedLight[] = [];
  private readonly risingPuffs: RisingPuff[] = [];

  private decorationStyle: DecorationStyle;
  private isCenteredIso: boolean;
  private isAnimating = false;

  private lampGlow: Graphics | null = null;
  private fireGlow: Graphics | null = null;
  private fireFlame: Graphics | null = null;
  private giftGlow: Graphics | null = null;
  private giftLid: Container | null = null;
  private giftLidBaseY = 0;

  private star: Graphics | null = null;
  private ambiencePulse: Graphics | null = null;

  private elapsed = 0;

  private readonly animate = (ticker: Ticker): void => {
    this.elapsed += ticker.deltaTime;

    for (const light of this.animatedLights) {
      const intensity =
        (Math.sin(
          this.elapsed * 0.08 * light.speed + light.phase,
        ) + 1) / 2;

      light.graphic.alpha = 0.45 + intensity * 0.55;
      light.graphic.scale.set(0.85 + intensity * 0.25);
    }

    if (this.star) {
      const pulse =
        (Math.sin(this.elapsed * 0.065) + 1) / 2;

      this.star.alpha = 0.7 + pulse * 0.3;
      this.star.scale.set(0.88 + pulse * 0.24);
      this.star.rotation = Math.sin(this.elapsed * 0.025) * 0.1;
    }

    if (this.lampGlow) {
      this.lampGlow.alpha =
        0.65 + Math.sin(this.elapsed * 0.045) * 0.2;
    }

    if (this.fireGlow && this.fireFlame) {
      const flicker =
        Math.sin(this.elapsed * 0.19) * 0.5 +
        Math.sin(this.elapsed * 0.31) * 0.5;
      this.fireGlow.alpha = 0.72 + flicker * 0.18;
      this.fireFlame.scale.set(
        0.94 + flicker * 0.08,
        0.92 + flicker * 0.14,
      );
    }

    if (this.ambiencePulse) {
      const wave = (Math.sin(this.elapsed * 0.04) + 1) / 2;
      this.ambiencePulse.alpha = 0.28 + wave * 0.42;
      this.ambiencePulse.scale.set(0.92 + wave * 0.14);
    }

    for (const puff of this.risingPuffs) {
      const cycle = ((this.elapsed * 0.0045 + puff.offset) % 1 + 1) % 1;
      puff.graphic.position.set(
        Math.sin(cycle * Math.PI * 2 + puff.offset * 6) * puff.xDrift,
        -cycle * puff.riseSpan,
      );
      const fade = Math.sin(cycle * Math.PI);
      puff.graphic.alpha = fade * 0.55;
      puff.graphic.scale.set(0.75 + cycle * 0.5);
    }

    const giftPhase = (this.elapsed % 480) / 480;
    let opening = 0;

    if (giftPhase > 0.72 && giftPhase < 0.9) {
      const progress = (giftPhase - 0.72) / 0.18;
      opening = Math.sin(progress * Math.PI);
    }

    if (this.giftLid) {
      this.giftLid.rotation = -0.85 * opening;
      this.giftLid.position.y =
        this.giftLidBaseY - opening * 5;
    }

    if (this.giftGlow) {
      this.giftGlow.alpha = opening * 0.85;
    }
  };

  constructor(
    position: GridPosition,
    screenPosition: ScreenPosition,
    texture: Texture,
    ticker: Ticker,
    isPreview = false,
    decorationStyle: DecorationStyle = 'tree-lights',
    objectScale = 1,
    isCenteredIso = false,
  ) {
    this.ticker = ticker;
    this.baseAlpha = isPreview ? 0.72 : 1;
    this.decorationStyle = decorationStyle;
    this.isCenteredIso = isCenteredIso;

    this.container.label = isPreview
      ? 'placement-preview'
      : `object-${position.column}-${position.row}`;

    this.container.alpha = this.baseAlpha;

    this.sprite = new Sprite(texture);

    this.sprite.scale.set(objectScale);
    this.shadow.scale.set(objectScale);
    this.glowLayer.scale.set(objectScale);
    this.decorationLayer.scale.set(objectScale);

    this.selectionGraphic
      .moveTo(0, -16)
      .lineTo(32, 0)
      .lineTo(0, 16)
      .lineTo(-32, 0)
      .closePath()
      .fill({ color: 0xffd166, alpha: 0.12 })
      .stroke({ color: 0xffd166, width: 2 });

    this.selectionGraphic.visible = false;

    this.container.addChild(
      this.shadow,
      this.glowLayer,
      this.sprite,
      this.decorationLayer,
      this.selectionGraphic,
    );

    this.setPosition(position, screenPosition);
    this.updateAnchorAndShadow(texture);
    this.createDecorations(texture);
    this.syncAnimationLoop();
  }

  setPosition(
    _position: GridPosition,
    screenPosition: ScreenPosition,
  ): void {
    this.container.position.set(
      Math.round(screenPosition.x),
      Math.round(screenPosition.y),
    );

    this.container.zIndex = Math.round(screenPosition.y * 10);
  }

  setTexture(
    texture: Texture,
    decorationStyle: DecorationStyle = this.decorationStyle,
    objectScale = 1,
    isCenteredIso = this.isCenteredIso,
  ): void {
    this.sprite.texture = texture;
    this.isCenteredIso = isCenteredIso;

    this.sprite.scale.set(objectScale);
    this.shadow.scale.set(objectScale);
    this.glowLayer.scale.set(objectScale);
    this.decorationLayer.scale.set(objectScale);

    this.decorationStyle = decorationStyle;

    this.clearDecorations();
    this.updateAnchorAndShadow(texture);
    this.createDecorations(texture);
    this.syncAnimationLoop();
  }

  setSelected(selected: boolean): void {
    this.selectionGraphic.visible = selected;
  }

  setPlacementValid(valid: boolean): void {
    this.container.alpha = valid
      ? this.baseAlpha
      : this.baseAlpha * 0.45;
  }

  setVisible(visible: boolean): void {
    this.container.visible = visible;
  }

  destroy(): void {
    if (this.isAnimating) {
      this.ticker.remove(this.animate);
      this.isAnimating = false;
    }

    this.animatedLights.length = 0;
    this.risingPuffs.length = 0;

    this.container.destroy({
      children: true,
    });
  }

  private shouldAnimate(style: DecorationStyle): boolean {
    return (
      style === 'tree-lights' ||
      style === 'holiday-garland' ||
      style === 'street-lamp' ||
      style === 'fireplace-fire' ||
      style === 'steam-warmth' ||
      style === 'cozy-ambience' ||
      style === 'gift-animation'
    );
  }

  private syncAnimationLoop(): void {
    const needsAnimation = this.shouldAnimate(this.decorationStyle);

    if (needsAnimation && !this.isAnimating) {
      this.ticker.add(this.animate);
      this.isAnimating = true;
    } else if (!needsAnimation && this.isAnimating) {
      this.ticker.remove(this.animate);
      this.isAnimating = false;
    }
  }

  private updateAnchorAndShadow(texture: Texture): void {
    if (this.decorationStyle === 'foundation') {
      this.sprite.anchor.set(0.5, 0.5);
      this.createFoundationBase();
      return;
    }

    if (this.decorationStyle === 'rug' || this.isCenteredIso) {
      this.sprite.anchor.set(0.5, 0.5);
      this.shadow.clear();
      return;
    }

    this.sprite.anchor.set(0.5, 0.92);
    this.createShadow(texture);
  }

  private createFoundationBase(): void {
    this.shadow.clear();
    this.shadow.position.set(0, 0);

    this.shadow
      .poly([
        0, -14,
        33, 2,
        0, 21,
        -33, 2,
      ])
      .fill({ color: 0x0f1a26, alpha: 0.24 });

    this.shadow
      .poly([
        -31, 0,
        0, 15,
        0, 19,
        -31, 4,
      ])
      .fill(0x556669);

    this.shadow
      .poly([
        0, 15,
        31, 0,
        31, 4,
        0, 19,
      ])
      .fill(0x3f4e52);
  }

  private createShadow(texture: Texture): void {
    this.shadow.clear();

    this.shadow
      .ellipse(
        0,
        0,
        texture.width * 0.25,
        texture.height * 0.045,
      )
      .fill({
        color: 0x101b2b,
        alpha: 0.24,
      });

    this.shadow.position.set(
      0,
      texture.height * 0.035,
    );
  }

  private createDecorations(texture: Texture): void {
    switch (this.decorationStyle) {
      case 'tree-lights':
        this.createChristmasDecorations(texture);
        break;

      case 'holiday-garland':
        this.createHolidayGarlandDecorations();
        break;

      case 'street-lamp':
        this.createStreetLampGlow(texture);
        break;

      case 'fireplace-fire':
        this.createFireplaceGlow();
        break;

      case 'steam-warmth':
        this.createSteamWarmth();
        break;

      case 'cozy-ambience':
        this.createCozyAmbience();
        break;

      case 'gift-animation':
        this.createGiftAnimation(texture);
        break;

      case 'foundation':
      case 'rug':
      case 'none':
        break;
    }
  }

  private createHolidayGarlandDecorations(): void {
    const colors = [0xff5c65, 0xffd166, 0x75d5ff, 0x85e09b];
    const positions = [
      { x: -14, y: -38 },
      { x: -5, y: -35 },
      { x: 5, y: -35 },
      { x: 14, y: -38 },
    ];

    positions.forEach((pt, idx) => {
      const color = colors[idx % colors.length]!;
      const bulb = new Graphics();
      bulb.circle(0, 0, 3.4).fill({ color, alpha: 0.18 });
      bulb.circle(0, 0, 1.7).fill(color);
      bulb.position.set(pt.x, pt.y);
      this.decorationLayer.addChild(bulb);

      this.animatedLights.push({
        graphic: bulb,
        phase: idx * 1.25,
        speed: 0.9 + (idx % 2) * 0.25,
      });
    });

    const star = new Graphics();
    star.circle(0, 0, 5).fill({ color: 0xffe07d, alpha: 0.18 });
    star
      .rect(-1, -4, 2, 8)
      .rect(-4, -1, 8, 2)
      .rect(-2, -2, 4, 4)
      .fill(0xffe18a);
    star.position.set(0, -48);

    this.star = star;
    this.decorationLayer.addChild(star);
  }

  private createSteamWarmth(): void {
    const puffOffsets = [0, 0.33, 0.66];
    puffOffsets.forEach((offset, idx) => {
      const puff = new Graphics();
      puff.circle(0, 0, 3.2).fill({ color: 0xf7fbff, alpha: 0.45 });
      puff.position.set(0, -24);
      this.decorationLayer.addChild(puff);

      this.risingPuffs.push({
        graphic: puff,
        offset,
        xDrift: 3.5 + idx * 0.8,
        riseSpan: 14,
      });
    });
  }

  private createCozyAmbience(): void {
    const pulse = new Graphics();
    pulse.circle(0, 0, 12).fill({ color: 0xffd278, alpha: 0.14 });
    pulse.circle(0, 0, 5).fill({ color: 0xfff0b8, alpha: 0.28 });
    pulse.position.set(0, -26);

    this.ambiencePulse = pulse;
    this.glowLayer.addChild(pulse);
  }

  private createFireplaceGlow(): void {
    const glow = new Graphics();

    glow.circle(0, 0, 52).fill({ color: 0xff8c3a, alpha: 0.08 });
    glow.circle(0, 0, 30).fill({ color: 0xffb347, alpha: 0.14 });
    glow.circle(0, 0, 14).fill({ color: 0xffe08a, alpha: 0.22 });
    glow.position.set(0, -14);

    this.fireGlow = glow;
    this.glowLayer.addChild(glow);

    const flame = new Graphics();
    flame.rect(-7, -11, 14, 11).fill(0xe85d2a);
    flame.rect(-5, -14, 10, 11).fill(0xff9f38);
    flame.rect(-3, -9, 6, 7).fill(0xffe680);
    flame.position.set(0, -10);

    this.fireFlame = flame;
    this.decorationLayer.addChild(flame);
  }

  private createChristmasDecorations(texture: Texture): void {
    const rawHeight = texture.height;
    const scaleFactor =
      rawHeight >= 220 ? 1.25 : rawHeight >= 185 ? 1.0 : 0.78;

    const treeBottomY = -10;
    const foliageHeight = 44 * scaleFactor;
    const treeTopY = treeBottomY - foliageHeight;

    const tiers = [
      { yRatio: 0.34, halfWidth: 7 * scaleFactor },
      { yRatio: 0.60, halfWidth: 11.5 * scaleFactor },
      { yRatio: 0.85, halfWidth: 16 * scaleFactor },
    ];

    const colors = [
      0xff5c65,
      0xffd166,
      0x75d5ff,
      0x85e09b,
      0xff8db7,
    ];

    const garland = new Graphics();
    let lightIndex = 0;

    for (const tier of tiers) {
      const baseY = treeTopY + foliageHeight * tier.yRatio;
      const droop = 2.2 * scaleFactor;

      for (let step = 0; step <= 8; step++) {
        const t = step / 8;
        const x = -tier.halfWidth + 2 * tier.halfWidth * t;
        const y = baseY + Math.sin(t * Math.PI) * droop;

        if (step === 0) {
          garland.moveTo(x, y);
        } else {
          garland.lineTo(x, y);
        }
      }

      garland.stroke({
        color: 0xe6be6a,
        width: 1.1,
        alpha: 0.65,
      });

      for (let step = 1; step < 8; step += 2) {
        const t = step / 8;
        const x = -tier.halfWidth + 2 * tier.halfWidth * t;
        const y = baseY + Math.sin(t * Math.PI) * droop;
        const color = colors[lightIndex % colors.length]!;

        const bulb = new Graphics();
        bulb.circle(0, 0, 2.8 * scaleFactor).fill({ color, alpha: 0.14 });
        bulb.circle(0, 0, 1.5 * scaleFactor).fill(color);
        bulb.position.set(x, y);

        this.decorationLayer.addChild(bulb);

        this.animatedLights.push({
          graphic: bulb,
          phase: lightIndex * 1.15,
          speed: 0.85 + (lightIndex % 3) * 0.25,
        });

        lightIndex++;
      }
    }

    this.decorationLayer.addChild(garland);

    const star = new Graphics();
    star.circle(0, 0, 4.5 * scaleFactor).fill({ color: 0xffe07d, alpha: 0.14 });
    star
      .rect(-1, -3.5, 2, 7)
      .rect(-3.5, -1, 7, 2)
      .rect(-2, -2, 4, 4)
      .fill(0xffe18a);
    star.rect(-1, -1, 2, 2).fill(0xfffbe0);
    star.position.set(0, treeTopY - 2);

    this.star = star;
    this.decorationLayer.addChild(star);
  }

  private createStreetLampGlow(texture: Texture): void {
    const glow = new Graphics();
    const radius = this.isCenteredIso ? 44 : texture.width * 0.55;

    glow.circle(0, 0, radius).fill({ color: 0xffc66d, alpha: 0.08 });
    glow.circle(0, 0, radius * 0.65).fill({ color: 0xffc66d, alpha: 0.14 });
    glow.circle(0, 0, radius * 0.32).fill({ color: 0xffe1a0, alpha: 0.22 });

    glow.position.set(
      0,
      this.isCenteredIso ? -46 : -texture.height * 0.65,
    );

    this.lampGlow = glow;
    this.glowLayer.addChild(glow);
  }

  private createGiftAnimation(texture: Texture): void {
    const width = texture.width;
    const height = texture.height;

    const glow = new Graphics();
    glow.circle(0, 0, width * 0.28).fill({ color: 0xffd166, alpha: 0.20 });
    glow.position.set(0, -height * 0.78);

    this.giftGlow = glow;
    this.glowLayer.addChild(glow);

    const lid = new Container();
    lid.position.set(0, -height * 0.78);

    const lidGraphic = new Graphics();
    lidGraphic
      .rect(-width * 0.24, -height * 0.055, width * 0.48, height * 0.11)
      .fill(0xc9344c);

    lidGraphic
      .rect(-width * 0.035, -height * 0.055, width * 0.07, height * 0.11)
      .fill(0xffd166);

    lidGraphic
      .rect(-width * 0.27, -height * 0.055, width * 0.54, height * 0.035)
      .fill(0xffd166);

    lid.addChild(lidGraphic);

    this.giftLid = lid;
    this.giftLidBaseY = lid.position.y;
    this.decorationLayer.addChild(lid);
  }

  private clearDecorations(): void {
    for (const child of this.decorationLayer.removeChildren()) {
      child.destroy({ children: true });
    }

    for (const child of this.glowLayer.removeChildren()) {
      child.destroy({ children: true });
    }

    this.animatedLights.length = 0;
    this.risingPuffs.length = 0;
    this.lampGlow = null;
    this.fireGlow = null;
    this.fireFlame = null;
    this.giftGlow = null;
    this.giftLid = null;
    this.star = null;
    this.ambiencePulse = null;
  }
}