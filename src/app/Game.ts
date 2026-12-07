
import {
  Application,
  Assets,
  Container,
  type Texture,
} from 'pixi.js';

import { GAME_CONFIG } from './GameConfig';

import { IsometricGrid } from '../world/isometric/IsometricGrid';

import {
  IsometricCoordinates,
  type GridPosition,
} from '../world/isometric/IsometricCoordinates';

import { PlacementSystem } from '../systems/placement/PlacementSystem';
import { SnowfallSystem } from '../systems/environment/SnowfallSystem';

import { ObjectToolbar } from '../ui/toolbar/ObjectToolbar';

import { CameraController } from '../engine/camera/CameraController';

import {
  OBJECT_CATALOG,
  DEFAULT_OBJECT_ID,
  type PlaceableObjectId,
} from '../data/objects/ObjectCatalog';

export class Game {
  private readonly application: Application;
  private readonly grid: IsometricGrid;
  private readonly coordinates: IsometricCoordinates;

  private readonly world = new Container();

  private placement!: PlacementSystem;
  private snowfall!: SnowfallSystem;
  private toolbar!: ObjectToolbar;
  private camera!: CameraController;

  private initialized = false;
  private resizeObserver: ResizeObserver | null = null;

  constructor() {
    this.application = new Application();
    this.grid = new IsometricGrid();
    this.coordinates = new IsometricCoordinates();

    this.world.label = 'game-world';
    this.world.sortableChildren = true;

    this.grid.container.zIndex = 0;

    this.world.addChild(this.grid.container);
  }

