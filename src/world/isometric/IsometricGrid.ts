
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
  SnowTerrain,
} from '../environment/SnowTerrain';

export class IsometricGrid {
  readonly container = new Container();

  private readonly coordinates: IsometricCoordinates;

  private readonly snowTerrain = new SnowTerrain();

  private readonly terrainGraphics = new Graphics();

  private readonly detailGraphics = new Graphics();

  private readonly hoverGraphics = new Graphics();

  constructor(
    coordinates: IsometricCoordinates = new IsometricCoordinates(),
  ) {
    this.coordinates = coordinates;

    this.container.label = 'isometric-grid';

    this.terrainGraphics.label = 'terrain-layer';
    this.detailGraphics.label = 'terrain-details';
    this.hoverGraphics.label = 'hover-layer';

    this.container.addChild(
      this.terrainGraphics,
      this.detailGraphics,
      this.hoverGraphics,
    );
  }

  resize(
    viewportWidth: number,
    viewportHeight: number,
  ): void {
    this.drawTerrain(
      viewportWidth,
      viewportHeight,
    );
  }

  private drawTerrain(
    viewportWidth: number,
    viewportHeight: number,
  ): void {
    this.terrainGraphics.clear();
    this.detailGraphics.clear();

    const { columns, rows } =
      this.coordinates.getGridSize();

    const { tileWidth, tileHeight } =
      ISOMETRIC_GRID_CONFIG;

    for (let row = 0; row < rows; row++) {
      for (
        let column = 0;
        column < columns;
        column++
      ) {
        const position =
          this.coordinates.gridToScreen(
            column,
            row,
            viewportWidth,
            viewportHeight,
          );

        this.snowTerrain.drawSurface(
          this.terrainGraphics,
          position.x,
          position.y,
          column,
          row,
          tileWidth,
          tileHeight,
        );

        this.snowTerrain.drawDetails(
          this.detailGraphics,
          position.x,
          position.y,
          column,
          row,
          tileWidth,
          tileHeight,
        );
      }
    }
  }

  setHoveredTile(
    position: GridPosition | null,
    viewportWidth: number,
    viewportHeight: number,
  ): void {
    this.hoverGraphics.clear();

    if (
      !position ||
      !this.coordinates.isInsideGrid(
        position.column,
        position.row,
      )
    ) {
      return;
    }

    const screenPosition =
      this.coordinates.gridToScreen(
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
}
