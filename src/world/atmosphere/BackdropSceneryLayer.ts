import { Container, Graphics, type Ticker } from 'pixi.js';
import { HOLIDAY_PALETTE } from './HolidayPalette';

interface StarNode {
  graphic: Graphics;
  xRatio: number;
  yRatio: number;
  baseAlpha: number;
  phase: number;
  speed: number;
}

interface GlowPatch {
  graphic: Graphics;
  xRatio: number;
  yRatio: number;
  baseScale: number;
  phase: number;
  speed: number;
}

interface ShootingStar {
  graphic: Graphics;
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
}

export class BackdropSceneryLayer {
  readonly container = new Container();

  private readonly glowLayer = new Container();
  private readonly hillsGraphics = new Graphics();
  private readonly starLayer = new Container();
  private readonly shootingLayer = new Container();
  private readonly garlandGraphics = new Graphics();

  private readonly stars: StarNode[] = [];
  private readonly glows: GlowPatch[] = [];
  private shootingStar: ShootingStar | null = null;
  private shootingCooldown = 140;

  private width: number;
  private height: number;
  private elapsed = 0;

  constructor(width: number, height: number) {
    this.width = Math.max(1, width);
    this.height = Math.max(1, height);

    this.container.label = 'atmosphere-backdrop-scenery';
    this.glowLayer.eventMode = 'none';
    this.hillsGraphics.eventMode = 'none';
    this.starLayer.eventMode = 'none';
    this.shootingLayer.eventMode = 'none';
    this.garlandGraphics.eventMode = 'none';

    this.container.addChild(
      this.glowLayer,
      this.hillsGraphics,
      this.starLayer,
      this.shootingLayer,
      this.garlandGraphics,
    );

    this.buildGlowPatches();
    this.buildStars(44);
    this.layoutElements();
    this.redrawHills();
    this.redrawGarland();
  }

  resize(width: number, height: number): void {
    this.width = Math.max(1, width);
    this.height = Math.max(1, height);
    this.layoutElements();
    this.redrawHills();
    this.redrawGarland();
  }

  update(dt: number, moodIntensity = 1): void {
    this.elapsed += dt * 0.025;

    for (const g of this.glows) {
      g.phase += g.speed * dt * 0.024;
      const wave = 0.72 + 0.28 * Math.sin(g.phase);
      g.graphic.alpha = wave * moodIntensity;
      g.graphic.scale.set(g.baseScale * (0.94 + 0.1 * Math.cos(g.phase * 0.85)));
    }

    for (const s of this.stars) {
      s.phase += s.speed * dt * 0.045;
      const twinkle = 0.3 + 0.7 * Math.abs(Math.sin(s.phase));
      s.graphic.alpha = s.baseAlpha * twinkle * Math.min(1.25, 0.75 + moodIntensity * 0.45);
      s.graphic.scale.set(0.75 + 0.4 * twinkle);
    }

    this.updateShootingStar(dt);

    if (Math.floor(this.elapsed * 45) % 2 === 0) {
      this.redrawGarland();
    }
  }

  destroy(): void {
    for (const g of this.glows) g.graphic.destroy();
    this.glows.length = 0;

    for (const s of this.stars) s.graphic.destroy();
    this.stars.length = 0;

    if (this.shootingStar) {
      this.shootingStar.graphic.destroy();
      this.shootingStar = null;
    }

    this.container.destroy({ children: true });
  }

  private buildGlowPatches(): void {
    const specs: ReadonlyArray<{
      xRatio: number;
      yRatio: number;
      radius: number;
      color: number;
      alpha: number;
      scale: number;
      speed: number;
    }> = [
      {
        xRatio: 0.12,
        yRatio: 0.22,
        radius: 210,
        color: HOLIDAY_PALETTE.roseQuartz,
        alpha: 0.22,
        scale: 1.05,
        speed: 0.8,
      },
      {
        xRatio: 0.88,
        yRatio: 0.24,
        radius: 225,
        color: HOLIDAY_PALETTE.warmGold,
        alpha: 0.24,
        scale: 1.05,
        speed: 0.65,
      },
      {
        xRatio: 0.5,
        yRatio: 0.16,
        radius: 260,
        color: HOLIDAY_PALETTE.softChampagne,
        alpha: 0.18,
        scale: 1,
        speed: 0.55,
      },
      {
        xRatio: 0.18,
        yRatio: 0.8,
        radius: 195,
        color: HOLIDAY_PALETTE.blushCoral,
        alpha: 0.18,
        scale: 1,
        speed: 0.72,
      },
      {
        xRatio: 0.82,
        yRatio: 0.78,
        radius: 205,
        color: HOLIDAY_PALETTE.warmGold,
        alpha: 0.2,
        scale: 1,
        speed: 0.68,
      },
    ];

    specs.forEach((cfg, idx) => {
      const g = new Graphics();
      // İç ve dış çift katmanlı yumuşak ışık halesi
      g.circle(0, 0, cfg.radius).fill({ color: cfg.color, alpha: cfg.alpha * 0.45 });
      g.circle(0, 0, cfg.radius * 0.55).fill({ color: cfg.color, alpha: cfg.alpha });
      this.glowLayer.addChild(g);

      this.glows.push({
        graphic: g,
        xRatio: cfg.xRatio,
        yRatio: cfg.yRatio,
        baseScale: cfg.scale,
        phase: idx * 1.15,
        speed: cfg.speed,
      });
    });
  }

