
import {
  Container,
  Graphics,
  type Ticker,
} from 'pixi.js';

interface SnowParticle {
  graphic: Graphics;
  x: number;
  y: number;
  speed: number;
  drift: number;
  size: number;
  phase: number;
  opacity: number;
}

export class SnowfallSystem {
  readonly container = new Container();

  private readonly ticker: Ticker;
  private readonly particles: SnowParticle[] = [];

  private width: number;
  private height: number;
  private elapsed = 0;

  private readonly animate = (ticker: Ticker): void => {
    const delta = Math.min(ticker.deltaTime, 2);

    this.elapsed += delta;

    for (const particle of this.particles) {
      particle.y += particle.speed * delta;

      particle.x +=
        Math.sin(
          (this.elapsed + particle.phase) * 0.018,
        ) *
        particle.drift *
        delta;

      if (particle.y > this.height + particle.size) {
        particle.y = -particle.size;
        particle.x = Math.random() * this.width;
      }

      if (particle.x > this.width + particle.size) {
        particle.x = -particle.size;
      } else if (particle.x < -particle.size) {
        particle.x = this.width + particle.size;
      }

      particle.graphic.position.set(
        particle.x,
        particle.y,
      );

      const shimmer =
        0.82 +
        (Math.sin(
          this.elapsed * 0.04 + particle.phase,
        ) +
          1) *
          0.09;

      particle.graphic.alpha = particle.opacity * shimmer;
    }
  };

  constructor(
    ticker: Ticker,
    width: number,
    height: number,
    particleCount = 55,
  ) {
    this.ticker = ticker;
    this.width = width;
    this.height = height;

    this.container.label = 'snowfall-layer';

    this.createParticles(particleCount);

    this.ticker.add(this.animate);
  }

  resize(width: number, height: number): void {
    this.width = Math.max(1, width);
    this.height = Math.max(1, height);
  }

  destroy(): void {
    this.ticker.remove(this.animate);

    this.container.destroy({
      children: true,
    });

    this.particles.length = 0;
  }

  private createParticles(count: number): void {
    for (let index = 0; index < count; index++) {
      const isLarge = Math.random() < 0.3;
      const size = isLarge ? 5 : 2;

      const graphic = new Graphics();

      if (isLarge) {
        graphic
          .rect(-1, -2, 2, 5)
          .rect(-2, -1, 5, 2)
          .fill(0xf3fbff);
      } else {
        graphic
          .rect(-1, -1, 2, 2)
          .fill(0xf3fbff);
      }

      const particle: SnowParticle = {
        graphic,
        x: Math.random() * this.width,
        y: Math.random() * this.height,
        speed: 0.35 + Math.random() * 1.1,
        drift: 0.2 + Math.random() * 0.7,
        size,
        phase: Math.random() * Math.PI * 2,
        opacity: 0.35 + Math.random() * 0.55,
      };

      graphic.position.set(particle.x, particle.y);

      this.particles.push(particle);
      this.container.addChild(graphic);
    }
  }
}
