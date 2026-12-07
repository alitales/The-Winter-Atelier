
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

  private decorationStyle: DecorationStyle;

  private lampGlow: Graphics | null = null;
  private giftGlow: Graphics | null = null;
  private giftLid: Container | null = null;
  private giftLidBaseY = 0;

  private star: Graphics | null = null;

  private elapsed = 0;

  private readonly animate = (ticker: Ticker): void => {
    this.elapsed += ticker.deltaTime;

    // Christmas tree lights.
    for (const light of this.animatedLights) {
      const intensity =
        (Math.sin(
          this.elapsed * 0.075 * light.speed + light.phase,
        ) + 1) / 2;

      light.graphic.alpha = 0.65 + intensity * 0.35;

      const scale = 0.85 + intensity * 0.2;

      light.graphic.scale.set(scale);
    }

    // Tree topper.
    if (this.star) {
      const pulse =
        (Math.sin(this.elapsed * 0.055) + 1) / 2;

      this.star.alpha = 0.7 + pulse * 0.3;
      this.star.scale.set(0.9 + pulse * 0.2);
    }

    // Warm street lamp light.
    if (this.lampGlow) {
      this.lampGlow.alpha =
        0.72 + Math.sin(this.elapsed * 0.035) * 0.12;
    }

    // Gift opening animation.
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
  ) {
    this.ticker = ticker;
    this.baseAlpha = isPreview ? 0.7 : 1;
    this.decorationStyle = decorationStyle;

    this.container.label = isPreview
      ? 'placement-preview'
      : `object-${position.column}-${position.row}`;

    this.container.alpha = this.baseAlpha;

    this.sprite = new Sprite(texture);

    this.sprite.anchor.set(0.5, 0.92);
    this.sprite.scale.set(objectScale);

    this.shadow.scale.set(objectScale);
    this.glowLayer.scale.set(objectScale);
    this.decorationLayer.scale.set(objectScale);

    // Ground shadow.
    this.createShadow(texture);

    // Selection indicator.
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

    this.createDecorations(texture);

    this.ticker.add(this.animate);
  }

  setPosition(
    position: GridPosition,
    screenPosition: ScreenPosition,
  ): void {
    this.container.position.set(
      screenPosition.x,
      screenPosition.y,
    );

    this.container.zIndex = position.column + position.row;
  }

  setTexture(
    texture: Texture,
    decorationStyle: DecorationStyle = this.decorationStyle,
    objectScale = 1,
  ): void {
    this.sprite.texture = texture;

    this.sprite.scale.set(objectScale);
    this.shadow.scale.set(objectScale);
    this.glowLayer.scale.set(objectScale);
    this.decorationLayer.scale.set(objectScale);

    this.decorationStyle = decorationStyle;

    this.clearDecorations();
    this.createShadow(texture);
    this.createDecorations(texture);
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
    this.ticker.remove(this.animate);

    this.animatedLights.length = 0;

    this.container.destroy({
      children: true,
    });
  }

  // Soft ground shadow.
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

      case 'street-lamp':
        this.createStreetLampGlow(texture);
        break;

      case 'gift-animation':
        this.createGiftAnimation(texture);
        break;

      case 'none':
        break;
    }
  }

  // Natural Christmas light distribution.
  private createChristmasDecorations(texture: Texture): void {
    const width = texture.width;
    const height = texture.height;

    const top = -height * 0.92;

    const tiers = [
      { y: 0.30, span: 0.13 },
      { y: 0.51, span: 0.19 },
      { y: 0.72, span: 0.24 },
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
      const span = width * tier.span;
      const baseY = top + height * tier.y;
      const droop = height * 0.025;

      // Draw a natural curved garland using short segments.
      for (let step = 0; step <= 8; step++) {
        const t = step / 8;

        const x = -span + 2 * span * t;
        const y = baseY + Math.sin(t * Math.PI) * droop;

        if (step === 0) {
          garland.moveTo(x, y);
        } else {
          garland.lineTo(x, y);
        }
      }

      garland.stroke({
        color: 0xd6ad59,
        width: 2,
      });

      // Add small bulbs along the garland.
      for (let step = 1; step < 8; step += 2) {
        const t = step / 8;

        const x = -span + 2 * span * t;
        const y = baseY + Math.sin(t * Math.PI) * droop;

        const color = colors[lightIndex % colors.length]!;

        const bulb = new Graphics();

        bulb
          .circle(0, 0, 5)
          .fill({ color, alpha: 0.16 });

        bulb
          .circle(0, 0, 2.4)
          .fill(color);

        bulb.position.set(x, y);

        this.decorationLayer.addChild(bulb);

        this.animatedLights.push({
          graphic: bulb,
          phase: lightIndex * 1.3,
          speed: 0.85 + (lightIndex % 3) * 0.2,
        });

        lightIndex++;
      }
    }

    this.decorationLayer.addChild(garland);

    // Glowing tree topper.
    const star = new Graphics();

    star
      .rect(-2, -8, 4, 16)
      .rect(-8, -2, 16, 4)
      .rect(-4, -4, 8, 8)
      .fill(0xffe18a);

    star
      .rect(-2, -2, 4, 4)
      .fill(0xfff7d6);

    star.position.set(
      0,
      top + height * 0.055,
    );

    this.star = star;

    this.decorationLayer.addChild(star);
  }

  // Warm light surrounding street lamps.
  private createStreetLampGlow(texture: Texture): void {
    const glow = new Graphics();

    const radius = texture.width * 0.45;

    glow
      .circle(0, 0, radius)
      .fill({
        color: 0xffc66d,
        alpha: 0.06,
      });

    glow
      .circle(0, 0, radius * 0.65)
      .fill({
        color: 0xffc66d,
        alpha: 0.10,
      });

    glow
      .circle(0, 0, radius * 0.32)
      .fill({
        color: 0xffe1a0,
        alpha: 0.15,
      });

    glow.position.set(
      0,
      -texture.height * 0.62,
    );

    this.lampGlow = glow;

    this.glowLayer.addChild(glow);
  }

  // Small gift opening animation.
  private createGiftAnimation(texture: Texture): void {
    const width = texture.width;
    const height = texture.height;

    const glow = new Graphics();

    glow
      .circle(
        0,
        0,
        width * 0.28,
      )
      .fill({
        color: 0xffd166,
        alpha: 0.20,
      });

    glow.position.set(
      0,
      -height * 0.78,
    );

    this.giftGlow = glow;

    this.glowLayer.addChild(glow);

    // Animated lid.
    const lid = new Container();

    lid.position.set(
      0,
      -height * 0.78,
    );

    const lidGraphic = new Graphics();

    lidGraphic
      .rect(
        -width * 0.24,
        -height * 0.055,
        width * 0.48,
        height * 0.11,
      )
      .fill(0xc9344c);

    lidGraphic
      .rect(
        -width * 0.035,
        -height * 0.055,
        width * 0.07,
        height * 0.11,
      )
      .fill(0xffd166);

    lidGraphic
      .rect(
        -width * 0.27,
        -height * 0.055,
        width * 0.54,
        height * 0.035,
      )
      .fill(0xffd166);

    lid.addChild(lidGraphic);

    this.giftLid = lid;
    this.giftLidBaseY = lid.position.y;

    this.decorationLayer.addChild(lid);
  }

  private clearDecorations(): void {
    for (const child of this.decorationLayer.removeChildren()) {
      child.destroy({
        children: true,
      });
    }

    for (const child of this.glowLayer.removeChildren()) {
      child.destroy({
        children: true,
      });
    }

    this.animatedLights.length = 0;

    this.lampGlow = null;
    this.giftGlow = null;
    this.giftLid = null;
    this.star = null;
  }
}
