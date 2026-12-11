import { Container, Graphics, type Ticker } from 'pixi.js';
import type {
  GridPosition,
  IsometricCoordinates,
} from '../isometric/IsometricCoordinates';
import type { IsometricGrid } from '../isometric/IsometricGrid';
import {
  PRESET_DISCOVERY_MISSIONS,
  PRESET_HOUSE_PLACEMENT,
  PRESET_PATH_TILES,
  PRESET_SCENERY_PROPS,
  PRESET_WORLD_GRID_SIZE,
  type SceneryPropSpot,
  type WorldDiscoveryMission,
} from '../../data/world/PresetWorldData';
import { GardenHouse } from '../houses/GardenHouse';
import { WaterAndWildlifeLayer } from './WaterAndWildlifeLayer';
import { HOLIDAY_PALETTE } from './HolidayPalette';

export interface PresetWorldBuilderOptions {
  readonly coordinates: IsometricCoordinates;
  readonly grid: IsometricGrid;
  readonly gardenContainer: Container;
  readonly placedObjectLayer: Container;
  readonly ticker: Ticker;
  readonly placedHouses: GardenHouse[];
  readonly onEnterHouseArch: (house: GardenHouse) => void;
  readonly onMissionCompleted: (mission: WorldDiscoveryMission) => void;
}

interface PositionedProp {
  readonly spot: SceneryPropSpot;
  readonly graphic: Graphics;
}

export class PresetWorldBuilder {
  private readonly coordinates: IsometricCoordinates;
  private readonly grid: IsometricGrid;
  private readonly gardenContainer: Container;
  private readonly placedObjectLayer: Container;
  private readonly ticker: Ticker;
  private readonly placedHouses: GardenHouse[];
  private readonly onEnterHouseArch: (house: GardenHouse) => void;
  private readonly onMissionCompleted: (mission: WorldDiscoveryMission) => void;

  private readonly waterLayer: WaterAndWildlifeLayer;
  private readonly pathGraphics = new Graphics();
  private readonly propsContainer = new Container();
  private readonly positionedProps: PositionedProp[] = [];
  private readonly completedMissionIds = new Set<string>();

  private screenWidth = 0;
  private screenHeight = 0;
  private houseSeq = 0;
  private built = false;

  constructor(options: PresetWorldBuilderOptions) {
    this.coordinates = options.coordinates;
    this.grid = options.grid;
    this.gardenContainer = options.gardenContainer;
    this.placedObjectLayer = options.placedObjectLayer;
    this.ticker = options.ticker;
    this.placedHouses = options.placedHouses;
    this.onEnterHouseArch = options.onEnterHouseArch;
    this.onMissionCompleted = options.onMissionCompleted;

    this.gardenContainer.sortableChildren = true;

    this.waterLayer = new WaterAndWildlifeLayer(this.coordinates, this.ticker);
    this.waterLayer.container.zIndex = 200;

    this.pathGraphics.zIndex = 210;
    this.pathGraphics.eventMode = 'none';

    this.propsContainer.zIndex = 220;
    this.propsContainer.sortableChildren = true;
    this.propsContainer.eventMode = 'none';

    this.gardenContainer.addChild(
      this.waterLayer.container,
      this.pathGraphics,
      this.propsContainer,
    );
    this.gardenContainer.sortChildren();
  }

  private getTileMetrics(): { readonly tileW: number; readonly tileH: number } {
    const p0 = this.coordinates.gridToScreen(10, 10, this.screenWidth, this.screenHeight);
    const pCol = this.coordinates.gridToScreen(11, 10, this.screenWidth, this.screenHeight);
    const pRow = this.coordinates.gridToScreen(10, 11, this.screenWidth, this.screenHeight);
    return {
      tileW: Math.max(8, Math.abs(pCol.x - p0.x) * 2),
      tileH: Math.max(5, Math.abs(pRow.y - p0.y) * 2),
    };
  }

  buildInitialWorld(screenWidth: number, screenHeight: number): void {
    this.screenWidth = screenWidth;
    this.screenHeight = screenHeight;

    if (this.built) return;
    this.built = true;

    this.coordinates.setGridSize(
      PRESET_WORLD_GRID_SIZE.columns,
      PRESET_WORLD_GRID_SIZE.rows,
    );
    this.grid.resize(screenWidth, screenHeight);
    this.waterLayer.resize(screenWidth, screenHeight);

    this.buildSceneryProps();
    this.redrawPath();
    this.layoutSceneryProps();
    this.placePresetHouse(screenWidth, screenHeight);
    this.gardenContainer.sortChildren();
  }

  resize(screenWidth: number, screenHeight: number): void {
    this.screenWidth = screenWidth;
    this.screenHeight = screenHeight;
    this.waterLayer.resize(screenWidth, screenHeight);
    if (this.built) {
      this.redrawPath();
      this.layoutSceneryProps();
      this.gardenContainer.sortChildren();
    }
  }

  evaluateDiscoveryAt(position: GridPosition | null): void {
    if (!position) return;

    for (const mission of PRESET_DISCOVERY_MISSIONS) {
      if (this.completedMissionIds.has(mission.id)) continue;

      const dist = Math.hypot(
        position.column - mission.targetPosition.column,
        position.row - mission.targetPosition.row,
      );

      if (dist <= mission.radius) {
        this.completedMissionIds.add(mission.id);
        this.onMissionCompleted(mission);
      }
    }
  }

