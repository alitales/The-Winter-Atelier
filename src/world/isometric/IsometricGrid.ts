import { Container, Graphics } from 'pixi.js';

import type {
  GridPosition,
  IsometricCoordinates,
} from './IsometricCoordinates';

import {
  SnowTerrain,
  TILE_HEIGHT,
  TILE_WIDTH,
  type TerrainType,
} from '../environment/SnowTerrain';

export class IsometricGrid {
  readonly container = new Container();

  private readonly groundLayer = new Graphics();
  private readonly terrain: SnowTerrain;
  private readonly gridLinesLayer = new Graphics();
  private readonly hoverLayer = new Graphics();

  private readonly coordinates: IsometricCoordinates;
  private readonly paintedTiles = new Map<string, TerrainType>();

  private viewportWidth = 1280;
  private viewportHeight = 720;
  private hoveredTile: GridPosition | null = null;

  constructor(coordinates: IsometricCoordinates) {
    this.coordinates = coordinates;
    this.terrain = new SnowTerrain({
      defaultTerrain: 'snow',
    });

    this.container.label = 'isometric-grid';
    this.container.eventMode = 'none';
    this.container.sortableChildren = true;

    this.groundLayer.zIndex = 0;
    this.terrain.zIndex = 1;
    this.gridLinesLayer.zIndex = 2;
    this.hoverLayer.zIndex = 3;

    this.container.addChild(
      this.groundLayer,
      this.terrain,
      this.gridLinesLayer,
      this.hoverLayer,
    );

    this.redraw();
  }

  private tileKey(position: GridPosition): string {
    return `${position.column},${position.row}`;
  }

  private syncTerrainOrigin(): void {
    const originScreen = this.coordinates.gridToScreen(
      0,
      0,
      this.viewportWidth,
      this.viewportHeight,
    );
    this.terrain.setOrigin(originScreen.x, originScreen.y, false);
  }

  private rebuildPaintedTerrain(): void {
    this.syncTerrainOrigin();
    this.terrain.clearTerrain();

    for (const [key, type] of this.paintedTiles) {
      const [colStr, rowStr] = key.split(',');
      const column = Number(colStr);
      const row = Number(rowStr);
      if (!Number.isNaN(column) && !Number.isNaN(row)) {
        this.terrain.setTile(column, row, type, false);
      }
    }

    this.terrain.rebuild();
  }

  setHoveredTile(
    position: GridPosition | null,
    width: number,
    height: number,
  ): void {
    this.viewportWidth = width;
    this.viewportHeight = height;

    if (
      position &&
      this.coordinates.isInsideGrid(position.column, position.row)
    ) {
      this.hoveredTile = { ...position };
    } else {
      this.hoveredTile = null;
    }

    this.drawHover();
  }

  paintTerrainAt(position: GridPosition, type: TerrainType): boolean {
    if (!this.coordinates.isInsideGrid(position.column, position.row)) {
      return false;
    }

    this.paintedTiles.set(this.tileKey(position), type);
    this.syncTerrainOrigin();
    this.terrain.setTile(position.column, position.row, type, true);
    return true;
  }

  eraseTerrainAt(position: GridPosition): boolean {
    const key = this.tileKey(position);
    if (!this.paintedTiles.has(key)) {
      return false;
    }

    this.paintedTiles.delete(key);
    this.rebuildPaintedTerrain();
    return true;
  }

  paintTerrainLine(
    from: GridPosition,
    to: GridPosition,
    type: TerrainType,
  ): number {
    const cells = this.getGridLine(from, to);
    let count = 0;

    for (const cell of cells) {
      if (!this.coordinates.isInsideGrid(cell.column, cell.row)) {
        continue;
      }
      this.paintedTiles.set(this.tileKey(cell), type);
      this.syncTerrainOrigin();
      this.terrain.setTile(cell.column, cell.row, type, false);
      count++;
    }

    if (count > 0) {
      this.terrain.rebuild();
    }

    return count;
  }

  eraseTerrainLine(from: GridPosition, to: GridPosition): number {
    const cells = this.getGridLine(from, to);
    let count = 0;

    for (const cell of cells) {
      const key = this.tileKey(cell);
      if (this.paintedTiles.delete(key)) {
        count++;
      }
    }

    if (count > 0) {
      this.rebuildPaintedTerrain();
    }

    return count;
  }

