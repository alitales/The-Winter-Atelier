import { Container, type Ticker } from 'pixi.js';
import type {
  GridPosition,
  IsometricCoordinates,
} from '../isometric/IsometricCoordinates';
import type { IsometricGrid } from '../isometric/IsometricGrid';
import { GardenHouse } from '../houses/GardenHouse';
import { ATELIER_GRID_SIZE } from '../../data/world/AtelierWorldBounds';
import {
  PRESET_DISCOVERY_MISSIONS,
  PRESET_HOUSE_PLACEMENT,
  type WorldDiscoveryMission,
} from '../../data/world/PresetWorldData';
import { StreamAndWaterfallRenderer } from './renderers/StreamAndWaterfallRenderer';
import { PondAndDockRenderer } from './renderers/PondAndDockRenderer';
import { OtterWildlifeRenderer } from './renderers/OtterWildlifeRenderer';
import { HolidayPlazaRenderer } from './renderers/HolidayPlazaRenderer';
import { RomanticFireNookRenderer } from './renderers/RomanticFireNookRenderer';

export interface PresetAtelierWorldOptions {
  readonly coordinates: IsometricCoordinates;
  readonly grid: IsometricGrid;
  readonly gardenContainer: Container;
  readonly placedObjectLayer: Container;
  readonly ticker: Ticker;
  readonly placedHouses: GardenHouse[];
  readonly onEnterHouseArch: (house: GardenHouse) => void;
  readonly onMissionCompleted: (mission: WorldDiscoveryMission) => void;
}

export class PresetAtelierWorld {
  private readonly coordinates: IsometricCoordinates;
  private readonly grid: IsometricGrid;
  private readonly gardenContainer: Container;
  private readonly placedObjectLayer: Container;
  private readonly ticker: Ticker;
  private readonly placedHouses: GardenHouse[];
  private readonly onEnterHouseArch: (house: GardenHouse) => void;
  private readonly onMissionCompleted: (mission: WorldDiscoveryMission) => void;

  private readonly streamRenderer: StreamAndWaterfallRenderer;
  private readonly pondRenderer: PondAndDockRenderer;
  private readonly pondBirdsRenderer: OtterWildlifeRenderer;
  private readonly plazaRenderer: HolidayPlazaRenderer;
  private readonly fireNookRenderer: RomanticFireNookRenderer;

  private readonly completedMissionIds = new Set<string>();
  private houseSeq = 0;
  private built = false;

  constructor(options: PresetAtelierWorldOptions) {
    this.coordinates = options.coordinates;
    this.grid = options.grid;
    this.gardenContainer = options.gardenContainer;
    this.placedObjectLayer = options.placedObjectLayer;
    this.ticker = options.ticker;
    this.placedHouses = options.placedHouses;
    this.onEnterHouseArch = options.onEnterHouseArch;
    this.onMissionCompleted = options.onMissionCompleted;

    this.gardenContainer.sortableChildren = true;

    this.streamRenderer = new StreamAndWaterfallRenderer(this.coordinates, this.ticker);
    this.streamRenderer.container.zIndex = 190;

    this.pondRenderer = new PondAndDockRenderer(this.coordinates, this.ticker);
    this.pondRenderer.container.zIndex = 200;

    this.plazaRenderer = new HolidayPlazaRenderer(this.coordinates, this.ticker);
    this.plazaRenderer.container.zIndex = 210;

    this.fireNookRenderer = new RomanticFireNookRenderer(this.coordinates, this.ticker);
    this.fireNookRenderer.container.zIndex = 212;

    this.pondBirdsRenderer = new OtterWildlifeRenderer(this.coordinates, this.ticker);
    this.pondBirdsRenderer.container.zIndex = 215;

    this.gardenContainer.addChild(
      this.streamRenderer.container,
      this.pondRenderer.container,
      this.plazaRenderer.container,
      this.fireNookRenderer.container,
      this.pondBirdsRenderer.container,
    );
    this.gardenContainer.sortChildren();
  }

  buildInitialWorld(screenWidth: number, screenHeight: number): void {
    if (this.built) return;
    this.built = true;

    this.coordinates.setGridSize(
      ATELIER_GRID_SIZE.columns,
      ATELIER_GRID_SIZE.rows,
    );
    this.grid.resize(screenWidth, screenHeight);
    this.resize(screenWidth, screenHeight);
    this.placePresetHouse(screenWidth, screenHeight);
    this.gardenContainer.sortChildren();
  }

  resize(screenWidth: number, screenHeight: number): void {
    this.streamRenderer.resize(screenWidth, screenHeight);
    this.pondRenderer.resize(screenWidth, screenHeight);
    this.pondBirdsRenderer.resize(screenWidth, screenHeight);
    this.plazaRenderer.resize(screenWidth, screenHeight);
    this.fireNookRenderer.resize(screenWidth, screenHeight);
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

  destroy(): void {
    this.streamRenderer.destroy();
    this.pondRenderer.destroy();
    this.pondBirdsRenderer.destroy();
    this.plazaRenderer.destroy();
    this.fireNookRenderer.destroy();
    this.completedMissionIds.clear();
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