  getMissions(): readonly WorldDiscoveryMission[] {
    return PRESET_DISCOVERY_MISSIONS;
  }

  getCompletedMissionCount(): number {
    return this.completedMissionIds.size;
  }

  destroy(): void {
    this.waterLayer.destroy();
    for (const prop of this.positionedProps) {
      prop.graphic.destroy();
    }
    this.positionedProps.length = 0;
    this.completedMissionIds.clear();
  }

  private redrawPath(): void {
    this.pathGraphics.clear();
    if (this.screenWidth <= 0 || this.screenHeight <= 0) return;

    const { tileW, tileH } = this.getTileMetrics();
    const halfW = Math.max(4, tileW * 0.5);
    const halfH = Math.max(2.5, tileH * 0.5);

    for (const tile of PRESET_PATH_TILES) {
      if (!this.coordinates.isInsideGrid(tile.column, tile.row)) continue;
      const p = this.coordinates.gridToScreen(
        tile.column,
        tile.row,
        this.screenWidth,
        this.screenHeight,
      );

      this.pathGraphics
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
        .fill({ color: 0xd19a6a, alpha: 0.95 })
        .stroke({ color: 0x5c391e, width: 1.4, alpha: 0.85 });
    }
  }

  private buildSceneryProps(): void {
    for (const spot of PRESET_SCENERY_PROPS) {
      const g = new Graphics();
      g.label = spot.id;

      if (spot.kind === 'pine') {
        g.ellipse(0, 2, 12, 6).fill({ color: 0x0b1926, alpha: 0.28 });
        g.rect(-3, -6, 6, 9).fill(0x4a2c18);
        g.poly([-14, -5, 14, -5, 0, -24]).fill(0x1f5c3e).stroke({ color: 0x0f3321, width: 1.3 });
        g.poly([-11, -15, 11, -15, 0, -32]).fill(0x27734e).stroke({ color: 0x0f3321, width: 1.3 });
        g.poly([-8, -23, 8, -23, 0, -37]).fill(0xf4f9ff).stroke({ color: 0x9bb7cf, width: 1.1 });
        g.circle(-5, -12, 2.2).fill(HOLIDAY_PALETTE.roseQuartz);
        g.circle(5, -18, 2.2).fill(HOLIDAY_PALETTE.warmGold);
      } else if (spot.kind === 'rock') {
        g.ellipse(0, 2, 10, 5).fill({ color: 0x0b1926, alpha: 0.25 });
        g.poly([-10, 1, -6, -8, 4, -9, 10, 0, 3, 4, -6, 4]).fill(0x6e7b8b).stroke({
          color: 0x38414d,
          width: 1.3,
        });
        g.poly([-7, -6, 2, -7, 6, -3, -4, -3]).fill(0xf2f7fc);
      } else {
        g.ellipse(0, 2, 8, 4).fill({ color: 0x0b1926, alpha: 0.25 });
        g.circle(0, -22, 15).fill({ color: HOLIDAY_PALETTE.warmGold, alpha: 0.22 });
        g.rect(-2, -18, 4, 21).fill(0x3a2418);
        g.poly([-6, -18, 6, -18, 4, -27, -4, -27]).fill(0x52311c).stroke({
          color: HOLIDAY_PALETTE.warmGold,
          width: 1.2,
        });
        g.poly([-8, -27, 8, -27, 0, -33]).fill(HOLIDAY_PALETTE.crimsonRibbon);
        g.circle(0, -22, 3.8).fill(HOLIDAY_PALETTE.softChampagne);
      }

      g.scale.set(spot.scale);
      this.propsContainer.addChild(g);
      this.positionedProps.push({ spot, graphic: g });
    }
  }

  private layoutSceneryProps(): void {
    if (this.screenWidth <= 0 || this.screenHeight <= 0) return;

    for (const prop of this.positionedProps) {
      const pos = this.coordinates.gridToScreen(
        prop.spot.position.column,
        prop.spot.position.row,
        this.screenWidth,
        this.screenHeight,
      );
      prop.graphic.position.set(pos.x, pos.y);
      prop.graphic.zIndex = Math.round(pos.y * 10) + 15;
    }
  }

  private placePresetHouse(screenWidth: number, screenHeight: number): void {
    const { template, position } = PRESET_HOUSE_PLACEMENT;
    const fp = template.gardenFootprint;

    for (let c = 0; c < fp.columns; c++) {
      for (let r = 0; r < fp.rows; r++) {
        if (!this.coordinates.isInsideGrid(position.column + c, position.row + r)) {
          return;
        }
      }
    }

    this.houseSeq++;
    const instanceId = `preset-house-${this.houseSeq}`;
    const presetHouse = new GardenHouse(
      instanceId,
      this.coordinates,
      template,
      position,
      this.ticker,
      {
        isPreview: false,
        onEnterHouse: (_h, id) => {
          const found = this.placedHouses.find((item) => item.instanceId === id);
          if (found) {
            this.onEnterHouseArch(found);
          }
        },
      },
    );

    presetHouse.updatePosition(screenWidth, screenHeight);
    this.placedObjectLayer.addChild(presetHouse.container);
    this.placedHouses.push(presetHouse);
  }
}