  private getGridLine(from: GridPosition, to: GridPosition): GridPosition[] {
    const cells: GridPosition[] = [];
    let x = from.column;
    let y = from.row;
    const targetX = to.column;
    const targetY = to.row;

    const dx = Math.abs(targetX - x);
    const dy = Math.abs(targetY - y);
    const sx = x < targetX ? 1 : -1;
    const sy = y < targetY ? 1 : -1;
    let error = dx - dy;

    while (true) {
      cells.push({ column: x, row: y });
      if (x === targetX && y === targetY) break;

      const doubleError = 2 * error;
      if (doubleError > -dy) {
        error -= dy;
        x += sx;
      }
      if (doubleError < dx) {
        error += dx;
        y += sy;
      }
    }

    return cells;
  }

  resize(width: number, height: number): void {
    this.viewportWidth = width;
    this.viewportHeight = height;
    this.redraw();
  }

  private redraw(): void {
    this.drawGroundField();
    this.drawGridLines();
    this.rebuildPaintedTerrain();
    this.drawHover();
  }

  private drawGroundField(): void {
    this.groundLayer.clear();

    const { columns, rows } = this.coordinates.getGridSize();
    const hw = TILE_WIDTH / 2;
    const hh = TILE_HEIGHT / 2;

    const topCorner = this.coordinates.gridToScreen(
      -0.5,
      -0.5,
      this.viewportWidth,
      this.viewportHeight,
    );
    const rightCorner = this.coordinates.gridToScreen(
      columns - 0.5,
      -0.5,
      this.viewportWidth,
      this.viewportHeight,
    );
    const bottomCorner = this.coordinates.gridToScreen(
      columns - 0.5,
      rows - 0.5,
      this.viewportWidth,
      this.viewportHeight,
    );
    const leftCorner = this.coordinates.gridToScreen(
      -0.5,
      rows - 0.5,
      this.viewportWidth,
      this.viewportHeight,
    );

    // Geniş karlı arazi tabanı ve yumuşak dış sınır geçişi
    const slabDepth = 12;
    this.groundLayer
      .poly([
        leftCorner.x,
        leftCorner.y,
        bottomCorner.x,
        bottomCorner.y,
        bottomCorner.x,
        bottomCorner.y + slabDepth,
        leftCorner.x,
        leftCorner.y + slabDepth,
      ])
      .fill({ color: 0x9cb9d2, alpha: 0.72 });

    this.groundLayer
      .poly([
        bottomCorner.x,
        bottomCorner.y,
        rightCorner.x,
        rightCorner.y,
        rightCorner.x,
        rightCorner.y + slabDepth,
        bottomCorner.x,
        bottomCorner.y + slabDepth,
      ])
      .fill({ color: 0x82a3c0, alpha: 0.72 });

    this.groundLayer
      .poly([
        topCorner.x,
        topCorner.y - hh,
        rightCorner.x + hw,
        rightCorner.y,
        bottomCorner.x,
        bottomCorner.y + hh,
        leftCorner.x - hw,
        leftCorner.y,
      ])
      .fill({ color: 0xe6f1fa, alpha: 0.92 });
  }

  private drawGridLines(): void {
    this.gridLinesLayer.clear();

    const { columns, rows } = this.coordinates.getGridSize();
    const hw = TILE_WIDTH / 2;
    const hh = TILE_HEIGHT / 2;

    for (let col = 0; col < columns; col++) {
      for (let row = 0; row < rows; row++) {
        const center = this.coordinates.gridToScreen(
          col,
          row,
          this.viewportWidth,
          this.viewportHeight,
        );

        this.gridLinesLayer
          .poly([
            center.x,
            center.y - hh,
            center.x + hw,
            center.y,
            center.x,
            center.y + hh,
            center.x - hw,
            center.y,
          ])
          .stroke({
            color: 0x94b5d1,
            width: 1,
            alpha: 0.24,
          });
      }
    }
  }

  private drawHover(): void {
    this.hoverLayer.clear();

    if (!this.hoveredTile) {
      return;
    }

    const hw = TILE_WIDTH / 2;
    const hh = TILE_HEIGHT / 2;
    const center = this.coordinates.gridToScreen(
      this.hoveredTile.column,
      this.hoveredTile.row,
      this.viewportWidth,
      this.viewportHeight,
    );

    this.hoverLayer
      .poly([
        center.x,
        center.y - hh,
        center.x + hw,
        center.y,
        center.x,
        center.y + hh,
        center.x - hw,
        center.y,
      ])
      .fill({ color: 0xffb85c, alpha: 0.18 })
      .stroke({ color: 0xf7c97e, width: 2, alpha: 0.92 });
  }

  destroy(): void {
    this.paintedTiles.clear();
    this.terrain.destroy({ children: true });
    this.container.destroy({ children: true });
  }
}