  private buildStars(count: number): void {
    for (let i = 0; i < count; i++) {
      const g = new Graphics();
      const isStar = i % 2 === 0;
      const color =
        i % 3 === 0
          ? HOLIDAY_PALETTE.roseQuartz
          : i % 3 === 1
            ? HOLIDAY_PALETTE.warmGold
            : HOLIDAY_PALETTE.softChampagne;

      if (isStar) {
        g.poly([0, -5.5, 1.6, -1.6, 5.5, 0, 1.6, 1.6, 0, 5.5, -1.6, 1.6, -5.5, 0, -1.6, -1.6]).fill(
          color,
        );
      } else {
        g.circle(0, 0, 2.3).fill(color);
      }

      this.starLayer.addChild(g);
      this.stars.push({
        graphic: g,
        xRatio: Math.random(),
        yRatio: Math.random() * 0.72,
        baseAlpha: 0.45 + Math.random() * 0.45,
        phase: Math.random() * Math.PI * 2,
        speed: 0.8 + Math.random() * 1.0,
      });
    }
  }

  private layoutElements(): void {
    for (const g of this.glows) {
      g.graphic.position.set(g.xRatio * this.width, g.yRatio * this.height);
    }
    for (const s of this.stars) {
      s.graphic.position.set(s.xRatio * this.width, s.yRatio * this.height);
    }
  }

  private redrawHills(): void {
    this.hillsGraphics.clear();
    if (this.width < 120 || this.height < 120) return;

    // Arka ufukta yumuşak karlı tepe ve romantik gece-altın silüeti
    const baseY = this.height * 0.88;
    this.hillsGraphics
      .moveTo(0, this.height)
      .lineTo(0, baseY - 26)
      .quadraticCurveTo(this.width * 0.25, baseY - 68, this.width * 0.5, baseY - 34)
      .quadraticCurveTo(this.width * 0.76, baseY - 4, this.width, baseY - 48)
      .lineTo(this.width, this.height)
      .closePath()
      .fill({ color: 0x3b2336, alpha: 0.35 });

    // Üst kar sırtı vurgusu
    this.hillsGraphics
      .moveTo(0, baseY - 26)
      .quadraticCurveTo(this.width * 0.25, baseY - 68, this.width * 0.5, baseY - 34)
      .quadraticCurveTo(this.width * 0.76, baseY - 4, this.width, baseY - 48)
      .stroke({ color: HOLIDAY_PALETTE.softChampagne, width: 2, alpha: 0.24 });
  }

  private redrawGarland(): void {
    this.garlandGraphics.clear();
    if (this.width < 140 || this.height < 140) return;

    const topY = 12;
    const bulbCount = Math.max(10, Math.floor(this.width / 85));
    const stepX = this.width / (bulbCount - 1);

    this.garlandGraphics
      .moveTo(0, topY)
      .lineTo(this.width, topY)
      .stroke({ color: 0x4a2c18, width: 2, alpha: 0.65 });

    for (let i = 0; i < bulbCount; i++) {
      const bx = i * stepX;
      const dip = Math.sin((i / Math.max(1, bulbCount - 1)) * Math.PI) * 8;
      const sway = Math.sin(this.elapsed * 1.7 + i * 0.85) * 2.4;
      const by = topY + dip + sway;

      const color =
        i % 3 === 0
          ? HOLIDAY_PALETTE.warmGold
          : i % 3 === 1
            ? HOLIDAY_PALETTE.roseQuartz
            : HOLIDAY_PALETTE.crimsonRibbon;

      const pulse = 0.7 + 0.3 * Math.sin(this.elapsed * 2.9 + i);
      this.garlandGraphics.circle(bx, by, 12).fill({ color, alpha: 0.22 * pulse });
      this.garlandGraphics.circle(bx, by, 4.2).fill({ color, alpha: 0.92 * pulse });
      this.garlandGraphics
        .circle(bx - 1, by - 1, 1.6)
        .fill({ color: HOLIDAY_PALETTE.softChampagne, alpha: 0.95 });
    }
  }

  private updateShootingStar(dt: number): void {
    if (!this.shootingStar) {
      this.shootingCooldown -= dt;
      if (this.shootingCooldown <= 0 && this.width > 200 && this.height > 150) {
        const g = new Graphics();
        g.moveTo(0, 0)
          .lineTo(-28, -11)
          .stroke({ color: HOLIDAY_PALETTE.softChampagne, width: 2.2, alpha: 0.85 });
        g.circle(0, 0, 3.2).fill(HOLIDAY_PALETTE.warmGold);

        const startX = this.width * (0.25 + Math.random() * 0.65);
        const startY = this.height * (0.08 + Math.random() * 0.25);
        g.position.set(startX, startY);
        this.shootingLayer.addChild(g);

        this.shootingStar = {
          graphic: g,
          x: startX,
          y: startY,
          vx: -5.2,
          vy: 2.1,
          life: 0,
          maxLife: 36,
        };
        this.shootingCooldown = 260 + Math.random() * 220;
      }
      return;
    }

    this.shootingStar.life += dt;
    if (this.shootingStar.life >= this.shootingStar.maxLife) {
      this.shootingStar.graphic.destroy();
      this.shootingStar = null;
      return;
    }

    this.shootingStar.x += this.shootingStar.vx * dt;
    this.shootingStar.y += this.shootingStar.vy * dt;
    this.shootingStar.graphic.position.set(this.shootingStar.x, this.shootingStar.y);
    this.shootingStar.graphic.alpha = 1 - this.shootingStar.life / this.shootingStar.maxLife;
  }
}

export type AtmosphereTicker = Ticker;