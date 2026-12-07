
import {
  Container,
  type Texture,
  type Ticker,
} from 'pixi.js';

import {
  IsometricCoordinates,
  type GridPosition,
} from '../../world/isometric/IsometricCoordinates';

import { PlaceableObject } from '../../world/objects/PlaceableObject';

import type {
  DecorationStyle,
  ObjectFootprint,
} from '../../data/objects/ObjectCatalog';

interface ScreenPosition {
  x: number;
  y: number;
}

interface FootprintSize {
  columns: number;
  rows: number;
}

interface PlacedObjectRecord {
  readonly object: PlaceableObject;
  position: GridPosition;
  readonly decorationStyle: DecorationStyle;
  readonly footprint: FootprintSize;
}

export class PlacementSystem {
  private readonly objectLayer = new Container();

  private readonly coordinates: IsometricCoordinates;
  private readonly ticker: Ticker;

  private readonly preview: PlaceableObject;

  // Nesnelerin kayıtları.
  private readonly objects = new Map<string, PlacedObjectRecord>();

  // Nesnelerin kapladığı bütün kareler.
  private readonly occupiedTiles = new Map<string, string>();

  private currentPreviewTexture: Texture;
  private currentDecorationStyle: DecorationStyle = 'tree-lights';
  private currentPreviewScale = 1;

  private currentFootprint: FootprintSize = {
    columns: 1,
    rows: 1,
  };

  private selectedObject: PlaceableObject | null = null;
  private selectedPosition: GridPosition | null = null;

  private dragOrigin: GridPosition | null = null;
  private dragOriginScreenPosition: ScreenPosition | null = null;
  private dragPointerOffset: GridPosition | null = null;

  constructor(
    world: Container,
    coordinates: IsometricCoordinates,
    initialTextures: Texture[],
    ticker: Ticker,
  ) {
    if (initialTextures.length === 0) {
      throw new Error(
        'PlacementSystem requires at least one initial texture.',
      );
    }

    this.coordinates = coordinates;
    this.ticker = ticker;

    this.currentPreviewTexture = initialTextures[0]!;

    this.objectLayer.label = 'object-layer';
    this.objectLayer.sortableChildren = true;
    this.objectLayer.zIndex = 1;

    world.addChild(this.objectLayer);

    this.preview = new PlaceableObject(
      { column: 0, row: 0 },
      { x: 0, y: 0 },
      this.currentPreviewTexture,
      this.ticker,
      true,
      this.currentDecorationStyle,
      this.currentPreviewScale,
    );

    this.preview.setVisible(false);

    this.objectLayer.addChild(this.preview.container);
  }

  // Seçilen nesnenin bütün özelliklerini ayarla.
  setSelectedObject(
    texture: Texture,
    decorationStyle: DecorationStyle = 'none',
    scale = 1,
    footprint: ObjectFootprint = {
      columns: 1,
      rows: 1,
    },
  ): void {
    this.currentPreviewTexture = texture;
    this.currentDecorationStyle = decorationStyle;
    this.currentPreviewScale = scale;

    this.currentFootprint = this.cloneFootprint(footprint);

    this.preview.setTexture(
      texture,
      decorationStyle,
      scale,
    );

    this.preview.setVisible(false);
  }

  // Eski ağaç sistemiyle uyumluluk.
  setSelectedTexture(texture: Texture): void {
    this.setSelectedObject(
      texture,
      'tree-lights',
      1,
      { columns: 1, rows: 1 },
    );
  }

  // Yerleştirme önizlemesini güncelle.
  updatePreview(
    position: GridPosition | null,
    width: number,
    height: number,
  ): void {
    if (
      this.dragOrigin ||
      !position ||
      !this.canPlace(position, this.currentFootprint)
    ) {
      this.preview.setVisible(false);
      return;
    }

    const screenPosition = this.getObjectScreenPosition(
      position,
      this.currentFootprint,
      width,
      height,
    );

    this.preview.setPosition(position, screenPosition);
    this.preview.setVisible(true);
  }

