
import {
  Container,
  type Texture,
  type Ticker,
} from 'pixi.js';

import {
  IsometricCoordinates,
  ISOMETRIC_GRID_CONFIG,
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
  position: GridPosition;
  readonly decorationStyle: DecorationStyle;
  readonly footprint: FootprintSize;
  readonly layer: PlacementLayer;
  key: string;
}

// ==========================================
// PLACEMENT SYSTEM
// ==========================================

export class PlacementSystem {

  // ========================================
  // RENDER LAYERS
  // ========================================

  private readonly objectLayer = new Container();
  private readonly foundationLayer = new Container();
  private readonly placedObjectLayer = new Container();
  private readonly previewLayer = new Container();

  // ========================================
  // DEPENDENCIES
  // ========================================

  private readonly coordinates: IsometricCoordinates;
  private readonly ticker: Ticker;
  private readonly preview: PlaceableObject;

  // ========================================
  // OBJECT REGISTRY
  // ========================================

  private readonly objects =
    new Map<string, PlacedObjectRecord>();

  private readonly occupiedTiles =
    new Map<string, string>();

  private readonly foundationTiles =
    new Map<string, string>();

  // ========================================
  // CURRENT SELECTION
  // ========================================

  private currentPreviewTexture: Texture;

  private hasSelectedObject = false;

  private currentDecorationStyle: DecorationStyle =
    'tree-lights';

  private currentPlacementLayer: PlacementLayer =
    'object';

  private currentPreviewScale = 1;

  private currentFootprint: FootprintSize = {
    columns: 1,
    rows: 1,
  };

  // ========================================
  // SELECTED OBJECT
  // ========================================

  private selectedObject: PlaceableObject | null = null;
  private selectedObjectKey: string | null = null;

  // ========================================
  // DRAG STATE
  // ========================================

  private dragOrigin: GridPosition | null = null;
  private dragOriginScreenPosition: ScreenPosition | null = null;
  private dragOriginObjectKey: string | null = null;
  private dragPointerOffset: GridPosition | null = null;

