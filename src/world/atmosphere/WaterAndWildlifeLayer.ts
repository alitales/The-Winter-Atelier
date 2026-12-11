import { Container, Graphics, type Ticker } from 'pixi.js';
import type {
  GridPosition,
  IsometricCoordinates,
} from '../isometric/IsometricCoordinates';
import {
  PRESET_OTTER_SPOTS,
  PRESET_POND_CENTER,
  PRESET_POND_RADIUS,
  PRESET_STREAM_PATH,
  type OtterSpot,
} from '../../data/world/PresetWorldData';
import { HOLIDAY_PALETTE } from './HolidayPalette';

interface OtterVisual {
  readonly spot: OtterSpot;
  readonly container: Container;
  readonly shadow: Graphics;
  readonly body: Graphics;
  readonly ripple: Graphics;
}

export class WaterAndWildlifeLayer {
  readonly container = new Container();

  private readonly coordinates: IsometricCoordinates;
  private readonly ticker: Ticker;
  private readonly waterBaseGraphics = new Graphics();
  private readonly waveShimmerGraphics = new Graphics();
  private readonly otters: OtterVisual[] = [];

  private readonly waterCells: GridPosition[] = [];
  private width = 0;
  private height = 0;
  private elapsed = 0;
  private destroyed = false;

  private readonly tick = (t: Ticker): void => {
    if (this.destroyed) return;
    this.elapsed += t.deltaTime * 0.04;
    this.updateShimmer();
    this.updateOtters();
  };

  constructor(coordinates: IsometricCoordinates, ticker: Ticker) {
    this.coordinates = coordinates;
    this.ticker = ticker;

    this.container.label = 'water-and-wildlife-layer';
    this.container.sortableChildren = true;
    this.container.eventMode = 'none';

    this.waterBaseGraphics.zIndex = 1;
    this.waveShimmerGraphics.zIndex = 2;
    this.container.addChild(this.waterBaseGraphics, this.waveShimmerGraphics);

    this.collectWaterCells();
    this.buildOtters();
    this.ticker.add(this.tick);
  }

  private getTileMetrics(): { readonly tileW: number; readonly tileH: number } {
    const p0 = this.coordinates.gridToScreen(10, 10, this.width, this.height);
    const pCol = this.coordinates.gridToScreen(11, 10, this.width, this.height);
    const pRow = this.coordinates.gridToScreen(10, 11, this.width, this.height);
    return {
      tileW: Math.max(8, Math.abs(pCol.x - p0.x) * 2),
      tileH: Math.max(5, Math.abs(pRow.y - p0.y) * 2),
    };
  }

  resize(width: number, height: number): void {
    this.width = Math.max(0, width);
    this.height = Math.max(0, height);
    this.redrawWaterBase();
    this.updateShimmer();
    this.updateOtters();
  }

  destroy(): void {
    if (this.destroyed) return;
    this.destroyed = true;
    this.ticker.remove(this.tick);

    for (const otter of this.otters) {
      otter.container.destroy({ children: true });
    }
    this.otters.length = 0;
    this.container.destroy({ children: true });
  }

  private collectWaterCells(): void {
    this.waterCells.length = 0;
    const seen = new Set<string>();

    const addCell = (col: number, row: number): void => {
      const c = Math.round(col);
      const r = Math.round(row);
      if (!this.coordinates.isInsideGrid(c, r)) return;
      const key = `${c}:${r}`;
      if (seen.has(key)) return;
      seen.add(key);
      this.waterCells.push({ column: c, row: r });
    };

    for (let i = 0; i < PRESET_STREAM_PATH.length - 1; i++) {
      const a = PRESET_STREAM_PATH[i]!;
      const b = PRESET_STREAM_PATH[i + 1]!;
      const steps =
        Math.max(Math.abs(b.column - a.column), Math.abs(b.row - a.row), 1) * 2;
      for (let s = 0; s <= steps; s++) {
        const t = s / steps;
        const baseC = a.column + (b.column - a.column) * t;
        const baseR = a.row + (b.row - a.row) * t;
        addCell(baseC, baseR);
        addCell(baseC + 0.55, baseR);
        addCell(baseC, baseR + 0.55);
      }
    }

    const ceilR = Math.ceil(PRESET_POND_RADIUS);
    for (let dc = -ceilR; dc <= ceilR; dc++) {
      for (let dr = -ceilR; dr <= ceilR; dr++) {
        const dist = Math.hypot(dc, dr);
        if (dist <= PRESET_POND_RADIUS) {
          addCell(
            PRESET_POND_CENTER.column + dc,
            PRESET_POND_CENTER.row + dr,
          );
        }
      }
    }
  }

