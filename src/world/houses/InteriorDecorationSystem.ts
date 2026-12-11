import { Container, Graphics, type Ticker } from 'pixi.js';
import type {
  GridPosition,
  IsometricCoordinates,
} from '../isometric/IsometricCoordinates';
import {
  FLOOR_FINISH_OPTIONS,
  INTERIOR_CATALOG,
  WALL_FINISH_OPTIONS,
  type FloorFinishOption,
  type InteriorCategory,
  type InteriorItemDefinition,
  type RoomLightingMode,
  type WallFinishOption,
} from '../../data/objects/InteriorCatalog';

export interface PlacedInteriorItem {
  uid: string;
  item: InteriorItemDefinition;
  column: number;
  row: number;
  rotation: 0 | 1 | 2 | 3;
  activeState: boolean;
}

interface FloatingEffect {
  graphic: Graphics;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
}

function shadeColor(color: number, factor: number): number {
  const r = Math.min(255, Math.max(0, Math.round(((color >> 16) & 0xff) * factor)));
  const g = Math.min(255, Math.max(0, Math.round(((color >> 8) & 0xff) * factor)));
  const b = Math.min(255, Math.max(0, Math.round((color & 0xff) * factor)));
  return (r << 16) | (g << 8) | b;
}

export class InteriorDecorationSystem {
  readonly container = new Container();

  private readonly itemsLayer = new Container();
  private readonly previewLayer = new Container();
  private readonly lightingLayer = new Graphics();
  private readonly effectsLayer = new Container();
  private readonly coordinates: IsometricCoordinates;
  private readonly ticker: Ticker;

  private wallFinish: WallFinishOption = WALL_FINISH_OPTIONS[0]!;
  private floorFinish: FloorFinishOption = FLOOR_FINISH_OPTIONS[0]!;
  private lightingMode: RoomLightingMode = 'daylight';

  private placedItems: PlacedInteriorItem[] = [];
  private effects: FloatingEffect[] = [];
  private uidCounter = 0;
  private elapsed = 0;
  private width = 0;
  private height = 0;
  private destroyed = false;

  private previewItem: InteriorItemDefinition | null = null;
  private previewPosition: GridPosition | null = null;
  private previewRotation: 0 | 1 | 2 | 3 = 0;

  private selectedUid: string | null = null;
  private draggingEntry: PlacedInteriorItem | null = null;
  private dragPosition: GridPosition | null = null;
  private dragOrigin: { column: number; row: number; rotation: 0 | 1 | 2 | 3 } | null =
    null;

  private readonly onItemInteract?: (entry: PlacedInteriorItem) => void;
  private readonly onSelectionChange?: (entry: PlacedInteriorItem | null) => void;

  private readonly tick = (t: Ticker): void => {
    if (this.destroyed) return;
    this.elapsed += t.deltaTime * 0.04;
    this.updateEffects(t.deltaTime);
  };

  constructor(
    coordinates: IsometricCoordinates,
    ticker: Ticker,
    onItemInteract?: (entry: PlacedInteriorItem) => void,
    onSelectionChange?: (entry: PlacedInteriorItem | null) => void,
  ) {
    this.coordinates = coordinates;
    this.ticker = ticker;
    this.onItemInteract = onItemInteract;
    this.onSelectionChange = onSelectionChange;

    this.container.label = 'interior-decoration-system';
    this.itemsLayer.sortableChildren = true;
    this.previewLayer.eventMode = 'none';
    this.lightingLayer.eventMode = 'none';
    this.effectsLayer.eventMode = 'none';

    this.container.addChild(
      this.itemsLayer,
      this.previewLayer,
      this.lightingLayer,
      this.effectsLayer,
    );

    this.ticker.add(this.tick);
  }

  getWallFinish(): WallFinishOption {
    return this.wallFinish;
  }

  getFloorFinish(): FloorFinishOption {
    return this.floorFinish;
  }

  getLightingMode(): RoomLightingMode {
    return this.lightingMode;
  }

  getPlacedItems(): readonly PlacedInteriorItem[] {
    return this.placedItems;
  }

  getPreviewRotation(): 0 | 1 | 2 | 3 {
    return this.previewRotation;
  }

  getSelectedItem(): PlacedInteriorItem | null {
    if (!this.selectedUid) return null;
    return this.placedItems.find((p) => p.uid === this.selectedUid) ?? null;
  }

  selectItem(uid: string | null, width = this.width, height = this.height): void {
    this.selectedUid = uid;
    this.redrawItems(width, height);
    this.onSelectionChange?.(this.getSelectedItem());
  }

  isDragging(): boolean {
    return this.draggingEntry !== null;
  }

  startDragAt(
    position: GridPosition,
    width: number,
    height: number,
  ): PlacedInteriorItem | null {
    const target = [...this.placedItems]
      .reverse()
      .find((p) => p.column === position.column && p.row === position.row);

    if (!target) {
      return null;
    }

    this.width = width;
    this.height = height;
    this.selectedUid = target.uid;
    this.draggingEntry = target;
    this.dragOrigin = {
      column: target.column,
      row: target.row,
      rotation: target.rotation,
    };
    this.dragPosition = { ...position };

    this.redrawItems(width, height);
    this.redrawPreview(width, height);
    this.onSelectionChange?.(target);
    return target;
  }

  updateDrag(
    position: GridPosition | null,
    width: number,
    height: number,
  ): void {
    if (!this.draggingEntry) return;
    this.width = width;
    this.height = height;
    this.dragPosition = position ? { ...position } : null;
    this.redrawPreview(width, height);
  }

