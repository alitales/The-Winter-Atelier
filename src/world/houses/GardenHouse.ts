import {
  Assets,
  Container,
  Graphics,
  Sprite,
  type Texture,
  type Ticker,
} from 'pixi.js';

import {
  IsometricCoordinates,
  type GridPosition,
} from '../isometric/IsometricCoordinates';

import type {
  HouseTemplate,
} from '../../data/houses/HouseTemplates';

const PX = 3;
const textureCache = new Map<string, Promise<Texture | null>>();

function loadHouseTexture(assetPath: string): Promise<Texture | null> {
  const cached = textureCache.get(assetPath);
  if (cached) {
    return cached;
  }

  const promise = Assets.load<Texture>(assetPath)
    .then((texture) => {
      if (texture?.source) {
        texture.source.scaleMode = 'nearest';
      }
      return texture;
    })
    .catch(() => null);

  textureCache.set(assetPath, promise);
  return promise;
}

interface SmokePuff {
  graphic: Graphics;
  phase: number;
}

interface HolidayBulb {
  graphic: Graphics;
  phase: number;
  speed: number;
}

export interface GardenHouseOptions {
  isPreview?: boolean;
  onEnterHouse?: (house: HouseTemplate, instanceId: string) => void;
}

export class GardenHouse {
  readonly container = new Container();
  readonly instanceId: string;

  private readonly structure = new Graphics();
  private readonly spriteLayer = new Container();
  private readonly decorLayer = new Container();
  private readonly smokeLayer = new Container();

  private readonly houseSprite = new Sprite();
  private readonly smokePuffs: SmokePuff[] = [];
  private readonly holidayBulbs: HolidayBulb[] = [];

  private readonly coordinates: IsometricCoordinates;
  private readonly ticker: Ticker;
  private readonly isPreview: boolean;
  private readonly onEnterHouse?: (house: HouseTemplate, instanceId: string) => void;

  private house: HouseTemplate;
  private gridPosition: GridPosition;
  private smokeOrigin = { x: 16, y: -56 };
  private elapsed = 0;
  private loadToken = 0;
  private isDestroyed = false;

  private readonly animate = (ticker: Ticker): void => {
    this.elapsed += ticker.deltaTime * 0.024;

    for (const puff of this.smokePuffs) {
      const cycle = (this.elapsed * 0.92 + puff.phase) % 1;
      const px = Math.round(
        this.smokeOrigin.x + Math.sin(cycle * Math.PI * 2) * 2.8,
      );
      const py = Math.round(this.smokeOrigin.y - cycle * 19);

      puff.graphic.position.set(px * PX, py * PX);
      puff.graphic.alpha = Math.sin(cycle * Math.PI) * 0.56;
      const scale = cycle < 0.35 ? 1 : cycle < 0.7 ? 1.45 : 1.95;
      puff.graphic.scale.set(scale);
    }

    for (const bulb of this.holidayBulbs) {
      const wave =
        (Math.sin(this.elapsed * 2.6 * bulb.speed + bulb.phase) + 1) / 2;
      bulb.graphic.alpha = 0.35 + wave * 0.65;
      bulb.graphic.scale.set(0.82 + wave * 0.28);
    }
  };

