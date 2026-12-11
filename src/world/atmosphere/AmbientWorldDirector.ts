import { Container, type Ticker } from 'pixi.js';
import type { RoomLightingMode } from '../../data/objects/InteriorCatalog';
import { BackdropSceneryLayer } from './BackdropSceneryLayer';
import { GardenSceneryPropsLayer } from './GardenSceneryPropsLayer';
import { RomanticParticlesLayer } from './RomanticParticlesLayer';

export type AtmosphereSceneMode = 'garden' | 'house-arch' | 'room-detail';

export class AmbientWorldDirector {
  readonly container = new Container();

  private readonly backdrop: BackdropSceneryLayer;
  private readonly props: GardenSceneryPropsLayer;
  private readonly particles: RomanticParticlesLayer;
  private readonly ticker: Ticker;

  private sceneMode: AtmosphereSceneMode = 'garden';
  private roomLighting: RoomLightingMode = 'daylight';
  private destroyed = false;

  private readonly tick = (t: Ticker): void => {
    if (this.destroyed) return;
    const intensity = this.computeMoodIntensity();
    this.backdrop.update(t.deltaTime, intensity);
    this.props.update(t.deltaTime, intensity);
    this.particles.update(t.deltaTime, intensity);
  };

  constructor(ticker: Ticker, width: number, height: number) {
    this.ticker = ticker;
    this.container.label = 'ambient-world-director';

    this.backdrop = new BackdropSceneryLayer(width, height);
    this.props = new GardenSceneryPropsLayer(width, height);
    this.particles = new RomanticParticlesLayer(width, height, 42);

    this.container.addChild(
      this.backdrop.container,
      this.props.container,
      this.particles.container,
    );
    this.ticker.add(this.tick);
  }

  setSceneMode(mode: AtmosphereSceneMode): void {
    this.sceneMode = mode;
    this.props.container.visible = mode !== 'room-detail';
  }

  setRoomLighting(mode: RoomLightingMode): void {
    this.roomLighting = mode;
  }

  resize(width: number, height: number): void {
    this.backdrop.resize(width, height);
    this.props.resize(width, height);
    this.particles.resize(width, height);
  }

  spawnBurst(screenX: number, screenY: number, amount = 14): void {
    if (this.destroyed) return;
    this.particles.spawnBurst(screenX, screenY, amount);
  }

  destroy(): void {
    if (this.destroyed) return;
    this.destroyed = true;
    this.ticker.remove(this.tick);
    this.backdrop.destroy();
    this.props.destroy();
    this.particles.destroy();
    this.container.destroy({ children: true });
  }

  private computeMoodIntensity(): number {
    if (this.sceneMode === 'room-detail') {
      if (this.roomLighting === 'holiday-glow') return 1.2;
      if (this.roomLighting === 'cozy-evening') return 1.0;
      return 0.78;
    }

    if (this.sceneMode === 'house-arch') {
      return 0.95;
    }

    return 1.05;
  }
}