  async init(host: HTMLElement): Promise<void> {
    if (this.initialized) {
      throw new Error('Game is already initialized.');
    }

    const textureEntries = await Promise.all(
      OBJECT_CATALOG.map(async (item) => {
        const texture = await Assets.load<Texture>(
          item.assetPath,
        );

        return [item.id, texture] as const;
      }),
    );

    const textures = new Map<PlaceableObjectId, Texture>(
      textureEntries,
    );

    const defaultObject = OBJECT_CATALOG.find(
      (item) => item.id === DEFAULT_OBJECT_ID,
    );

    if (!defaultObject) {
      throw new Error('Default object was not found.');
    }

    const defaultTexture = textures.get(DEFAULT_OBJECT_ID);

    if (!defaultTexture) {
      throw new Error('Default object texture was not loaded.');
    }

    const resolution = Math.min(
      window.devicePixelRatio || 1,
      GAME_CONFIG.renderer.maxResolution,
    );

    await this.application.init({
      width: GAME_CONFIG.viewport.width,
      height: GAME_CONFIG.viewport.height,
      backgroundColor: GAME_CONFIG.renderer.backgroundColor,
      antialias: GAME_CONFIG.renderer.antialias,
      autoDensity: GAME_CONFIG.renderer.autoDensity,
      resolution,
      resizeTo: host,
    });

    const canvas = this.application.canvas;

    canvas.className = 'game-canvas';
    canvas.tabIndex = 0;

    canvas.setAttribute(
      'aria-label',
      'The Winter Atelier oyun sahnesi. Fare tekerleğiyle yakınlaştırın. Space ve sol fareyle veya sağ fareyle sürükleyerek kamerayı hareket ettirin.',
    );

    host.classList.add('game-host');
    host.replaceChildren(canvas);

    this.application.stage.addChild(this.world);

    // Camera system.
    this.camera = new CameraController(
      this.world,
      canvas,
      () => {
        const currentScreen = this.application.renderer.screen;

        return {
          width: currentScreen.width,
          height: currentScreen.height,
        };
      },
    );

    const screen = this.application.renderer.screen;

    // Snowfall remains independent from camera movement.
    this.snowfall = new SnowfallSystem(
      this.application.ticker,
      screen.width,
      screen.height,
      55,
    );

    this.application.stage.addChild(
      this.snowfall.container,
    );

    // Placement system.
    this.placement = new PlacementSystem(
      this.world,
      this.coordinates,
      [defaultTexture],
      this.application.ticker,
    );

    this.placement.setSelectedObject(
      defaultTexture,
      defaultObject.decorationStyle,
      defaultObject.scale,
      defaultObject.footprint,
    );

    // Object toolbar.
    this.toolbar = new ObjectToolbar(
      (objectId) => {
        const catalogItem = OBJECT_CATALOG.find(
          (item) => item.id === objectId,
        );

        const texture = textures.get(objectId);

        if (!catalogItem || !texture) {
          console.error(
            '[CATALOG] Nesne yüklenemedi:',
            objectId,
          );

          return;
        }

        this.placement.setSelectedObject(
          texture,
          catalogItem.decorationStyle,
          catalogItem.scale,
          catalogItem.footprint,
        );

        console.log(
          '[CATALOG] Seçilen nesne:',
          catalogItem.label,
        );
      },
      DEFAULT_OBJECT_ID,
    );

    host.appendChild(this.toolbar.element);

    let hoveredTile: GridPosition | null = null;
    let isDraggingObject = false;

    // Update grid and snowfall when screen size changes.
    const updateGrid = (): void => {
      const currentScreen = this.application.renderer.screen;

      this.grid.resize(
        currentScreen.width,
        currentScreen.height,
      );

      this.grid.setHoveredTile(
        hoveredTile,
        currentScreen.width,
        currentScreen.height,
      );

      if (!isDraggingObject) {
        this.placement.updatePreview(
          hoveredTile,
          currentScreen.width,
          currentScreen.height,
        );
      }

      this.snowfall.resize(
        currentScreen.width,
        currentScreen.height,
      );
    };

    // Convert mouse coordinates into world grid coordinates.
    const getGridPosition = (
      event: PointerEvent,
    ): GridPosition | null => {
      const rect = canvas.getBoundingClientRect();

      if (!rect.width || !rect.height) {
        return null;
      }

      const currentScreen = this.application.renderer.screen;

      const screenX =
        ((event.clientX - rect.left) / rect.width) *
        currentScreen.width;

      const screenY =
        ((event.clientY - rect.top) / rect.height) *
        currentScreen.height;

      // Apply camera transformation.
      const worldPosition = this.camera.screenToWorld(
        screenX,
        screenY,
      );

      return this.coordinates.screenToGrid(
        worldPosition.x,
        worldPosition.y,
        currentScreen.width,
        currentScreen.height,
      );
    };

    // Mouse movement.
    const handlePointerMove = (
      event: PointerEvent,
    ): void => {
      if (this.camera.isPanning) {
        return;
      }

      hoveredTile = getGridPosition(event);

      const currentScreen = this.application.renderer.screen;

      this.grid.setHoveredTile(
        hoveredTile,
        currentScreen.width,
        currentScreen.height,
      );

      if (isDraggingObject) {
        this.placement.updateDrag(
          hoveredTile,
          currentScreen.width,
          currentScreen.height,
        );
      } else {
        this.placement.updatePreview(
          hoveredTile,
          currentScreen.width,
          currentScreen.height,
        );
      }
    };

    // Place or select an object.
    const handlePointerDown = (
      event: PointerEvent,
    ): void => {
      if (event.button !== 0 || this.camera.isPanning) {
        return;
      }

      canvas.focus();

      const position = getGridPosition(event);

      if (!position) {
        return;
      }

      if (this.placement.startDrag(position)) {
        isDraggingObject = true;

        canvas.setPointerCapture(event.pointerId);

        return;
      }

      const currentScreen = this.application.renderer.screen;

      const placed = this.placement.place(
        position,
        currentScreen.width,
        currentScreen.height,
      );

      console.log('[PLACEMENT] Yerleştirme:', placed);

      hoveredTile = position;

      this.grid.setHoveredTile(
        position,
        currentScreen.width,
        currentScreen.height,
      );

      this.placement.updatePreview(
        position,
        currentScreen.width,
        currentScreen.height,
      );
    };

    // Finish object dragging.
    const handlePointerUp = (
      event: PointerEvent,
    ): void => {
      if (!isDraggingObject) {
        return;
      }

      isDraggingObject = false;

      const position = getGridPosition(event);

      const currentScreen = this.application.renderer.screen;

      const moved = this.placement.endDrag(
        position,
        currentScreen.width,
        currentScreen.height,
      );

      console.log('[PLACEMENT] Taşıma:', moved);

      if (canvas.hasPointerCapture(event.pointerId)) {
        canvas.releasePointerCapture(event.pointerId);
      }

      hoveredTile = position;

      this.grid.setHoveredTile(
        position,
        currentScreen.width,
        currentScreen.height,
      );

      this.placement.updatePreview(
        position,
        currentScreen.width,
        currentScreen.height,
      );
    };

    // Cancel object dragging.
    const handlePointerCancel = (): void => {
      if (!isDraggingObject) {
        return;
      }

      isDraggingObject = false;

      this.placement.cancelDrag();

      const currentScreen = this.application.renderer.screen;

      this.grid.setHoveredTile(
        null,
        currentScreen.width,
        currentScreen.height,
      );

      this.placement.updatePreview(
        null,
        currentScreen.width,
        currentScreen.height,
      );
    };

    // Pointer leaves canvas.
    const handlePointerLeave = (): void => {
      if (isDraggingObject || this.camera.isPanning) {
        return;
      }

      hoveredTile = null;

      const currentScreen = this.application.renderer.screen;

      this.grid.setHoveredTile(
        null,
        currentScreen.width,
        currentScreen.height,
      );

      this.placement.updatePreview(
        null,
        currentScreen.width,
        currentScreen.height,
      );
    };

    // Keyboard controls.
    const handleKeyDown = (
      event: KeyboardEvent,
    ): void => {
      if (
        event.key === 'Delete' ||
        event.key === 'Backspace'
      ) {
        event.preventDefault();

        this.placement.deleteSelected();
      }

      if (event.key === 'Escape' && isDraggingObject) {
        isDraggingObject = false;

        this.placement.cancelDrag();
      }
    };

    canvas.addEventListener(
      'pointermove',
      handlePointerMove,
    );

    canvas.addEventListener(
      'pointerdown',
      handlePointerDown,
    );

    canvas.addEventListener(
      'pointerup',
      handlePointerUp,
    );

    canvas.addEventListener(
      'pointercancel',
      handlePointerCancel,
    );

    canvas.addEventListener(
      'pointerleave',
      handlePointerLeave,
    );

    canvas.addEventListener(
      'keydown',
      handleKeyDown,
    );

    updateGrid();

    this.resizeObserver = new ResizeObserver(updateGrid);
    this.resizeObserver.observe(host);

    this.initialized = true;

    console.log(
      '[GAME] The Winter Atelier başarıyla başlatıldı.',
    );

    console.log(
      '[CAMERA] Kamera sistemi başarıyla başlatıldı.',
    );
  }
}