  // Yeni nesne yerleştir.
  place(
    position: GridPosition,
    width: number,
    height: number,
  ): boolean {
    if (!this.canPlace(position, this.currentFootprint)) {
      return false;
    }

    this.clearSelection();

    const screenPosition = this.getObjectScreenPosition(
      position,
      this.currentFootprint,
      width,
      height,
    );

    const object = new PlaceableObject(
      position,
      screenPosition,
      this.currentPreviewTexture,
      this.ticker,
      false,
      this.currentDecorationStyle,
      this.currentPreviewScale,
    );

    const record: PlacedObjectRecord = {
      object,
      position: { ...position },
      decorationStyle: this.currentDecorationStyle,
      footprint: this.cloneFootprint(this.currentFootprint),
    };

    const anchorKey = this.getTileKey(position);

    this.objects.set(anchorKey, record);
    this.occupyTiles(record);

    this.objectLayer.addChild(object.container);

    this.selectObject(record);

    return true;
  }

  // Var olan nesneyi seç ve taşımayı başlat.
  startDrag(position: GridPosition): boolean {
    const clickedKey = this.getTileKey(position);

    const anchorKey = this.occupiedTiles.get(clickedKey);

    if (!anchorKey) {
      this.clearSelection();
      return false;
    }

    const record = this.objects.get(anchorKey);

    if (!record) {
      this.clearSelection();
      return false;
    }

    this.clearSelection();
    this.selectObject(record);

    this.dragOrigin = { ...record.position };

    this.dragOriginScreenPosition = {
      x: record.object.container.position.x,
      y: record.object.container.position.y,
    };

    // Nesnenin hangi karesinden tutulduğunu koru.
    this.dragPointerOffset = {
      column: position.column - record.position.column,
      row: position.row - record.position.row,
    };

    this.preview.setVisible(false);

    return true;
  }

  // Sürükleme sırasında nesneyi hareket ettir.
  updateDrag(
    position: GridPosition | null,
    width: number,
    height: number,
  ): boolean {
    if (!this.selectedObject || !this.dragOrigin) {
      return false;
    }

    const target = this.getDragAnchor(position);

    if (!target) {
      this.selectedObject.setPlacementValid(false);
      return false;
    }

    const originKey = this.getTileKey(this.dragOrigin);

    const record = this.objects.get(originKey);

    if (!record) {
      return false;
    }

    const valid = this.canPlace(
      target,
      record.footprint,
      originKey,
    );

    const screenPosition = this.getObjectScreenPosition(
      target,
      record.footprint,
      width,
      height,
    );

    this.selectedObject.setPosition(
      target,
      screenPosition,
    );

    this.selectedObject.setPlacementValid(valid);

    this.selectedPosition = { ...target };

    return valid;
  }

  // Sürüklemeyi tamamla.
  endDrag(
    position: GridPosition | null,
    width: number,
    height: number,
  ): boolean {
    if (!this.selectedObject || !this.dragOrigin) {
      return false;
    }

    const origin = this.dragOrigin;
    const originKey = this.getTileKey(origin);

    const record = this.objects.get(originKey);

    if (!record || record.object !== this.selectedObject) {
      this.cancelDrag();
      return false;
    }

    const target = this.getDragAnchor(position);

    if (!target) {
      this.cancelDrag();
      return false;
    }

    const targetKey = this.getTileKey(target);

    const valid = this.canPlace(
      target,
      record.footprint,
      originKey,
    );

    if (!valid) {
      this.cancelDrag();
      return false;
    }

    if (targetKey !== originKey) {
      // Eski alanı boşalt.
      this.releaseTiles(record);

      this.objects.delete(originKey);

      // Yeni konumu kaydet.
      record.position = { ...target };

      this.objects.set(targetKey, record);

      // Yeni alanı işgal et.
      this.occupyTiles(record);
    }

    const screenPosition = this.getObjectScreenPosition(
      target,
      record.footprint,
      width,
      height,
    );

    this.selectedObject.setPosition(
      target,
      screenPosition,
    );

    this.selectedObject.setPlacementValid(true);

    this.selectedPosition = { ...target };

    this.resetDragState();

    return true;
  }

  // Taşımayı iptal et ve eski konuma dön.
  cancelDrag(): void {
    if (!this.dragOrigin || !this.selectedObject) {
      this.resetDragState();
      return;
    }

    const origin = this.dragOrigin;
    const originKey = this.getTileKey(origin);

    const record = this.objects.get(originKey);

    if (record && record.object === this.selectedObject) {
      if (this.dragOriginScreenPosition) {
        record.object.setPosition(
          origin,
          this.dragOriginScreenPosition,
        );
      }

      record.object.setPlacementValid(true);

      this.selectedPosition = { ...origin };
    }

    this.resetDragState();
  }

