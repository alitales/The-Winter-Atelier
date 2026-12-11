import { Container, Graphics } from 'pixi.js';
import { HOLIDAY_PALETTE, ROMANTIC_SPARKLE_COLORS } from './HolidayPalette';

interface AmbientMote {
  graphic: Graphics;
  baseX: number;
  speedY: number;
  driftAmp: number;
  driftSpeed: number;
  phase: number;
  baseAlpha: number;
  isHeart: boolean;
}

interface PooledBurstSpark {
  graphic: Graphics;
  active: boolean;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  spin: number;
}

interface PooledRippleRing {
  graphic: Graphics;
  active: boolean;
  life: number;
  maxLife: number;
  maxRadius: number;
}

export class RomanticParticlesLayer {
  readonly container = new Container();

  private readonly ambientLayer = new Container();
  private readonly fxLayer = new Container();

  private readonly motes: AmbientMote[] = [];
  private readonly burstPool: PooledBurstSpark[] = [];
  private readonly ripplePool: PooledRippleRing[] = [];

  private width: number;
  private height: number;
  private elapsed = 0;

  constructor(width: number, height: number, ambientCount = 40) {
    this.width = Math.max(1, width);
    this.height = Math.max(1, height);

    this.container.label = 'atmosphere-romantic-particles';
    this.ambientLayer.eventMode = 'none';
    this.fxLayer.eventMode = 'none';
    this.container.addChild(this.ambientLayer, this.fxLayer);

    this.initMotes(ambientCount);
    this.initPools(72, 12);
  }

  resize(width: number, height: number): void {
    const prevW = this.width;
    const prevH = this.height;
    this.width = Math.max(1, width);
    this.height = Math.max(1, height);

    const scaleX = prevW > 0 ? this.width / prevW : 1;
    const scaleY = prevH > 0 ? this.height / prevH : 1;

    for (const m of this.motes) {
      m.baseX = Math.min(this.width, Math.max(0, m.baseX * scaleX));
      m.graphic.x = m.baseX;
      m.graphic.y = Math.min(this.height, Math.max(0, m.graphic.y * scaleY));
    }
  }

  spawnBurst(screenX: number, screenY: number, amount = 14): void {
    const ring = this.acquireRipple();
    if (ring) {
      ring.active = true;
      ring.life = 0;
      ring.maxLife = 34;
      ring.maxRadius = 50;
      ring.graphic.position.set(screenX, screenY);
      ring.graphic.visible = true;
      ring.graphic.alpha = 1;
    }

    let spawned = 0;
    for (let i = 0; i < amount; i++) {
      const spark = this.acquireSpark(i % 2 === 0);
      if (!spark) break;

      const angle = (Math.PI * 2 * i) / amount + (Math.random() - 0.5) * 0.35;
      const speed = 1.15 + Math.random() * 2.0;

      spark.active = true;
      spark.life = 0;
      spark.maxLife = 28 + Math.round(Math.random() * 14);
      spark.vx = Math.cos(angle) * speed;
      spark.vy = Math.sin(angle) * speed - 0.85;
      spark.spin = (Math.random() - 0.5) * 0.14;

      spark.graphic.position.set(screenX, screenY);
      spark.graphic.rotation = 0;
      spark.graphic.scale.set(1.15);
      spark.graphic.alpha = 1;
      spark.graphic.visible = true;
      spawned++;
    }

    // Havuz doluysa en eski aktif parçacığı yeniden kullan
    if (spawned < amount) {
      for (let i = spawned; i < amount; i++) {
        const fallback = this.burstPool[i % this.burstPool.length];
        if (!fallback) break;
        const angle = (Math.PI * 2 * i) / amount;
        const speed = 1.2 + Math.random() * 1.8;
        fallback.active = true;
        fallback.life = 0;
        fallback.maxLife = 30;
        fallback.vx = Math.cos(angle) * speed;
        fallback.vy = Math.sin(angle) * speed - 0.8;
        fallback.spin = 0.08;
        fallback.graphic.position.set(screenX, screenY);
        fallback.graphic.alpha = 1;
        fallback.graphic.scale.set(1.1);
        fallback.graphic.visible = true;
      }
    }
  }

  update(dt: number, moodIntensity = 1): void {
    this.elapsed += dt * 0.03;
    this.updateMotes(dt, moodIntensity);
    this.updateSparks(dt);
    this.updateRipples(dt);
  }

  destroy(): void {
    for (const m of this.motes) m.graphic.destroy();
    this.motes.length = 0;

    for (const b of this.burstPool) b.graphic.destroy();
    this.burstPool.length = 0;

    for (const r of this.ripplePool) r.graphic.destroy();
    this.ripplePool.length = 0;

    this.container.destroy({ children: true });
  }

