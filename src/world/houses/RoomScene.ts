import {
  Container,
  Graphics,
  type Texture,
  type Ticker,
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

import { PlacementSystem } from '../../systems/placement/PlacementSystem';

import type {
  HouseTemplate,
  HouseTheme,
  RoomTemplate,
  RoomType,
} from '../../data/houses/HouseTemplates';

import type {
  InteriorItemDefinition,
  RoomLightingMode,
} from '../../data/objects/InteriorCatalog';

import {
  InteriorDecorationSystem,
  type PlacedInteriorItem,
} from './InteriorDecorationSystem';

const ROOM_WALL_HEIGHT = 96;

interface RoomPalette {
  readonly floor: TerrainType;
  readonly leftWall: number;
  readonly rightWall: number;
  readonly panelLine: number;
  readonly trim: number;
  readonly cap: number;
  readonly baseRim: number;
  readonly windowGlow: number;
}

const THEME_PALETTES: Record<
  HouseTheme,
  Record<RoomType, RoomPalette>
> = {
  mountain: {
    'living-room': {
      floor: 'wood',
      leftWall: 0x6b4e3d,
      rightWall: 0x583f31,
      panelLine: 0x473226,
      trim: 0x3b291f,
      cap: 0x8e6b54,
      baseRim: 0x2a1f1a,
      windowGlow: 0x9ec5e6,
    },
    bedroom: {
      floor: 'wood',
      leftWall: 0x5f4b52,
      rightWall: 0x4d3c42,
      panelLine: 0x3d2f34,
      trim: 0x3b291f,
      cap: 0x836b73,
      baseRim: 0x261d20,
      windowGlow: 0x9ec5e6,
    },
    kitchen: {
      floor: 'stone',
      leftWall: 0x67625c,
      rightWall: 0x55504b,
      panelLine: 0x433f3b,
      trim: 0x3a322b,
      cap: 0x857f78,
      baseRim: 0x262320,
      windowGlow: 0x9ec5e6,
    },
    bathroom: {
      floor: 'stone',
      leftWall: 0x4d606c,
      rightWall: 0x3f505a,
      panelLine: 0x324048,
      trim: 0x2a353c,
      cap: 0x6b818f,
      baseRim: 0x1e262b,
      windowGlow: 0x9ec5e6,
    },
  },
  forest: {
    'living-room': {
      floor: 'wood',
      leftWall: 0x465d52,
      rightWall: 0x394c43,
      panelLine: 0x2d3d36,
      trim: 0x5c422f,
      cap: 0x765840,
      baseRim: 0x202b26,
      windowGlow: 0xa6d2e8,
    },
    bedroom: {
      floor: 'wood',
      leftWall: 0x53526b,
      rightWall: 0x434257,
      panelLine: 0x353445,
      trim: 0x5c422f,
      cap: 0x765840,
      baseRim: 0x22222d,
      windowGlow: 0xa6d2e8,
    },
    kitchen: {
      floor: 'wood',
      leftWall: 0x6d5c46,
      rightWall: 0x594b39,
      panelLine: 0x473b2d,
      trim: 0x4a3525,
      cap: 0x8a755b,
      baseRim: 0x282119,
      windowGlow: 0xa6d2e8,
    },
    bathroom: {
      floor: 'stone',
      leftWall: 0x456368,
      rightWall: 0x385155,
      panelLine: 0x2c4044,
      trim: 0x2c3c40,
      cap: 0x65878d,
      baseRim: 0x1b2729,
      windowGlow: 0xa6d2e8,
    },
  },
  treehouse: {
    'living-room': {
      floor: 'wood',
      leftWall: 0x7c593e,
      rightWall: 0x664831,
      panelLine: 0x523926,
      trim: 0x462f1e,
      cap: 0xa47c5b,
      baseRim: 0x2d1f14,
      windowGlow: 0xb4dcf0,
    },
    bedroom: {
      floor: 'wood',
      leftWall: 0x70564b,
      rightWall: 0x5c453c,
      panelLine: 0x4a372f,
      trim: 0x462f1e,
      cap: 0x977769,
      baseRim: 0x2a1f1a,
      windowGlow: 0xb4dcf0,
    },
    kitchen: {
      floor: 'wood',
      leftWall: 0x7a6244,
      rightWall: 0x655137,
      panelLine: 0x52412c,
      trim: 0x462f1e,
      cap: 0x9e825f,
      baseRim: 0x2c2217,
      windowGlow: 0xb4dcf0,
    },
    bathroom: {
      floor: 'stone',
      leftWall: 0x556a66,
      rightWall: 0x455754,
      panelLine: 0x374643,
      trim: 0x3b2c20,
      cap: 0x768f8a,
      baseRim: 0x202927,
      windowGlow: 0xb4dcf0,
    },
  },
  lake: {
    'living-room': {
      floor: 'wood',
      leftWall: 0x4a6375,
      rightWall: 0x3c5161,
      panelLine: 0x2f404d,
      trim: 0x634b39,
      cap: 0x7e9bb0,
      baseRim: 0x1e2933,
      windowGlow: 0xbbe2f5,
    },
    bedroom: {
      floor: 'wood',
      leftWall: 0x565c75,
      rightWall: 0x464b61,
      panelLine: 0x373b4d,
      trim: 0x634b39,
      cap: 0x8289a8,
      baseRim: 0x212430,
      windowGlow: 0xbbe2f5,
    },
    kitchen: {
      floor: 'stone',
      leftWall: 0x5c6b70,
      rightWall: 0x4b585c,
      panelLine: 0x3c474a,
      trim: 0x4a3c31,
      cap: 0x809299,
      baseRim: 0x21282b,
      windowGlow: 0xbbe2f5,
    },
    bathroom: {
      floor: 'stone',
      leftWall: 0x496d78,
      rightWall: 0x3b5963,
      panelLine: 0x2f474f,
      trim: 0x2c424a,
      cap: 0x6e98a6,
      baseRim: 0x1a292e,
      windowGlow: 0xbbe2f5,
    },
  },
  manor: {
    'living-room': {
      floor: 'wood',
      leftWall: 0x6e545c,
      rightWall: 0x59444b,
      panelLine: 0x47363c,
      trim: 0x8c704d,
      cap: 0xb5956b,
      baseRim: 0x2b2024,
      windowGlow: 0xaad4eb,
    },
    bedroom: {
      floor: 'wood',
      leftWall: 0x5e4f6b,
      rightWall: 0x4c3f57,
      panelLine: 0x3d3245,
      trim: 0x8c704d,
      cap: 0xb5956b,
      baseRim: 0x241e29,
      windowGlow: 0xaad4eb,
    },
    kitchen: {
      floor: 'stone',
      leftWall: 0x78695a,
      rightWall: 0x63564a,
      panelLine: 0x52473c,
      trim: 0x5c4a38,
      cap: 0x9c8b78,
      baseRim: 0x29241e,
      windowGlow: 0xaad4eb,
    },
    bathroom: {
      floor: 'stone',
      leftWall: 0x576b75,
      rightWall: 0x475861,
      panelLine: 0x38464d,
      trim: 0x8c704d,
      cap: 0x869da8,
      baseRim: 0x20282c,
      windowGlow: 0xaad4eb,
    },
  },
  villa: {
    'living-room': {
      floor: 'wood',
      leftWall: 0xe6dac8,
      rightWall: 0xd4c4ae,
      panelLine: 0x9c8266,
      trim: 0x6b4e35,
      cap: 0x8a6445,
      baseRim: 0x543c27,
      windowGlow: 0xffd782,
    },
    bedroom: {
      floor: 'wood',
      leftWall: 0xe8dfd1,
      rightWall: 0xd6cab8,
      panelLine: 0x9e886e,
      trim: 0x6e523a,
      cap: 0x8c6849,
      baseRim: 0x573f2a,
      windowGlow: 0xffd782,
    },
    kitchen: {
      floor: 'stone',
      leftWall: 0xe5dfd5,
      rightWall: 0xd1cac0,
      panelLine: 0x968e82,
      trim: 0x5c5248,
      cap: 0x7a6e62,
      baseRim: 0x453d35,
      windowGlow: 0xffd782,
    },
    bathroom: {
      floor: 'stone',
      leftWall: 0xdce6ed,
      rightWall: 0xc5d4de,
      panelLine: 0x8396a3,
      trim: 0x4f606b,
      cap: 0x6c808c,
      baseRim: 0x3a4750,
      windowGlow: 0xffe299,
    },
  },
  nordic: {
    'living-room': {
      floor: 'wood',
      leftWall: 0xdfe6ed,
      rightWall: 0xcad4de,
      panelLine: 0x7e8d9c,
      trim: 0x434f5c,
      cap: 0x5e6d7d,
      baseRim: 0x2e3740,
      windowGlow: 0xffd57d,
    },
    bedroom: {
      floor: 'wood',
      leftWall: 0xe2e8ee,
      rightWall: 0xcfd7e0,
      panelLine: 0x8291a1,
      trim: 0x465361,
      cap: 0x627182,
      baseRim: 0x313a45,
      windowGlow: 0xffd57d,
    },
    kitchen: {
      floor: 'stone',
      leftWall: 0xe3e7eb,
      rightWall: 0xcfd5dc,
      panelLine: 0x848e99,
      trim: 0x475059,
      cap: 0x636e7a,
      baseRim: 0x323840,
      windowGlow: 0xffd57d,
    },
    bathroom: {
      floor: 'stone',
      leftWall: 0xd5e2eb,
      rightWall: 0xbfd0dc,
      panelLine: 0x788e9e,
      trim: 0x455663,
      cap: 0x5f7485,
      baseRim: 0x303d47,
      windowGlow: 0xffe094,
    },
  },
  holiday: {
    'living-room': {
      floor: 'wood',
      leftWall: 0x8f333e,
      rightWall: 0x752630,
      panelLine: 0x4d171e,
      trim: 0x381015,
      cap: 0x541b22,
      baseRim: 0x260a0e,
      windowGlow: 0xffda78,
    },
    bedroom: {
      floor: 'wood',
      leftWall: 0x943843,
      rightWall: 0x782a34,
      panelLine: 0x521920,
      trim: 0x3a1116,
      cap: 0x571d24,
      baseRim: 0x290b0f,
      windowGlow: 0xffda78,
    },
    kitchen: {
      floor: 'wood',
      leftWall: 0x8c353d,
      rightWall: 0x70272e,
      panelLine: 0x4a191e,
      trim: 0x361115,
      cap: 0x521c22,
      baseRim: 0x240a0d,
      windowGlow: 0xffda78,
    },
    bathroom: {
      floor: 'stone',
      leftWall: 0xdce4e8,
      rightWall: 0xc4d0d6,
      panelLine: 0x7d8d96,
      trim: 0x48555c,
      cap: 0x65757d,
      baseRim: 0x333c42,
      windowGlow: 0xffe299,
    },
  },
  conservatory: {
    'living-room': {
      floor: 'stone',
      leftWall: 0xd6e6db,
      rightWall: 0xbfd4c6,
      panelLine: 0x799482,
      trim: 0x43594a,
      cap: 0x5e7866,
      baseRim: 0x2e4034,
      windowGlow: 0xffe08a,
    },
    bedroom: {
      floor: 'wood',
      leftWall: 0xdce8df,
      rightWall: 0xc5d6ca,
      panelLine: 0x7e9686,
      trim: 0x475c4e,
      cap: 0x627a6a,
      baseRim: 0x324237,
      windowGlow: 0xffe08a,
    },
    kitchen: {
      floor: 'stone',
      leftWall: 0xd9e6dd,
      rightWall: 0xc2d4c8,
      panelLine: 0x7b9484,
      trim: 0x45594c,
      cap: 0x607868,
      baseRim: 0x304035,
      windowGlow: 0xffe08a,
    },
    bathroom: {
      floor: 'stone',
      leftWall: 0xd4e3e8,
      rightWall: 0xbcd0d6,
      panelLine: 0x758d96,
      trim: 0x42565e,
      cap: 0x5c7580,
      baseRim: 0x2f3d42,
      windowGlow: 0xffe49c,
    },
  },
  townhouse: {
    'living-room': {
      floor: 'wood',
      leftWall: 0xe3ddd3,
      rightWall: 0xcfc8bd,
      panelLine: 0x8f877b,
      trim: 0x575046,
      cap: 0x756c60,
      baseRim: 0x3d3831,
      windowGlow: 0xffd782,
    },
    bedroom: {
      floor: 'wood',
      leftWall: 0xe6e0d8,
      rightWall: 0xd1cbc2,
      panelLine: 0x91897e,
      trim: 0x595249,
      cap: 0x786e63,
      baseRim: 0x403a33,
      windowGlow: 0xffd782,
    },
    kitchen: {
      floor: 'stone',
      leftWall: 0xdedad2,
      rightWall: 0xc9c4ba,
      panelLine: 0x878278,
      trim: 0x524e46,
      cap: 0x706a60,
      baseRim: 0x3a3731,
      windowGlow: 0xffd782,
    },
    bathroom: {
      floor: 'stone',
      leftWall: 0xd8e2e8,
      rightWall: 0xc0ced6,
      panelLine: 0x7a8b96,
      trim: 0x47545c,
      cap: 0x62737d,
      baseRim: 0x323b40,
      windowGlow: 0xffe299,
    },
  },
  tower: {
    'living-room': {
      floor: 'stone',
      leftWall: 0x8a939c,
      rightWall: 0x717a82,
      panelLine: 0x495057,
      trim: 0x34393e,
      cap: 0x525a61,
      baseRim: 0x24282c,
      windowGlow: 0xffd478,
    },
    bedroom: {
      floor: 'wood',
      leftWall: 0x949ba3,
      rightWall: 0x7a818a,
      panelLine: 0x4e555e,
      trim: 0x373c42,
      cap: 0x575f69,
      baseRim: 0x262a2e,
      windowGlow: 0xffd478,
    },
    kitchen: {
      floor: 'stone',
      leftWall: 0x858e96,
      rightWall: 0x6c757d,
      panelLine: 0x464c52,
      trim: 0x32363b,
      cap: 0x4e555c,
      baseRim: 0x222529,
      windowGlow: 0xffd478,
    },
    bathroom: {
      floor: 'stone',
      leftWall: 0x8d99a3,
      rightWall: 0x74808a,
      panelLine: 0x4a535c,
      trim: 0x353b42,
      cap: 0x535d66,
      baseRim: 0x25292e,
      windowGlow: 0xffdf91,
    },
  },
  aframe: {
    'living-room': {
      floor: 'wood',
      leftWall: 0xb88558,
      rightWall: 0x9c6d44,
      panelLine: 0x694628,
      trim: 0x4a2f18,
      cap: 0x6e4827,
      baseRim: 0x332010,
      windowGlow: 0xffd67a,
    },
    bedroom: {
      floor: 'wood',
      leftWall: 0xbd8b5e,
      rightWall: 0xa17248,
      panelLine: 0x6e4a2b,
      trim: 0x4d3119,
      cap: 0x734c2b,
      baseRim: 0x362211,
      windowGlow: 0xffd67a,
    },
    kitchen: {
      floor: 'wood',
      leftWall: 0xb38054,
      rightWall: 0x966840,
      panelLine: 0x664325,
      trim: 0x472d17,
      cap: 0x694525,
      baseRim: 0x311e0e,
      windowGlow: 0xffd67a,
    },
    bathroom: {
      floor: 'stone',
      leftWall: 0xc9d4db,
      rightWall: 0xb0bec7,
      panelLine: 0x6f7d87,
      trim: 0x454f57,
      cap: 0x616f78,
      baseRim: 0x2f363b,
      windowGlow: 0xffe299,
    },
  },
};

export class RoomScene {
  readonly container = new Container();
  readonly coordinates: IsometricCoordinates;
  readonly placement: PlacementSystem;
  readonly decoration: InteriorDecorationSystem;
  readonly house: HouseTemplate;
  readonly room: RoomTemplate;

  private readonly wallGraphics = new Graphics();
  private readonly floorGraphics = new Graphics();
  private readonly detailGraphics = new Graphics();
  private readonly hoverGraphics = new Graphics();
  private readonly palette: RoomPalette;

  private customWallColor: number | null = null;
  private customWallAccent: number | null = null;
  private customFloorType: TerrainType | null = null;

  private viewportWidth = 0;
  private viewportHeight = 0;

  constructor(
    house: HouseTemplate,
    room: RoomTemplate,
    defaultTexture: Texture,
    ticker: Ticker,
    onDecorInteract?: (entry: PlacedInteriorItem) => void,
  ) {
    this.house = house;
    this.room = room;
    this.palette = THEME_PALETTES[house.theme][room.type];

    this.coordinates = new IsometricCoordinates(
      {
        columns: room.interiorColumns,
        rows: room.interiorRows,
      },
      {
        minColumns: 4,
        maxColumns: 24,
        minRows: 4,
        maxRows: 24,
      },
    );

    this.container.label = `room-${house.id}-${room.id}`;
    this.container.sortableChildren = true;

    const roomBaseLayer = new Container();
    roomBaseLayer.label = 'room-base-layer';
    roomBaseLayer.zIndex = 0;
    roomBaseLayer.addChild(
      this.wallGraphics,
      this.floorGraphics,
      this.detailGraphics,
      this.hoverGraphics,
    );

    this.container.addChild(roomBaseLayer);

    this.placement = new PlacementSystem(
      this.container,
      this.coordinates,
      [defaultTexture],
      ticker,
    );

    this.decoration = new InteriorDecorationSystem(
      this.coordinates,
      ticker,
      onDecorInteract,
    );
    this.decoration.container.zIndex = 5;
    this.container.addChild(this.decoration.container);
  }

  setWallStyle(wallColor: number, accentColor: number): void {
    this.customWallColor = wallColor;
    this.customWallAccent = accentColor;
    this.drawRoom();
  }

  setFloorStyle(floorType: TerrainType): void {
    this.customFloorType = floorType;
    this.drawRoom();
  }

  setLightingMode(mode: RoomLightingMode): void {
    this.decoration.setLightingMode(mode, this.viewportWidth, this.viewportHeight);
  }

  placeInteriorDecor(
    item: InteriorItemDefinition,
    position: GridPosition,
    rotation: 0 | 1 | 2 | 3 = 0,
  ): PlacedInteriorItem | null {
    return this.decoration.placeItem(
      item.id,
      position.column,
      position.row,
      rotation,
      this.viewportWidth,
      this.viewportHeight,
    );
  }

  resize(viewportWidth: number, viewportHeight: number): void {
    this.viewportWidth = viewportWidth;
    this.viewportHeight = viewportHeight;

    this.drawRoom();
    this.decoration.resize(viewportWidth, viewportHeight);
    this.placement.refreshObjectPositions(
      viewportWidth,
      viewportHeight,
    );
  }

  setHoveredTile(
    position: GridPosition | null,
    viewportWidth: number,
    viewportHeight: number,
  ): void {
    this.hoverGraphics.clear();

    if (
      !position ||
      !this.coordinates.isInsideGrid(position.column, position.row)
    ) {
      return;
    }

    const screenPosition = this.coordinates.gridToScreen(
      position.column,
      position.row,
      viewportWidth,
      viewportHeight,
    );

    const halfWidth = ISOMETRIC_GRID_CONFIG.tileWidth / 2;
    const halfHeight = ISOMETRIC_GRID_CONFIG.tileHeight / 2;
    const x = screenPosition.x;
    const y = screenPosition.y;

    this.hoverGraphics
      .moveTo(x, y - halfHeight)
      .lineTo(x + halfWidth, y)
      .lineTo(x, y + halfHeight)
      .lineTo(x - halfWidth, y)
      .closePath()
      .fill({ color: 0xffd166, alpha: 0.16 })
      .stroke({ color: 0xffd166, width: 2, alpha: 0.92 });
  }

  private drawRoom(): void {
    this.wallGraphics.clear();
    this.floorGraphics.clear();
    this.detailGraphics.clear();

    if (this.viewportWidth <= 0 || this.viewportHeight <= 0) {
      return;
    }

    const leftWallColor = this.customWallColor ?? this.palette.leftWall;
    const rightWallColor = this.customWallAccent ?? this.palette.rightWall;
    const floorType = this.customFloorType ?? this.palette.floor;

    const { columns, rows } = this.coordinates.getGridSize();
    const halfW = ISOMETRIC_GRID_CONFIG.tileWidth / 2;
    const halfH = ISOMETRIC_GRID_CONFIG.tileHeight / 2;

    const topTile = this.coordinates.gridToScreen(
      0,
      0,
      this.viewportWidth,
      this.viewportHeight,
    );
    const rightTile = this.coordinates.gridToScreen(
      columns - 1,
      0,
      this.viewportWidth,
      this.viewportHeight,
    );
    const bottomTile = this.coordinates.gridToScreen(
      columns - 1,
      rows - 1,
      this.viewportWidth,
      this.viewportHeight,
    );
    const leftTile = this.coordinates.gridToScreen(
      0,
      rows - 1,
      this.viewportWidth,
      this.viewportHeight,
    );

    const topCorner = { x: topTile.x, y: topTile.y - halfH };
    const rightCorner = { x: rightTile.x + halfW, y: rightTile.y };
    const bottomCorner = { x: bottomTile.x, y: bottomTile.y + halfH };
    const leftCorner = { x: leftTile.x - halfW, y: leftTile.y };

    // Diorama floor thickness
    const plinthDepth = 12;
    this.wallGraphics
      .poly([
        leftCorner.x,
        leftCorner.y,
        bottomCorner.x,
        bottomCorner.y,
        bottomCorner.x,
        bottomCorner.y + plinthDepth,
        leftCorner.x,
        leftCorner.y + plinthDepth,
      ])
      .fill(this.palette.baseRim);

    this.wallGraphics
      .poly([
        bottomCorner.x,
        bottomCorner.y,
        rightCorner.x,
        rightCorner.y,
        rightCorner.x,
        rightCorner.y + plinthDepth,
        bottomCorner.x,
        bottomCorner.y + plinthDepth,
      ])
      .fill(this.palette.trim);

    // Back-left wall
    this.wallGraphics
      .poly([
        leftCorner.x,
        leftCorner.y,
        topCorner.x,
        topCorner.y,
        topCorner.x,
        topCorner.y - ROOM_WALL_HEIGHT,
        leftCorner.x,
        leftCorner.y - ROOM_WALL_HEIGHT,
      ])
      .fill(leftWallColor)
      .stroke({ color: 0x161f28, width: 2 });

    // Back-right wall
    this.wallGraphics
      .poly([
        topCorner.x,
        topCorner.y,
        rightCorner.x,
        rightCorner.y,
        rightCorner.x,
        rightCorner.y - ROOM_WALL_HEIGHT,
        topCorner.x,
        topCorner.y - ROOM_WALL_HEIGHT,
      ])
      .fill(rightWallColor)
      .stroke({ color: 0x161f28, width: 2 });

    // Subtle vertical panel lines on both walls
    for (let r = 1; r < rows; r++) {
      const t = r / rows;
      const x = leftCorner.x + (topCorner.x - leftCorner.x) * t;
      const y = leftCorner.y + (topCorner.y - leftCorner.y) * t;
      this.wallGraphics
        .moveTo(x, y - 10)
        .lineTo(x, y - ROOM_WALL_HEIGHT + 2)
        .stroke({ color: this.palette.panelLine, width: 1, alpha: 0.4 });
    }

    for (let c = 1; c < columns; c++) {
      const t = c / columns;
      const x = topCorner.x + (rightCorner.x - topCorner.x) * t;
      const y = topCorner.y + (rightCorner.y - topCorner.y) * t;
      this.wallGraphics
        .moveTo(x, y - 10)
        .lineTo(x, y - ROOM_WALL_HEIGHT + 2)
        .stroke({ color: this.palette.panelLine, width: 1, alpha: 0.4 });
    }

    // Cozy frosted winter windows
    this.drawWallWindow(topCorner, rightCorner, 0.24, 0.46);
    if (columns >= 9) {
      this.drawWallWindow(topCorner, rightCorner, 0.58, 0.8);
    }

    // Baseboard trim
    const trimHeight = 10;
    this.wallGraphics
      .poly([
        leftCorner.x,
        leftCorner.y,
        topCorner.x,
        topCorner.y,
        topCorner.x,
        topCorner.y - trimHeight,
        leftCorner.x,
        leftCorner.y - trimHeight,
      ])
      .fill(this.palette.trim);

    this.wallGraphics
      .poly([
        topCorner.x,
        topCorner.y,
        rightCorner.x,
        rightCorner.y,
        rightCorner.x,
        rightCorner.y - trimHeight,
        topCorner.x,
        topCorner.y - trimHeight,
      ])
      .fill(this.palette.trim);

    // Top wall cap
    this.wallGraphics
      .moveTo(leftCorner.x, leftCorner.y - ROOM_WALL_HEIGHT)
      .lineTo(topCorner.x, topCorner.y - ROOM_WALL_HEIGHT)
      .lineTo(rightCorner.x, rightCorner.y - ROOM_WALL_HEIGHT)
      .stroke({ color: this.palette.cap, width: 4 });

    // Floor tiles + subtle coordinate grid lines
    for (let row = 0; row < rows; row++) {
      for (let column = 0; column < columns; column++) {
        const pos = this.coordinates.gridToScreen(
          column,
          row,
          this.viewportWidth,
          this.viewportHeight,
        );

        drawTerrainTile(
          this.floorGraphics,
          floorType,
          pos.x,
          pos.y,
          column,
          row,
        );

        this.detailGraphics
          .moveTo(pos.x, pos.y - halfH)
          .lineTo(pos.x + halfW, pos.y)
          .lineTo(pos.x, pos.y + halfH)
          .lineTo(pos.x - halfW, pos.y)
          .closePath()
          .stroke({ color: 0x0f1720, width: 1, alpha: 0.14 });
      }
    }

    // Soft ambient shadow along wall-floor seam
    this.detailGraphics
      .moveTo(leftCorner.x, leftCorner.y)
      .lineTo(topCorner.x, topCorner.y)
      .lineTo(rightCorner.x, rightCorner.y)
      .stroke({ color: 0x0d141c, width: 4, alpha: 0.35 });
  }

  private drawWallWindow(
    start: { x: number; y: number },
    end: { x: number; y: number },
    t0: number,
    t1: number,
  ): void {
    const yBottom = 28;
    const yTop = 72;

    const p0x = start.x + (end.x - start.x) * t0;
    const p0y = start.y + (end.y - start.y) * t0;
    const p1x = start.x + (end.x - start.x) * t1;
    const p1y = start.y + (end.y - start.y) * t1;

    this.wallGraphics
      .poly([
        p0x,
        p0y - yBottom,
        p1x,
        p1y - yBottom,
        p1x,
        p1y - yTop,
        p0x,
        p0y - yTop,
      ])
      .fill(this.palette.windowGlow)
      .stroke({ color: this.palette.trim, width: 4 });

    const midX = (p0x + p1x) / 2;
    const midY = (p0y + p1y) / 2;
    const midH = (yBottom + yTop) / 2;

    this.wallGraphics
      .moveTo(midX, midY - yBottom)
      .lineTo(midX, midY - yTop)
      .moveTo(p0x, p0y - midH)
      .lineTo(p1x, p1y - midH)
      .stroke({ color: this.palette.trim, width: 2 });
  }
}