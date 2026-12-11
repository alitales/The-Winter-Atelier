import {
  Container,
  Graphics,
  Text,
} from 'pixi.js';

import {
  IsometricCoordinates,
  ISOMETRIC_GRID_CONFIG,
  type GridPosition,
} from '../isometric/IsometricCoordinates';

import {
  drawTerrainTile,
  type TerrainType,
} from '../environment/SnowTerrain';

import type {
  HouseTemplate,
  RoomTemplate,
  RoomType,
} from '../../data/houses/HouseTemplates';

const CUTAWAY_WALL_HEIGHT = 44;

const ROOM_FLOOR_MAP: Record<RoomType, TerrainType> = {
  'living-room': 'wood',
  bedroom: 'wood',
  kitchen: 'stone',
  bathroom: 'stone',
};

const ROOM_TINT_MAP: Record<RoomType, number> = {
  'living-room': 0x4f7868,
  bedroom: 0x6b5c85,
  kitchen: 0x9c794e,
  bathroom: 0x4c7385,
};

export class HouseArchitecturalScene {
  readonly container = new Container();
  readonly coordinates: IsometricCoordinates;
  readonly house: HouseTemplate;
  readonly houseInstanceId: string;

  private readonly floorGraphics = new Graphics();
  private readonly wallGraphics = new Graphics();
  private readonly hoverGraphics = new Graphics();
  private readonly labelLayer = new Container();

  private hoveredRoom: RoomTemplate | null = null;
  private viewportWidth = 0;
  private viewportHeight = 0;

  constructor(houseInstanceId: string, house: HouseTemplate) {
    this.houseInstanceId = houseInstanceId;
    this.house = house;

    this.coordinates = new IsometricCoordinates(
      {
        columns: house.columns,
        rows: house.rows,
      },
      {
        minColumns: 4,
        maxColumns: 24,
        minRows: 4,
        maxRows: 24,
      },
    );

    this.container.label = `arch-view-${houseInstanceId}`;
    this.container.addChild(
      this.wallGraphics,
      this.floorGraphics,
      this.hoverGraphics,
      this.labelLayer,
    );
  }

  resize(viewportWidth: number, viewportHeight: number): void {
    this.viewportWidth = viewportWidth;
    this.viewportHeight = viewportHeight;
    this.drawArchitecture();
    this.drawHover();
  }

  getRoomAt(position: GridPosition | null): RoomTemplate | null {
    if (!position) return null;

    for (const room of this.house.rooms) {
      if (
        position.column >= room.x &&
        position.column < room.x + room.columns &&
        position.row >= room.y &&
        position.row < room.y + room.rows
      ) {
        return room;
      }
    }

    return null;
  }

  setHoveredPosition(position: GridPosition | null): void {
    const nextRoom = this.getRoomAt(position);
    if (nextRoom === this.hoveredRoom) {
      return;
    }

    this.hoveredRoom = nextRoom;
    this.drawHover();
  }