  endDrag(
    position: GridPosition | null,
    width: number,
    height: number,
  ): boolean {
    const entry = this.draggingEntry;
    const origin = this.dragOrigin;
    if (!entry || !origin) return false;

    this.width = width;
    this.height = height;

    const moved =
      position !== null &&
      this.coordinates.isInsideGrid(position.column, position.row);

    if (moved && position) {
      entry.column = position.column;
      entry.row = position.row;
    } else {
      entry.column = origin.column;
      entry.row = origin.row;
      entry.rotation = origin.rotation;
    }

    this.draggingEntry = null;
    this.dragOrigin = null;
    this.dragPosition = null;

    this.redrawItems(width, height);
    this.redrawPreview(width, height);

    const changed =
      moved &&
      (entry.column !== origin.column ||
        entry.row !== origin.row ||
        entry.rotation !== origin.rotation);

    if (changed) {
      this.spawnBurst(
        entry.column,
        entry.row,
        entry.item.glowColor ?? entry.item.accentColor,
        5,
      );
    }

    return changed;
  }

  cancelDrag(width = this.width, height = this.height): void {
    const entry = this.draggingEntry;
    const origin = this.dragOrigin;
    if (!entry || !origin) return;

    entry.column = origin.column;
    entry.row = origin.row;
    entry.rotation = origin.rotation;

    this.draggingEntry = null;
    this.dragOrigin = null;
    this.dragPosition = null;

    this.redrawItems(width, height);
    this.redrawPreview(width, height);
  }

  deleteSelected(width = this.width, height = this.height): boolean {
    if (!this.selectedUid) return false;
    return this.removeItem(this.selectedUid, width, height);
  }

  rotateSelectedOrPreview(
    delta: 1 | -1,
    position: GridPosition | null,
    width: number,
    height: number,
  ): void {
    this.width = width;
    this.height = height;

    const selected = this.getSelectedItem();
    if (selected) {
      selected.rotation = (((selected.rotation + delta) % 4 + 4) % 4) as 0 | 1 | 2 | 3;
      this.redrawItems(width, height);
      this.redrawPreview(width, height);
      return;
    }

    this.previewRotation = (((this.previewRotation + delta) % 4 + 4) % 4) as 0 | 1 | 2 | 3;
    if (position) {
      this.previewPosition = { ...position };
    }
    this.redrawPreview(width, height);
  }

  rotatePreview(
    delta: 1 | -1,
    position: GridPosition | null,
    width: number,
    height: number,
  ): void {
    this.rotateSelectedOrPreview(delta, position, width, height);
  }

  setWallFinish(wallId: string, width: number, height: number): void {
    const found = WALL_FINISH_OPTIONS.find((w) => w.id === wallId);
    if (!found) return;
    this.wallFinish = found;
    this.width = width;
    this.height = height;
    this.redrawAll(width, height);
  }

  setFloorFinish(floorId: string, width: number, height: number): void {
    const found = FLOOR_FINISH_OPTIONS.find((f) => f.id === floorId);
    if (!found) return;
    this.floorFinish = found;
    this.width = width;
    this.height = height;
    this.redrawAll(width, height);
  }

  setLightingMode(mode: RoomLightingMode, width: number, height: number): void {
    this.lightingMode = mode;
    this.width = width;
    this.height = height;
    this.redrawLighting(width, height);
  }

  updatePreview(
    item: InteriorItemDefinition | null,
    position: GridPosition | null,
    width: number,
    height: number,
  ): void {
    if (item && this.previewItem?.id !== item.id) {
      this.previewRotation = 0;
    }
    this.previewItem = item;
    this.previewPosition = position ? { ...position } : null;
    this.width = width;
    this.height = height;
    this.redrawPreview(width, height);
  }

  placeItem(
    itemId: string,
    column: number,
    row: number,
    rotation: 0 | 1 | 2 | 3 | undefined,
    width: number,
    height: number,
  ): PlacedInteriorItem | null {
    const def = INTERIOR_CATALOG.find((i) => i.id === itemId);
    if (!def) return null;

    this.width = width;
    this.height = height;
    this.uidCounter++;
    const entry: PlacedInteriorItem = {
      uid: `decor-${this.uidCounter}`,
      item: def,
      column,
      row,
      rotation: rotation ?? this.previewRotation,
      activeState: true,
    };

    this.placedItems.push(entry);
    this.selectedUid = entry.uid;
    this.redrawAll(width, height);
    this.spawnBurst(column, row, def.glowColor ?? def.accentColor, 6);
    this.onSelectionChange?.(entry);
    return entry;
  }

  removeItem(uid: string, width: number, height: number): boolean {
    const index = this.placedItems.findIndex((p) => p.uid === uid);
    if (index === -1) return false;
    this.placedItems.splice(index, 1);
    if (this.selectedUid === uid) {
      this.selectedUid = null;
      this.onSelectionChange?.(null);
    }
    this.redrawAll(width, height);
    return true;
  }

  clearItems(width: number, height: number): void {
    this.placedItems = [];
    this.selectedUid = null;
    this.draggingEntry = null;
    this.dragOrigin = null;
    this.dragPosition = null;
    this.redrawAll(width, height);
    this.onSelectionChange?.(null);
  }

  toggleItemState(uid: string, width: number, height: number): PlacedInteriorItem | null {
    const target = this.placedItems.find((p) => p.uid === uid);
    if (!target) return null;
    target.activeState = !target.activeState;
    this.redrawItems(width, height);
    this.spawnBurst(
      target.column,
      target.row,
      target.item.glowColor ?? target.item.accentColor,
      target.activeState ? 8 : 4,
    );
    this.onItemInteract?.(target);
    return target;
  }

  getItemsByCategory(category: InteriorCategory): readonly InteriorItemDefinition[] {
    if (category === 'all') return INTERIOR_CATALOG;
    return INTERIOR_CATALOG.filter((i) => i.category === category);
  }

