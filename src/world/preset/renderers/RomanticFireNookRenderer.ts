import { Container, Graphics, type Ticker } from 'pixi.js';
import type {
  GridPosition,
  IsometricCoordinates,
} from '../../isometric/IsometricCoordinates';
import { FIRE_NOOK_LAYOUT } from '../../../data/world/LandmarkLayout';
import { HOLIDAY_PALETTE } from '../../atmosphere/HolidayPalette';

export class RomanticFireNookRenderer {
  readonly container = new Container();

  private readonly coordinates: IsometricCoordinates;
  private readonly ticker: Ticker;
  private readonly patioGraphics = new Graphics();
  private readonly structureGraphics = new Graphics();
  private readonly fireAndGlowGraphics = new Graphics();

  private readonly patioCells: GridPosition[] = [];
  private width = 0;
  private height = 0;
  private elapsed = 0;
  private destroyed = false;

  private readonly tick = (t: Ticker): void => {
    if (this.destroyed) return;
    this.elapsed += t.deltaTime * 0.06;
    this.redrawFireAndGlow();
  };

  constructor(coordinates: IsometricCoordinates, ticker: Ticker) {
    this.coordinates = coordinates;
    this.ticker = ticker;

    this.container.label = 'preset-romantic-fire-nook';
    this.container.sortableChildren = true;
    this.container.eventMode = 'none';

    this.patioGraphics.zIndex = 1;
    this.structureGraphics.zIndex = 6;
    this.fireAndGlowGraphics.zIndex = 12;

    this.container.addChild(
      this.patioGraphics,
      this.structureGraphics,
      this.fireAndGlowGraphics,
    );

    this.collectPatioCells();
    this.ticker.add(this.tick);
  }

