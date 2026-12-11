import { Container, Graphics, type Ticker } from 'pixi.js';
import type { IsometricCoordinates } from '../../isometric/IsometricCoordinates';
import {
  STREAM_WAYPOINTS,
  WATERFALL_STEPS,
} from '../../../data/world/WaterNetworkLayout';
import { HOLIDAY_PALETTE } from '../../atmosphere/HolidayPalette';

interface ScreenPt {
  readonly x: number;
  readonly y: number;
}

export class StreamAndWaterfallRenderer {
  readonly container = new Container();

  private readonly coordinates: IsometricCoordinates;
  private readonly ticker: Ticker;
  private readonly bedGraphics = new Graphics();
  private readonly waterfallGraphics = new Graphics();
  private readonly flowShimmerGraphics = new Graphics();

  private sampledPoints: ScreenPt[] = [];
  private width = 0;
  private height = 0;
  private elapsed = 0;
  private destroyed = false;

  private readonly tick = (t: Ticker): void => {
    if (this.destroyed) return;
    this.elapsed += t.deltaTime * 0.045;
    this.redrawFlowShimmer();
  };

  constructor(coordinates: IsometricCoordinates, ticker: Ticker) {
    this.coordinates = coordinates;
    this.ticker = ticker;

    this.container.label = 'preset-stream-waterfall';
    this.container.sortableChildren = true;
    this.container.eventMode = 'none';

    this.bedGraphics.zIndex = 1;
    this.waterfallGraphics.zIndex = 2;
    this.flowShimmerGraphics.zIndex = 3;

    this.container.addChild(
      this.bedGraphics,
      this.waterfallGraphics,
      this.flowShimmerGraphics,
    );

    this.ticker.add(this.tick);
  }

  resize(width: number, height: number): void {
    this.width = Math.max(0, width);
    this.height = Math.max(0, height);
    this.sampleStreamCurve();
    this.redrawStreamAndWaterfalls();
    this.redrawFlowShimmer();
  }

  destroy(): void {
    if (this.destroyed) return;
    this.destroyed = true;
    this.ticker.remove(this.tick);
    this.container.destroy({ children: true });
  }

  private getTileWidth(): number {
    const p0 = this.coordinates.gridToScreen(10, 10, this.width, this.height);
    const p1 = this.coordinates.gridToScreen(11, 10, this.width, this.height);
    return Math.max(10, Math.abs(p1.x - p0.x) * 2);
  }

  private sampleStreamCurve(): void {
    this.sampledPoints = [];
    if (this.width <= 0 || this.height <= 0) return;

    const raw = STREAM_WAYPOINTS.map((wp) =>
      this.coordinates.gridToScreen(wp.column, wp.row, this.width, this.height),
    );

    for (let i = 0; i < raw.length - 1; i++) {
      const a = raw[i]!;
      const b = raw[i + 1]!;
      const steps = 10;
      for (let s = 0; s < steps; s++) {
        const t = s / steps;
        const sway = Math.sin(t * Math.PI) * 8 * (i % 2 === 0 ? 1 : -1);
        this.sampledPoints.push({
          x: a.x + (b.x - a.x) * t + sway,
          y: a.y + (b.y - a.y) * t,
        });
      }
    }
    const last = raw[raw.length - 1];
    if (last) this.sampledPoints.push(last);
  }

  private strokeCurve(
    g: Graphics,
    color: number,
    width: number,
    alpha: number,
  ): void {
    if (this.sampledPoints.length < 2) return;
    const first = this.sampledPoints[0]!;
    g.moveTo(first.x, first.y);
    for (let i = 1; i < this.sampledPoints.length - 1; i++) {
      const curr = this.sampledPoints[i]!;
      const next = this.sampledPoints[i + 1]!;
      g.quadraticCurveTo(curr.x, curr.y, (curr.x + next.x) * 0.5, (curr.y + next.y) * 0.5);
    }
    const last = this.sampledPoints[this.sampledPoints.length - 1]!;
    g.lineTo(last.x, last.y);
    g.stroke({ color, width, alpha, cap: 'round', join: 'round' });
  }

  private redrawStreamAndWaterfalls(): void {
    this.bedGraphics.clear();
    this.waterfallGraphics.clear();
    if (this.width <= 0 || this.height <= 0) return;

    const tw = this.getTileWidth();

    // Katmanlı pürüzsüz dere: kar kıyısı -> buzlu kenar -> sığ su -> derin su
    this.strokeCurve(this.bedGraphics, 0xdfeefa, tw * 1.45, 0.95);
    this.strokeCurve(this.bedGraphics, 0x9be2f7, tw * 1.12, 0.92);
    this.strokeCurve(this.bedGraphics, 0x2b8ec2, tw * 0.92, 0.98);
    this.strokeCurve(this.bedGraphics, 0x1a6899, tw * 0.52, 0.9);

    // Kademeli şelale basamakları
    for (const step of WATERFALL_STEPS) {
      const p = this.coordinates.gridToScreen(
        step.position.column,
        step.position.row,
        this.width,
        this.height,
      );
      const span = Math.max(16, tw * step.widthTiles * 0.48);
      const dropH = Math.max(10, tw * 0.45);

      this.waterfallGraphics
        .roundRect(p.x - span - 5, p.y - 2, (span + 5) * 2, dropH + 4, 6)
        .fill({ color: 0x4f5f70, alpha: 0.95 })
        .stroke({ color: 0x29333d, width: 1.4 });

      this.waterfallGraphics
        .roundRect(p.x - span + 2, p.y, (span - 2) * 2, dropH + 1, 4)
        .fill({ color: 0x5cc4f0, alpha: 0.96 });

      this.waterfallGraphics
        .moveTo(p.x - span, p.y)
        .lineTo(p.x + span, p.y)
        .stroke({ color: 0xffffff, width: 2.8, alpha: 0.92, cap: 'round' });
    }
  }

  private redrawFlowShimmer(): void {
    this.flowShimmerGraphics.clear();
    if (this.width <= 0 || this.height <= 0 || this.sampledPoints.length < 4) return;

    const phase = (this.elapsed * 0.5) % 1;
    for (let i = 2; i < this.sampledPoints.length - 2; i += 4) {
      const idx = Math.min(
        this.sampledPoints.length - 2,
        Math.floor(i + phase * 4),
      );
      const a = this.sampledPoints[idx]!;
      const b = this.sampledPoints[idx + 1]!;
      const alpha = 0.25 + 0.3 * Math.sin(this.elapsed * 2.5 + i);

      this.flowShimmerGraphics
        .moveTo(a.x, a.y)
        .lineTo(b.x, b.y)
        .stroke({
          color: HOLIDAY_PALETTE.softChampagne,
          width: 2,
          alpha,
          cap: 'round',
        });
    }
  }
}