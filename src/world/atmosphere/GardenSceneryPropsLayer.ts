import { Container, Graphics } from 'pixi.js';
import { HOLIDAY_PALETTE } from './HolidayPalette';

interface LanternProp {
  container: Container;
  halo: Graphics;
  phase: number;
  xRatio: number;
  yRatio: number;
}

export class GardenSceneryPropsLayer {
  readonly container = new Container();

  private readonly lanterns: LanternProp[] = [];
  private readonly bridgeGraphics = new Graphics();

  private width: number;
  private height: number;
  private elapsed = 0;

  constructor(width: number, height: number) {
    this.width = Math.max(1, width);
    this.height = Math.max(1, height);

    this.container.label = 'atmosphere-scenery-props';
    this.container.eventMode = 'none';
    this.bridgeGraphics.eventMode = 'none';
    this.container.addChild(this.bridgeGraphics);

    const positions: ReadonlyArray<{ x: number; y: number }> = [
      { x: 0.07, y: 0.46 },
      { x: 0.93, y: 0.46 },
      { x: 0.11, y: 0.72 },
      { x: 0.89, y: 0.72 },
    ];

    positions.forEach((pos, index) => {
      const prop = this.createLantern(pos.x, pos.y, index * 1.4);
      this.lanterns.push(prop);
      this.container.addChild(prop.container);
    });

    this.layout();
  }

  resize(width: number, height: number): void {
    this.width = Math.max(1, width);
    this.height = Math.max(1, height);
    this.layout();
  }

  update(dt: number, moodIntensity = 1): void {
    this.elapsed += dt * 0.03;

    for (const l of this.lanterns) {
      l.phase += dt * 0.04;
      const pulse = 0.7 + 0.3 * Math.sin(l.phase);
      l.halo.alpha = 0.24 * pulse * moodIntensity;
      l.halo.scale.set(0.92 + 0.14 * pulse);
      l.container.rotation = Math.sin(l.phase * 0.6) * 0.035;
    }

    this.redrawLinks(moodIntensity);
  }

  destroy(): void {
    for (const l of this.lanterns) {
      l.container.destroy({ children: true });
    }
    this.lanterns.length = 0;
    this.container.destroy({ children: true });
  }

  private createLantern(xRatio: number, yRatio: number, phase: number): LanternProp {
    const c = new Container();
    const halo = new Graphics();
    halo.circle(0, -24, 34).fill({ color: HOLIDAY_PALETTE.warmGold, alpha: 0.22 });
    halo.circle(0, -24, 18).fill({ color: HOLIDAY_PALETTE.roseQuartz, alpha: 0.26 });

    const body = new Graphics();
    // İnce direk ve sıcak fener gövdesi
    body.rect(-2, -16, 4, 24).fill(0x3a2418);
    body.poly([-8, -16, 8, -16, 5, -28, -5, -28]).fill(0x4d2e1b).stroke({
      color: HOLIDAY_PALETTE.warmGold,
      width: 1.2,
    });
    body.poly([-10, -28, 10, -28, 0, -35]).fill(HOLIDAY_PALETTE.crimsonRibbon);
    body.circle(0, -22, 4.5).fill(HOLIDAY_PALETTE.softChampagne);

    c.addChild(halo, body);

    return {
      container: c,
      halo,
      phase,
      xRatio,
      yRatio,
    };
  }

  private layout(): void {
    for (const l of this.lanterns) {
      l.container.position.set(l.xRatio * this.width, l.yRatio * this.height);
    }
    this.redrawLinks(1);
  }

  private redrawLinks(moodIntensity: number): void {
    this.bridgeGraphics.clear();
    if (this.lanterns.length < 4 || this.width < 260) return;

    const leftTop = this.lanterns[0]!.container;
    const rightTop = this.lanterns[1]!.container;
    const alpha = 0.22 * moodIntensity;

    // Üst fenerler arasında yumuşak romantik ışık kemeri
    const midX = (leftTop.x + rightTop.x) * 0.5;
    const midY = Math.min(leftTop.y, rightTop.y) - 36 + Math.sin(this.elapsed * 1.5) * 4;

    this.bridgeGraphics
      .moveTo(leftTop.x, leftTop.y - 26)
      .quadraticCurveTo(midX, midY, rightTop.x, rightTop.y - 26)
      .stroke({ color: HOLIDAY_PALETTE.roseQuartz, width: 1.6, alpha });
  }
}