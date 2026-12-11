import type { Ticker } from 'pixi.js';
import type {
  GridPosition,
  IsometricCoordinates,
} from '../isometric/IsometricCoordinates';
import type { PlacementSystem } from '../../systems/placement/PlacementSystem';
import {
  HOUSE_TEMPLATES,
  type HouseTemplate,
} from '../../data/houses/HouseTemplates';
import { GardenHouse } from './GardenHouse';

export interface HousePlacementControllerOptions {
  readonly coordinates: IsometricCoordinates;
  readonly placement: PlacementSystem;
  readonly ticker: Ticker;
  readonly onEnterHouse: (house: GardenHouse) => void;
  readonly onHousePlaced: (house: GardenHouse) => void;
}

export class HousePlacementController {
  readonly placedHouses: GardenHouse[] = [];

  private readonly coordinates: IsometricCoordinates;
  private readonly placement: PlacementSystem;
  private readonly ticker: Ticker;
  private readonly onEnterHouse: (house: GardenHouse) => void;
  private readonly onHousePlaced: (house: GardenHouse) => void;

  private readonly preview: GardenHouse;
  private selectedTemplate: HouseTemplate = HOUSE_TEMPLATES[0]!;
  private houseCounter = 0;

  constructor(options: HousePlacementControllerOptions) {
    this.coordinates = options.coordinates;
    this.placement = options.placement;
    this.ticker = options.ticker;
    this.onEnterHouse = options.onEnterHouse;
    this.onHousePlaced = options.onHousePlaced;

    this.preview = new GardenHouse(
      'preview',
      this.coordinates,
      this.selectedTemplate,
      { column: 0, row: 0 },
      this.ticker,
      { isPreview: true },
    );
    this.preview.setVisible(false);
    this.placement.getPreviewLayer().addChild(this.preview.container);
  }

  setSelectedTemplate(template: HouseTemplate): void {
    this.selectedTemplate = template;
    this.preview.setHouse(template);
  }

  getSelectedTemplate(): HouseTemplate {
    return this.selectedTemplate;
  }

  canPlaceAt(
    position: GridPosition,
    template: HouseTemplate = this.selectedTemplate,
  ): boolean {
    const fp = template.gardenFootprint;

    for (let c = 0; c < fp.columns; c++) {
      for (let r = 0; r < fp.rows; r++) {
        const cell: GridPosition = {
          column: position.column + c,
          row: position.row + r,
        };

        if (!this.coordinates.isInsideGrid(cell.column, cell.row)) {
          return false;
        }
        if (this.placement.isPositionOccupied(cell)) {
          return false;
        }
        for (const existing of this.placedHouses) {
          if (existing.occupiesTile(cell)) {
            return false;
          }
        }
      }
    }

    return true;
  }

  findHouseAt(position: GridPosition): GardenHouse | null {
    for (const house of this.placedHouses) {
      if (house.occupiesTile(position)) {
        return house;
      }
    }
    return null;
  }

  placeAt(
    position: GridPosition,
    screenWidth: number,
    screenHeight: number,
  ): GardenHouse | null {
    if (!this.canPlaceAt(position, this.selectedTemplate)) {
      return null;
    }

    this.houseCounter++;
    const instanceId = `house-${this.houseCounter}`;
    const newHouse = new GardenHouse(
      instanceId,
      this.coordinates,
      this.selectedTemplate,
      position,
      this.ticker,
      {
        isPreview: false,
        onEnterHouse: (_h, id) => {
          const target = this.placedHouses.find((item) => item.instanceId === id);
          if (target) {
            this.onEnterHouse(target);
          }
        },
      },
    );

    newHouse.updatePosition(screenWidth, screenHeight);
    this.placement.getPlacedObjectLayer().addChild(newHouse.container);
    this.placedHouses.push(newHouse);
    this.onHousePlaced(newHouse);

    return newHouse;
  }

  updatePreview(
    position: GridPosition | null,
    enabled: boolean,
    screenWidth: number,
    screenHeight: number,
  ): void {
    if (enabled && position) {
      this.preview.setGridPosition(position, screenWidth, screenHeight);
      this.preview.setPlacementValid(
        this.canPlaceAt(position, this.selectedTemplate),
      );
      this.preview.setVisible(true);
    } else {
      this.preview.setVisible(false);
    }
  }

  hidePreview(): void {
    this.preview.setVisible(false);
  }

  updateAllPositions(screenWidth: number, screenHeight: number): void {
    for (const house of this.placedHouses) {
      house.updatePosition(screenWidth, screenHeight);
    }
  }

  canResizeGrid(columns: number, rows: number): boolean {
    for (const house of this.placedHouses) {
      const pos = house.getGridPosition();
      const fp = house.getHouse().gardenFootprint;
      if (pos.column + fp.columns > columns || pos.row + fp.rows > rows) {
        return false;
      }
    }
    return true;
  }

  destroy(): void {
    this.preview.destroy();
    for (const house of this.placedHouses) {
      house.destroy();
    }
    this.placedHouses.length = 0;
  }
}