
export const ISOMETRIC_GRID_CONFIG = {
  columns: 20,
  rows: 14,
  tileWidth: 64,
  tileHeight: 32,
} as const;

export const ISOMETRIC_GRID_LIMITS = {
  minColumns: 8,
  maxColumns: 40,
  minRows: 8,
  maxRows: 40,
} as const;

// ==========================================
// TYPES
// ==========================================

export interface GridPosition {
  column: number;
  row: number;
}

export interface ScreenPosition {
  x: number;
  y: number;
}

export interface GridSize {
  columns: number;
  rows: number;
}

// ==========================================
// ISOMETRIC COORDINATES
// ==========================================

export class IsometricCoordinates {

  // number türü açıkça belirtildi.
  private columns: number =
    ISOMETRIC_GRID_CONFIG.columns;

  private rows: number =
    ISOMETRIC_GRID_CONFIG.rows;

  // ========================================
  // GET GRID SIZE
  // ========================================

  getGridSize(): GridSize {
    return {
      columns: this.columns,
      rows: this.rows,
    };
  }

  // ========================================
  // SET GRID SIZE
  // ========================================

  setGridSize(
    columns: number,
    rows: number,
  ): boolean {
    if (!this.isValidGridSize(columns, rows)) {
      return false;
    }

    this.columns = columns;
    this.rows = rows;

    return true;
  }

  // ========================================
  // VALIDATE GRID SIZE
  // ========================================

  isValidGridSize(
    columns: number,
    rows: number,
  ): boolean {
    return (
      Number.isInteger(columns) &&
      Number.isInteger(rows) &&
      columns >= ISOMETRIC_GRID_LIMITS.minColumns &&
      columns <= ISOMETRIC_GRID_LIMITS.maxColumns &&
      rows >= ISOMETRIC_GRID_LIMITS.minRows &&
      rows <= ISOMETRIC_GRID_LIMITS.maxRows
    );
  }

  // ========================================
  // GET ORIGIN
  // ========================================

  private getOrigin(
    viewportWidth: number,
    viewportHeight: number,
  ): ScreenPosition {
    const {
      tileWidth,
      tileHeight,
    } = ISOMETRIC_GRID_CONFIG;

    return {
      x:
        viewportWidth / 2 -
        ((this.columns - this.rows) * tileWidth) / 4,

      y:
        viewportHeight / 2 -
        ((this.columns + this.rows - 2) * tileHeight) / 4,
    };
  }

  // ========================================
  // GRID TO SCREEN
  // ========================================

  gridToScreen(
    column: number,
    row: number,
    viewportWidth: number,
    viewportHeight: number,
  ): ScreenPosition {
    const {
      tileWidth,
      tileHeight,
    } = ISOMETRIC_GRID_CONFIG;

    const origin = this.getOrigin(
      viewportWidth,
      viewportHeight,
    );

    return {
      x:
        origin.x +
        (column - row) * (tileWidth / 2),

      y:
        origin.y +
        (column + row) * (tileHeight / 2),
    };
  }

  // ========================================
  // SCREEN TO GRID
  // ========================================

  screenToGrid(
    screenX: number,
    screenY: number,
    viewportWidth: number,
    viewportHeight: number,
  ): GridPosition | null {
    const {
      tileWidth,
      tileHeight,
    } = ISOMETRIC_GRID_CONFIG;

    const origin = this.getOrigin(
      viewportWidth,
      viewportHeight,
    );

    const halfWidth = tileWidth / 2;
    const halfHeight = tileHeight / 2;

    const dx =
      (screenX - origin.x) / halfWidth;

    const dy =
      (screenY - origin.y) / halfHeight;

    const approximateColumn =
      (dx + dy) / 2;

    const approximateRow =
      (dy - dx) / 2;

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
        if (!this.isInsideGrid(column, row)) {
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

  // ========================================
  // IS INSIDE GRID
  // ========================================

  isInsideGrid(
    column: number,
    row: number,
  ): boolean {
    return (
      Number.isInteger(column) &&
      Number.isInteger(row) &&
      column >= 0 &&
      column < this.columns &&
      row >= 0 &&
      row < this.rows
    );
  }
}
