import {
  Container,
  type Texture,
  type Ticker,
} from 'pixi.js';

import {
  IsometricCoordinates,
  type GridPosition,
} from '../../world/isometric/IsometricCoordinates';

import {
  PlaceableObject,
} from '../../world/objects/PlaceableObject';

import type {
  DecorationStyle,
  ObjectFootprint,
  PlacementLayer,
} from '../../data/objects/ObjectCatalog';

import type { RotationStep } from '../../data/objects/FurnitureTextureFactory';

// ==========================================
// TYPES
// ==========================================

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
  readonly textures: readonly Texture[];
  readonly baseFootprint: FootprintSize;
  readonly scale: number;
  readonly isCenteredIso: boolean;
  position: GridPosition;
  rotation: RotationStep;
  footprint: FootprintSize;
  readonly decorationStyle: DecorationStyle;
  readonly layer: PlacementLayer;
  key: string;
}

// ==========================================
// PLACEMENT SYSTEM
// ==========================================

export class PlacementSystem {
  private readonly objectLayer = new Container();
  private readonly foundationLayer = new Container();
  private readonly placedObjectLayer = new Container();
  private readonly previewLayer = new Container();

  private readonly coordinates: IsometricCoordinates;
  private readonly ticker: Ticker;
  private readonly preview: PlaceableObject;

  private readonly objects = new Map<string, PlacedObjectRecord>();
  private readonly occupiedTiles = new Map<string, string>();
  private readonly foundationTiles = new Map<string, string>();

  private currentTextures: readonly Texture[];
  private currentRotation: RotationStep = 0;
  private currentIsCenteredIso = false;
  private hasSelectedObject = false;
  private currentDecorationStyle: DecorationStyle = 'tree-lights';
  private currentPlacementLayer: PlacementLayer = 'object';
  private currentPreviewScale = 1;
  private currentBaseFootprint: FootprintSize = { columns: 1, rows: 1 };

  private selectedObject: PlaceableObject | null = null;
  private selectedObjectKey: string | null = null;

  private dragOrigin: GridPosition | null = null;
  private dragOriginScreenPosition: ScreenPosition | null = null;
  private dragOriginObjectKey: string | null = null;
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
    this.currentTextures = [...initialTextures];

    this.objectLayer.label = 'placement-layer';
    this.objectLayer.sortableChildren = true;
    this.objectLayer.zIndex = 1;

    this.foundationLayer.label = 'foundation-layer';
    this.foundationLayer.sortableChildren = true;
    this.foundationLayer.zIndex = 0;

    this.placedObjectLayer.label = 'placed-object-layer';
    this.placedObjectLayer.sortableChildren = true;
    this.placedObjectLayer.zIndex = 1;

    this.previewLayer.label = 'placement-preview-layer';
    this.previewLayer.zIndex = 2;

    this.objectLayer.addChild(
      this.foundationLayer,
      this.placedObjectLayer,
      this.previewLayer,
    );

    world.addChild(this.objectLayer);

    this.preview = new PlaceableObject(
      { column: 0, row: 0 },
      { x: 0, y: 0 },
      this.currentTextures[0]!,
      this.ticker,
      true,
      this.currentDecorationStyle,
      this.currentPreviewScale,
      this.currentIsCenteredIso,
    );