  resize(width: number, height: number): void {
    this.width = width;
    this.height = height;
    this.redrawAll(width, height);
  }

  destroy(): void {
    this.destroyed = true;
    this.ticker.remove(this.tick);
    this.effects.length = 0;
    this.placedItems = [];
    this.selectedUid = null;
    this.draggingEntry = null;
    this.container.destroy({ children: true });
  }

  private redrawAll(width: number, height: number): void {
    this.redrawItems(width, height);
    this.redrawPreview(width, height);
    this.redrawLighting(width, height);
  }

  private redrawPreview(width: number, height: number): void {
    for (const child of this.previewLayer.removeChildren()) {
      child.destroy({ children: true });
    }

    if (width <= 0 || height <= 0) return;

    // Sürüklenen yerleştirilmiş eşyanın canlı önizlemesi
    if (this.draggingEntry && this.dragPosition) {
      if (!this.coordinates.isInsideGrid(this.dragPosition.column, this.dragPosition.row)) {
        return;
      }

      const screenPos = this.coordinates.gridToScreen(
        this.dragPosition.column,
        this.dragPosition.row,
        width,
        height,
      );

      const g = new Graphics();
      this.drawDetailedItem(g, {
        ...this.draggingEntry,
        column: this.dragPosition.column,
        row: this.dragPosition.row,
      });
      g.position.set(screenPos.x, screenPos.y);
      g.alpha = 0.78;
      this.previewLayer.addChild(g);
      return;
    }

    if (
      !this.previewItem ||
      !this.previewPosition ||
      !this.coordinates.isInsideGrid(this.previewPosition.column, this.previewPosition.row)
    ) {
      return;
    }

    const screenPos = this.coordinates.gridToScreen(
      this.previewPosition.column,
      this.previewPosition.row,
      width,
      height,
    );

    const g = new Graphics();
    this.drawDetailedItem(g, {
      uid: 'preview',
      item: this.previewItem,
      column: this.previewPosition.column,
      row: this.previewPosition.row,
      rotation: this.previewRotation,
      activeState: true,
    });
    g.position.set(screenPos.x, screenPos.y);
    g.alpha = 0.65;
    this.previewLayer.addChild(g);
  }

  private redrawItems(width: number, height: number): void {
    for (const child of this.itemsLayer.removeChildren()) {
      child.destroy({ children: true });
    }

    if (width <= 0 || height <= 0) return;

    for (const entry of this.placedItems) {
      const isDraggingThis = this.draggingEntry?.uid === entry.uid;
      const isSelectedThis = this.selectedUid === entry.uid;

      const screenPos = this.coordinates.gridToScreen(
        entry.column,
        entry.row,
        width,
        height,
      );

      const node = new Container();
      node.position.set(screenPos.x, screenPos.y);
      node.zIndex = Math.round(screenPos.y * 10) + entry.column + entry.row;

      const g = new Graphics();
      if (isSelectedThis) {
        this.drawFlatPlane3D(
          g,
          -24,
          -24,
          24,
          24,
          0.3,
          0xffd166,
          0.25,
          entry.rotation,
          0xffd166,
        );
      }

      this.drawDetailedItem(g, entry);
      if (isDraggingThis) {
        g.alpha = 0.3;
      }

      node.addChild(g);

      if (entry.item.interactiveAction) {
        node.eventMode = 'static';
        node.cursor = 'pointer';
        node.on('pointertap', (e) => {
          if (this.draggingEntry) return;
          e.stopPropagation();
          this.selectItem(entry.uid, width, height);
          this.toggleItemState(entry.uid, width, height);
        });
      }

      this.itemsLayer.addChild(node);
    }
  }

  // =========================================================================
  // 3D -> 2D İZOMETRİK PROJEKSİYON MOTORU + 90° ADIMLI DÖNDÜRME
  // =========================================================================

  private rotXY(x: number, y: number, rotation: 0 | 1 | 2 | 3): [number, number] {
    switch (rotation) {
      case 1:
        return [-y, x];
      case 2:
        return [-x, -y];
      case 3:
        return [y, -x];
      default:
        return [x, y];
    }
  }

  private iso(
    x: number,
    y: number,
    z: number,
    rotation: 0 | 1 | 2 | 3 = 0,
  ): [number, number] {
    const [rx, ry] = this.rotXY(x, y, rotation);
    return [(rx - ry) * 0.92, (rx + ry) * 0.46 - z];
  }

  private drawBox3D(
    g: Graphics,
    x0: number,
    y0: number,
    z0: number,
    x1: number,
    y1: number,
    z1: number,
    color: number,
    rotation: 0 | 1 | 2 | 3 = 0,
    strokeColor = 0x1b120d,
    strokeWidth = 1.2,
  ): void {
    const [rx0, ry0] = this.rotXY(x0, y0, rotation);
    const [rx1, ry1] = this.rotXY(x1, y1, rotation);
    const minX = Math.min(rx0, rx1);
    const maxX = Math.max(rx0, rx1);
    const minY = Math.min(ry0, ry1);
    const maxY = Math.max(ry0, ry1);

    const topColor = shadeColor(color, 1.12);
    const leftColor = shadeColor(color, 0.88);
    const rightColor = shadeColor(color, 0.68);

    const p100 = this.iso(maxX, minY, z0, 0);
    const p110 = this.iso(maxX, maxY, z0, 0);
    const p010 = this.iso(minX, maxY, z0, 0);

    const p001 = this.iso(minX, minY, z1, 0);
    const p101 = this.iso(maxX, minY, z1, 0);
    const p111 = this.iso(maxX, maxY, z1, 0);
    const p011 = this.iso(minX, maxY, z1, 0);

    g.poly([p010[0], p010[1], p110[0], p110[1], p111[0], p111[1], p011[0], p011[1]])
      .fill(leftColor)
      .stroke({ color: strokeColor, width: strokeWidth });

    g.poly([p100[0], p100[1], p110[0], p110[1], p111[0], p111[1], p101[0], p101[1]])
      .fill(rightColor)
      .stroke({ color: strokeColor, width: strokeWidth });

    g.poly([p001[0], p001[1], p101[0], p101[1], p111[0], p111[1], p011[0], p011[1]])
      .fill(topColor)
      .stroke({ color: strokeColor, width: strokeWidth });
  }

