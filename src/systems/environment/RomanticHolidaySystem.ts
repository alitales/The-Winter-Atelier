import { Container, type Ticker } from 'pixi.js';
import type { RoomLightingMode } from '../../data/objects/InteriorCatalog';
import {
  AmbientWorldDirector,
  type AtmosphereSceneMode,
} from '../../world/atmosphere/AmbientWorldDirector';

export class RomanticHolidaySystem {
  readonly container = new Container();

  private readonly director: AmbientWorldDirector;

  constructor(ticker: Ticker, width: number, height: number, _count = 40) {
    this.container.label = 'romantic-holiday-system';
    this.director = new AmbientWorldDirector(ticker, width, height);
    this.container.addChild(this.director.container);
  }

  setSceneMode(mode: AtmosphereSceneMode): void {
    this.director.setSceneMode(mode);
  }

  setRoomLighting(mode: RoomLightingMode): void {
    this.director.setRoomLighting(mode);
  }

  resize(width: number, height: number): void {
    this.director.resize(width, height);
  }

  spawnRomanticBurst(screenX: number, screenY: number, amount = 14): void {
    this.director.spawnBurst(screenX, screenY, amount);
  }

  destroy(): void {
    this.director.destroy();
    this.container.destroy({ children: true });
  }
}