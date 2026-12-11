import { Container, Graphics, type Ticker } from 'pixi.js';
import type { IsometricCoordinates } from '../../isometric/IsometricCoordinates';
import { PRESET_OTTER_SPOTS, type OtterSpot } from '../../../data/world/PresetWorldData';

type WaterCreatureKind = 'swan' | 'duck';

interface WaterCreatureVisual {
  readonly spot: OtterSpot;
  readonly kind: WaterCreatureKind;
  readonly container: Container;
  readonly shadow: Graphics;
  readonly body: Graphics;
  readonly ripple: Graphics;
}

export class OtterWildlifeRenderer {
  readonly container = new Container();

  private readonly coordinates: IsometricCoordinates;
  private readonly ticker: Ticker;
  private readonly creatures: WaterCreatureVisual[] = [];

  private width = 0;
  private height = 0;
  private elapsed = 0;
  private destroyed = false;

  private readonly tick = (t: Ticker): void => {
    if (this.destroyed) return;
    this.elapsed += t.deltaTime * 0.04;
    this.updateCreatures();
  };

  constructor(coordinates: IsometricCoordinates, ticker: Ticker) {
    this.coordinates = coordinates;
    this.ticker = ticker;

    this.container.label = 'preset-pond-swans-and-ducks';
    this.container.sortableChildren = true;
    this.container.eventMode = 'none';

    this.buildCreatures();
    this.ticker.add(this.tick);
  }

  resize(width: number, height: number): void {
    this.width = Math.max(0, width);
    this.height = Math.max(0, height);
    this.updateCreatures();
  }

  destroy(): void {
    if (this.destroyed) return;
    this.destroyed = true;
    this.ticker.remove(this.tick);

    for (const creature of this.creatures) {
      creature.container.destroy({ children: true });
    }
    this.creatures.length = 0;
    this.container.destroy({ children: true });
  }

  private drawSwan(body: Graphics): void {
    // Zarif S boyun ve baş
    body
      .moveTo(6, -4)
      .bezierCurveTo(12, -5, 11, -15, 14.5, -16)
      .stroke({ color: 0xf7fbff, width: 3.4, cap: 'round' });
    body
      .moveTo(6, -4)
      .bezierCurveTo(12, -5, 11, -15, 14.5, -16)
      .stroke({ color: 0x3b4d5e, width: 1.1, cap: 'round' });

    // Beyaz gövde ve kalkık kuyruk
    body
      .ellipse(0, -3.5, 11.5, 5.2)
      .fill(0xffffff)
      .stroke({ color: 0x3b4d5e, width: 1.3 });
    body
      .poly([-9.5, -4, -16.5, -9.5, -12, -2])
      .fill(0xf2f7fc)
      .stroke({ color: 0x3b4d5e, width: 1.2 });

    // Baş, siyah gaga tabanı ve turuncu/sarı gaga ucu
    body
      .circle(14.5, -16.2, 2.7)
      .fill(0xffffff)
      .stroke({ color: 0x3b4d5e, width: 1.1 });
    body.circle(15.3, -16.7, 0.85).fill(0x182026);
    body.poly([17, -16.4, 21, -15.4, 17, -14.6]).fill(0xf28c28);
    body.poly([17, -16.4, 18.8, -16, 17, -15.5]).fill(0x1f2429);
  }

  private drawDuck(body: Graphics, variantIndex: number): void {
    const plumageColor = variantIndex % 2 === 0 ? 0x8b6749 : 0xc89b6e;
    const headColor = variantIndex % 2 === 0 ? 0x2f7d63 : 0x9c724c;
    const outlineColor = 0x2b1d12;

    // Gövde ve kuyruk
    body
      .ellipse(0, -3, 9.5, 4.8)
      .fill(plumageColor)
      .stroke({ color: outlineColor, width: 1.2 });
    body
      .poly([-8.5, -3.5, -14, -7.2, -10.5, -1.8])
      .fill(plumageColor)
      .stroke({ color: outlineColor, width: 1.1 });

    // Kanat detayı
    body.ellipse(-1, -3.6, 5.5, 2.2).fill({ color: 0x5c422c, alpha: 0.45 });

    // Boyun, kafa ve sarı/turuncu gaga
    body
      .circle(8.8, -8.5, 4.1)
      .fill(headColor)
      .stroke({ color: outlineColor, width: 1.15 });
    body.circle(9.8, -9.2, 0.9).fill(0x14171a);
    body.poly([12.6, -8.8, 16.8, -7.8, 12.6, -7]).fill(0xf5a623);
  }

  private buildCreatures(): void {
    for (let i = 0; i < PRESET_OTTER_SPOTS.length; i++) {
      const spot = PRESET_OTTER_SPOTS[i]!;
      const kind: WaterCreatureKind = i % 2 === 0 ? 'swan' : 'duck';

      const c = new Container();
      c.label = `${kind}-${spot.id}`;

      const ripple = new Graphics();
      const shadow = new Graphics();
      shadow.ellipse(0, 2.5, 12, 5).fill({ color: 0x071e2e, alpha: 0.36 });

      const body = new Graphics();
      if (kind === 'swan') {
        this.drawSwan(body);
      } else {
        this.drawDuck(body, i);
      }

      const dirSign = spot.facing % 2 === 0 ? -1 : 1;
      const baseScale = spot.scale * (kind === 'duck' ? 0.9 : 1.02);
      body.scale.set(dirSign * baseScale, baseScale);

      c.addChild(ripple, shadow, body);
      this.creatures.push({
        spot,
        kind,
        container: c,
        shadow,
        body,
        ripple,
      });
      this.container.addChild(c);
    }
  }

  private updateCreatures(): void {
    if (this.width <= 0 || this.height <= 0) return;

    for (const creature of this.creatures) {
      const { spot, kind, container, body, ripple } = creature;
      const basePos = this.coordinates.gridToScreen(
        spot.position.column,
        spot.position.row,
        this.width,
        this.height,
      );

      const t = this.elapsed * (kind === 'swan' ? 1.15 : 1.55) + spot.swimPhaseOffset;
      const bobX = Math.cos(t) * (kind === 'swan' ? 10 : 8);
      const bobY = Math.sin(t) * 4;
      const floatBob = Math.sin(t * 2.4) * 1.2;

      container.position.set(basePos.x + bobX, basePos.y + bobY + floatBob);
      container.zIndex = Math.round((basePos.y + bobY) * 10) + 25;

      const dirSign = Math.cos(t) >= 0 ? 1 : -1;
      const baseScale = spot.scale * (kind === 'duck' ? 0.9 : 1.02);
      body.scale.set(dirSign * baseScale, baseScale);
      body.rotation = Math.sin(t * 2.1) * 0.04;

      const ringPulse = (((this.elapsed * 0.85 + spot.swimPhaseOffset) % 1) + 1) % 1;
      ripple.clear();
      ripple
        .ellipse(
          0,
          2.5,
          (10 + ringPulse * 13) * baseScale * 0.72,
          (4.8 + ringPulse * 6) * baseScale * 0.72,
        )
        .stroke({
          color: 0xdcf8ff,
          width: 1.4,
          alpha: (1 - ringPulse) * 0.58,
        });
    }
  }
}