  private redrawWaterBase(): void {
    this.waterBaseGraphics.clear();
    if (this.width <= 0 || this.height <= 0) return;

    const { tileW, tileH } = this.getTileMetrics();
    const halfW = Math.max(4, tileW * 0.52);
    const halfH = Math.max(2.5, tileH * 0.52);

    for (const cell of this.waterCells) {
      const center = this.coordinates.gridToScreen(
        cell.column,
        cell.row,
        this.width,
        this.height,
      );

      const distToPond = Math.hypot(
        cell.column - PRESET_POND_CENTER.column,
        cell.row - PRESET_POND_CENTER.row,
      );
      const isPond = distToPond <= PRESET_POND_RADIUS;
      const edgeRatio = isPond ? distToPond / PRESET_POND_RADIUS : 0.45;

      this.waterBaseGraphics
        .poly([
          center.x,
          center.y - halfH - 2,
          center.x + halfW + 2,
          center.y,
          center.x,
          center.y + halfH + 2,
          center.x - halfW - 2,
          center.y,
        ])
        .fill({ color: 0xeaf6ff, alpha: 0.95 });

      const waterColor = isPond
        ? edgeRatio < 0.55
          ? 0x16699a
          : 0x2b93c3
        : 0x38a3dc;

      this.waterBaseGraphics
        .poly([
          center.x,
          center.y - halfH + 0.8,
          center.x + halfW - 0.8,
          center.y,
          center.x,
          center.y + halfH - 0.8,
          center.x - halfW + 0.8,
          center.y,
        ])
        .fill({ color: waterColor, alpha: 0.96 })
        .stroke({ color: 0x9be7ff, width: 1.1, alpha: 0.75 });
    }
  }

  private updateShimmer(): void {
    this.waveShimmerGraphics.clear();
    if (this.width <= 0 || this.height <= 0) return;

    const flowOffset = ((this.elapsed * 12) % 16) - 8;

    for (let i = 0; i < this.waterCells.length; i += 2) {
      const cell = this.waterCells[i]!;
      const center = this.coordinates.gridToScreen(
        cell.column,
        cell.row,
        this.width,
        this.height,
      );

      const waveAlpha = 0.35 + 0.25 * Math.sin(this.elapsed * 2.6 + i * 0.9);
      const shiftX = flowOffset * 0.45;
      const shiftY = flowOffset * 0.25;

      this.waveShimmerGraphics
        .moveTo(center.x - 7 + shiftX, center.y - 1 + shiftY)
        .lineTo(center.x + 7 + shiftX, center.y + 1 + shiftY)
        .stroke({
          color: HOLIDAY_PALETTE.softChampagne,
          width: 1.6,
          alpha: waveAlpha,
        });
    }
  }

  private buildOtters(): void {
    for (const spot of PRESET_OTTER_SPOTS) {
      const c = new Container();
      c.label = spot.id;

      const ripple = new Graphics();
      const shadow = new Graphics();
      shadow.ellipse(0, 3, 13, 6).fill({ color: 0x071e2e, alpha: 0.42 });

      const body = new Graphics();
      body
        .ellipse(0, -3.5, 11, 6)
        .fill(0x7c4a27)
        .stroke({ color: 0x2e190c, width: 1.5 });
      body.ellipse(-1.5, -2, 6, 3.2).fill(0xc8966b);
      body
        .circle(9.5, -7.5, 5)
        .fill(0x7c4a27)
        .stroke({ color: 0x2e190c, width: 1.4 });
      body.circle(7.6, -11.8, 1.8).fill(0x59341a);
      body.circle(11.2, -11.8, 1.8).fill(0x59341a);
      body.circle(14, -7.2, 1.6).fill(0x1f140d);
      body.circle(10.6, -8.8, 1.2).fill(0x140d08);
      body.poly([-9.5, -3.5, -18, -1.5, -16.8, -6.5]).fill(0x633b1e).stroke({
        color: 0x2e190c,
        width: 1.4,
      });

      const dirSign = spot.facing % 2 === 0 ? -1 : 1;
      body.scale.set(dirSign * spot.scale, spot.scale);

      c.addChild(ripple, shadow, body);
      this.otters.push({
        spot,
        container: c,
        shadow,
        body,
        ripple,
      });
      this.container.addChild(c);
    }
  }

  private updateOtters(): void {
    if (this.width <= 0 || this.height <= 0) return;

    for (const otter of this.otters) {
      const { spot, container, body, ripple } = otter;
      const basePos = this.coordinates.gridToScreen(
        spot.position.column,
        spot.position.row,
        this.width,
        this.height,
      );

      const t = this.elapsed * 1.45 + spot.swimPhaseOffset;
      const bobX = Math.cos(t) * 9;
      const bobY = Math.sin(t) * 4.5;

      container.position.set(basePos.x + bobX, basePos.y + bobY);
      container.zIndex = Math.round((basePos.y + bobY) * 10) + 25;

      const dirSign = Math.cos(t) >= 0 ? 1 : -1;
      const breathScale = spot.scale * (0.97 + 0.04 * Math.sin(t * 2.2));
      body.scale.set(dirSign * breathScale, breathScale);
      body.rotation = Math.sin(t * 2.2) * 0.06;

      const ringPulse = (((this.elapsed * 0.9 + spot.swimPhaseOffset) % 1) + 1) % 1;
      ripple.clear();
      ripple
        .ellipse(
          0,
          3,
          (11 + ringPulse * 14) * spot.scale * 0.7,
          (5.5 + ringPulse * 7) * spot.scale * 0.7,
        )
        .stroke({
          color: 0xd8f8ff,
          width: 1.6,
          alpha: (1 - ringPulse) * 0.65,
        });
    }
  }
}