  constructor(
    instanceId: string,
    coordinates: IsometricCoordinates,
    initialHouse: HouseTemplate,
    position: GridPosition,
    ticker: Ticker,
    isPreviewOrOptions: boolean | GardenHouseOptions = false,
  ) {
    const options: GardenHouseOptions =
      typeof isPreviewOrOptions === 'boolean'
        ? { isPreview: isPreviewOrOptions }
        : isPreviewOrOptions;

    this.instanceId = instanceId;
    this.coordinates = coordinates;
    this.house = initialHouse;
    this.gridPosition = { ...position };
    this.ticker = ticker;
    this.isPreview = Boolean(options.isPreview);
    this.onEnterHouse = options.onEnterHouse;

    this.container.label = this.isPreview
      ? 'garden-house-preview'
      : `garden-house-${instanceId}`;
    this.container.alpha = this.isPreview ? 0.78 : 1;

    if (!this.isPreview && this.onEnterHouse) {
      this.container.eventMode = 'static';
      this.container.cursor = 'pointer';
      this.container.on('pointertap', () => {
        this.onEnterHouse?.(this.house, this.instanceId);
      });
    } else {
      this.container.eventMode = 'none';
    }

    this.houseSprite.anchor.set(0.5, 1);
    this.houseSprite.visible = false;
    this.spriteLayer.addChild(this.houseSprite);

    this.container.addChild(
      this.structure,
      this.spriteLayer,
      this.decorLayer,
      this.smokeLayer,
    );

    if (!this.isPreview) {
      this.createSmokePuffs();
      this.ticker.add(this.animate);
    }

    this.applyHouseVisuals();
  }

  getHouse(): HouseTemplate {
    return this.house;
  }

  getGridPosition(): GridPosition {
    return { ...this.gridPosition };
  }

  setHouse(house: HouseTemplate): void {
    this.house = house;
    this.applyHouseVisuals();
  }

  setGridPosition(
    position: GridPosition,
    viewportWidth: number,
    viewportHeight: number,
  ): void {
    this.gridPosition = { ...position };
    this.updatePosition(viewportWidth, viewportHeight);
  }

  setPlacementValid(valid: boolean): void {
    if (!this.isPreview) return;
    this.container.alpha = valid ? 0.78 : 0.3;
  }

  setVisible(visible: boolean): void {
    this.container.visible = visible;
  }

  occupiesTile(position: GridPosition): boolean {
    const fp = this.house.gardenFootprint;
    return (
      position.column >= this.gridPosition.column &&
      position.column < this.gridPosition.column + fp.columns &&
      position.row >= this.gridPosition.row &&
      position.row < this.gridPosition.row + fp.rows
    );
  }

  updatePosition(viewportWidth: number, viewportHeight: number): void {
    const fp = this.house.gardenFootprint;
    const centerCol = this.gridPosition.column + (fp.columns - 1) / 2;
    const centerRow = this.gridPosition.row + (fp.rows - 1) / 2;

    const screenPos = this.coordinates.gridToScreen(
      centerCol,
      centerRow,
      viewportWidth,
      viewportHeight,
    );

    const footOffsetY = this.house.theme === 'manor' ? 23 : 19;
    const groundedY = Math.round(screenPos.y + footOffsetY);

    this.container.position.set(
      Math.round(screenPos.x),
      groundedY,
    );

    this.container.zIndex = this.isPreview
      ? 999999
      : Math.round(screenPos.y * 10);
  }

  destroy(): void {
    this.isDestroyed = true;
    this.loadToken++;
    if (!this.isPreview) {
      this.ticker.remove(this.animate);
    }
    this.smokePuffs.length = 0;
    this.holidayBulbs.length = 0;
    this.container.destroy({ children: true });
  }

  private clearDecor(): void {
    for (const child of this.decorLayer.removeChildren()) {
      child.destroy({ children: true });
    }
    this.holidayBulbs.length = 0;
  }

  private createSmokePuffs(): void {
    for (let i = 0; i < 5; i++) {
      const graphic = new Graphics();
      graphic.rect(-PX, -PX, PX * 2, PX * 2).fill(0xf3f9fe);
      graphic.rect(-PX * 0.6, -PX * 0.6, PX * 1.2, PX * 1.2).fill(0xffffff);
      this.smokeLayer.addChild(graphic);
      this.smokePuffs.push({
        graphic,
        phase: i * 0.2,
      });
    }
  }