  private drawArchitecture(): void {
    this.wallGraphics.clear();
    this.floorGraphics.clear();
    for (const child of this.labelLayer.removeChildren()) {
      child.destroy();
    }

    if (this.viewportWidth <= 0 || this.viewportHeight <= 0) {
      return;
    }

    const { columns, rows } = this.coordinates.getGridSize();
    const halfW = ISOMETRIC_GRID_CONFIG.tileWidth / 2;
    const halfH = ISOMETRIC_GRID_CONFIG.tileHeight / 2;

    const topTile = this.coordinates.gridToScreen(0, 0, this.viewportWidth, this.viewportHeight);
    const rightTile = this.coordinates.gridToScreen(columns - 1, 0, this.viewportWidth, this.viewportHeight);
    const bottomTile = this.coordinates.gridToScreen(columns - 1, rows - 1, this.viewportWidth, this.viewportHeight);
    const leftTile = this.coordinates.gridToScreen(0, rows - 1, this.viewportWidth, this.viewportHeight);

    const topCorner = { x: topTile.x, y: topTile.y - halfH };
    const rightCorner = { x: rightTile.x + halfW, y: rightTile.y };
    const bottomCorner = { x: bottomTile.x, y: bottomTile.y + halfH };
    const leftCorner = { x: leftTile.x - halfW, y: leftTile.y };

    // Architectural base plinth
    const plinth = 14;
    this.wallGraphics
      .poly([
        leftCorner.x, leftCorner.y,
        bottomCorner.x, bottomCorner.y,
        bottomCorner.x, bottomCorner.y + plinth,
        leftCorner.x, leftCorner.y + plinth,
      ])
      .fill(0x232d38);

    this.wallGraphics
      .poly([
        bottomCorner.x, bottomCorner.y,
        rightCorner.x, rightCorner.y,
        rightCorner.x, rightCorner.y + plinth,
        bottomCorner.x, bottomCorner.y + plinth,
      ])
      .fill(0x313e4c);

    // Outer cutaway back walls
    this.wallGraphics
      .poly([
        leftCorner.x, leftCorner.y,
        topCorner.x, topCorner.y,
        topCorner.x, topCorner.y - CUTAWAY_WALL_HEIGHT,
        leftCorner.x, leftCorner.y - CUTAWAY_WALL_HEIGHT,
      ])
      .fill(0x4c5d6b)
      .stroke({ color: 0x161f28, width: 2 });

    this.wallGraphics
      .poly([
        topCorner.x, topCorner.y,
        rightCorner.x, rightCorner.y,
        rightCorner.x, rightCorner.y - CUTAWAY_WALL_HEIGHT,
        topCorner.x, topCorner.y - CUTAWAY_WALL_HEIGHT,
      ])
      .fill(0x3d4d59)
      .stroke({ color: 0x161f28, width: 2 });

    // Top architectural wall cap
    this.wallGraphics
      .moveTo(leftCorner.x, leftCorner.y - CUTAWAY_WALL_HEIGHT)
      .lineTo(topCorner.x, topCorner.y - CUTAWAY_WALL_HEIGHT)
      .lineTo(rightCorner.x, rightCorner.y - CUTAWAY_WALL_HEIGHT)
      .stroke({ color: 0xd6b37a, width: 3 });

    // Draw each room's floor tiles + subtle tint + partition border + label
    for (const room of this.house.rooms) {
      const floorType = ROOM_FLOOR_MAP[room.type];
      const tint = ROOM_TINT_MAP[room.type];

      for (let r = room.y; r < room.y + room.rows; r++) {
        for (let c = room.x; c < room.x + room.columns; c++) {
          const pos = this.coordinates.gridToScreen(
            c,
            r,
            this.viewportWidth,
            this.viewportHeight,
          );

          drawTerrainTile(this.floorGraphics, floorType, pos.x, pos.y, c, r);

          this.floorGraphics
            .poly([
              pos.x, pos.y - halfH,
              pos.x + halfW, pos.y,
              pos.x, pos.y + halfH,
              pos.x - halfW, pos.y,
            ])
            .fill({ color: tint, alpha: 0.24 });
        }
      }

      // Room perimeter outline
      const rTop = this.coordinates.gridToScreen(room.x, room.y, this.viewportWidth, this.viewportHeight);
      const rRight = this.coordinates.gridToScreen(room.x + room.columns - 1, room.y, this.viewportWidth, this.viewportHeight);
      const rBottom = this.coordinates.gridToScreen(room.x + room.columns - 1, room.y + room.rows - 1, this.viewportWidth, this.viewportHeight);
      const rLeft = this.coordinates.gridToScreen(room.x, room.y + room.rows - 1, this.viewportWidth, this.viewportHeight);

      this.floorGraphics
        .moveTo(rTop.x, rTop.y - halfH)
        .lineTo(rRight.x + halfW, rRight.y)
        .lineTo(rBottom.x, rBottom.y + halfH)
        .lineTo(rLeft.x - halfW, rLeft.y)
        .closePath()
        .stroke({ color: 0x1a242e, width: 3, alpha: 0.85 });

      // Room center label
      const center = this.coordinates.gridToScreen(
        room.x + (room.columns - 1) / 2,
        room.y + (room.rows - 1) / 2,
        this.viewportWidth,
        this.viewportHeight,
      );

      const label = new Text({
        text: `${room.name}\n${room.interiorColumns}×${room.interiorRows}`,
        style: {
          fontFamily: 'Segoe UI, sans-serif',
          fontSize: 12,
          fontWeight: '700',
          fill: 0xf9ebd2,
          align: 'center',
          dropShadow: {
            color: 0x0b1117,
            blur: 4,
            distance: 1,
          },
        },
      });

      label.anchor.set(0.5);
      label.position.set(center.x, center.y);
      this.labelLayer.addChild(label);
    }
  }

  private drawHover(): void {
    this.hoverGraphics.clear();

    if (!this.hoveredRoom || this.viewportWidth <= 0 || this.viewportHeight <= 0) {
      return;
    }

    const room = this.hoveredRoom;
    const halfW = ISOMETRIC_GRID_CONFIG.tileWidth / 2;
    const halfH = ISOMETRIC_GRID_CONFIG.tileHeight / 2;

    const rTop = this.coordinates.gridToScreen(room.x, room.y, this.viewportWidth, this.viewportHeight);
    const rRight = this.coordinates.gridToScreen(room.x + room.columns - 1, room.y, this.viewportWidth, this.viewportHeight);
    const rBottom = this.coordinates.gridToScreen(room.x + room.columns - 1, room.y + room.rows - 1, this.viewportWidth, this.viewportHeight);
    const rLeft = this.coordinates.gridToScreen(room.x, room.y + room.rows - 1, this.viewportWidth, this.viewportHeight);

    this.hoverGraphics
      .poly([
        rTop.x, rTop.y - halfH,
        rRight.x + halfW, rRight.y,
        rBottom.x, rBottom.y + halfH,
        rLeft.x - halfW, rLeft.y,
      ])
      .fill({ color: 0xffd166, alpha: 0.22 })
      .stroke({ color: 0xffd166, width: 3, alpha: 0.95 });
  }
}