    this.preview.setVisible(false);
    this.previewLayer.addChild(this.preview.container);
  }

  getPlacedObjectLayer(): Container {
    return this.placedObjectLayer;
  }

  getPreviewLayer(): Container {
    return this.previewLayer;
  }

  private getTextureForRotation(
    textures: readonly Texture[],
    rotation: RotationStep,
  ): Texture {
    if (textures.length >= 4) {
      return textures[rotation]!;
    }
    return textures[0]!;
  }

  private getRotatedFootprint(
    base: FootprintSize,
    rotation: RotationStep,
  ): FootprintSize {
    if (rotation % 2 === 1) {
      return { columns: base.rows, rows: base.columns };
    }
    return { columns: base.columns, rows: base.rows };
  }

  private getCurrentFootprint(): FootprintSize {
    return this.getRotatedFootprint(
      this.currentBaseFootprint,
      this.currentRotation,
    );
  }

  setSelectedObject(
    textures: Texture | readonly Texture[],
    decorationStyle: DecorationStyle = 'none',
    scale = 1,
    footprint: ObjectFootprint = { columns: 1, rows: 1 },
    placementLayer: PlacementLayer = 'object',
    isCenteredIso = false,
  ): void {
    this.currentTextures = Array.isArray(textures) ? textures : [textures];
    this.hasSelectedObject = true;
    this.currentDecorationStyle = decorationStyle;
    this.currentPreviewScale = scale;
    this.currentPlacementLayer = placementLayer;
    this.currentIsCenteredIso = isCenteredIso;
    this.currentBaseFootprint = this.cloneFootprint(footprint);

    this.preview.setTexture(
      this.getTextureForRotation(this.currentTextures, this.currentRotation),
      decorationStyle,
      scale,
      isCenteredIso,
    );

    this.preview.setVisible(false);
  }

  rotate(
    delta: 1 | -1,
    hoveredTile: GridPosition | null,
    width: number,
    height: number,
  ): boolean {
    // If a placed object is selected and cursor is over it (or outside grid), rotate it in place
    if (this.selectedObject && this.selectedObjectKey && !this.dragOrigin) {
      const record = this.objects.get(this.selectedObjectKey);
      if (record && record.object === this.selectedObject) {
        const cursorOnSelected =
          !hoveredTile || this.recordOccupiesTile(record, hoveredTile);

        if (cursorOnSelected) {
          const nextRot = ((record.rotation + delta + 4) % 4) as RotationStep;
          const nextFootprint = this.getRotatedFootprint(
            record.baseFootprint,
            nextRot,
          );

          if (
            this.canPlace(
              record.position,
              nextFootprint,
              record.key,
              record.layer,
            )
          ) {
            this.releaseRecordTiles(record);
            record.rotation = nextRot;
            record.footprint = nextFootprint;
            this.occupyRecordTiles(record);

            record.object.setTexture(
              this.getTextureForRotation(record.textures, nextRot),
              record.decorationStyle,
              record.scale,
              record.isCenteredIso,
            );

            const screenPos = this.getObjectScreenPosition(
              record.position,
              record.footprint,
              width,
              height,
            );
            record.object.setPosition(record.position, screenPos);
            return true;
          }
        }
      }
    }

    // Rotate placement preview
    this.currentRotation = ((this.currentRotation + delta + 4) % 4) as RotationStep;
    this.preview.setTexture(
      this.getTextureForRotation(this.currentTextures, this.currentRotation),
      this.currentDecorationStyle,
      this.currentPreviewScale,
      this.currentIsCenteredIso,
    );

    this.updatePreview(hoveredTile, width, height);
    return true;
  }

  private recordOccupiesTile(
    record: PlacedObjectRecord,
    tile: GridPosition,
  ): boolean {
    return (
      tile.column >= record.position.column &&
      tile.column < record.position.column + record.footprint.columns &&
      tile.row >= record.position.row &&
      tile.row < record.position.row + record.footprint.rows
    );
  }

  isFoundationToolSelected(): boolean {
    return this.currentPlacementLayer === 'foundation';
  }

  updatePreview(
    position: GridPosition | null,
    width: number,
    height: number,
  ): void {
    if (!this.hasSelectedObject || this.dragOrigin || !position) {
      this.preview.setVisible(false);
      return;
    }

    const footprint = this.getCurrentFootprint();
    const valid = this.canPlace(
      position,
      footprint,
      undefined,
      this.currentPlacementLayer,
    );

    if (!valid) {
      this.preview.setVisible(false);
      return;
    }

    const screenPosition = this.getObjectScreenPosition(
      position,
      footprint,
      width,
      height,
    );

    this.preview.setPosition(position, screenPosition);
    this.preview.setPlacementValid(true);
    this.preview.setVisible(true);
  }

  place(
    position: GridPosition,
    width: number,
    height: number,
  ): boolean {
    const layer = this.currentPlacementLayer;
    const footprint = this.getCurrentFootprint();

    if (
      !this.hasSelectedObject ||
      !this.canPlace(position, footprint, undefined, layer)
    ) {
      return false;
    }

    this.clearSelection();

    const screenPosition = this.getObjectScreenPosition(
      position,
      footprint,
      width,
      height,
    );

    const texture = this.getTextureForRotation(
      this.currentTextures,
      this.currentRotation,
    );

    const object = new PlaceableObject(
      position,
      screenPosition,
      texture,
      this.ticker,
      false,
      this.currentDecorationStyle,
      this.currentPreviewScale,
      this.currentIsCenteredIso,
    );

    const key = this.getObjectKey(position, layer);

    const record: PlacedObjectRecord = {
      object,
      textures: [...this.currentTextures],
      baseFootprint: this.cloneFootprint(this.currentBaseFootprint),
      scale: this.currentPreviewScale,
      isCenteredIso: this.currentIsCenteredIso,
      position: { ...position },
      rotation: this.currentRotation,
      footprint: this.cloneFootprint(footprint),
      decorationStyle: this.currentDecorationStyle,
      layer,
      key,
    };

    this.objects.set(key, record);
    this.occupyRecordTiles(record);

    if (layer === 'foundation') {
      this.foundationLayer.addChild(object.container);
    } else {
      this.placedObjectLayer.addChild(object.container);
    }

    this.selectObject(record);

    return true;
  }

  paintFoundationAt(
    position: GridPosition,
    width: number,
    height: number,
  ): boolean {
    if (!this.isFoundationToolSelected()) {
      return false;
    }

    return this.place(position, width, height);
  }

  paintFoundationLine(
    from: GridPosition,
    to: GridPosition,
    width: number,
    height: number,
  ): number {
    if (!this.isFoundationToolSelected()) {
      return 0;
    }

    const cells = this.getGridLine(from, to);
    let placedCount = 0;

    for (const cell of cells) {
      if (this.paintFoundationAt(cell, width, height)) {
        placedCount++;
      }
    }

    return placedCount;
  }

  eraseFoundationAt(position: GridPosition): boolean {
    if (!this.isFoundationToolSelected()) {
      return false;
    }

    const tileKey = this.getTileKey(position);
    const objectKey = this.foundationTiles.get(tileKey);

    if (!objectKey) {
      return false;
    }

    const record = this.objects.get(objectKey);

    if (!record || record.layer !== 'foundation') {
      return false;
    }

    if (this.selectedObject === record.object) {
      this.clearSelection();
    }

    this.releaseRecordTiles(record);
    this.objects.delete(objectKey);
    record.object.destroy();

    return true;
  }

  eraseFoundationLine(from: GridPosition, to: GridPosition): number {
    if (!this.isFoundationToolSelected()) {
      return 0;
    }

    const cells = this.getGridLine(from, to);
    let erasedCount = 0;

    for (const cell of cells) {
      if (this.eraseFoundationAt(cell)) {
        erasedCount++;
      }
    }

    return erasedCount;
  }

  private getGridLine(from: GridPosition, to: GridPosition): GridPosition[] {
    const cells: GridPosition[] = [];

    let x = from.column;
    let y = from.row;
    const targetX = to.column;
    const targetY = to.row;

    const dx = Math.abs(targetX - x);
    const dy = Math.abs(targetY - y);
    const sx = x < targetX ? 1 : -1;
    const sy = y < targetY ? 1 : -1;
    let error = dx - dy;

    while (true) {
      cells.push({ column: x, row: y });
      if (x === targetX && y === targetY) break;

      const doubleError = 2 * error;
      if (doubleError > -dy) {
        error -= dy;
        x += sx;
      }
      if (doubleError < dx) {
        error += dx;
        y += sy;
      }
    }

    return cells;
  }

  startDrag(position: GridPosition): boolean {
    const clickedKey = this.getTileKey(position);

    const objectKey =
      this.currentPlacementLayer === 'foundation'
        ? this.foundationTiles.get(clickedKey)
        : this.occupiedTiles.get(clickedKey);

    if (!objectKey) {
      this.clearSelection();
      return false;
    }

    const record = this.objects.get(objectKey);

    if (!record) {
      this.clearSelection();
      return false;
    }

    this.clearSelection();
    this.selectObject(record);

    this.dragOrigin = { ...record.position };
    this.dragOriginObjectKey = record.key;
    this.dragOriginScreenPosition = {
      x: record.object.container.position.x,
      y: record.object.container.position.y,
    };
    this.dragPointerOffset = {
      column: position.column - record.position.column,
      row: position.row - record.position.row,
    };

    this.preview.setVisible(false);
    return true;
  }

  updateDrag(
    position: GridPosition | null,
    width: number,
    height: number,
  ): boolean {
    if (
      !this.selectedObject ||
      !this.dragOrigin ||
      !this.dragOriginObjectKey
    ) {
      return false;
    }

    const target = this.getDragAnchor(position);
    if (!target) {
      this.selectedObject.setPlacementValid(false);
      return false;
    }

    const record = this.objects.get(this.dragOriginObjectKey);
    if (!record) {
      return false;
    }

    const valid = this.canPlace(
      target,
      record.footprint,
      record.key,
      record.layer,
    );

    const screenPosition = this.getObjectScreenPosition(
      target,
      record.footprint,
      width,
      height,
    );

    this.selectedObject.setPosition(target, screenPosition);
    this.selectedObject.setPlacementValid(valid);
    return valid;
  }

  endDrag(
    position: GridPosition | null,
    width: number,
    height: number,
  ): boolean {
    if (
      !this.selectedObject ||
      !this.dragOrigin ||
      !this.dragOriginObjectKey
    ) {
      return false;
    }

    const originKey = this.dragOriginObjectKey;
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

    const valid = this.canPlace(
      target,
      record.footprint,
      originKey,
      record.layer,
    );

    if (!valid) {
      this.cancelDrag();
      return false;
    }

    const targetKey = this.getObjectKey(target, record.layer);

    if (targetKey !== originKey) {
      this.releaseRecordTiles(record);
      this.objects.delete(originKey);

      record.position = { ...target };
      record.key = targetKey;

      this.objects.set(targetKey, record);
      this.occupyRecordTiles(record);
    }

    const screenPosition = this.getObjectScreenPosition(
      target,
      record.footprint,
      width,
      height,
    );

    this.selectedObject.setPosition(target, screenPosition);
    this.selectedObject.setPlacementValid(true);
    this.selectedObjectKey = targetKey;

    this.resetDragState();
    return true;
  }

  cancelDrag(): void {
    if (
      !this.dragOrigin ||
      !this.selectedObject ||
      !this.dragOriginObjectKey
    ) {
      this.resetDragState();
      return;
    }

    const origin = this.dragOrigin;
    const record = this.objects.get(this.dragOriginObjectKey);

    if (record && record.object === this.selectedObject) {
      if (this.dragOriginScreenPosition) {
        record.object.setPosition(origin, this.dragOriginScreenPosition);
      }
      record.object.setPlacementValid(true);
    }

    this.resetDragState();
  }

  deleteSelected(): boolean {
    if (!this.selectedObject || !this.selectedObjectKey) {
      return false;
    }

    const key = this.selectedObjectKey;
    const record = this.objects.get(key);

    if (!record || record.object !== this.selectedObject) {
      return false;
    }

    this.clearSelection();
    this.releaseRecordTiles(record);
    this.objects.delete(key);
    record.object.destroy();
    this.resetDragState();

    return true;
  }

  getObjectCount(): number {
    return this.objects.size;
  }

  getFoundationCount(): number {
    return this.foundationTiles.size;
  }

  canResizeGrid(columns: number, rows: number): boolean {
    if (!this.coordinates.isValidGridSize(columns, rows) || this.dragOrigin) {
      return false;
    }

    for (const record of this.objects.values()) {
      const rightEdge = record.position.column + record.footprint.columns;
      const bottomEdge = record.position.row + record.footprint.rows;

      if (
        record.position.column < 0 ||
        record.position.row < 0 ||
        rightEdge > columns ||
        bottomEdge > rows
      ) {
        return false;
      }
    }

    return true;
  }

  refreshObjectPositions(width: number, height: number): void {
    for (const record of this.objects.values()) {
      const screenPosition = this.getObjectScreenPosition(
        record.position,
        record.footprint,
        width,
        height,
      );

      record.object.setPosition(record.position, screenPosition);
    }
  }

  isPositionOccupied(position: GridPosition): boolean {
    return this.occupiedTiles.has(this.getTileKey(position));
  }

  isFoundationPainted(position: GridPosition): boolean {
    return this.foundationTiles.has(this.getTileKey(position));
  }

  canPlace(
    position: GridPosition,
    footprint: FootprintSize,
    ignoredObjectKey?: string,
    layer: PlacementLayer = 'object',
  ): boolean {
    if (
      !Number.isInteger(position.column) ||
      !Number.isInteger(position.row) ||
      !Number.isInteger(footprint.columns) ||
      !Number.isInteger(footprint.rows) ||
      footprint.columns <= 0 ||
      footprint.rows <= 0
    ) {
      return false;
    }

    for (let column = 0; column < footprint.columns; column++) {
      for (let row = 0; row < footprint.rows; row++) {
        const cell: GridPosition = {
          column: position.column + column,
          row: position.row + row,
        };

        if (!this.coordinates.isInsideGrid(cell.column, cell.row)) {
          return false;
        }

        const tileKey = this.getTileKey(cell);

        if (layer === 'foundation') {
          const occupiedByFoundation = this.foundationTiles.get(tileKey);
          if (
            occupiedByFoundation &&
            occupiedByFoundation !== ignoredObjectKey
          ) {
            return false;
          }
        } else {
          const occupiedByObject = this.occupiedTiles.get(tileKey);
          if (occupiedByObject && occupiedByObject !== ignoredObjectKey) {
            return false;
          }
        }
      }
    }

    return true;
  }

  private occupyRecordTiles(record: PlacedObjectRecord): void {
    const targetMap =
      record.layer === 'foundation'
        ? this.foundationTiles
        : this.occupiedTiles;

    for (let column = 0; column < record.footprint.columns; column++) {
      for (let row = 0; row < record.footprint.rows; row++) {
        const cell: GridPosition = {
          column: record.position.column + column,
          row: record.position.row + row,
        };
        targetMap.set(this.getTileKey(cell), record.key);
      }
    }
  }

  private releaseRecordTiles(record: PlacedObjectRecord): void {
    const targetMap =
      record.layer === 'foundation'
        ? this.foundationTiles
        : this.occupiedTiles;

    for (let column = 0; column < record.footprint.columns; column++) {
      for (let row = 0; row < record.footprint.rows; row++) {
        const cell: GridPosition = {
          column: record.position.column + column,
          row: record.position.row + row,
        };
        const tileKey = this.getTileKey(cell);
        if (targetMap.get(tileKey) === record.key) {
          targetMap.delete(tileKey);
        }
      }
    }
  }

  private getObjectScreenPosition(
    position: GridPosition,
    footprint: FootprintSize,
    width: number,
    height: number,
  ): ScreenPosition {
    const centerColumn = position.column + (footprint.columns - 1) / 2;
    const centerRow = position.row + (footprint.rows - 1) / 2;

    return this.coordinates.gridToScreen(
      centerColumn,
      centerRow,
      width,
      height,
    );
  }

  private getDragAnchor(
    pointerPosition: GridPosition | null,
  ): GridPosition | null {
    if (!pointerPosition || !this.dragPointerOffset) {
      return null;
    }

    return {
      column: pointerPosition.column - this.dragPointerOffset.column,
      row: pointerPosition.row - this.dragPointerOffset.row,
    };
  }

  private getObjectKey(position: GridPosition, layer: PlacementLayer): string {
    return `${layer}:${this.getTileKey(position)}`;
  }

  private cloneFootprint(footprint: FootprintSize): FootprintSize {
    return {
      columns: footprint.columns,
      rows: footprint.rows,
    };
  }

  private selectObject(record: PlacedObjectRecord): void {
    this.selectedObject = record.object;
    this.selectedObjectKey = record.key;
    record.object.setSelected(true);
  }

  private clearSelection(): void {
    this.selectedObject?.setSelected(false);
    this.selectedObject?.setPlacementValid(true);
    this.selectedObject = null;
    this.selectedObjectKey = null;
  }

  private resetDragState(): void {
    this.dragOrigin = null;
    this.dragOriginScreenPosition = null;
    this.dragOriginObjectKey = null;
    this.dragPointerOffset = null;
  }

  private getTileKey(position: GridPosition): string {
    return `${position.column},${position.row}`;
  }
}