  private drawFlatPlane3D(
    g: Graphics,
    x0: number,
    y0: number,
    x1: number,
    y1: number,
    z: number,
    fillColor: number,
    alpha = 1,
    rotation: 0 | 1 | 2 | 3 = 0,
    strokeColor?: number,
  ): void {
    const a = this.iso(x0, y0, z, rotation);
    const b = this.iso(x1, y0, z, rotation);
    const c = this.iso(x1, y1, z, rotation);
    const d = this.iso(x0, y1, z, rotation);
    g.poly([a[0], a[1], b[0], b[1], c[0], c[1], d[0], d[1]]).fill({
      color: fillColor,
      alpha,
    });
    if (strokeColor !== undefined) {
      g.stroke({ color: strokeColor, width: 1.2 });
    }
  }

  private drawDetailedItem(g: Graphics, entry: PlacedInteriorItem): void {
    const { id, baseColor, accentColor, glowColor } = entry.item;
    const rot = entry.rotation;

    this.drawFlatPlane3D(g, -22, -22, 22, 22, 0, 0x090f17, 0.24, rot);

    switch (id) {
      case 'velvet-sofa': {
        this.drawBox3D(g, -24, -10, 0, -20, -6, 3, 0x4a2c18, rot);
        this.drawBox3D(g, 20, -10, 0, 24, -6, 3, 0x4a2c18, rot);
        this.drawBox3D(g, -24, 6, 0, -20, 10, 3, 0x4a2c18, rot);
        this.drawBox3D(g, 20, 6, 0, 24, 10, 3, 0x4a2c18, rot);
        this.drawBox3D(g, -25, -11, 3, 25, 11, 8, shadeColor(baseColor, 0.85), rot);
        this.drawBox3D(g, -22, -8, 8, -8, 10, 13, baseColor, rot);
        this.drawBox3D(g, -7, -8, 8, 7, 10, 13, baseColor, rot);
        this.drawBox3D(g, 8, -8, 8, 22, 10, 13, baseColor, rot);
        this.drawBox3D(g, -25, -12, 8, 25, -5, 25, shadeColor(baseColor, 0.92), rot);
        this.drawBox3D(g, -27, -11, 8, -22, 10, 18, accentColor, rot);
        this.drawBox3D(g, 22, -11, 8, 27, 10, 18, accentColor, rot);
        this.drawBox3D(g, -20, -5, 13, -13, 1, 19, 0xf2e4c9, rot);
        this.drawBox3D(g, 13, -5, 13, 20, 1, 19, 0xd9a05b, rot);
        break;
      }

      case 'l-sectional-sofa': {
        this.drawFlatPlane3D(g, -28, -22, 28, 24, 0.5, 0x2c3642, 0.35, rot);
        this.drawBox3D(g, -26, -18, 2, 26, -2, 8, shadeColor(baseColor, 0.82), rot);
        this.drawBox3D(g, -24, -15, 8, -8, -2, 13, baseColor, rot);
        this.drawBox3D(g, -7, -15, 8, 9, -2, 13, baseColor, rot);
        this.drawBox3D(g, 10, -15, 8, 24, -2, 13, baseColor, rot);
        this.drawBox3D(g, -26, -20, 8, 26, -13, 24, shadeColor(baseColor, 0.9), rot);
        this.drawBox3D(g, -26, -2, 2, -8, 20, 8, shadeColor(baseColor, 0.82), rot);
        this.drawBox3D(g, -24, -1, 8, -9, 19, 13, baseColor, rot);
        this.drawBox3D(g, -28, -20, 8, -23, 20, 18, accentColor, rot);
        this.drawBox3D(g, 23, -18, 8, 28, -2, 18, accentColor, rot);
        this.drawBox3D(g, -21, -12, 13, -14, -6, 19, 0xf5ebd6, rot);
        this.drawBox3D(g, 14, -12, 13, 21, -6, 19, 0xc97b4b, rot);
        break;
      }

      case 'armchair-cozy': {
        this.drawBox3D(g, -11, -10, 0, -8, -7, 4, 0x4a2c18, rot);
        this.drawBox3D(g, 8, -10, 0, 11, -7, 4, 0x4a2c18, rot);
        this.drawBox3D(g, -11, 7, 0, -8, 10, 4, 0x4a2c18, rot);
        this.drawBox3D(g, 8, 7, 0, 11, 10, 4, 0x4a2c18, rot);
        this.drawBox3D(g, -12, -11, 4, 12, 11, 10, shadeColor(baseColor, 0.85), rot);
        this.drawBox3D(g, -9, -8, 10, 9, 10, 14, baseColor, rot);
        this.drawBox3D(g, -12, -12, 10, 12, -6, 26, shadeColor(baseColor, 0.92), rot);
        this.drawBox3D(g, -14, -11, 10, -10, 10, 18, accentColor, rot);
        this.drawBox3D(g, 10, -11, 10, 14, 10, 18, accentColor, rot);
        break;
      }

      case 'pouf-ottoman':
      case 'pillow-stack': {
        this.drawBox3D(g, -10, -10, 0, 10, 10, 7, baseColor, rot);
        this.drawBox3D(g, -9, -9, 7, 9, 9, 11, accentColor, rot);
        if (id === 'pillow-stack') {
          this.drawBox3D(g, -6, -6, 11, 6, 6, 15, 0xf2e4c9, rot);
        }
        break;
      }

      case 'coffee-table':
      case 'side-table': {
        const s = id === 'coffee-table' ? 18 : 11;
        const d = id === 'coffee-table' ? 11 : 11;
        const h = id === 'coffee-table' ? 11 : 16;
        this.drawBox3D(g, -s + 2, -d + 2, 0, -s + 4, -d + 4, h, accentColor, rot);
        this.drawBox3D(g, s - 4, -d + 2, 0, s - 2, -d + 4, h, accentColor, rot);
        this.drawBox3D(g, -s + 2, d - 4, 0, -s + 4, d - 2, h, accentColor, rot);
        this.drawBox3D(g, s - 4, d - 4, 0, s - 2, d - 2, h, accentColor, rot);
        this.drawBox3D(g, -s + 3, -d + 3, 4, s - 3, d - 3, 5.5, shadeColor(baseColor, 0.8), rot);
        this.drawBox3D(g, -s, -d, h, s, d, h + 3, baseColor, rot);
        this.drawBox3D(g, -5, -3, h + 3, 3, 3, h + 5, 0xc94a38, rot);
        this.drawBox3D(g, 6, -2, h + 3, 9, 1, h + 6, 0xf2eee6, rot);
        break;
      }

      case 'bookshelf-tall': {
        this.drawBox3D(g, -18, -7, 0, 18, 7, 38, baseColor, rot);
        const bookColors = [0xc94a38, 0x3b6e8c, 0xd9a05b, 0x4a7c59, 0x8c4a6b];
        for (let shelf = 0; shelf < 3; shelf++) {
          const sz = 6 + shelf * 10;
          this.drawBox3D(g, -16, -4, sz, 16, 7.5, sz + 1.5, shadeColor(baseColor, 0.72), rot);
          for (let b = 0; b < 5; b++) {
            const bx0 = -14 + b * 6;
            const c = bookColors[(b + shelf * 2) % bookColors.length]!;
            this.drawBox3D(g, bx0, -2, sz + 1.5, bx0 + 4.5, 6.5, sz + 8, c, rot);
          }
        }
        break;
      }

      case 'turntable-stand': {
        this.drawBox3D(g, -12, -9, 0, -10, -7, 14, 0x3d2415, rot);
        this.drawBox3D(g, 10, -9, 0, 12, -7, 14, 0x3d2415, rot);
        this.drawBox3D(g, -12, 7, 0, -10, 9, 14, 0x3d2415, rot);
        this.drawBox3D(g, 10, 7, 0, 12, 9, 14, 0x3d2415, rot);
        this.drawBox3D(g, -13, -10, 14, 13, 10, 20, baseColor, rot);
        this.drawBox3D(g, -10, -7, 20, 10, 7, 23, accentColor, rot);
        const center = this.iso(0, 0, 23.5, rot);
        g.ellipse(center[0], center[1], 7, 3.8).fill(0x14171c).stroke({ color: 0x3a404a, width: 1 });
        g.ellipse(center[0], center[1], 2.2, 1.2).fill(entry.activeState ? 0xe05a47 : 0x888888);
        break;
      }

      case 'tv-console': {
        this.drawBox3D(g, -22, -8, 2, 22, 8, 12, baseColor, rot);
        this.drawBox3D(g, -19, 7, 4, -2, 8.5, 10, shadeColor(baseColor, 1.15), rot);
        this.drawBox3D(g, 2, 7, 4, 19, 8.5, 10, shadeColor(baseColor, 1.15), rot);
        this.drawBox3D(g, -3, -2, 12, 3, 2, 15, 0x1e2228, rot);
        this.drawBox3D(g, -16, -2, 15, 16, 1, 31, accentColor, rot);
        this.drawBox3D(g, -14, 0.5, 17, 14, 1.2, 29, 0x5c8ab5, rot);
        break;
      }

      case 'double-bed':
      case 'single-bed': {
        const w = id === 'double-bed' ? 22 : 14;
        const l = 24;
        this.drawBox3D(g, -w, -l, 2, w, l, 9, 0x6b4428, rot);
        this.drawBox3D(g, -w - 1, -l - 2, 2, w + 1, -l + 2, 24, 0x52321b, rot);
        this.drawBox3D(g, -w + 2, -l + 2, 9, w - 2, l - 2, 13, 0xf2ece1, rot);
        this.drawBox3D(g, -w + 1.5, -4, 12.5, w - 1.5, l - 1.5, 15.5, baseColor, rot);
        this.drawBox3D(g, -w + 1.5, -6, 13, w - 1.5, -2, 16, accentColor, rot);
        if (id === 'double-bed') {
          this.drawBox3D(g, -w + 4, -l + 4, 13, -2, -l + 12, 17, 0xffffff, rot);
          this.drawBox3D(g, 2, -l + 4, 13, w - 4, -l + 12, 17, 0xffffff, rot);
        } else {
          this.drawBox3D(g, -w + 4, -l + 4, 13, w - 4, -l + 12, 17, 0xffffff, rot);
        }
        break;
      }

      case 'nightstand': {
        this.drawBox3D(g, -10, -9, 2, 10, 9, 15, baseColor, rot);
        this.drawBox3D(g, -8, 8.5, 4, 8, 9.5, 8.5, shadeColor(baseColor, 1.15), rot);
        this.drawBox3D(g, -8, 8.5, 9.5, 8, 9.5, 13.5, shadeColor(baseColor, 1.15), rot);
        this.drawBox3D(g, -2, -2, 15, 2, 2, 20, 0x4d3422, rot);
        this.drawBox3D(g, -5, -5, 20, 5, 5, 26, accentColor, rot);
        break;
      }

      case 'wardrobe-closet': {
        this.drawBox3D(g, -17, -9, 0, 17, 9, 40, baseColor, rot);
        this.drawBox3D(g, -15, 8.5, 3, -1, 9.5, 37, shadeColor(baseColor, 1.08), rot);
        this.drawBox3D(g, 1, 8.5, 3, 15, 9.5, 37, shadeColor(baseColor, 1.08), rot);
        this.drawBox3D(g, -3, 9.2, 18, -2, 10.2, 23, 0xd9b36c, rot);
        this.drawBox3D(g, 2, 9.2, 18, 3, 10.2, 23, 0xd9b36c, rot);
        break;
      }

      case 'vanity-desk': {
        this.drawBox3D(g, -16, -8, 0, -13, 8, 16, baseColor, rot);
        this.drawBox3D(g, 13, -8, 0, 16, 8, 16, baseColor, rot);
        this.drawBox3D(g, -17, -9, 16, 17, 9, 19, accentColor, rot);
        this.drawBox3D(g, -9, -8, 19, 9, -6, 33, 0x8f6b47, rot);
        this.drawBox3D(g, -7, -6.5, 21, 7, -5.8, 31, 0xcce8f5, rot);
        break;
      }

      case 'plush-rug':
      case 'bath-mat': {
        const s = id === 'plush-rug' ? 24 : 14;
        this.drawFlatPlane3D(g, -s, -s, s, s, 0.5, baseColor, 1, rot, shadeColor(baseColor, 0.7));
        this.drawFlatPlane3D(g, -s + 4, -s + 4, s - 4, s - 4, 0.8, accentColor, 1, rot);
        this.drawFlatPlane3D(g, -s + 8, -s + 8, s - 8, s - 8, 1.0, baseColor, 1, rot);
        break;
      }

      case 'kitchen-counter':
      case 'kitchen-island':
      case 'sink-vanity': {
        const w = id === 'kitchen-island' ? 24 : 18;
        this.drawBox3D(g, -w, -10, 0, w, 10, 17, accentColor, rot);
        this.drawBox3D(g, -w - 1, -11, 17, w + 1, 11, 20, baseColor, rot);
        if (id === 'sink-vanity') {
          this.drawBox3D(g, -7, -5, 19.5, 7, 5, 20.5, 0xa8c8db, rot);
          this.drawBox3D(g, -1, -7, 20, 1, -5, 25, 0xcfd6dc, rot);
        }
        break;
      }

      case 'corner-counter': {
        this.drawBox3D(g, -18, -16, 0, 18, 0, 17, accentColor, rot);
        this.drawBox3D(g, -18, 0, 0, 0, 18, 17, accentColor, rot);
        this.drawBox3D(g, -19, -17, 17, 19, 1, 20, baseColor, rot);
        this.drawBox3D(g, -19, 0, 17, 1, 19, 20, baseColor, rot);
        break;
      }

      case 'stove-oven': {
        this.drawBox3D(g, -12, -11, 0, 12, 11, 19, baseColor, rot);
        this.drawBox3D(g, -9, 10.5, 3, 9, 11.5, 14, 0x1b2026, rot);
        if (entry.activeState) {
          this.drawBox3D(g, -7, 11, 5, 7, 11.6, 12, 0xff8c3b, rot);
        }
        const burners: [number, number][] = [[-5, -4], [5, -4], [-5, 4], [5, 4]];
        for (const [bx, by] of burners) {
          const p = this.iso(bx, by, 19.5, rot);
          g.ellipse(p[0], p[1], 3.2, 1.7).fill(entry.activeState ? (glowColor ?? 0xff7b38) : 0x181c21);
        }
        break;
      }

      case 'retro-fridge': {
        this.drawBox3D(g, -11, -10, 0, 11, 10, 36, baseColor, rot);
        this.drawBox3D(g, -10, 9.5, 24, 10, 10.2, 25, 0x262b30, rot);
        this.drawBox3D(g, 6, 10, 27, 8, 11.2, 32, accentColor, rot);
        this.drawBox3D(g, 6, 10, 14, 8, 11.2, 21, accentColor, rot);
        break;
      }

      case 'dining-table':
      case 'study-desk':
      case 'craft-table': {
        const w = 22;
        const d = id === 'dining-table' ? 16 : 12;
        const h = 16;
        this.drawBox3D(g, -w + 2, -d + 2, 0, -w + 5, -d + 5, h, accentColor, rot);
        this.drawBox3D(g, w - 5, -d + 2, 0, w - 2, -d + 5, h, accentColor, rot);
        this.drawBox3D(g, -w + 2, d - 5, 0, -w + 5, d - 2, h, accentColor, rot);
        this.drawBox3D(g, w - 5, d - 5, 0, w - 2, d - 2, h, accentColor, rot);
        this.drawBox3D(g, -w, -d, h, w, d, h + 3, baseColor, rot);
        if (id === 'study-desk') {
          this.drawBox3D(g, -6, -4, h + 3, 6, 4, h + 4.5, 0x39434f, rot);
          this.drawBox3D(g, -6, -4, h + 4.5, 6, -3, h + 11, 0x7cb5d4, rot);
        }
        break;
      }

      case 'dining-chair': {
        this.drawBox3D(g, -7, -7, 0, -5, -5, 10, accentColor, rot);
        this.drawBox3D(g, 5, -7, 0, 7, -5, 10, accentColor, rot);
        this.drawBox3D(g, -7, 5, 0, -5, 7, 10, accentColor, rot);
        this.drawBox3D(g, 5, 5, 0, 7, 7, 10, accentColor, rot);
        this.drawBox3D(g, -8, -8, 10, 8, 8, 12.5, baseColor, rot);
        this.drawBox3D(g, -8, -8, 12.5, 8, -6, 24, baseColor, rot);
        break;
      }

      case 'coffee-bar': {
        this.drawBox3D(g, -12, -9, 0, 12, 9, 16, baseColor, rot);
        this.drawBox3D(g, -13, -10, 16, 13, 10, 18.5, accentColor, rot);
        this.drawBox3D(g, -7, -5, 18.5, 2, 3, 27, 0x2f363d, rot);
        if (entry.activeState) {
          this.drawBox3D(g, -4, 3, 21, -1, 3.8, 23, glowColor ?? 0xffd27d, rot);
        }
        break;
      }

      case 'clawfoot-tub': {
        this.drawBox3D(g, -18, -9, 0, -15, -6, 3, accentColor, rot);
        this.drawBox3D(g, 15, -9, 0, 18, -6, 3, accentColor, rot);
        this.drawBox3D(g, -18, 6, 0, -15, 9, 3, accentColor, rot);
        this.drawBox3D(g, 15, 6, 0, 18, 9, 3, accentColor, rot);
        this.drawBox3D(g, -20, -11, 3, 20, 11, 16, baseColor, rot);
        this.drawFlatPlane3D(g, -17, -8, 17, 8, 15, 0x8ccae6, 0.92, rot);
        this.drawBox3D(g, 16, -2, 16, 19, 2, 22, accentColor, rot);
        break;
      }

      case 'shower-cabin': {
        this.drawBox3D(g, -16, -16, 0, 16, 16, 3, 0xe8eef2, rot);
        this.drawBox3D(g, -16, -16, 3, 16, -14, 36, baseColor, rot);
        this.drawBox3D(g, -16, -16, 3, -14, 16, 36, baseColor, rot);
        this.drawBox3D(g, -14, -14, 32, -8, -8, 34, accentColor, rot);
        break;
      }

      case 'towel-rack': {
        this.drawBox3D(g, -9, -2, 0, -7, 2, 24, baseColor, rot);
        this.drawBox3D(g, 7, -2, 0, 9, 2, 24, baseColor, rot);
        this.drawBox3D(g, -9, -1, 22, 9, 1, 24, baseColor, rot);
        this.drawBox3D(g, -6, -2, 12, 6, 2, 22, accentColor, rot);
        break;
      }

      case 'art-easel': {
        this.drawBox3D(g, -9, -4, 0, -7, -2, 26, baseColor, rot);
        this.drawBox3D(g, 7, -4, 0, 9, -2, 26, baseColor, rot);
        this.drawBox3D(g, -1, -12, 0, 1, -10, 26, baseColor, rot);
        this.drawBox3D(g, -10, -5, 13, 10, -2, 30, accentColor, rot);
        this.drawBox3D(g, -8, -2.5, 15, 8, -1.8, 28, 0x6ea8c9, rot);
        break;
      }

      case 'upright-piano': {
        this.drawBox3D(g, -20, -9, 0, 20, 7, 30, baseColor, rot);
        this.drawBox3D(g, -19, 7, 14, 19, 13, 17, baseColor, rot);
        this.drawBox3D(g, -17, 7.5, 17, 17, 12.5, 18.2, accentColor, rot);
        this.drawBox3D(g, -7, 15, 0, 7, 22, 10, 0x3b281c, rot);
        break;
      }

      case 'acoustic-guitar': {
        this.drawBox3D(g, -6, -6, 0, 6, 6, 2, 0x362418, rot);
        const body = this.iso(0, 0, 12, rot);
        g.ellipse(body[0], body[1], 7, 9).fill(baseColor).stroke({ color: accentColor, width: 1.5 });
        g.circle(body[0], body[1] - 1, 2.5).fill(0x26150a);
        const neck = this.iso(0, 0, 25, rot);
        g.moveTo(body[0], body[1] - 8).lineTo(neck[0], neck[1]).stroke({ color: accentColor, width: 3 });
        break;
      }

      case 'globe-stand': {
        this.drawBox3D(g, -7, -7, 0, 7, 7, 12, accentColor, rot);
        const top = this.iso(0, 0, 20, rot);
        g.circle(top[0], top[1], 7.5).fill(baseColor).stroke({ color: 0x3b2616, width: 1.5 });
        break;
      }

      case 'potted-pine':
      case 'fern-planter':
      case 'christmas-tree': {
        this.drawBox3D(g, -7, -7, 0, 7, 7, 9, accentColor, rot);
        this.drawBox3D(g, -8, -8, 8, 8, 8, 10, shadeColor(accentColor, 1.12), rot);
        const tiers = id === 'christmas-tree' ? 4 : 3;
        for (let t = 0; t < tiers; t++) {
          const z0 = 10 + t * 7;
          const s = (tiers - t) * 4.5 + 3;
          this.drawBox3D(
            g,
            -s,
            -s,
            z0,
            s,
            s,
            z0 + 6,
            t % 2 === 0 ? baseColor : shadeColor(baseColor, 1.18),
            rot,
            0x12301e,
          );
        }
        if (id === 'christmas-tree' && entry.activeState) {
          const star = this.iso(0, 0, 10 + tiers * 7 + 4, rot);
          g.circle(star[0], star[1], 4).fill(0xffe66d);
          const b1 = this.iso(-6, 4, 18, rot);
          const b2 = this.iso(5, -4, 24, rot);
          g.circle(b1[0], b1[1], 2.5).fill(0xff5e6b);
          g.circle(b2[0], b2[1], 2.5).fill(0x7ad6ff);
        }
        break;
      }

      case 'wall-painting':
      case 'wall-shelf':
      case 'wall-clock':
      case 'wall-mirror':
      case 'holiday-wreath':
      case 'string-lights-wall': {
        if (id === 'wall-clock' || id === 'wall-mirror' || id === 'holiday-wreath') {
          const c = this.iso(0, -10, 32, rot);
          g.circle(c[0], c[1], 9)
            .fill(id === 'holiday-wreath' ? 0x2c6e49 : accentColor)
            .stroke({ color: baseColor, width: 3 });
          if (id === 'holiday-wreath') {
            g.circle(c[0], c[1], 4.5).fill(0x1e252e);
            g.circle(c[0], c[1] + 7, 2.5).fill(0xd93848);
          }
        } else if (id === 'string-lights-wall') {
          const a = this.iso(-20, -10, 36, rot);
          const b = this.iso(20, -10, 36, rot);
          g.moveTo(a[0], a[1]).lineTo(b[0], b[1]).stroke({ color: 0x262b30, width: 1.5 });
          for (let i = 0; i <= 5; i++) {
            const lx = a[0] + ((b[0] - a[0]) * i) / 5;
            const ly = a[1] + ((b[1] - a[1]) * i) / 5 + Math.sin((i / 5) * Math.PI) * 5;
            g.circle(lx, ly, 3).fill(entry.activeState ? (glowColor ?? 0xffe28a) : 0x555555);
          }
        } else {
          this.drawBox3D(g, -15, -12, 24, 15, -8, 36, baseColor, rot);
          this.drawBox3D(g, -13, -9, 26, 13, -7.5, 34, accentColor, rot);
        }
        break;
      }

      case 'gift-pile':
      case 'log-basket': {
        this.drawBox3D(g, -10, -8, 0, 2, 4, 10, baseColor, rot);
        this.drawBox3D(g, 0, -2, 0, 10, 8, 8, accentColor, rot);
        this.drawBox3D(g, -4, -6, 10, 5, 2, 16, shadeColor(baseColor, 1.2), rot);
        break;
      }

      case 'stone-fireplace': {
        this.drawBox3D(g, -20, -11, 0, 20, 11, 4, 0x5d6670, rot);
        this.drawBox3D(g, -19, -10, 4, -9, 8, 26, baseColor, rot);
        this.drawBox3D(g, 9, -10, 4, 19, 8, 26, baseColor, rot);
        this.drawBox3D(g, -9, -10, 4, 9, -4, 22, 0x24282e, rot);
        this.drawBox3D(g, -21, -11, 26, 21, 10, 30, 0x6b4428, rot);
        this.drawBox3D(g, -11, -10, 30, 11, 4, 42, shadeColor(baseColor, 0.92), rot);
        this.drawBox3D(g, -6, -2, 4, 6, 3, 7, 0x4f2e19, rot);
        if (entry.activeState) {
          const f = this.iso(0, 1, 9, rot);
          g.poly([f[0] - 6, f[1] + 2, f[0], f[1] - 11, f[0] + 6, f[1] + 2]).fill(0xff7b29);
          g.poly([f[0] - 3, f[1] + 2, f[0], f[1] - 6, f[0] + 3, f[1] + 2]).fill(0xffe066);
        }
        break;
      }

      case 'floor-lamp':
      case 'candle-stand': {
        const h = id === 'floor-lamp' ? 30 : 14;
        this.drawBox3D(g, -5, -5, 0, 5, 5, 2, baseColor, rot);
        this.drawBox3D(g, -1.5, -1.5, 2, 1.5, 1.5, h, baseColor, rot);
        this.drawBox3D(
          g,
          -6,
          -6,
          h,
          6,
          6,
          h + 8,
          entry.activeState ? (glowColor ?? accentColor) : 0x6b6f75,
          rot,
        );
        if (entry.activeState) {
          const glowP = this.iso(0, 0, h + 4, rot);
          g.circle(glowP[0], glowP[1], 14).fill({
            color: glowColor ?? accentColor,
            alpha: 0.22,
          });
        }
        break;
      }

      default: {
        this.drawBox3D(g, -12, -12, 0, 12, 12, 14, baseColor, rot);
        break;
      }
    }
  }