  // Seçili nesneyi sil.
  deleteSelected(): boolean {
    if (!this.selectedObject) {
      return false;
    }

    const position = this.dragOrigin ?? this.selectedPosition;

    if (!position) {
      return false;
    }

    const key = this.getTileKey(position);

    const record = this.objects.get(key);

    if (!record || record.object !== this.selectedObject) {
      return false;
    }

    this.releaseTiles(record);

    this.objects.delete(key);

    record.object.destroy();

    this.selectedObject = null;
    this.selectedPosition = null;

    this.resetDragState();

    return true;
  }

  // Yerleştirilmiş nesne sayısı.
  getObjectCount(): number {
    return this.objects.size;
  }

  // Bir karenin dolu olup olmadığını kontrol et.
  isPositionOccupied(position: GridPosition): boolean {
    return this.occupiedTiles.has(this.getTileKey(position));
  }

  // Bir nesnenin yerleşim alanının tamamını kontrol et.
  canPlace(
    position: GridPosition,
    footprint: FootprintSize,
    ignoredAnchorKey?: string,
  ): boolean {
    for (let column = 0; column < footprint.columns; column++) {
      for (let row = 0; row < footprint.rows; row++) {
        const cell: GridPosition = {
          column: position.column + column,
          row: position.row + row,
        };

        const occupiedBy = this.occupiedTiles.get(
          this.getTileKey(cell),
        );

        if (
          occupiedBy &&
          occupiedBy !== ignoredAnchorKey
        ) {
          return false;
        }
      }
    }

    return true;
  }

  // Nesnenin kapladığı bütün kareleri işaretle.
  private occupyTiles(record: PlacedObjectRecord): void {
    const anchorKey = this.getTileKey(record.position);

    for (
      let column = 0;
      column < record.footprint.columns;
      column++
    ) {
      for (
        let row = 0;
        row < record.footprint.rows;
        row++
      ) {
        const cell: GridPosition = {
          column: record.position.column + column,
          row: record.position.row + row,
        };

        this.occupiedTiles.set(
          this.getTileKey(cell),
          anchorKey,
        );
      }
    }
  }

  // Nesnenin kapladığı kareleri boşalt.
  private releaseTiles(record: PlacedObjectRecord): void {
    const anchorKey = this.getTileKey(record.position);

    for (
      let column = 0;
      column < record.footprint.columns;
      column++
    ) {
      for (
        let row = 0;
        row < record.footprint.rows;
        row++
      ) {
        const cell: GridPosition = {
          column: record.position.column + column,
          row: record.position.row + row,
        };

        const key = this.getTileKey(cell);

        if (this.occupiedTiles.get(key) === anchorKey) {
          this.occupiedTiles.delete(key);
        }
      }
    }
  }

  // Nesnenin merkez koordinatını hesapla.
  private getObjectScreenPosition(
    position: GridPosition,
    footprint: FootprintSize,
    width: number,
    height: number,
  ): ScreenPosition {
    const centerColumn =
      position.column + (footprint.columns - 1) / 2;

    const centerRow =
      position.row + (footprint.rows - 1) / 2;

    return this.coordinates.gridToScreen(
      centerColumn,
      centerRow,
      width,
      height,
    );
  }

  // Sürüklenen nesnenin yeni başlangıç karesini hesapla.
  private getDragAnchor(
    pointerPosition: GridPosition | null,
  ): GridPosition | null {
    if (!pointerPosition || !this.dragPointerOffset) {
      return null;
    }

    return {
      column:
        pointerPosition.column - this.dragPointerOffset.column,
      row:
        pointerPosition.row - this.dragPointerOffset.row,
    };
  }

  private cloneFootprint(
    footprint: FootprintSize,
  ): FootprintSize {
    return {
      columns: footprint.columns,
      rows: footprint.rows,
    };
  }

  private selectObject(record: PlacedObjectRecord): void {
    this.selectedObject = record.object;
    this.selectedPosition = { ...record.position };

    record.object.setSelected(true);
  }

  private clearSelection(): void {
    this.selectedObject?.setSelected(false);
    this.selectedObject?.setPlacementValid(true);

    this.selectedObject = null;
    this.selectedPosition = null;
  }

  private resetDragState(): void {
    this.dragOrigin = null;
    this.dragOriginScreenPosition = null;
    this.dragPointerOffset = null;
  }

  private getTileKey(position: GridPosition): string {
    return `${position.column},${position.row}`;
  }
}
