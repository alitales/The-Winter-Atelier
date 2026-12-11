import { Container, Graphics, type Ticker } from 'pixi.js';

interface Snowflake {
  graphic: Graphics;
  x: number;
  y: number;
  radius: number;
  speedY: number;
  driftSpeed: number;
  driftAmp: number;
  phase: number;
  baseAlpha: number;
}

export class SnowfallSystem {
  readonly container = new Container();

  private readonly flakes: Snowflake[] = [];
  private readonly ticker: Ticker;

  private width: number;
  private height: number;
  private elapsed = 0;

  private readonly update = (ticker: Ticker): void => {
    const dt = ticker.deltaTime;
    this.elapsed += dt * 0.025;

    for (const flake of this.flakes) {
      flake.y += flake.speedY * dt;
      flake.x +=
        Math.sin(this.elapsed * flake.driftSpeed + flake.phase) *
          flake.driftAmp *
          dt +
        0.35 * dt;

      if (flake.y > this.height + flake.radius * 2) {
        flake.y = -flake.radius * 2;
        flake.x = Math.random() * this.width;
      }

      if (flake.x > this.width + flake.radius * 2) {
        flake.x = -flake.radius * 2;
      } else if (flake.x < -flake.radius * 2) {
        flake.x = this.width + flake.radius * 2;
      }

      flake.graphic.position.set(flake.x, flake.y);
      flake.graphic.alpha =
        flake.baseAlpha +
        Math.sin(this.elapsed * 1.6 + flake.phase) * 0.1;
    }
  };

  constructor(
    ticker: Ticker,
    width: number,
    height: number,
    count = 165,
  ) {
    this.ticker = ticker;
    this.width = Math.max(1, width);
    this.height = Math.max(1, height);

    this.container.label = 'snowfall-system';
    this.container.eventMode = 'none';

    for (let i = 0; i < count; i++) {
      // Foreground flakes are larger and faster; background flakes are medium
      const tier = i % 5;
      const radius =
        tier === 0
          ? 5.2 + Math.random() * 1.8
          : tier === 1 || tier === 2
            ? 3.6 + Math.random() * 1.3
            : 2.4 + Math.random() * 0.9;

      const baseAlpha =
        tier === 0
          ? 0.88
          : tier === 1 || tier === 2
            ? 0.76
            : 0.62;

      const speedY =
        tier === 0
          ? 1.55 + Math.random() * 0.85
          : tier === 1 || tier === 2
            ? 1.05 + Math.random() * 0.65
            : 0.65 + Math.random() * 0.45;

      const graphic = new Graphics();
      // Soft outer halo + crisp snow core
      graphic
        .circle(0, 0, radius * 1.25)
        .fill({ color: 0xeaf6ff, alpha: 0.22 })
        .circle(0, 0, radius)
        .fill({ color: 0xffffff, alpha: 0.95 });

      const flake: Snowflake = {
        graphic,
        x: Math.random() * this.width,
        y: Math.random() * this.height,
        radius,
        speedY,
        driftSpeed: 0.7 + Math.random() * 0.9,
        driftAmp: 0.45 + Math.random() * 0.55,
        phase: Math.random() * Math.PI * 2,
        baseAlpha,
      };

      flake.graphic.position.set(flake.x, flake.y);
      flake.graphic.alpha = flake.baseAlpha;

      this.flakes.push(flake);
      this.container.addChild(graphic);
    }

    this.ticker.add(this.update);
  }

  resize(width: number, height: number): void {
    this.width = Math.max(1, width);
    this.height = Math.max(1, height);
  }

  destroy(): void {
    this.ticker.remove(this.update);
    this.flakes.length = 0;
    this.container.destroy({ children: true });
  }
}