  resize(width: number, height: number): void {
    this.width = Math.max(0, width);
    this.height = Math.max(0, height);
    this.redrawPatio();
    this.redrawPergolaAndSeats();
    this.redrawFireAndGlow();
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

  private collectPatioCells(): void {
    this.patioCells.length = 0;
    const { center, patioRadiusX, patioRadiusY } = FIRE_NOOK_LAYOUT;
    const maxC = Math.ceil(patioRadiusX);
    const maxR = Math.ceil(patioRadiusY);

    for (let dc = -maxC; dc <= maxC; dc++) {
      for (let dr = -maxR; dr <= maxR; dr++) {
        const dist = Math.hypot(dc / patioRadiusX, dr / patioRadiusY);
        if (dist <= 1) {
          const col = Math.round(center.column + dc);
          const row = Math.round(center.row + dr);
          if (this.coordinates.isInsideGrid(col, row)) {
            this.patioCells.push({ column: col, row });
          }
        }
      }
    }
  }

  private redrawPatio(): void {
    this.patioGraphics.clear();
    if (this.width <= 0 || this.height <= 0) return;

    const { tileW, tileH } = this.getTileMetrics();
    const halfW = Math.max(4, tileW * 0.52);
    const halfH = Math.max(2.5, tileH * 0.52);

    for (const cell of this.patioCells) {
      const p = this.coordinates.gridToScreen(
        cell.column,
        cell.row,
        this.width,
        this.height,
      );

      this.patioGraphics
        .poly([
          p.x,
          p.y - halfH,
          p.x + halfW,
          p.y,
          p.x,
          p.y + halfH,
          p.x - halfW,
          p.y,
        ])
        .fill({ color: 0xb88b67, alpha: 0.94 })
        .stroke({ color: 0x6b472d, width: 1, alpha: 0.7 });
    }
  }

  private redrawPergolaAndSeats(): void {
    this.structureGraphics.clear();
    if (this.width <= 0 || this.height <= 0) return;

    const pergolaPt = this.coordinates.gridToScreen(
      FIRE_NOOK_LAYOUT.pergolaAnchor.column,
      FIRE_NOOK_LAYOUT.pergolaAnchor.row,
      this.width,
      this.height,
    );

    // Pergola arka direkleri ve üst karlı kiriş
    this.structureGraphics
      .rect(pergolaPt.x - 30, pergolaPt.y - 44, 5, 48)
      .fill(0x522e16)
      .rect(pergolaPt.x + 25, pergolaPt.y - 44, 5, 48)
      .fill(0x522e16);

    // Üst ahşap çatı kirişi ve kar örtüsü
    this.structureGraphics
      .poly([
        pergolaPt.x - 36,
        pergolaPt.y - 44,
        pergolaPt.x + 36,
        pergolaPt.y - 44,
        pergolaPt.x + 32,
        pergolaPt.y - 52,
        pergolaPt.x - 32,
        pergolaPt.y - 52,
      ])
      .fill(0x6e3f1f)
      .stroke({ color: 0x381d0d, width: 1.4 });

    this.structureGraphics
      .poly([
        pergolaPt.x - 34,
        pergolaPt.y - 50,
        pergolaPt.x + 34,
        pergolaPt.y - 50,
        pergolaPt.x + 28,
        pergolaPt.y - 56,
        pergolaPt.x - 28,
        pergolaPt.y - 56,
      ])
      .fill({ color: 0xf4faff, alpha: 0.94 });

    // Minderli koltuklar
    for (const seat of FIRE_NOOK_LAYOUT.cushionSeats) {
      const sp = this.coordinates.gridToScreen(
        seat.position.column,
        seat.position.row,
        this.width,
        this.height,
      );

      this.structureGraphics
        .ellipse(sp.x, sp.y + 3, 14, 6)
        .fill({ color: 0x1a0e08, alpha: 0.32 });

      // Ahşap taban
      this.structureGraphics
        .rect(sp.x - 13, sp.y - 7, 26, 9)
        .fill(0x704120)
        .stroke({ color: 0x381e0e, width: 1.2 });

      // Yumuşak krem/gül pembesi minderler
      this.structureGraphics
        .roundRect(sp.x - 11, sp.y - 12, 22, 7, 3)
        .fill(0xf7e7d4)
        .roundRect(sp.x - 9, sp.y - 17, 9, 6, 2)
        .fill(HOLIDAY_PALETTE.roseQuartz)
        .roundRect(sp.x + 1, sp.y - 17, 8, 6, 2)
        .fill(HOLIDAY_PALETTE.crimsonRibbon);
    }

    // Taş ateş çukuru halkası
    const firePt = this.coordinates.gridToScreen(
      FIRE_NOOK_LAYOUT.firePitPosition.column,
      FIRE_NOOK_LAYOUT.firePitPosition.row,
      this.width,
      this.height,
    );

    this.structureGraphics
      .ellipse(firePt.x, firePt.y + 2, 16, 8)
      .fill(0x5b6470)
      .stroke({ color: 0x2c333b, width: 1.6 });
    this.structureGraphics
      .ellipse(firePt.x, firePt.y + 1, 10.5, 5)
      .fill(0x2b1810);

    // Kütükler
    this.structureGraphics
      .moveTo(firePt.x - 7, firePt.y + 2)
      .lineTo(firePt.x + 7, firePt.y - 1)
      .stroke({ color: 0x4d2a14, width: 3 })
      .moveTo(firePt.x - 6, firePt.y - 1)
      .lineTo(firePt.x + 6, firePt.y + 2)
      .stroke({ color: 0x3b1f0e, width: 3 });
  }

  private redrawFireAndGlow(): void {
    this.fireAndGlowGraphics.clear();
    if (this.width <= 0 || this.height <= 0) return;

    const firePt = this.coordinates.gridToScreen(
      FIRE_NOOK_LAYOUT.firePitPosition.column,
      FIRE_NOOK_LAYOUT.firePitPosition.row,
      this.width,
      this.height,
    );

    const flicker = 0.85 + 0.15 * Math.sin(this.elapsed * 5.2);
    const sway = Math.sin(this.elapsed * 4.1) * 2.2;

    // Geniş sıcak ateş halesi
    this.fireAndGlowGraphics
      .ellipse(firePt.x, firePt.y - 2, 48 * flicker, 26 * flicker)
      .fill({ color: 0xff8c38, alpha: 0.16 * flicker });
    this.fireAndGlowGraphics
      .ellipse(firePt.x, firePt.y - 4, 24 * flicker, 14 * flicker)
      .fill({ color: HOLIDAY_PALETTE.warmGold, alpha: 0.25 * flicker });

    // Dış turuncu alev
    this.fireAndGlowGraphics
      .poly([
        firePt.x - 8,
        firePt.y + 1,
        firePt.x - 4 + sway * 0.5,
        firePt.y - 12 * flicker,
        firePt.x + sway,
        firePt.y - 20 * flicker,
        firePt.x + 5 + sway * 0.5,
        firePt.y - 11 * flicker,
        firePt.x + 8,
        firePt.y + 1,
      ])
      .fill({ color: 0xff6b24, alpha: 0.94 });

    // İç parlak sarı alev
    this.fireAndGlowGraphics
      .poly([
        firePt.x - 4.5,
        firePt.y,
        firePt.x + sway * 0.7,
        firePt.y - 13 * flicker,
        firePt.x + 4.5,
        firePt.y,
      ])
      .fill({ color: 0xffe478, alpha: 0.96 });

    // Pergola peri ışıkları
    const pergolaPt = this.coordinates.gridToScreen(
      FIRE_NOOK_LAYOUT.pergolaAnchor.column,
      FIRE_NOOK_LAYOUT.pergolaAnchor.row,
      this.width,
      this.height,
    );
    for (let i = -3; i <= 3; i++) {
      const lx = pergolaPt.x + i * 9;
      const ly = pergolaPt.y - 42 + Math.abs(i) * 0.8;
      const alpha = 0.65 + 0.35 * Math.sin(this.elapsed * 2.5 + i);
      this.fireAndGlowGraphics
        .circle(lx, ly, 2.2)
        .fill({ color: HOLIDAY_PALETTE.warmGold, alpha });
    }

    // Köşe fenerleri
    for (const lp of FIRE_NOOK_LAYOUT.lanternPositions) {
      const pos = this.coordinates.gridToScreen(
        lp.column,
        lp.row,
        this.width,
        this.height,
      );
      this.fireAndGlowGraphics
        .circle(pos.x, pos.y - 8, 12 * flicker)
        .fill({ color: HOLIDAY_PALETTE.warmGold, alpha: 0.22 });
      this.fireAndGlowGraphics
        .rect(pos.x - 3, pos.y - 11, 6, 9)
        .fill(0x3a2315)
        .stroke({ color: HOLIDAY_PALETTE.warmGold, width: 1 });
      this.fireAndGlowGraphics
        .circle(pos.x, pos.y - 7, 2.4)
        .fill(HOLIDAY_PALETTE.softChampagne);
    }
  }
}