  // ========================================
  // CONSTRUCTOR
  // ========================================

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
      this.currentPreviewTexture,
      this.ticker,
      true,
      this.currentDecorationStyle,
      this.currentPreviewScale,
    );

    this.preview.setVisible(false);

    this.previewLayer.addChild(
      this.preview.container,
    );

    console.log('[PLACEMENT] System initialized.');
  }

  // ==========================================
  // SELECT OBJECT
  // ==========================================

  setSelectedObject(
    texture: Texture,
    decorationStyle: DecorationStyle = 'none',
    scale = 1,
    footprint: ObjectFootprint = {
      columns: 1,
      rows: 1,
    },
    placementLayer: PlacementLayer = 'object',
  ): void {
    this.currentPreviewTexture = texture;
    this.hasSelectedObject = true;
    this.currentDecorationStyle = decorationStyle;
    this.currentPreviewScale = scale;
    this.currentPlacementLayer = placementLayer;

    this.currentFootprint = this.cloneFootprint(
      footprint,
    );

    this.preview.setTexture(
      texture,
      decorationStyle,
      scale,
    );

    this.preview.setVisible(false);

    console.log(
      '[PLACEMENT] Selected:',
      decorationStyle,
      '| Layer:',
      placementLayer,
    );
  }

  // ==========================================
  // FOUNDATION TOOL CHECK
  // ==========================================

  isFoundationToolSelected(): boolean {
    return this.currentPlacementLayer === 'foundation';
  }

  // ==========================================
  // LEGACY TREE SUPPORT
  // ==========================================

  setSelectedTexture(texture: Texture): void {
    this.setSelectedObject(
      texture,
      'tree-lights',
      1,
      {
        columns: 1,
        rows: 1,
      },
      'object',
    );
  }

  // ==========================================
  // PREVIEW
  // ==========================================

  updatePreview(
    position: GridPosition | null,
    width: number,
    height: number,
  ): void {
    if (
      !this.hasSelectedObject ||
      this.dragOrigin ||
      !position
    ) {
      this.preview.setVisible(false);
      return;
    }

    const valid = this.canPlace(
      position,
      this.currentFootprint,
      undefined,
      this.currentPlacementLayer,
    );

    if (!valid) {
      this.preview.setVisible(false);
      return;
    }

    const screenPosition = this.getObjectScreenPosition(
      position,
      this.currentFootprint,
      width,
      height,
      this.currentPlacementLayer,
    );

    this.preview.setPosition(
      position,
      screenPosition,
    );

    this.preview.setPlacementValid(true);
    this.preview.setVisible(true);
  }

  // ==========================================
  // PLACE OBJECT
  // ==========================================

  place(
    position: GridPosition,
    width: number,
    height: number,
  ): boolean {
    const layer = this.currentPlacementLayer;

    if (
      !this.hasSelectedObject ||
      !this.canPlace(
        position,
        this.currentFootprint,
        undefined,
        layer,
      )
    ) {
      console.log(
        '[PLACEMENT] Invalid position:',
        position,
        '| Layer:',
        layer,
      );

      return false;
    }

    this.clearSelection();

    const screenPosition = this.getObjectScreenPosition(
      position,
      this.currentFootprint,
      width,
      height,
      layer,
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

    const key = this.getObjectKey(
      position,
      layer,
    );

    const record: PlacedObjectRecord = {
      object,
      position: { ...position },
      decorationStyle: this.currentDecorationStyle,
      footprint: this.cloneFootprint(
        this.currentFootprint,
      ),
      layer,
      key,
    };

    this.objects.set(key, record);
    this.occupyRecordTiles(record);

    if (layer === 'foundation') {
      this.foundationLayer.addChild(
        object.container,
      );
    } else {
      this.placedObjectLayer.addChild(
        object.container,
      );
    }

    this.selectObject(record);

    console.log(
      '[PLACEMENT] Object placed:',
      key,
      position,
    );

    console.log(
      '[PLACEMENT] Total objects:',
      this.objects.size,
    );

    return true;
  }

  // ==========================================
  // PAINT FOUNDATION
  // ==========================================

  paintFoundationAt(
    position: GridPosition,
    width: number,
    height: number,
  ): boolean {
    if (!this.isFoundationToolSelected()) {
      return false;
    }

    return this.place(
      position,
      width,
      height,
    );
  }

  // ==========================================
  // PAINT FOUNDATION LINE
  // ==========================================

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
      if (
        this.paintFoundationAt(
          cell,
          width,
          height,
        )
      ) {
        placedCount++;
      }
    }

    return placedCount;
  }

  // ==========================================
  // ERASE FOUNDATION
  // ==========================================

  eraseFoundationAt(
    position: GridPosition,
  ): boolean {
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

  // ==========================================
  // ERASE FOUNDATION LINE
  // ==========================================

  eraseFoundationLine(
    from: GridPosition,
    to: GridPosition,
  ): number {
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

  // ==========================================
  // GRID LINE INTERPOLATION
  // ==========================================

  private getGridLine(
    from: GridPosition,
    to: GridPosition,
  ): GridPosition[] {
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
      cells.push({
        column: x,
        row: y,
      });

      if (
        x === targetX &&
        y === targetY
      ) {
        break;
      }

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

  // ==========================================
  // START DRAG
  // ==========================================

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

    this.dragOrigin = {
      ...record.position,
    };

    this.dragOriginObjectKey = record.key;

    this.dragOriginScreenPosition = {
      x: record.object.container.position.x,
      y: record.object.container.position.y,
    };

    this.dragPointerOffset = {
      column:
        position.column -
        record.position.column,

      row:
        position.row -
        record.position.row,
    };

    this.preview.setVisible(false);

    return true;
  }

  // ==========================================
  // UPDATE DRAG
  // ==========================================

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

    const record = this.objects.get(
      this.dragOriginObjectKey,
    );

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
      record.layer,
    );

    this.selectedObject.setPosition(
      target,
      screenPosition,
    );

    this.selectedObject.setPlacementValid(valid);

    return valid;
  }

  // ==========================================
  // END DRAG
  // ==========================================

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

    if (
      !record ||
      record.object !== this.selectedObject
    ) {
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

    const targetKey = this.getObjectKey(
      target,
      record.layer,
    );

    if (targetKey !== originKey) {
      this.releaseRecordTiles(record);
      this.objects.delete(originKey);

      record.position = {
        ...target,
      };

      record.key = targetKey;

      this.objects.set(targetKey, record);
      this.occupyRecordTiles(record);
    }

    const screenPosition = this.getObjectScreenPosition(
      target,
      record.footprint,
      width,
      height,
      record.layer,
    );

    this.selectedObject.setPosition(
      target,
      screenPosition,
    );

    this.selectedObject.setPlacementValid(true);
    this.selectedObjectKey = targetKey;

    console.log(
      '[PLACEMENT] Object moved:',
      targetKey,
    );

    this.resetDragState();

    return true;
  }

  // ==========================================
  // CANCEL DRAG
  // ==========================================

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

    const record = this.objects.get(
      this.dragOriginObjectKey,
    );

    if (
      record &&
      record.object === this.selectedObject
    ) {
      if (this.dragOriginScreenPosition) {
        record.object.setPosition(
          origin,
          this.dragOriginScreenPosition,
        );
      }

      record.object.setPlacementValid(true);
    }

    this.resetDragState();
  }

  // ==========================================
  // DELETE SELECTED
  // ==========================================

  deleteSelected(): boolean {
    if (
      !this.selectedObject ||
      !this.selectedObjectKey
    ) {
      return false;
    }

    const key = this.selectedObjectKey;
    const record = this.objects.get(key);

    if (
      !record ||
      record.object !== this.selectedObject
    ) {
      return false;
    }

    this.clearSelection();
    this.releaseRecordTiles(record);
    this.objects.delete(key);

    record.object.destroy();

    this.resetDragState();

    console.log(
      '[PLACEMENT] Object deleted:',
      key,
    );

    return true;
  }

  // ==========================================
  // OBJECT COUNTS
  // ==========================================

  getObjectCount(): number {
    return this.objects.size;
  }

  getFoundationCount(): number {
    return this.foundationTiles.size;
  }

  // ==========================================
  // GRID RESIZE VALIDATION
  // ==========================================

  canResizeGrid(
    columns: number,
    rows: number,
  ): boolean {
    if (
      !this.coordinates.isValidGridSize(columns, rows) ||
      this.dragOrigin
    ) {
      return false;
    }

    for (const record of this.objects.values()) {
      const rightEdge =
        record.position.column +
        record.footprint.columns;

      const bottomEdge =
        record.position.row +
        record.footprint.rows;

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

  // ==========================================
  // REFRESH OBJECT POSITIONS
  // ==========================================

  refreshObjectPositions(
    width: number,
    height: number,
  ): void {
    for (const record of this.objects.values()) {
      const screenPosition = this.getObjectScreenPosition(
        record.position,
        record.footprint,
        width,
        height,
        record.layer,
      );

      record.object.setPosition(
        record.position,
        screenPosition,
      );
    }
  }

  // ==========================================
  // OCCUPANCY CHECKS
  // ==========================================

  isPositionOccupied(
    position: GridPosition,
  ): boolean {
    return this.occupiedTiles.has(
      this.getTileKey(position),
    );
  }

  isFoundationPainted(
    position: GridPosition,
  ): boolean {
    return this.foundationTiles.has(
      this.getTileKey(position),
    );
  }

  // ==========================================
  // CAN PLACE
  // ==========================================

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

    for (
      let column = 0;
      column < footprint.columns;
      column++
    ) {
      for (
        let row = 0;
        row < footprint.rows;
        row++
      ) {
        const cell: GridPosition = {
          column: position.column + column,
          row: position.row + row,
        };

        if (
          !this.coordinates.isInsideGrid(
            cell.column,
            cell.row,
          )
        ) {
          return false;
        }

        const tileKey = this.getTileKey(cell);

        if (layer === 'foundation') {
          const occupiedByFoundation =
            this.foundationTiles.get(tileKey);

          if (
            occupiedByFoundation &&
            occupiedByFoundation !== ignoredObjectKey
          ) {
            return false;
          }
        } else {
          const occupiedByObject =
            this.occupiedTiles.get(tileKey);

          if (
            occupiedByObject &&
            occupiedByObject !== ignoredObjectKey
          ) {
            return false;
          }
        }
      }
    }

    return true;
  }

  // ==========================================
  // OCCUPY TILES
  // ==========================================

  private occupyRecordTiles(
    record: PlacedObjectRecord,
  ): void {
    const targetMap =
      record.layer === 'foundation'
        ? this.foundationTiles
        : this.occupiedTiles;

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

        targetMap.set(
          this.getTileKey(cell),
          record.key,
        );
      }
    }
  }

  // ==========================================
  // RELEASE TILES
  // ==========================================

  private releaseRecordTiles(
    record: PlacedObjectRecord,
  ): void {
    const targetMap =
      record.layer === 'foundation'
        ? this.foundationTiles
        : this.occupiedTiles;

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

        const tileKey = this.getTileKey(cell);

        if (targetMap.get(tileKey) === record.key) {
          targetMap.delete(tileKey);
        }
      }
    }
  }

  // ==========================================
  // OBJECT SCREEN POSITION
  // ==========================================

  private getObjectScreenPosition(
    position: GridPosition,
    footprint: FootprintSize,
    width: number,
    height: number,
    layer: PlacementLayer,
  ): ScreenPosition {
    const centerColumn =
      position.column +
      (footprint.columns - 1) / 2;

    const centerRow =
      position.row +
      (footprint.rows - 1) / 2;

    const screenPosition = this.coordinates.gridToScreen(
      centerColumn,
      centerRow,
      width,
      height,
    );

    if (layer === 'foundation') {
      screenPosition.y +=
        ISOMETRIC_GRID_CONFIG.tileHeight * 0.42;
    }

    return screenPosition;
  }

  // ==========================================
  // DRAG ANCHOR
  // ==========================================

  private getDragAnchor(
    pointerPosition: GridPosition | null,
  ): GridPosition | null {
    if (
      !pointerPosition ||
      !this.dragPointerOffset
    ) {
      return null;
    }

    return {
      column:
        pointerPosition.column -
        this.dragPointerOffset.column,

      row:
        pointerPosition.row -
        this.dragPointerOffset.row,
    };
  }

  // ==========================================
  // OBJECT KEY
  // ==========================================

  private getObjectKey(
    position: GridPosition,
    layer: PlacementLayer,
  ): string {
    return `${layer}:${this.getTileKey(position)}`;
  }

  // ==========================================
  // CLONE FOOTPRINT
  // ==========================================

  private cloneFootprint(
    footprint: FootprintSize,
  ): FootprintSize {
    return {
      columns: footprint.columns,
      rows: footprint.rows,
    };
  }

  // ==========================================
  // SELECT OBJECT
  // ==========================================

  private selectObject(
    record: PlacedObjectRecord,
  ): void {
    this.selectedObject = record.object;
    this.selectedObjectKey = record.key;

    record.object.setSelected(true);
  }

  // ==========================================
  // CLEAR SELECTION
  // ==========================================

  private clearSelection(): void {
    this.selectedObject?.setSelected(false);
    this.selectedObject?.setPlacementValid(true);

    this.selectedObject = null;
    this.selectedObjectKey = null;
  }

  // ==========================================
  // RESET DRAG STATE
  // ==========================================

  private resetDragState(): void {
    this.dragOrigin = null;
    this.dragOriginScreenPosition = null;
    this.dragOriginObjectKey = null;
    this.dragPointerOffset = null;
  }

  // ==========================================
  // TILE KEY
  // ==========================================

  private getTileKey(
    position: GridPosition,
  ): string {
    return `${position.column},${position.row}`;
  }
}
