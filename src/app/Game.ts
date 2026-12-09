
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

import { PlotSizeControls } from '../ui/plot/PlotSizeControls';

import { CameraController } from '../engine/camera/CameraController';

import {
  OBJECT_CATALOG,
  DEFAULT_OBJECT_ID,
  type PlaceableObjectId,
} from '../data/objects/ObjectCatalog';

import { Character } from '../world/characters/Character';

import { CharacterController } from '../world/characters/CharacterController';

// ==========================================
// GAME
// ==========================================

export class Game {

  // ========================================
  // CORE
  // ========================================

  private readonly application: Application;

  private readonly grid: IsometricGrid;

  private readonly coordinates: IsometricCoordinates;

  private readonly world = new Container();

  // ========================================
  // SYSTEMS
  // ========================================

  private placement!: PlacementSystem;

  private snowfall!: SnowfallSystem;

  private toolbar!: ObjectToolbar;

  private camera!: CameraController;

  private plotSizeControls!: PlotSizeControls;

  private character!: Character;

  private characterController!: CharacterController;

  // ========================================
  // STATE
  // ========================================

  private initialized = false;

  private resizeObserver: ResizeObserver | null = null;

  // ========================================
  // CONSTRUCTOR
  // ========================================

  constructor() {
    this.application = new Application();

    this.coordinates = new IsometricCoordinates();

    this.grid = new IsometricGrid(
      this.coordinates,
    );

    this.world.label = 'game-world';
    this.world.sortableChildren = true;

    this.grid.container.zIndex = 0;

    this.world.addChild(
      this.grid.container,
    );
  }

  // ==========================================
  // INITIALIZATION
  // ==========================================

