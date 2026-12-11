import { Container, Graphics, type Ticker } from 'pixi.js';
import type {
  GridPosition,
  IsometricCoordinates,
} from '../../isometric/IsometricCoordinates';
import { HOLIDAY_PLAZA_LAYOUT } from '../../../data/world/LandmarkLayout';
import { HOLIDAY_PALETTE } from '../../atmosphere/HolidayPalette';

export class HolidayPlazaRenderer {
  readonly container = new Container();

  private readonly coordinates: IsometricCoordinates;
  private readonly ticker: Ticker;
  private readonly groundGraphics = new Graphics();
  private readonly propsGraphics = new Graphics();
  private readonly treeGraphics = new Graphics();
  private readonly lightsGraphics = new Graphics();

  private readonly plazaCells: GridPosition[] = [];
  private width = 0;
  private height = 0;
  private elapsed = 0;
  private destroyed = false;

  private readonly tick = (t: Ticker): void => {
    if (this.destroyed) return;
    this.elapsed += t.deltaTime * 0.045;
    this.redrawLights();
  };

  constructor(coordinates: IsometricCoordinates, ticker: Ticker) {
    this.coordinates = coordinates;
    this.ticker = ticker;

    this.container.label = 'preset-holiday-plaza';
    this.container.sortableChildren = true;
    this.container.eventMode = 'none';

    this.groundGraphics.zIndex = 1;
    this.propsGraphics.zIndex = 5;
    this.treeGraphics.zIndex = 8;
    this.lightsGraphics.zIndex = 12;

    this.container.addChild(
      this.groundGraphics,
      this.propsGraphics,
      this.treeGraphics,
      this.lightsGraphics,
    );

    this.collectPlazaCells();
    this.ticker.add(this.tick);
  }