  private applyHouseVisuals(): void {
    const token = ++this.loadToken;
    const assetPath = this.house.assetPath?.trim();

    if (!assetPath) {
      this.renderProceduralFallback();
      return;
    }

    void loadHouseTexture(assetPath).then((texture) => {
      if (this.isDestroyed || token !== this.loadToken) {
        return;
      }

      if (!texture) {
        this.renderProceduralFallback();
        return;
      }

      this.renderSpriteHouse(texture);
    });
  }

  private renderSpriteHouse(texture: Texture): void {
    this.structure.clear();
    this.clearDecor();

    const shadowHalfWidth = this.house.theme === 'manor' ? 30 : 26;
    const shadowFrontY = this.house.theme === 'manor' ? 6 : 4;
    this.drawIsoContactShadow(shadowHalfWidth, shadowFrontY);

    const scale = this.house.visualScale ?? 1;
    this.houseSprite.texture = texture;
    this.houseSprite.scale.set(scale);
    this.houseSprite.position.set(0, 0);
    this.houseSprite.visible = true;

    this.smokeOrigin = this.house.smokeOrigin
      ? { ...this.house.smokeOrigin }
      : { x: 16, y: -56 };

    if (!this.isPreview) {
      const warmthGlow = new Graphics();
      warmthGlow
        .circle(0, -14 * PX, 9 * PX)
        .fill({ color: 0xffcf70, alpha: 0.1 });
      warmthGlow
        .circle(0, -14 * PX, 5 * PX)
        .fill({ color: 0xffe6a3, alpha: 0.14 });
      this.decorLayer.addChild(warmthGlow);
    }

    if (this.house.holidayBulbs?.length) {
      const palette = [0xff5e6b, 0xffd66b, 0x7ad6ff, 0x8be89e, 0xff94bd];
      this.house.holidayBulbs.forEach((cfg, index) => {
        this.addHolidayBulb(
          cfg.x,
          cfg.y,
          cfg.color ?? palette[index % palette.length]!,
          cfg.phase ?? index * 0.9,
        );
      });
    }
  }

  private renderProceduralFallback(): void {
    this.houseSprite.visible = false;
    this.structure.clear();
    this.clearDecor();

    const shadowHalfWidth = this.house.theme === 'manor' ? 30 : 26;
    const shadowFrontY = this.house.theme === 'manor' ? 6 : 4;
    this.drawIsoContactShadow(shadowHalfWidth, shadowFrontY);
  }

  private addHolidayBulb(
    x: number,
    y: number,
    color: number,
    phase: number,
  ): void {
    if (this.isPreview) return;

    const bulb = new Graphics();
    bulb
      .circle(0, 0, PX * 1.35)
      .fill({ color, alpha: 0.26 });
    bulb
      .rect(-PX * 0.5, -PX * 0.5, PX, PX)
      .fill(color);
    bulb
      .rect(-PX * 0.25, -PX * 0.5, PX * 0.5, PX * 0.5)
      .fill(0xffffff);

    bulb.position.set(x * PX, y * PX);
    this.decorLayer.addChild(bulb);

    this.holidayBulbs.push({
      graphic: bulb,
      phase,
      speed: 0.85 + (phase % 3) * 0.2,
    });
  }

  private drawIsoContactShadow(halfWidthPx: number, frontY: number): void {
    const halfHeightPx = Math.round(halfWidthPx / 2);
    const centerY = frontY - halfHeightPx;

    const outerW = halfWidthPx + 2;
    const outerH = halfHeightPx + 1;
    this.structure
      .poly([
        0, (centerY - outerH) * PX,
        outerW * PX, centerY * PX,
        0, (centerY + outerH) * PX,
        -outerW * PX, centerY * PX,
      ])
      .fill({ color: 0x0b1622, alpha: 0.14 });

    const innerW = halfWidthPx;
    const innerH = halfHeightPx;
    this.structure
      .poly([
        0, (centerY - innerH) * PX,
        innerW * PX, centerY * PX,
        0, (centerY + innerH) * PX,
        -innerW * PX, centerY * PX,
      ])
      .fill({ color: 0x08101a, alpha: 0.22 });
  }
}