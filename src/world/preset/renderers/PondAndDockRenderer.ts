import { Container, Graphics, type Ticker } from 'pixi.js';
import type { IsometricCoordinates } from '../../isometric/IsometricCoordinates';
import {
  POND_BRIDGE,
  POND_DOCK,
  POND_SHORE_ROCKS,
  POND_SPEC,
} from '../../../data/world/WaterNetworkLayout';
import { HOLIDAY_PALETTE } from '../../atmosphere/HolidayPalette';

export class PondAndDockRenderer {
  readonly container = new Container();

  private readonly coordinates: IsometricCoordinates;
  private readonly ticker: Ticker;
  private readonly pondGraphics = new Graphics();
  private readonly dockGraphics = new Graphics();
  private readonly bridgeGraphics = new Graphics();
  private readonly glowGraphics = new Graphics();

  private width = 0;
  private height = 0;
  private elapsed = 0;
  private destroyed = false;

  private readonly tick = (t: Ticker): void => {
    if (this.destroyed) return;
    this.elapsed += t.deltaTime * 0.04;
    this.redrawGlow();
  };

  constructor(coordinates: IsometricCoordinates, ticker: Ticker) {
    this.coordinates = coordinates;
    this.ticker = ticker;

    this.container.label = 'preset-pond-dock-bridge';
    this.container.sortableChildren = true;
    this.container.eventMode = 'none';

    this.pondGraphics.zIndex = 1;
    this.dockGraphics.zIndex = 4;
    this.bridgeGraphics.zIndex = 10;
    this.glowGraphics.zIndex = 11;

    this.container.addChild(
      this.pondGraphics,
      this.dockGraphics,
      this.bridgeGraphics,
      this.glowGraphics,
    );

    this.ticker.add(this.tick);
  }

  resize(width: number, height: number): void {
    this.width = Math.max(0, width);
    this.height = Math.max(0, height);
    this.redrawPond();
    this.redrawDock();
    this.redrawBridge();
    this.redrawGlow();
  }