  private initMotes(count: number): void {
    for (let i = 0; i < count; i++) {
      const isHeart = i % 3 === 0;
      const color = ROMANTIC_SPARKLE_COLORS[i % ROMANTIC_SPARKLE_COLORS.length]!;
      const graphic = this.createShape(isHeart, color);

      const x = Math.random() * this.width;
      const y = Math.random() * this.height;
      graphic.position.set(x, y);

      this.ambientLayer.addChild(graphic);
      this.motes.push({
        graphic,
        baseX: x,
        speedY: 0.22 + Math.random() * 0.34,
        driftAmp: 12 + Math.random() * 20,
        driftSpeed: 0.012 + Math.random() * 0.015,
        phase: Math.random() * Math.PI * 2,
        baseAlpha: 0.35 + Math.random() * 0.42,
        isHeart,
      });
    }
  }

  private initPools(sparkCount: number, rippleCount: number): void {
    for (let i = 0; i < sparkCount; i++) {
      const isHeart = i % 2 === 0;
      const color = ROMANTIC_SPARKLE_COLORS[i % ROMANTIC_SPARKLE_COLORS.length]!;
      const graphic = this.createShape(isHeart, color);
      graphic.visible = false;
      this.fxLayer.addChild(graphic);

      this.burstPool.push({
        graphic,
        active: false,
        vx: 0,
        vy: 0,
        life: 0,
        maxLife: 30,
        spin: 0,
      });
    }

    for (let i = 0; i < rippleCount; i++) {
      const graphic = new Graphics();
      graphic.visible = false;
      this.fxLayer.addChild(graphic);

      this.ripplePool.push({
        graphic,
        active: false,
        life: 0,
        maxLife: 34,
        maxRadius: 50,
      });
    }
  }

  private acquireSpark(preferHeart: boolean): PooledBurstSpark | null {
    for (const s of this.burstPool) {
      if (!s.active && s.graphic.label === (preferHeart ? 'heart' : 'star')) {
        return s;
      }
    }
    return this.burstPool.find((s) => !s.active) ?? null;
  }

  private acquireRipple(): PooledRippleRing | null {
    return this.ripplePool.find((r) => !r.active) ?? null;
  }

  private createShape(isHeart: boolean, color: number): Graphics {
    const g = new Graphics();
    g.label = isHeart ? 'heart' : 'star';

    if (isHeart) {
      g.poly([0, 3.5, -4.6, -0.8, -2.3, -3.9, 0, -1.7, 2.3, -3.9, 4.6, -0.8]).fill(color);
    } else {
      g.poly([0, -4.3, 1.5, -1.5, 4.3, 0, 1.5, 1.5, 0, 4.3, -1.5, 1.5, -4.3, 0, -1.5, -1.5]).fill(color);
    }

    return g;
  }

  private updateMotes(dt: number, moodIntensity: number): void {
    for (const m of this.motes) {
      m.phase += m.driftSpeed * dt;
      m.graphic.y -= m.speedY * dt;
      m.graphic.x = m.baseX + Math.sin(m.phase) * m.driftAmp;
      m.graphic.rotation = Math.sin(m.phase * 0.7) * (m.isHeart ? 0.22 : 0.65);

      const pulse = 0.55 + 0.45 * Math.sin(this.elapsed * 2.2 + m.phase * 1.7);
      m.graphic.alpha = m.baseAlpha * pulse * moodIntensity;
      m.graphic.scale.set(0.82 + 0.32 * pulse);

      if (m.graphic.y < -14) {
        m.graphic.y = this.height + 12;
        m.baseX = Math.random() * this.width;
      }
    }
  }

  private updateSparks(dt: number): void {
    for (const b of this.burstPool) {
      if (!b.active) continue;
      b.life += dt;

      if (b.life >= b.maxLife) {
        b.active = false;
        b.graphic.visible = false;
        continue;
      }

      b.graphic.x += b.vx * dt;
      b.graphic.y += b.vy * dt;
      b.vy += 0.03 * dt;
      b.graphic.rotation += b.spin * dt;

      const progress = b.life / b.maxLife;
      b.graphic.alpha = 1 - progress;
      b.graphic.scale.set(Math.max(0.2, 1.15 - progress * 0.55));
    }
  }

  private updateRipples(dt: number): void {
    for (const r of this.ripplePool) {
      if (!r.active) continue;
      r.life += dt;

      if (r.life >= r.maxLife) {
        r.active = false;
        r.graphic.visible = false;
        r.graphic.clear();
        continue;
      }

      const progress = r.life / r.maxLife;
      const radius = 6 + progress * r.maxRadius;
      r.graphic.clear();
      r.graphic.circle(0, 0, radius).stroke({
        color: HOLIDAY_PALETTE.roseQuartz,
        width: 2 * (1 - progress),
        alpha: (1 - progress) * 0.55,
      });
    }
  }
}