
export const ISOMETRIC_GRID_CONFIG = {
  columns: 20,
  rows: 14,
  tileWidth: 64,
  tileHeight: 32,
} as const;

export interface GridPosition {
  column: number;
  row: number;
}

export interface ScreenPosition {
  x: number;
  y: number;
}

export class IsometricCoordinates {
  private getOrigin(
    viewportWidth: number,
    viewportHeight: number,
  ): ScreenPosition {
    const { columns, rows, tileWidth, tileHeight } =
      ISOMETRIC_GRID_CONFIG;

    return {
      x:
        viewportWidth / 2 -
        ((columns - rows) * tileWidth) / 4,

      y:
        viewportHeight / 2 -
        ((columns + rows - 2) * tileHeight) / 4,
    };
  }

  gridToScreen(
    column: number,
    row: number,
    viewportWidth: number,
    viewportHeight: number,
  ): ScreenPosition {
    const { tileWidth, tileHeight } = ISOMETRIC_GRID_CONFIG;

    const origin = this.getOrigin(
      viewportWidth,
      viewportHeight,
    );

    return {
      x: origin.x + (column - row) * (tileWidth / 2),
      y: origin.y + (column + row) * (tileHeight / 2),
    };
  }

  screenToGrid(
    screenX: number,
    screenY: number,
    viewportWidth: number,
    viewportHeight: number,
  ): GridPosition | null {
    const { columns, rows, tileWidth, tileHeight } =
      ISOMETRIC_GRID_CONFIG;

    const origin = this.getOrigin(
      viewportWidth,
      viewportHeight,
    );

    const halfWidth = tileWidth / 2;
    const halfHeight = tileHeight / 2;

    const dx = (screenX - origin.x) / halfWidth;
    const dy = (screenY - origin.y) / halfHeight;

    const approximateColumn = (dx + dy) / 2;
    const approximateRow = (dy - dx) / 2;

    let nearestPosition: GridPosition | null = null;
    let nearestDistance = Infinity;

    for (
      let column = Math.floor(approximateColumn) - 1;
      column <= Math.ceil(approximateColumn) + 1;
      column++
    ) {
      for (
        let row = Math.floor(approximateRow) - 1;
        row <= Math.ceil(approximateRow) + 1;
        row++
      ) {
        if (
          column < 0 ||
          column >= columns ||
          row < 0 ||
          row >= rows
        ) {
          continue;
        }

        const center = this.gridToScreen(
          column,
          row,
          viewportWidth,
          viewportHeight,
        );

        const distance =
          Math.abs(screenX - center.x) / halfWidth +
          Math.abs(screenY - center.y) / halfHeight;

        if (
          distance <= 1 + 1e-9 &&
          distance < nearestDistance
        ) {
          nearestDistance = distance;

          nearestPosition = {
            column,
            row,
          };
        }
      }
    }

    return nearestPosition;
  }

  isInsideGrid(column: number, row: number): boolean {
    const { columns, rows } = ISOMETRIC_GRID_CONFIG;

    return (
      Number.isInteger(column) &&
      Number.isInteger(row) &&
      column >= 0 &&
      column < columns &&
      row >= 0 &&
      row < rows
    );
  }
}