  async init(host: HTMLElement): Promise<void> {
    if (this.initialized) {
      throw new Error(
        'Game is already initialized.',
      );
    }

    // ========================================
    // LOAD OBJECT TEXTURES
    // ========================================

    const textureEntries = await Promise.all(
      OBJECT_CATALOG.map(async (item) => {
        const texture = await Assets.load<Texture>(
          item.assetPath,
        );

        return [item.id, texture] as const;
      }),
    );

    const textures = new Map<
      PlaceableObjectId,
      Texture
    >(textureEntries);

    // ========================================
    // DEFAULT TEXTURE
    // ========================================

    const defaultObject = OBJECT_CATALOG.find(
      (item) => item.id === DEFAULT_OBJECT_ID,
    );

    if (!defaultObject) {
      throw new Error(
        'Default object was not found.',
      );
    }

    const defaultTexture = textures.get(
      DEFAULT_OBJECT_ID,
    );

    if (!defaultTexture) {
      throw new Error(
        'Default object texture was not loaded.',
      );
    }

    // ========================================
    // RENDERER
    // ========================================

    const resolution = Math.min(
      window.devicePixelRatio || 1,
      GAME_CONFIG.renderer.maxResolution,
    );

    await this.application.init({
      width: GAME_CONFIG.viewport.width,
      height: GAME_CONFIG.viewport.height,
      backgroundColor:
        GAME_CONFIG.renderer.backgroundColor,
      antialias:
        GAME_CONFIG.renderer.antialias,
      autoDensity:
        GAME_CONFIG.renderer.autoDensity,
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

    this.application.stage.addChild(
      this.world,
    );

    // ========================================
    // CAMERA
    // ========================================

    this.camera = new CameraController(
      this.world,
      canvas,
      () => {
        const currentScreen =
          this.application.renderer.screen;

        return {
          width: currentScreen.width,
          height: currentScreen.height,
        };
      },
    );

    const screen =
      this.application.renderer.screen;

    // ========================================
    // SNOWFALL
    // ========================================

    this.snowfall = new SnowfallSystem(
      this.application.ticker,
      screen.width,
      screen.height,
      55,
    );

    this.application.stage.addChild(
      this.snowfall.container,
    );

    // ========================================
    // PLACEMENT SYSTEM
    // ========================================

    this.placement = new PlacementSystem(
      this.world,
      this.coordinates,
      [defaultTexture],
      this.application.ticker,
    );

    // ========================================
    // OBJECT TOOLBAR
    // ========================================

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

        const placementLayer =
          (
            catalogItem as typeof catalogItem & {
              placementLayer?: 'foundation' | 'object';
            }
          ).placementLayer ?? 'object';

        this.placement.setSelectedObject(
          texture,
          catalogItem.decorationStyle,
          catalogItem.scale,
          catalogItem.footprint,
          placementLayer,
        );

        console.log(
          '[CATALOG] Seçilen nesne:',
          catalogItem.label,
          '| Layer:',
          placementLayer,
        );
      },
      DEFAULT_OBJECT_ID,
    );

    host.appendChild(
      this.toolbar.element,
    );

    // ========================================
    // CHARACTER SYSTEM
    // ========================================

    const gridSize = this.coordinates.getGridSize();

    const characterStartPosition = {
      column: Math.floor(gridSize.columns / 2),
      row: Math.floor(gridSize.rows / 2),
    };

    this.character = new Character(characterStartPosition);

    this.world.addChild(this.character.container);

    this.characterController = new CharacterController(
      this.character,
      this.coordinates,
      () => {
        const currentScreen = this.application.renderer.screen;

        return {
          width: currentScreen.width,
          height: currentScreen.height,
        };
      },
    );

    this.characterController.updateScreenPosition();

    console.log('[CHARACTER] Ali karakteri sahneye eklendi.');

    // ========================================
    // POINTER STATE
    // ========================================

    let hoveredTile: GridPosition | null = null;

    let isDraggingObject = false;

    let isPaintingFoundation = false;

    let isErasingFoundation = false;

    let lastFoundationStrokePosition:
      GridPosition | null = null;

    // ========================================
    // GRID UPDATE
    // ========================================

    const updateGrid = (): void => {
      const currentScreen =
        this.application.renderer.screen;

      this.grid.resize(
        currentScreen.width,
        currentScreen.height,
      );

      if (!isDraggingObject) {
        this.placement.refreshObjectPositions(
          currentScreen.width,
          currentScreen.height,
        );
      }

      this.grid.setHoveredTile(
        hoveredTile,
        currentScreen.width,
        currentScreen.height,
      );

      if (
        !isDraggingObject &&
        !isPaintingFoundation
      ) {
        this.placement.updatePreview(
          hoveredTile,
          currentScreen.width,
          currentScreen.height,
        );
      }

      this.characterController.updateScreenPosition();

      this.snowfall.resize(
        currentScreen.width,
        currentScreen.height,
      );
    };

    // ========================================
    // PLOT SIZE CONTROLS
    // ========================================

    if (!host.style.position) {
      host.style.position = 'relative';
    }

    this.plotSizeControls = new PlotSizeControls(
      () => this.coordinates.getGridSize(),

      (nextSize) => {
        if (isDraggingObject) {
          return false;
        }

        if (
          !this.placement.canResizeGrid(
            nextSize.columns,
            nextSize.rows,
          )
        ) {
          console.warn(
            '[PLOT] Resize rejected: objects would be outside the new grid.',
          );

          return false;
        }

        const changed = this.coordinates.setGridSize(
          nextSize.columns,
          nextSize.rows,
        );

        if (!changed) {
          return false;
        }

        hoveredTile = null;

        updateGrid();

        this.plotSizeControls.refresh();

        console.log(
          '[PLOT] New size:',
          nextSize.columns,
          'x',
          nextSize.rows,
        );

        return true;
      },
    );

    host.appendChild(
      this.plotSizeControls.element,
    );

    // ========================================
    // SCREEN TO GRID
    // ========================================

    const getGridPosition = (
      event: PointerEvent,
    ): GridPosition | null => {
      const rect = canvas.getBoundingClientRect();

      if (
        rect.width <= 0 ||
        rect.height <= 0
      ) {
        return null;
      }

      const currentScreen =
        this.application.renderer.screen;

      const screenX =
        ((event.clientX - rect.left) / rect.width) *
        currentScreen.width;

      const screenY =
        ((event.clientY - rect.top) / rect.height) *
        currentScreen.height;

      const worldPosition =
        this.camera.screenToWorld(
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

    // ========================================
    // POINTER MOVE
    // ========================================

    const handlePointerMove = (
      event: PointerEvent,
    ): void => {
      if (this.camera.isPanning) {
        return;
      }

      hoveredTile = getGridPosition(event);

      const currentScreen =
        this.application.renderer.screen;

      this.grid.setHoveredTile(
        hoveredTile,
        currentScreen.width,
        currentScreen.height,
      );

      if (isPaintingFoundation) {
        if (
          hoveredTile &&
          lastFoundationStrokePosition
        ) {
          if (isErasingFoundation) {
            this.placement.eraseFoundationLine(
              lastFoundationStrokePosition,
              hoveredTile,
            );
          } else {
            this.placement.paintFoundationLine(
              lastFoundationStrokePosition,
              hoveredTile,
              currentScreen.width,
              currentScreen.height,
            );
          }

          lastFoundationStrokePosition = {
            ...hoveredTile,
          };
        }

        return;
      }

      if (isDraggingObject) {
        this.placement.updateDrag(
          hoveredTile,
          currentScreen.width,
          currentScreen.height,
        );

        return;
      }

      this.placement.updatePreview(
        hoveredTile,
        currentScreen.width,
        currentScreen.height,
      );
    };

    // ========================================
    // POINTER DOWN
    // ========================================

    const handlePointerDown = (
      event: PointerEvent,
    ): void => {
      if (
        event.button !== 0 ||
        this.camera.isPanning
      ) {
        return;
      }

      canvas.focus();

      const position = getGridPosition(event);

      if (!position) {
        return;
      }

      const currentScreen =
        this.application.renderer.screen;

      if (
        this.placement.isFoundationToolSelected()
      ) {
        isPaintingFoundation = true;

        isErasingFoundation = event.shiftKey;

        lastFoundationStrokePosition = {
          ...position,
        };

        canvas.setPointerCapture(
          event.pointerId,
        );

        if (isErasingFoundation) {
          this.placement.eraseFoundationLine(
            position,
            position,
          );

          console.log(
            '[FOUNDATION] Erase stroke started.',
          );
        } else {
          this.placement.paintFoundationLine(
            position,
            position,
            currentScreen.width,
            currentScreen.height,
          );

          console.log(
            '[FOUNDATION] Paint stroke started.',
          );
        }

        return;
      }

      if (this.placement.startDrag(position)) {
        isDraggingObject = true;

        canvas.setPointerCapture(
          event.pointerId,
        );

        return;
      }

      const placed = this.placement.place(
        position,
        currentScreen.width,
        currentScreen.height,
      );

      console.log(
        '[PLACEMENT] Yerleştirme:',
        placed,
      );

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

    // ========================================
    // POINTER UP
    // ========================================

    const handlePointerUp = (
      event: PointerEvent,
    ): void => {
      const currentScreen =
        this.application.renderer.screen;

      if (isPaintingFoundation) {
        const position = getGridPosition(event);

        if (
          position &&
          lastFoundationStrokePosition
        ) {
          if (isErasingFoundation) {
            this.placement.eraseFoundationLine(
              lastFoundationStrokePosition,
              position,
            );
          } else {
            this.placement.paintFoundationLine(
              lastFoundationStrokePosition,
              position,
              currentScreen.width,
              currentScreen.height,
            );
          }
        }

        isPaintingFoundation = false;
        isErasingFoundation = false;
        lastFoundationStrokePosition = null;

        if (
          canvas.hasPointerCapture(event.pointerId)
        ) {
          canvas.releasePointerCapture(
            event.pointerId,
          );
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

        console.log(
          '[FOUNDATION] Stroke finished.',
          'Total foundation tiles:',
          this.placement.getFoundationCount(),
        );

        return;
      }

      if (!isDraggingObject) {
        return;
      }

      isDraggingObject = false;

      const position = getGridPosition(event);

      const moved = this.placement.endDrag(
        position,
        currentScreen.width,
        currentScreen.height,
      );

      console.log(
        '[PLACEMENT] Taşıma:',
        moved,
      );

      if (
        canvas.hasPointerCapture(event.pointerId)
      ) {
        canvas.releasePointerCapture(
          event.pointerId,
        );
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

    // ========================================
    // POINTER CANCEL
    // ========================================

    const handlePointerCancel = (
      event: PointerEvent,
    ): void => {
      if (isPaintingFoundation) {
        isPaintingFoundation = false;
        isErasingFoundation = false;
        lastFoundationStrokePosition = null;

        if (
          canvas.hasPointerCapture(event.pointerId)
        ) {
          canvas.releasePointerCapture(
            event.pointerId,
          );
        }

        console.log(
          '[FOUNDATION] Stroke cancelled.',
        );

        return;
      }

      if (!isDraggingObject) {
        return;
      }

      isDraggingObject = false;

      this.placement.cancelDrag();

      const currentScreen =
        this.application.renderer.screen;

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

    // ========================================
    // POINTER LEAVE
    // ========================================

    const handlePointerLeave = (): void => {
      if (
        isDraggingObject ||
        isPaintingFoundation ||
        this.camera.isPanning
      ) {
        return;
      }

      hoveredTile = null;

      const currentScreen =
        this.application.renderer.screen;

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

    // ========================================
    // KEYBOARD CONTROLS
    // ========================================

    const handleKeyDown = (
      event: KeyboardEvent,
    ): void => {
      this.characterController.handleKeyDown(event);

      if (
        event.key === 'Delete' ||
        event.key === 'Backspace'
      ) {
        event.preventDefault();

        this.placement.deleteSelected();
      }

      if (
        event.key === 'Escape' &&
        isDraggingObject
      ) {
        isDraggingObject = false;

        this.placement.cancelDrag();
      }
    };

    // ========================================
    // EVENT LISTENERS
    // ========================================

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

    window.addEventListener(
      'keydown',
      handleKeyDown,
    );

    // ========================================
    // INITIALIZE
    // ========================================

    updateGrid();

    this.resizeObserver = new ResizeObserver(
      updateGrid,
    );

    this.resizeObserver.observe(host);

    this.initialized = true;

    console.log(
      '[GAME] The Winter Atelier başarıyla başlatıldı.',
    );

    console.log(
      '[CAMERA] Kamera sistemi başarıyla başlatıldı.',
    );

    console.log(
      '[FOUNDATION] Paint and erase system enabled.',
    );

    console.log(
      '[PLOT] Dynamic plot resizing enabled.',
    );
  }
}
