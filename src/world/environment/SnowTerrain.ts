
import { Graphics } from 'pixi.js';

const SNOW_PALETTE = [
  0xe4edf3,
  0xdfeaf1,
  0xe8f1f6,
  0xd9e6ee,
  0xe1ebf2,
  0xe6eef4,
] as const;

export class SnowTerrain {
  drawSurface(
    graphics: Graphics,
    x: number,
    y: number,
    column: number,
    row: number,
    tileWidth: number,
    tileHeight: number,
  ): void {
    const halfWidth = tileWidth / 2;
    const halfHeight = tileHeight / 2;

    const seed = this.getSeed(column, row, 0);

    const color =
      SNOW_PALETTE[seed % SNOW_PALETTE.length]!;

    graphics
      .moveTo(x, y - halfHeight)
      .lineTo(x + halfWidth, y)
      .lineTo(x, y + halfHeight)
      .lineTo(x - halfWidth, y)
      .closePath()
      .fill(color)
      .stroke({
        color: 0xaebfce,
        width: 1,
        alpha: 0.20,
      });
  }

  drawDetails(
    graphics: Graphics,
    x: number,
    y: number,
    column: number,
    row: number,
    tileWidth: number,
    tileHeight: number,
  ): void {
    const seed = this.getSeed(column, row, 1);

    const detailType = seed % 100;

    // Kar dokuları.
    if (detailType < 60) {
      this.drawSnowTexture(
        graphics,
        x,
        y,
        column,
        row,
        tileWidth,
        tileHeight,
      );
    }

    // Kar birikintileri.
    if (detailType >= 60 && detailType < 78) {
      this.drawSnowPile(graphics, x, y);
    }

    // Küçük buz parçaları.
    if (detailType >= 78 && detailType < 88) {
      this.drawIcePatch(graphics, x, y);
    }

    // Kalan hücreler sade bırakılır.
  }

  private drawSnowTexture(
    graphics: Graphics,
    x: number,
    y: number,
    column: number,
    row: number,
    tileWidth: number,
    tileHeight: number,
  ): void {
    const detailCount =
      2 + (this.getSeed(column, row, 2) % 4);

    for (let index = 0; index < detailCount; index++) {
      const seed = this.getSeed(
        column,
        row,
        index + 3,
      );

      const offsetX =
        ((seed % 101) / 100 - 0.5) *
        tileWidth * 0.4;

      const offsetY =
        (((seed >>> 8) % 101) / 100 - 0.5) *
        tileHeight * 0.35;

      const size = 2 + (seed % 3);

      graphics
        .rect(
          Math.round(x + offsetX),
          Math.round(y + offsetY),
          size,
          2,
        )
        .fill({
          color: index % 2 === 0
            ? 0xffffff
            : 0xb6cbd9,
          alpha: 0.38,
        });
    }
  }

  private drawSnowPile(
    graphics: Graphics,
    x: number,
    y: number,
  ): void {
    // Alt gölge.
    graphics
      .rect(x - 9, y + 1, 18, 3)
      .fill({
        color: 0xa8bece,
        alpha: 0.35,
      });

    // Ana kar kütlesi.
    graphics
      .rect(x - 8, y - 2, 16, 5)
      .rect(x - 5, y - 5, 10, 4)
      .fill(0xf0f6fa);

    // Aydınlık üst bölüm.
    graphics
      .rect(x - 4, y - 5, 8, 2)
      .rect(x - 7, y - 2, 5, 2)
      .fill(0xffffff);

    // Alt kenar.
    graphics
      .rect(x - 7, y + 2, 14, 1)
      .fill(0xd1e1ec);
  }

  private drawIcePatch(
    graphics: Graphics,
    x: number,
    y: number,
  ): void {
    // Buz parçasının dış bölümü.
    graphics
      .moveTo(x - 10, y)
      .lineTo(x - 3, y - 5)
      .lineTo(x + 9, y - 2)
      .lineTo(x + 11, y + 2)
      .lineTo(x + 1, y + 6)
      .closePath()
      .fill({
        color: 0xa9ccdf,
        alpha: 0.55,
      });

    // İç buz dokusu.
    graphics
      .moveTo(x - 6, y)
      .lineTo(x - 1, y - 3)
      .lineTo(x + 7, y)
      .lineTo(x, y + 3)
      .closePath()
      .fill({
        color: 0xc5e2ed,
        alpha: 0.75,
      });

    // Işık yansımaları.
    graphics
      .rect(x - 3, y - 2, 6, 1)
      .rect(x + 3, y + 1, 3, 1)
      .fill({
        color: 0xffffff,
        alpha: 0.75,
      });
  }

  // Aynı koordinatlar her zaman aynı deseni üretir.
  private getSeed(
    column: number,
    row: number,
    salt: number,
  ): number {
    let seed =
      Math.imul(column + 1, 73856093) ^
      Math.imul(row + 1, 19349663) ^
      Math.imul(salt + 1, 83492791);

    seed = Math.imul(
      seed ^ (seed >>> 16),
      0x45d9f3b,
    );

    return (seed ^ (seed >>> 16)) >>> 0;
  }
}