  destroy(): void {
    if (this.destroyed) return;
    this.destroyed = true;
    this.ticker.remove(this.tick);
    this.container.destroy({ children: true });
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

  private redrawPond(): void {
    this.pondGraphics.clear();
    if (this.width <= 0 || this.height <= 0) return;

    const { tileW, tileH } = this.getTileMetrics();
    const c = this.coordinates.gridToScreen(
      POND_SPEC.center.column,
      POND_SPEC.center.row,
      this.width,
      this.height,
    );
    const rx = POND_SPEC.radiusX * tileW * 0.56;
    const ry = POND_SPEC.radiusY * tileH * 0.56;

    // Organik çoklu lob (tek elips yerine doğal gölet formu)
    const lobes = [
      { dx: 0, dy: 0, sx: 1, sy: 1 },
      { dx: -rx * 0.34, dy: -ry * 0.14, sx: 0.72, sy: 0.78 },
      { dx: rx * 0.36, dy: ry * 0.12, sx: 0.68, sy: 0.72 },
    ];

    // 1) Karlı kıyı çerçevesi
    for (const l of lobes) {
      this.pondGraphics
        .ellipse(c.x + l.dx, c.y + l.dy, rx * l.sx + 9, ry * l.sy + 6)
        .fill({ color: 0xe6f3fc, alpha: 0.96 });
    }
    // 2) Buzlu açık mavi sığ kıyı
    for (const l of lobes) {
      this.pondGraphics
        .ellipse(c.x + l.dx, c.y + l.dy, rx * l.sx + 2, ry * l.sy + 1.5)
        .fill({ color: 0x7fd4f2, alpha: 0.95 });
    }
    // 3) Orta derinlik gölet suyu
    for (const l of lobes) {
      this.pondGraphics
        .ellipse(c.x + l.dx, c.y + l.dy, rx * l.sx - 4, ry * l.sy - 3)
        .fill({ color: 0x2482b5, alpha: 0.98 });
    }
    // 4) Merkez derin mavi
    this.pondGraphics
      .ellipse(c.x, c.y + 2, rx * 0.68, ry * 0.62)
      .fill({ color: 0x155b8a, alpha: 0.92 });

    // Kıyı kayaları ve kar tepeleri
    for (const rock of POND_SHORE_ROCKS) {
      if (!this.coordinates.isInsideGrid(rock.position.column, rock.position.row)) {
        continue;
      }
      const p = this.coordinates.gridToScreen(
        rock.position.column,
        rock.position.row,
        this.width,
        this.height,
      );
      const s = rock.scale;

      this.pondGraphics
        .ellipse(p.x, p.y + 3 * s, 12 * s, 5.5 * s)
        .fill({ color: 0x091c2b, alpha: 0.35 });

      this.pondGraphics
        .poly([
          p.x - 11 * s, p.y + 1 * s,
          p.x - 7 * s, p.y - 9 * s,
          p.x + 5 * s, p.y - 10 * s,
          p.x + 12 * s, p.y + 1 * s,
          p.x + 4 * s, p.y + 5 * s,
          p.x - 6 * s, p.y + 5 * s,
        ])
        .fill({ color: 0x677789, alpha: 0.98 })
        .stroke({ color: 0x2f3842, width: 1.4 });

      if (rock.snowCap) {
        this.pondGraphics
          .poly([
            p.x - 7 * s, p.y - 8 * s,
            p.x + 4 * s, p.y - 9 * s,
            p.x + 7 * s, p.y - 4 * s,
            p.x - 4 * s, p.y - 4 * s,
          ])
          .fill({ color: 0xf5faff, alpha: 0.96 });
      }
    }
  }

  private redrawDock(): void {
    this.dockGraphics.clear();
    if (this.width <= 0 || this.height <= 0) return;

    const { tileW, tileH } = this.getTileMetrics();
    for (let i = 0; i < POND_DOCK.lengthTiles; i++) {
      const col = POND_DOCK.anchor.column + (POND_DOCK.direction === 'east' ? i : 0);
      const row = POND_DOCK.anchor.row + (POND_DOCK.direction === 'south' ? i : 0);
      if (!this.coordinates.isInsideGrid(col, row)) continue;

      const p = this.coordinates.gridToScreen(col, row, this.width, this.height);
      const hw = Math.max(6, tileW * 0.45);
      const hh = Math.max(3.5, tileH * 0.45);

      this.dockGraphics
        .rect(p.x - hw * 0.7, p.y, 4, 8)
        .fill(0x3b2212)
        .rect(p.x + hw * 0.55, p.y, 4, 8)
        .fill(0x3b2212);

      this.dockGraphics
        .poly([
          p.x, p.y - hh - 3,
          p.x + hw, p.y - 3,
          p.x, p.y + hh - 3,
          p.x - hw, p.y - 3,
        ])
        .fill({ color: 0x9c6234, alpha: 0.98 })
        .stroke({ color: 0x4a2b14, width: 1.4 });
    }
  }

  private redrawBridge(): void {
    this.bridgeGraphics.clear();
    if (this.width <= 0 || this.height <= 0) return;

    const startPt = this.coordinates.gridToScreen(
      POND_BRIDGE.start.column,
      POND_BRIDGE.start.row,
      this.width,
      this.height,
    );
    const endPt = this.coordinates.gridToScreen(
      POND_BRIDGE.end.column,
      POND_BRIDGE.end.row,
      this.width,
      this.height,
    );

    const midX = (startPt.x + endPt.x) * 0.5;
    const midY = (startPt.y + endPt.y) * 0.5 - POND_BRIDGE.archHeight;

    this.bridgeGraphics
      .moveTo(startPt.x, startPt.y - 2)
      .quadraticCurveTo(midX, midY, endPt.x, endPt.y - 2)
      .stroke({ color: 0x5c3619, width: 13, cap: 'round' });

    this.bridgeGraphics
      .moveTo(startPt.x, startPt.y - 5)
      .quadraticCurveTo(midX, midY - 3, endPt.x, endPt.y - 5)
      .stroke({ color: 0xb87642, width: 8, cap: 'round' });

    this.bridgeGraphics
      .moveTo(startPt.x, startPt.y - 13)
      .quadraticCurveTo(midX, midY - 11, endPt.x, endPt.y - 13)
      .stroke({ color: 0x472811, width: 2.4, cap: 'round' });

    this.bridgeGraphics
      .circle(midX, midY - 8, 4.5)
      .fill(HOLIDAY_PALETTE.crimsonRibbon)
      .stroke({ color: HOLIDAY_PALETTE.warmGold, width: 1.2 });
  }

  private redrawGlow(): void {
    this.glowGraphics.clear();
    if (this.width <= 0 || this.height <= 0) return;

    const dockAnchorPt = this.coordinates.gridToScreen(
      POND_DOCK.anchor.column,
      POND_DOCK.anchor.row,
      this.width,
      this.height,
    );
    const pulse = 0.72 + 0.28 * Math.sin(this.elapsed * 2.5);

    const lx = dockAnchorPt.x + 8;
    const ly = dockAnchorPt.y - 16;

    this.glowGraphics
      .circle(lx, ly, 18)
      .fill({ color: HOLIDAY_PALETTE.warmGold, alpha: 0.24 * pulse });
    this.glowGraphics.rect(lx - 1.5, ly - 8, 3, 12).fill(0x3b2212);
    this.glowGraphics
      .circle(lx, ly - 10, 4.2)
      .fill(HOLIDAY_PALETTE.softChampagne)
      .stroke({ color: HOLIDAY_PALETTE.warmGold, width: 1.3 });
  }
}