  resize(width: number, height: number): void {
    this.width = Math.max(0, width);
    this.height = Math.max(0, height);
    this.redrawPlazaGround();
    this.redrawStallsAndSnowman();
    this.redrawChristmasTree();
    this.redrawLights();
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

  private collectPlazaCells(): void {
    this.plazaCells.length = 0;
    const { center, plazaRadiusX, plazaRadiusY } = HOLIDAY_PLAZA_LAYOUT;
    const maxC = Math.ceil(plazaRadiusX);
    const maxR = Math.ceil(plazaRadiusY);

    for (let dc = -maxC; dc <= maxC; dc++) {
      for (let dr = -maxR; dr <= maxR; dr++) {
        const dist = Math.hypot(dc / plazaRadiusX, dr / plazaRadiusY);
        if (dist <= 1) {
          const col = Math.round(center.column + dc);
          const row = Math.round(center.row + dr);
          if (this.coordinates.isInsideGrid(col, row)) {
            this.plazaCells.push({ column: col, row });
          }
        }
      }
    }
  }

  private redrawPlazaGround(): void {
    this.groundGraphics.clear();
    if (this.width <= 0 || this.height <= 0) return;

    const { tileW, tileH } = this.getTileMetrics();
    const halfW = Math.max(4, tileW * 0.52);
    const halfH = Math.max(2.5, tileH * 0.52);
    const { center, plazaRadiusX, plazaRadiusY } = HOLIDAY_PLAZA_LAYOUT;

    for (const cell of this.plazaCells) {
      const p = this.coordinates.gridToScreen(
        cell.column,
        cell.row,
        this.width,
        this.height,
      );
      const dist = Math.hypot(
        (cell.column - center.column) / plazaRadiusX,
        (cell.row - center.row) / plazaRadiusY,
      );

      const tileColor = dist < 0.45 ? 0xd9c2a8 : dist < 0.8 ? 0xcab096 : 0xb89c82;
      this.groundGraphics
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
        .fill({ color: tileColor, alpha: 0.94 })
        .stroke({ color: 0x7d634d, width: 1, alpha: 0.65 });
    }
  }

  private redrawStallsAndSnowman(): void {
    this.propsGraphics.clear();
    if (this.width <= 0 || this.height <= 0) return;

    // Pazar tezgâhları
    for (const stall of HOLIDAY_PLAZA_LAYOUT.stalls) {
      const p = this.coordinates.gridToScreen(
        stall.position.column,
        stall.position.row,
        this.width,
        this.height,
      );

      // Gölge
      this.propsGraphics
        .ellipse(p.x, p.y + 4, 24, 11)
        .fill({ color: 0x0b1521, alpha: 0.3 });

      // Ahşap tezgâh gövdesi
      this.propsGraphics
        .rect(p.x - 18, p.y - 16, 36, 18)
        .fill(0x7c4824)
        .stroke({ color: 0x3b1f0e, width: 1.5 });

      // Tezgâh üstü sıcak ışık / ürünler
      this.propsGraphics
        .rect(p.x - 14, p.y - 24, 28, 9)
        .fill({ color: HOLIDAY_PALETTE.warmGold, alpha: 0.85 });

      // Direkler
      this.propsGraphics
        .rect(p.x - 17, p.y - 34, 3, 20)
        .fill(0x4a2912)
        .rect(p.x + 14, p.y - 34, 3, 20)
        .fill(0x4a2912);

      // Çizgili tente
      this.propsGraphics
        .poly([
          p.x - 22,
          p.y - 30,
          p.x + 22,
          p.y - 30,
          p.x + 18,
          p.y - 42,
          p.x - 18,
          p.y - 42,
        ])
        .fill(stall.awningColor)
        .stroke({ color: 0x4d171c, width: 1.4 });

      // Beyaz şeritler
      for (let sx = -12; sx <= 12; sx += 12) {
        this.propsGraphics
          .rect(p.x + sx - 2.5, p.y - 41, 5, 11)
          .fill({ color: 0xfff8ee, alpha: 0.92 });
      }
    }

    // Işık direkleri
    for (const pole of HOLIDAY_PLAZA_LAYOUT.lightPoles) {
      const p = this.coordinates.gridToScreen(
        pole.position.column,
        pole.position.row,
        this.width,
        this.height,
      );
      this.propsGraphics
        .ellipse(p.x, p.y + 2, 6, 3)
        .fill({ color: 0x0b1521, alpha: 0.3 });
      this.propsGraphics
        .rect(p.x - 2, p.y - 34, 4, 36)
        .fill(0x2f2523);
      this.propsGraphics
        .circle(p.x, p.y - 36, 4.5)
        .fill(HOLIDAY_PALETTE.softChampagne)
        .stroke({ color: HOLIDAY_PALETTE.warmGold, width: 1.3 });
    }

    // Kardan adam
    const sm = this.coordinates.gridToScreen(
      HOLIDAY_PLAZA_LAYOUT.snowmanPosition.column,
      HOLIDAY_PLAZA_LAYOUT.snowmanPosition.row,
      this.width,
      this.height,
    );
    this.propsGraphics
      .ellipse(sm.x, sm.y + 3, 11, 5)
      .fill({ color: 0x0b1521, alpha: 0.28 });
    this.propsGraphics
      .circle(sm.x, sm.y - 4, 9.5)
      .fill(0xf7fbff)
      .stroke({ color: 0x9cb4c9, width: 1.2 });
    this.propsGraphics
      .circle(sm.x, sm.y - 16, 6.8)
      .fill(0xf7fbff)
      .stroke({ color: 0x9cb4c9, width: 1.2 });
    // Atkı ve havuç burun
    this.propsGraphics
      .rect(sm.x - 6, sm.y - 12, 12, 3.2)
      .fill(HOLIDAY_PALETTE.crimsonRibbon);
    this.propsGraphics
      .poly([sm.x + 1, sm.y - 16, sm.x + 8, sm.y - 15, sm.x + 1, sm.y - 14])
      .fill(0xf27d29);
    // Gözler ve şapka
    this.propsGraphics
      .circle(sm.x - 2.2, sm.y - 18, 1.1)
      .fill(0x1f242b)
      .circle(sm.x + 2.2, sm.y - 18, 1.1)
      .fill(0x1f242b);
    this.propsGraphics
      .rect(sm.x - 7, sm.y - 23, 14, 2.5)
      .fill(0x28252b)
      .rect(sm.x - 4.5, sm.y - 30, 9, 7.5)
      .fill(0x28252b);
  }

  private redrawChristmasTree(): void {
    this.treeGraphics.clear();
    if (this.width <= 0 || this.height <= 0) return;

    const p = this.coordinates.gridToScreen(
      HOLIDAY_PLAZA_LAYOUT.treePosition.column,
      HOLIDAY_PLAZA_LAYOUT.treePosition.row,
      this.width,
      this.height,
    );

    // Gölge ve gövde
    this.treeGraphics
      .ellipse(p.x, p.y + 6, 30, 14)
      .fill({ color: 0x091622, alpha: 0.35 });
    this.treeGraphics
      .rect(p.x - 5, p.y - 10, 10, 16)
      .fill(0x4a2a14);

    // 4 katmanlı yılbaşı çamı
    const tiers = [
      { y: -8, w: 34, h: 30, color: 0x185235 },
      { y: -26, w: 28, h: 28, color: 0x1f6642 },
      { y: -44, w: 21, h: 25, color: 0x267a4f },
      { y: -60, w: 14, h: 22, color: 0x2f8f5e },
    ];

    for (const tier of tiers) {
      this.treeGraphics
        .poly([
          p.x - tier.w,
          p.y + tier.y,
          p.x + tier.w,
          p.y + tier.y,
          p.x,
          p.y + tier.y - tier.h,
        ])
        .fill(tier.color)
        .stroke({ color: 0x0d2e1d, width: 1.5 });

      // Kar dokunuşu
      this.treeGraphics
        .poly([
          p.x - tier.w * 0.45,
          p.y + tier.y - tier.h * 0.52,
          p.x + tier.w * 0.45,
          p.y + tier.y - tier.h * 0.52,
          p.x,
          p.y + tier.y - tier.h,
        ])
        .fill({ color: 0xf2f8ff, alpha: 0.72 });
    }

    // Ağaç altı hediye paketleri
    for (const gift of HOLIDAY_PLAZA_LAYOUT.giftsAroundTree) {
      const gx = p.x + gift.offsetX;
      const gy = p.y + gift.offsetY;
      this.treeGraphics
        .rect(gx - gift.width * 0.5, gy - gift.height, gift.width, gift.height)
        .fill(gift.boxColor)
        .stroke({ color: 0x2b1712, width: 1.1 });
      this.treeGraphics
        .rect(gx - 1.5, gy - gift.height, 3, gift.height)
        .fill(gift.ribbonColor)
        .rect(gx - gift.width * 0.5, gy - gift.height * 0.55, gift.width, 2.5)
        .fill(gift.ribbonColor);
    }
  }

  private redrawLights(): void {
    this.lightsGraphics.clear();
    if (this.width <= 0 || this.height <= 0) return;

    const treePt = this.coordinates.gridToScreen(
      HOLIDAY_PLAZA_LAYOUT.treePosition.column,
      HOLIDAY_PLAZA_LAYOUT.treePosition.row,
      this.width,
      this.height,
    );

    // Tepe yıldızı ve halesi
    const starPulse = 0.8 + 0.2 * Math.sin(this.elapsed * 3.2);
    const starY = treePt.y - 84;
    this.lightsGraphics
      .circle(treePt.x, starY, 16 * starPulse)
      .fill({ color: HOLIDAY_PALETTE.warmGold, alpha: 0.28 * starPulse });
    this.lightsGraphics
      .poly([
        treePt.x,
        starY - 9,
        treePt.x + 2.8,
        starY - 2.8,
        treePt.x + 9,
        starY - 2,
        treePt.x + 4,
        starY + 2.5,
        treePt.x + 5.5,
        starY + 8.5,
        treePt.x,
        starY + 5,
        treePt.x - 5.5,
        starY + 8.5,
        treePt.x - 4,
        starY + 2.5,
        treePt.x - 9,
        starY - 2,
        treePt.x - 2.8,
        starY - 2.8,
      ])
      .fill(HOLIDAY_PALETTE.warmGold)
      .stroke({ color: 0xffffff, width: 1 });

    // Ağaç üzerindeki parlayan süs ışıkları
    const ornaments = [
      { dx: -16, dy: -16, color: HOLIDAY_PALETTE.crimsonRibbon },
      { dx: 12, dy: -14, color: HOLIDAY_PALETTE.warmGold },
      { dx: -4, dy: -22, color: HOLIDAY_PALETTE.roseQuartz },
      { dx: -12, dy: -34, color: HOLIDAY_PALETTE.warmGold },
      { dx: 10, dy: -36, color: HOLIDAY_PALETTE.crimsonRibbon },
      { dx: 0, dy: -46, color: HOLIDAY_PALETTE.softChampagne },
      { dx: -7, dy: -56, color: HOLIDAY_PALETTE.roseQuartz },
      { dx: 6, dy: -62, color: HOLIDAY_PALETTE.warmGold },
    ];

    for (let i = 0; i < ornaments.length; i++) {
      const o = ornaments[i]!;
      const twinkle = 0.6 + 0.4 * Math.sin(this.elapsed * 3.8 + i * 1.1);
      this.lightsGraphics
        .circle(treePt.x + o.dx, treePt.y + o.dy, 2.8)
        .fill({ color: o.color, alpha: twinkle });
    }

    // Direkler arası sarkan yılbaşı ışık telleri
    const poles = HOLIDAY_PLAZA_LAYOUT.lightPoles.map((pole) =>
      this.coordinates.gridToScreen(
        pole.position.column,
        pole.position.row,
        this.width,
        this.height,
      ),
    );

    for (let i = 0; i < poles.length - 1; i++) {
      const a = poles[i]!;
      const b = poles[i + 1]!;
      const midX = (a.x + b.x) * 0.5;
      const midY = (a.y + b.y) * 0.5 - 24;

      this.lightsGraphics
        .moveTo(a.x, a.y - 34)
        .quadraticCurveTo(midX, midY, b.x, b.y - 34)
        .stroke({ color: 0x3b2c26, width: 1.2, alpha: 0.85 });

      const bulbCount = 6;
      for (let j = 1; j < bulbCount; j++) {
        const t = j / bulbCount;
        const bx = (1 - t) * (1 - t) * a.x + 2 * (1 - t) * t * midX + t * t * b.x;
        const by =
          (1 - t) * (1 - t) * (a.y - 34) +
          2 * (1 - t) * t * midY +
          t * t * (b.y - 34);
        const alpha = 0.65 + 0.35 * Math.sin(this.elapsed * 3 + i * 2 + j);
        const color = j % 2 === 0 ? HOLIDAY_PALETTE.warmGold : HOLIDAY_PALETTE.roseQuartz;

        this.lightsGraphics
          .circle(bx, by + 2, 2.4)
          .fill({ color, alpha });
      }
    }
  }
}