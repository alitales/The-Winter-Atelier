
import {
  Container,
  Graphics,
} from 'pixi.js';

import {
  IsometricCoordinates,
  ISOMETRIC_GRID_CONFIG,
  type GridPosition,
} from './IsometricCoordinates';

import {
  drawTerrainTile,
  type TerrainType,
} from '../environment/SnowTerrain';

export class IsometricGrid {
  readonly container = new Container();

  private readonly coordinates: IsometricCoordinates;

  private readonly terrainGraphics = new Graphics();

  private readonly hoverGraphics = new Graphics();

  private readonly terrainTiles = new Map<string, TerrainType>();

  private viewportWidth = 0;

  private viewportHeight = 0;

  constructor(
    coordinates: IsometricCoordinates = new IsometricCoordinates(),
  ) {
    this.coordinates = coordinates;

    this.container.label = 'isometric-grid';

    this.terrainGraphics.label = 'terrain-layer';
    this.hoverGraphics.label = 'hover-layer';

    this.container.addChild(
      this.terrainGraphics,
      this.hoverGraphics,
    );
  }

  resize(
    viewportWidth: number,
    viewportHeight: number,
  ): void {
    this.viewportWidth = viewportWidth;
    this.viewportHeight = viewportHeight;

    this.drawTerrain();
  }

  setTerrainAt(
    position: GridPosition,
    terrainType: TerrainType,
  ): boolean {
    if (!this.isInsideGrid(position)) {
      return false;
    }

    this.terrainTiles.set(
      this.getKey(position),
      terrainType,
    );

    this.drawTerrain();

    return true;
  }

  getTerrainAt(
    position: GridPosition,
  ): TerrainType {
    return this.terrainTiles.get(
      this.getKey(position),
    ) ?? 'snow';
  }

  eraseTerrainAt(
    position: GridPosition,
  ): boolean {
    if (!this.isInsideGrid(position)) {
      return false;
    }

    const key = this.getKey(position);

    const changed = this.terrainTiles.delete(key);

    if (changed) {
      this.drawTerrain();
    }

    return changed;
  }

  paintTerrainLine(
    start: GridPosition,
    end: GridPosition,
    terrainType: TerrainType,
  ): void {
    const points = this.getLinePoints(start, end);

    let changed = false;

    for (const position of points) {
      if (!this.isInsideGrid(position)) {
        continue;
      }

      this.terrainTiles.set(
        this.getKey(position),
        terrainType,
      );

      changed = true;
    }

    if (changed) {
      this.drawTerrain();
    }
  }

  eraseTerrainLine(
    start: GridPosition,
    end: GridPosition,
  ): void {
    const points = this.getLinePoints(start, end);

    let changed = false;

    for (const position of points) {
      if (!this.isInsideGrid(position)) {
        continue;
      }

      changed =
        this.terrainTiles.delete(
          this.getKey(position),
        ) || changed;
    }

    if (changed) {
      this.drawTerrain();
    }
  }

  getTerrainCount(): number {
    return this.terrainTiles.size;
  }

  setHoveredTile(
    position: GridPosition | null,
    viewportWidth: number,
    viewportHeight: number,
  ): void {
    this.hoverGraphics.clear();

    if (!position || !this.isInsideGrid(position)) {
      return;
    }

    const screenPosition = this.coordinates.gridToScreen(
      position.column,
      position.row,
      viewportWidth,
      viewportHeight,
    );

    const halfWidth =
      ISOMETRIC_GRID_CONFIG.tileWidth / 2;

    const halfHeight =
      ISOMETRIC_GRID_CONFIG.tileHeight / 2;

    const x = screenPosition.x;
    const y = screenPosition.y;

    this.hoverGraphics
      .moveTo(x, y - halfHeight)
      .lineTo(x + halfWidth, y)
      .lineTo(x, y + halfHeight)
      .lineTo(x - halfWidth, y)
      .closePath()
      .fill({
        color: 0xffd166,
        alpha: 0.18,
      })
      .stroke({
        color: 0xffd166,
        width: 2,
        alpha: 0.95,
      });
  }

  private drawTerrain(): void {
    this.terrainGraphics.clear();

    if (
      this.viewportWidth <= 0 ||
      this.viewportHeight <= 0
    ) {
      return;
    }

    const { columns, rows } =
      this.coordinates.getGridSize();

    for (let row = 0; row < rows; row++) {
      for (let column = 0; column < columns; column++) {
        const position = this.coordinates.gridToScreen(
          column,
          row,
          this.viewportWidth,
          this.viewportHeight,
        );

        const gridPosition = {
          column,
          row,
        };

        const terrainType = this.getTerrainAt(
          gridPosition,
        );

        drawTerrainTile(
          this.terrainGraphics,
          terrainType,
          position.x,
          position.y,
          column,
          row,
        );
      }
    }
  }

  private isInsideGrid(
    position: GridPosition,
  ): boolean {
    return this.coordinates.isInsideGrid(
      position.column,
      position.row,
    );
  }

  private getKey(
    position: GridPosition,
  ): string {
    return `${position.column},${position.row}`;
  }

  private getLinePoints(
    start: GridPosition,
    end: GridPosition,
  ): GridPosition[] {
    const points: GridPosition[] = [];

    let x = start.column;
    let y = start.row;

    const dx = Math.abs(end.column - start.column);
    const dy = Math.abs(end.row - start.row);

    const sx = start.column < end.column ? 1 : -1;
    const sy = start.row < end.row ? 1 : -1;

    let error = dx - dy;

    while (true) {
      points.push({
        column: x,
        row: y,
      });

      if (
        x === end.column &&
        y === end.row
      ) {
        break;
      }

      const doubledError = error * 2;

      if (doubledError > -dy) {
        error -= dy;
        x += sx;
      }

      if (doubledError < dx) {
        error += dx;
        y += sy;
      }
    }

    return points;
  }
}