  private redrawLighting(width: number, height: number): void {
    this.lightingLayer.clear();

    if (this.lightingMode === 'daylight' || width <= 0 || height <= 0) {
      return;
    }

    const overlayColor =
      this.lightingMode === 'cozy-evening' ? 0x1d263b : 0x241636;
    const overlayAlpha =
      this.lightingMode === 'cozy-evening' ? 0.16 : 0.2;

    this.lightingLayer
      .rect(0, 0, width, height)
      .fill({ color: overlayColor, alpha: overlayAlpha });
  }

  private spawnBurst(
    column: number,
    row: number,
    color: number,
    count: number,
  ): void {
    if (this.width <= 0 || this.height <= 0) return;

    const screenPos = this.coordinates.gridToScreen(
      column,
      row,
      this.width,
      this.height,
    );

    for (let i = 0; i < count; i++) {
      const g = new Graphics();
      g.circle(0, 0, 2.5).fill(color);
      g.position.set(screenPos.x, screenPos.y - 12);
      this.effectsLayer.addChild(g);

      const angle = (Math.PI * 2 * i) / count + this.elapsed * 0.3;
      this.effects.push({
        graphic: g,
        vx: Math.cos(angle) * 1.1,
        vy: Math.sin(angle) * 0.9 - 1.1,
        life: 0,
        maxLife: 32,
      });
    }
  }

  private updateEffects(deltaTime: number): void {
    for (let i = this.effects.length - 1; i >= 0; i--) {
      const fx = this.effects[i]!;
      fx.life += deltaTime;
      if (fx.life >= fx.maxLife) {
        fx.graphic.destroy();
        this.effects.splice(i, 1);
        continue;
      }
      fx.graphic.x += fx.vx * deltaTime;
      fx.graphic.y += fx.vy * deltaTime;
      fx.graphic.alpha = 1 - fx.life / fx.maxLife;
    }
  }
}