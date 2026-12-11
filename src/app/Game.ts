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

import { RomanticHolidaySystem } from '../systems/environment/RomanticHolidaySystem';

import { PresetWorldBuilder } from '../world/atmosphere/PresetWorldBuilder';

import { ProgressionSystem } from '../systems/progression/ProgressionSystem';

import { ObjectToolbar } from '../ui/toolbar/ObjectToolbar';

import { TerrainToolbar } from '../ui/toolbar/TerrainToolbar';

import { HouseToolbar } from '../ui/toolbar/HouseToolbar';

import type { TerrainType } from '../world/environment/SnowTerrain';

import { PlotSizeControls } from '../ui/plot/PlotSizeControls';

import { CameraController } from '../engine/camera/CameraController';

import {
  OBJECT_CATALOG,
  DEFAULT_OBJECT_ID,
  DEFAULT_INTERIOR_OBJECT_ID,
  type PlaceableObjectId,
} from '../data/objects/ObjectCatalog';

import {
  FLOOR_FINISH_OPTIONS,
  INTERIOR_CATALOG,
  WALL_FINISH_OPTIONS,
  type InteriorCategory,
  type InteriorItemDefinition,
  type RoomLightingMode,
} from '../data/objects/InteriorCatalog';

import { createRotatedFurnitureTextures } from '../data/objects/FurnitureTextureFactory';

import {
  HOUSE_TEMPLATES,
  type HouseTemplate,
  type RoomTemplate,
} from '../data/houses/HouseTemplates';

import {
  DIALOGUE_SEQUENCES,
  DIALOGUE_CATALOG,
} from '../data/dialogue/DialogueData';

import { RoomScene } from '../world/houses/RoomScene';

import { GardenHouse } from '../world/houses/GardenHouse';

import { HouseArchitecturalScene } from '../world/houses/HouseArchitecturalScene';

import { UIManager } from '../ui/core/UIManager';

import { HouseScreen } from '../ui/screens/HouseScreen';

import { MissionsScreen } from '../ui/screens/MissionsScreen';

import { GiftsScreen } from '../ui/screens/GiftsScreen';

import { DialogueOverlay } from '../ui/dialogue/DialogueOverlay';

type EditorToolMode = 'objects' | 'terrain' | 'houses';
type ViewMode = 'garden' | 'house-arch' | 'room-detail';
type RoomPanelSection = 'items' | 'room-style';

const DECOR_CATEGORIES: ReadonlyArray<{ id: InteriorCategory; label: string }> = [
  { id: 'all', label: 'Tümü' },
  { id: 'seating', label: 'Oturma' },
  { id: 'bedroom', label: 'Yatak' },
  { id: 'kitchen-dining', label: 'Mutfak' },
  { id: 'bathroom', label: 'Banyo' },
  { id: 'study-hobby', label: 'Çalışma' },
  { id: 'decor-plants', label: 'Dekor' },
  { id: 'lighting-cozy', label: 'Işık' },
];

const FLOOR_PATTERN_TO_TERRAIN: Record<string, TerrainType> = {
  'oak-plank': 'wood',
  'walnut-plank': 'wood',
  herringbone: 'wood',
  'marble-tile': 'stone',
  'stone-flag': 'stone',
  'woven-rug': 'wood',
};

export class Game {
  private readonly application: Application;
  private readonly grid: IsometricGrid;
  private readonly coordinates: IsometricCoordinates;
  private readonly world = new Container();
  private readonly gardenContainer = new Container();
  private readonly interiorContainer = new Container();
  private readonly uiManager: UIManager;
  private readonly progression = new ProgressionSystem();

  private readonly placedHouses: GardenHouse[] = [];
  private readonly roomScenes = new Map<string, RoomScene>();

  private viewMode: ViewMode = 'garden';
  private activeArchScene: HouseArchitecturalScene | null = null;
  private activeRoomScene: RoomScene | null = null;

  private housePreview!: GardenHouse;
  private houseCounter = 0;

  private placement!: PlacementSystem;
  private snowfall!: SnowfallSystem;
  private romanticHoliday!: RomanticHolidaySystem;
  private presetWorldBuilder!: PresetWorldBuilder;
  private toolbar!: ObjectToolbar;
  private terrainToolbar!: TerrainToolbar;
  private houseToolbar!: HouseToolbar;
  private camera!: CameraController;
  private plotSizeControls!: PlotSizeControls;
  private houseScreen!: HouseScreen;
  private missionsScreen!: MissionsScreen;
  private giftsScreen!: GiftsScreen;
  private dialogueOverlay!: DialogueOverlay;

  private initialized = false;
  private resizeObserver: ResizeObserver | null = null;
  private cleanupListeners: (() => void) | null = null;

  constructor() {
    this.application = new Application();
    this.coordinates = new IsometricCoordinates();
    this.grid = new IsometricGrid(this.coordinates);
    this.uiManager = new UIManager();

    this.world.label = 'game-world';

    this.gardenContainer.label = 'garden-scene';
    this.gardenContainer.sortableChildren = true;
    this.grid.container.zIndex = 0;
    this.gardenContainer.addChild(this.grid.container);

    this.interiorContainer.label = 'interior-scene-host';
    this.interiorContainer.visible = false;

    this.world.addChild(this.gardenContainer, this.interiorContainer);
  }

  async init(host: HTMLElement): Promise<void> {
    if (this.initialized) {
      throw new Error('Game is already initialized.');
    }

    const textureEntries = await Promise.all(
      OBJECT_CATALOG.map(async (item) => {
        if (item.assetPath) {
          const texture = await Assets.load<Texture>(item.assetPath);
          return [item.id, [texture] as readonly Texture[]] as const;
        }

        const rotated = createRotatedFurnitureTextures(item.id);
        if (!rotated) {
          throw new Error(`Missing isometric texture for: ${item.id}`);
        }
        return [item.id, rotated as readonly Texture[]] as const;
      }),
    );

    const textures = new Map<PlaceableObjectId, readonly Texture[]>(
      textureEntries,
    );

    const defaultTexture = textures.get(DEFAULT_OBJECT_ID)?.[0];
    const defaultInteriorTexture = textures.get(DEFAULT_INTERIOR_OBJECT_ID)?.[0];
    if (!defaultTexture || !defaultInteriorTexture) {
      throw new Error('Default textures were not loaded.');
    }

    this.uiManager.mount(host);

    const resolution = Math.min(
      window.devicePixelRatio || 1,
      GAME_CONFIG.renderer.maxResolution,
    );

    await this.application.init({
      width: GAME_CONFIG.viewport.width,
      height: GAME_CONFIG.viewport.height,
      backgroundColor: 0x241926,
      antialias: GAME_CONFIG.renderer.antialias,
      autoDensity: GAME_CONFIG.renderer.autoDensity,
      resolution,
      resizeTo: this.uiManager.layout.world,
    });

    const canvas = this.application.canvas;
    canvas.className = 'game-canvas';
    canvas.tabIndex = 0;
    canvas.setAttribute('aria-label', 'The Winter Atelier oyun sahnesi.');

    this.uiManager.setWorld(canvas);

    // YILBAŞI + ROMANTİK ÖZEL İMLEÇ GRAFİĞİ

    const customCursor = document.createElement('div');
    customCursor.className = 'atelier-custom-cursor';
    customCursor.setAttribute('aria-hidden', 'true');
    customCursor.style.cssText = [
      'position:fixed',
      'left:0',
      'top:0',
      'width:34px',
      'height:34px',
      'pointer-events:none',
      'z-index:120',
      'display:none',
      'transform:translate(-5px,-4px)',
      'transition:transform 75ms ease-out',
      'filter:drop-shadow(0 4px 10px rgba(255,196,88,0.45))',
    ].join(';');

    customCursor.innerHTML = `
      <svg width="34" height="34" viewBox="0 0 36 36" fill="none" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <linearGradient id="holidayPointerGrad" x1="4" y1="3" x2="26" y2="28" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stop-color="#e04868"/>
            <stop offset="50%" stop-color="#fff4dc"/>
            <stop offset="100%" stop-color="#c93844"/>
          </linearGradient>
        </defs>
        <path d="M5.5 3.5L26 16.5L16.2 18.6L11.5 28L5.5 3.5Z" fill="url(#holidayPointerGrad)" stroke="#4a1d14" stroke-width="1.8" stroke-linejoin="round"/>
        <path class="holiday-star" d="M24.5 17.5L26.2 21.1L30.1 21.6L27.2 24.3L27.9 28.2L24.5 26.3L21.1 28.2L21.8 24.3L18.9 21.6L22.8 21.1L24.5 17.5Z" fill="#ffd15c" stroke="#5e2318" stroke-width="1.2" stroke-linejoin="round"/>
        <circle cx="11.5" cy="9.5" r="1.4" fill="#ffe680"/>
        <circle cx="16.5" cy="14" r="1.2" fill="#ff8fa3"/>
      </svg>
    `;
    document.body.appendChild(customCursor);

    const updateCustomCursorVisual = (mode: 'default' | 'active' | 'grab'): void => {
      const starEl = customCursor.querySelector('.holiday-star') as SVGPathElement | null;
      if (!starEl) return;

      if (mode === 'grab') {
        starEl.setAttribute('fill', '#ff758f');
        customCursor.style.transform = 'translate(-5px,-4px) scale(1.14)';
        customCursor.style.filter = 'drop-shadow(0 4px 12px rgba(255,117,143,0.65))';
      } else if (mode === 'active') {
        starEl.setAttribute('fill', '#6ee7a8');
        customCursor.style.transform = 'translate(-5px,-4px) scale(1.06)';
        customCursor.style.filter = 'drop-shadow(0 4px 12px rgba(110,231,168,0.6))';
      } else {
        starEl.setAttribute('fill', '#ffd15c');
        customCursor.style.transform = 'translate(-5px,-4px) scale(1)';
        customCursor.style.filter = 'drop-shadow(0 4px 10px rgba(255,196,88,0.45))';
      }
    };

    const handleWindowPointerMoveCursor = (e: PointerEvent): void => {
      const target = e.target as HTMLElement | null;
      const isOverCanvas = target === canvas;

      if (!isOverCanvas) {
        customCursor.style.display = 'none';
        canvas.style.cursor = '';
        return;
      }

      canvas.style.cursor = 'none';
      customCursor.style.display = 'block';
      customCursor.style.left = `${e.clientX}px`;
      customCursor.style.top = `${e.clientY}px`;

      if (isDraggingObject || isDraggingRoomDecor) {
        updateCustomCursorVisual('grab');
      } else if (selectedDecorItem || gardenPreviewEnabled || gardenHousePreviewEnabled) {
        updateCustomCursorVisual('active');
      } else {
        updateCustomCursorVisual('default');
      }
    };

    const handleWindowPointerLeaveCursor = (): void => {
      customCursor.style.display = 'none';
      canvas.style.cursor = '';
    };

    window.addEventListener('pointermove', handleWindowPointerMoveCursor);
    document.addEventListener('pointerleave', handleWindowPointerLeaveCursor);

    // DIALOGUE OVERLAY

    this.dialogueOverlay = new DialogueOverlay();
    this.uiManager.addModal(this.dialogueOverlay.element);

    let chatIndex = 0;
    let firstHouseDialogueShown = false;
    let firstRoomDialogueShown = false;

    this.uiManager.setActionHandler('dialogue', () => {
      if (this.uiManager.getCurrentSection() !== 'editor') {
        this.uiManager.navigate('editor');
      }

      if (this.dialogueOverlay.isOpen()) {
        this.dialogueOverlay.close();
        return;
      }

      const seq = DIALOGUE_CATALOG[chatIndex % DIALOGUE_CATALOG.length]!;
      chatIndex++;
      this.dialogueOverlay.show(seq, true);
    });

    // SCENE TRANSITION OVERLAY

    const transitionOverlay = document.createElement('div');
    transitionOverlay.className = 'atelier-scene-transition';

    const transitionLabel = document.createElement('div');
    transitionLabel.className = 'atelier-scene-transition__label';

    const transitionSub = document.createElement('div');
    transitionSub.className = 'atelier-scene-transition__sub';

    transitionOverlay.append(transitionLabel, transitionSub);
    this.uiManager.addModal(transitionOverlay);

    let transitionTimer: ReturnType<typeof setTimeout> | null = null;
    let transitionEndTimer: ReturnType<typeof setTimeout> | null = null;
    let welcomeTimer: ReturnType<typeof setTimeout> | null = null;

    const runSceneTransition = (
      title: string,
      subtitle: string,
      onMidpoint: () => void,
    ): void => {
      if (transitionTimer) clearTimeout(transitionTimer);
      if (transitionEndTimer) clearTimeout(transitionEndTimer);

      transitionLabel.textContent = title;
      transitionSub.textContent = subtitle;
      transitionOverlay.classList.add('is-active');

      transitionTimer = setTimeout(() => {
        onMidpoint();
        transitionEndTimer = setTimeout(() => {
          transitionOverlay.classList.remove('is-active');
        }, 120);
      }, 220);
    };

    // WORLD & CAMERA

    this.application.stage.addChild(this.world);

    this.camera = new CameraController(
      this.world,
      canvas,
      () => ({
        width: this.application.renderer.screen.width,
        height: this.application.renderer.screen.height,
      }),
    );

    const screen = this.application.renderer.screen;

    this.romanticHoliday = new RomanticHolidaySystem(
      this.application.ticker,
      screen.width,
      screen.height,
      42,
    );
    this.snowfall = new SnowfallSystem(
      this.application.ticker,
      screen.width,
      screen.height,
      165,
    );
    this.application.stage.addChild(this.romanticHoliday.container, this.snowfall.container);

    const triggerGridRomanticBurst = (position: GridPosition): void => {
      const s = this.application.renderer.screen;
      const worldPos = getActiveCoordinates().gridToScreen(
        position.column,
        position.row,
        s.width,
        s.height,
      );
      const screenPos = this.camera.worldToScreen(worldPos.x, worldPos.y);
      this.romanticHoliday.spawnRomanticBurst(screenPos.x, screenPos.y - 10, 14);
    };

    this.placement = new PlacementSystem(
      this.gardenContainer,
      this.coordinates,
      [defaultTexture],
      this.application.ticker,
    );

    this.housePreview = new GardenHouse(
      'preview',
      this.coordinates,
      HOUSE_TEMPLATES[0]!,
      { column: 0, row: 0 },
      this.application.ticker,
      { isPreview: true },
    );
    this.housePreview.setVisible(false);
    this.placement.getPreviewLayer().addChild(this.housePreview.container);

    this.presetWorldBuilder = new PresetWorldBuilder({
      coordinates: this.coordinates,
      grid: this.grid,
      gardenContainer: this.gardenContainer,
      placedObjectLayer: this.placement.getPlacedObjectLayer(),
      ticker: this.application.ticker,
      placedHouses: this.placedHouses,
      onEnterHouseArch: (houseInstance) => {
        if (this.viewMode === 'garden' && toolMode !== 'houses') {
          enterArchitecturalView(houseInstance);
        }
      },
      onMissionCompleted: (mission) => {
        triggerGridRomanticBurst(mission.targetPosition);
        this.dialogueOverlay.show({
          id: `discovery-${mission.id}`,
          title: 'Keşif Tamamlandı',
          category: 'holiday-magic',
          categoryLabel: 'Keşif',
          icon: '✨',
          side: 'right',
          lines: [
            {
              speaker: 'Ali',
              mood: 'excited',
              text: `“${mission.title}” keşfedildi! ${mission.description}`,
            },
          ],
        });
      },
    });

    let selectedGardenObjectId: PlaceableObjectId = DEFAULT_OBJECT_ID;
    let selectedInteriorObjectId: PlaceableObjectId = DEFAULT_INTERIOR_OBJECT_ID;
    let selectedDecorItem: InteriorItemDefinition | null = null;
    let gardenPreviewEnabled = false;
    let gardenHousePreviewEnabled = false;
    let activeDecorCategory: InteriorCategory = 'all';
    let activeRoomSection: RoomPanelSection = 'items';
    let toolMode: EditorToolMode = 'objects';
    let selectedTerrain: TerrainType = 'snow';
    let selectedHouseTemplate: HouseTemplate = HOUSE_TEMPLATES[0]!;
    let currentRoomHouseTemplate: HouseTemplate | null = null;
    let currentRoomHouseInstanceId: string | null = null;

    const getCurrentSelectedObjectId = (): PlaceableObjectId =>
      this.viewMode === 'room-detail'
        ? selectedInteriorObjectId
        : selectedGardenObjectId;

    const applySelectedObject = (
      targetPlacement: PlacementSystem,
      objectId: PlaceableObjectId,
    ): void => {
      const catalogItem = OBJECT_CATALOG.find((item) => item.id === objectId);
      const textureList = textures.get(objectId);

      if (!catalogItem || !textureList) {
        return;
      }

      const isCenteredIso = catalogItem.assetPath === null;

      targetPlacement.setSelectedObject(
        textureList,
        catalogItem.decorationStyle,
        catalogItem.scale,
        catalogItem.footprint,
        catalogItem.placementLayer,
        isCenteredIso,
      );
    };

    applySelectedObject(this.placement, selectedGardenObjectId);

    const getActivePlacement = (): PlacementSystem =>
      this.activeRoomScene ? this.activeRoomScene.placement : this.placement;

    const getActiveCoordinates = (): IsometricCoordinates => {
      if (this.viewMode === 'room-detail' && this.activeRoomScene) {
        return this.activeRoomScene.coordinates;
      }
      if (this.viewMode === 'house-arch' && this.activeArchScene) {
        return this.activeArchScene.coordinates;
      }
      return this.coordinates;
    };

    const clearAllPreviews = (): void => {
      const s = this.application.renderer.screen;
      this.placement.updatePreview(null, s.width, s.height);
      this.activeRoomScene?.placement.updatePreview(null, s.width, s.height);
      this.activeRoomScene?.decoration.updatePreview(null, null, s.width, s.height);
      this.housePreview.setVisible(false);
    };

    const clearFreeRoamPreview = (): void => {
      const s = this.application.renderer.screen;
      gardenPreviewEnabled = false;
      gardenHousePreviewEnabled = false;
      selectedDecorItem = null;
      this.placement.updatePreview(null, s.width, s.height);
      this.activeRoomScene?.placement.updatePreview(null, s.width, s.height);
      this.activeRoomScene?.decoration.updatePreview(null, null, s.width, s.height);
      this.housePreview.setVisible(false);
      updateCustomCursorVisual('default');
    };

    // SCENE LAYOUT UPDATE

    const updateSceneLayout = (): void => {
      const s = this.application.renderer.screen;

      if (this.viewMode === 'house-arch' && this.activeArchScene) {
        this.activeArchScene.resize(s.width, s.height);
        this.activeArchScene.setHoveredPosition(hoveredTile);
        this.romanticHoliday.resize(s.width, s.height);
        return;
      }

      if (this.viewMode === 'room-detail' && this.activeRoomScene) {
        this.activeRoomScene.resize(s.width, s.height);
        this.activeRoomScene.setHoveredTile(hoveredTile, s.width, s.height);
        this.activeRoomScene.placement.updatePreview(null, s.width, s.height);

        if (selectedDecorItem && !isDraggingRoomDecor) {
          this.activeRoomScene.decoration.updatePreview(
            selectedDecorItem,
            hoveredTile,
            s.width,
            s.height,
          );
        } else {
          this.activeRoomScene.decoration.updatePreview(null, null, s.width, s.height);
        }
        this.romanticHoliday.resize(s.width, s.height);
        return;
      }

      // Garden mode
      this.grid.resize(s.width, s.height);
      this.presetWorldBuilder.resize(s.width, s.height);

      for (const house of this.placedHouses) {
        house.updatePosition(s.width, s.height);
      }

      if (!isDraggingObject) {
        this.placement.refreshObjectPositions(s.width, s.height);
      }

      this.grid.setHoveredTile(hoveredTile, s.width, s.height);

      if (
        toolMode === 'objects' &&
        gardenPreviewEnabled &&
        !isDraggingObject &&
        !isPaintingFoundation &&
        !isPaintingTerrain
      ) {
        this.placement.updatePreview(hoveredTile, s.width, s.height);
      } else {
        this.placement.updatePreview(null, s.width, s.height);
      }

      if (toolMode === 'houses' && gardenHousePreviewEnabled && hoveredTile) {
        this.housePreview.setGridPosition(hoveredTile, s.width, s.height);
        this.housePreview.setPlacementValid(
          canPlaceHouseAt(hoveredTile, selectedHouseTemplate),
        );
        this.housePreview.setVisible(true);
      } else {
        this.housePreview.setVisible(false);
      }

      this.snowfall.resize(s.width, s.height);
      this.romanticHoliday.resize(s.width, s.height);
    };

    const resetCamera = (): void => {
      this.world.position.set(0, 0);
      this.world.scale.set(1);
    };

    // UNIFIED CATALOG PANEL

    const drawer = document.createElement('div');
    drawer.className = 'atelier-drawer';

    const drawerBar = document.createElement('div');
    drawerBar.className = 'atelier-drawer__bar';

    const drawerTabs = document.createElement('div');
    drawerTabs.className = 'atelier-drawer__tabs';

    const objectsTabBtn = document.createElement('button');
    objectsTabBtn.type = 'button';
    objectsTabBtn.className = 'atelier-drawer__tab is-active';
    objectsTabBtn.textContent = 'Nesneler';

    const terrainTabBtn = document.createElement('button');
    terrainTabBtn.type = 'button';
    terrainTabBtn.className = 'atelier-drawer__tab';
    terrainTabBtn.textContent = 'Zemin';

    const housesTabBtn = document.createElement('button');
    housesTabBtn.type = 'button';
    housesTabBtn.className = 'atelier-drawer__tab';
    housesTabBtn.textContent = 'Evler';

    drawerTabs.append(objectsTabBtn, terrainTabBtn, housesTabBtn);

    const drawerActions = document.createElement('div');
    drawerActions.className = 'atelier-drawer__tabs';

    const dockLeftBtn = document.createElement('button');
    dockLeftBtn.type = 'button';
    dockLeftBtn.className = 'atelier-drawer__toggle';
    dockLeftBtn.textContent = '⇤ Sol';
    dockLeftBtn.title = 'Sola Yasla';
    dockLeftBtn.hidden = true;

    const dockRightBtn = document.createElement('button');
    dockRightBtn.type = 'button';
    dockRightBtn.className = 'atelier-drawer__toggle';
    dockRightBtn.textContent = 'Sağ ⇥';
    dockRightBtn.title = 'Sağa Yasla';
    dockRightBtn.hidden = true;

    const rotateLeftBtn = document.createElement('button');
    rotateLeftBtn.type = 'button';
    rotateLeftBtn.className = 'atelier-drawer__toggle';
    rotateLeftBtn.textContent = '↺ Q';
    rotateLeftBtn.title = '90° Sola Döndür (Q)';

    const rotateRightBtn = document.createElement('button');
    rotateRightBtn.type = 'button';
    rotateRightBtn.className = 'atelier-drawer__toggle';
    rotateRightBtn.textContent = '↻ R';
    rotateRightBtn.title = '90° Sağa Döndür (R)';

    const drawerToggleBtn = document.createElement('button');
    drawerToggleBtn.type = 'button';
    drawerToggleBtn.className = 'atelier-drawer__toggle';
    drawerToggleBtn.textContent = 'Gizle ▾';

    const drawerBody = document.createElement('div');
    drawerBody.className = 'atelier-drawer__body';

    // CLEAN INTERIOR-ONLY CATALOG PANEL

    const decorBox = document.createElement('div');
    decorBox.className = 'atelier-decor-box';
    decorBox.hidden = true;
    decorBox.style.cssText = 'display:flex;flex-direction:column;gap:8px;';

    const modeHeaderRow = document.createElement('div');
    modeHeaderRow.style.cssText =
      'display:flex;align-items:center;justify-content:space-between;gap:6px;';

    const sectionSwitch = document.createElement('div');
    sectionSwitch.style.cssText = 'display:flex;align-items:center;gap:4px;';

    const sectionItemsBtn = document.createElement('button');
    sectionItemsBtn.type = 'button';
    sectionItemsBtn.className = 'atelier-drawer__tab is-active';
    sectionItemsBtn.textContent = 'Eşyalar';

    const sectionStyleBtn = document.createElement('button');
    sectionStyleBtn.type = 'button';
    sectionStyleBtn.className = 'atelier-drawer__tab';
    sectionStyleBtn.textContent = 'Ortam';

    sectionSwitch.append(sectionItemsBtn, sectionStyleBtn);

    const actionButtonsGroup = document.createElement('div');
    actionButtonsGroup.style.cssText = 'display:flex;align-items:center;gap:4px;';

    const roamBtn = document.createElement('button');
    roamBtn.type = 'button';
    roamBtn.className = 'atelier-drawer__toggle';
    roamBtn.textContent = 'Gezin';
    roamBtn.title = 'Önizlemeyi kapat ve serbest gezin (Esc)';
    roamBtn.addEventListener('click', () => {
      clearFreeRoamPreview();
      renderDecorList();
    });

    const deleteDecorBtn = document.createElement('button');
    deleteDecorBtn.type = 'button';
    deleteDecorBtn.className = 'atelier-drawer__toggle';
    deleteDecorBtn.textContent = 'Sil';
    deleteDecorBtn.title = 'Seçili oda eşyasını sil (Delete)';
    deleteDecorBtn.disabled = true;
    deleteDecorBtn.style.opacity = '0.5';
    deleteDecorBtn.addEventListener('click', () => {
      const s = this.application.renderer.screen;
      this.activeRoomScene?.decoration.deleteSelected(s.width, s.height);
    });

    const clearDecorBtn = document.createElement('button');
    clearDecorBtn.type = 'button';
    clearDecorBtn.className = 'atelier-drawer__toggle';
    clearDecorBtn.textContent = 'Temizle';
    clearDecorBtn.title = 'Odadaki tüm yerleşik eşyaları temizle';
    clearDecorBtn.addEventListener('click', () => {
      const s = this.application.renderer.screen;
      this.activeRoomScene?.decoration.clearItems(s.width, s.height);
    });

    actionButtonsGroup.append(roamBtn, deleteDecorBtn, clearDecorBtn);
    modeHeaderRow.append(sectionSwitch, actionButtonsGroup);

    const selectedInfoLine = document.createElement('div');
    selectedInfoLine.style.cssText =
      'font-size:11px;color:#e7cfa6;padding:4px 8px;border-radius:8px;background:rgba(18,10,6,0.45);border:1px solid rgba(235,180,106,0.18);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;';

    const syncDeleteButtonState = (): void => {
      const hasSelected = Boolean(this.activeRoomScene?.decoration.getSelectedItem());
      deleteDecorBtn.disabled = !hasSelected;
      deleteDecorBtn.style.opacity = hasSelected ? '1' : '0.45';
    };

    // 1. Bölüm: İç Mekân Eşyaları
    const itemsPane = document.createElement('div');
    itemsPane.style.cssText = 'display:flex;flex-direction:column;gap:8px;';

    const decorCatRow = document.createElement('div');
    decorCatRow.className = 'toolbar-categories';

    const decorListRow = document.createElement('div');
    decorListRow.style.cssText =
      'display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px;max-height:220px;overflow-y:auto;padding-right:2px;';

    const updateSelectedInfo = (): void => {
      const placedSelected = this.activeRoomScene?.decoration.getSelectedItem();
      if (placedSelected) {
        selectedInfoLine.textContent = `Seçili: ${placedSelected.item.name} • Sürükle veya Sil`;
        syncDeleteButtonState();
        return;
      }

      syncDeleteButtonState();
      if (!selectedDecorItem) {
        selectedInfoLine.textContent = 'Gezinme modu • Önizleme kapalı (Eşya seç veya Esc)';
        return;
      }
      selectedInfoLine.textContent = `Önizleme: ${selectedDecorItem.name} • Karoya bırak`;
    };

    const renderDecorList = (): void => {
      decorListRow.replaceChildren();
      updateSelectedInfo();

      const filtered =
        activeDecorCategory === 'all'
          ? INTERIOR_CATALOG
          : INTERIOR_CATALOG.filter((i) => i.category === activeDecorCategory);

      for (const item of filtered) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'toolbar-object-button';
        btn.style.cssText =
          'width:100%;text-align:left;padding:7px 9px;font-size:11px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;';
        btn.textContent = item.name;
        btn.title = item.name;
        const isCurrent = selectedDecorItem?.id === item.id;
        btn.classList.toggle('is-active', isCurrent);
        btn.addEventListener('click', () => {
          const s = this.application.renderer.screen;
          if (isCurrent) {
            selectedDecorItem = null;
            this.activeRoomScene?.decoration.updatePreview(null, null, s.width, s.height);
            updateCustomCursorVisual('default');
          } else {
            selectedDecorItem = item;
            this.activeRoomScene?.decoration.selectItem(null, s.width, s.height);
            this.activeRoomScene?.placement.updatePreview(null, s.width, s.height);
            this.activeRoomScene?.decoration.updatePreview(item, hoveredTile, s.width, s.height);
            updateCustomCursorVisual('active');
          }
          renderDecorList();
        });
        decorListRow.appendChild(btn);
      }
    };

    for (const cat of DECOR_CATEGORIES) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'toolbar-category-button';
      btn.textContent = cat.label;
      btn.classList.toggle('is-active', activeDecorCategory === cat.id);
      btn.addEventListener('click', () => {
        activeDecorCategory = cat.id;
        for (const el of decorCatRow.querySelectorAll('button')) {
          el.classList.toggle('is-active', el === btn);
        }
        renderDecorList();
      });
      decorCatRow.appendChild(btn);
    }

    itemsPane.append(decorCatRow, decorListRow);

    // 2. Bölüm: Oda Ortamı
    const stylePane = document.createElement('div');
    stylePane.hidden = true;
    stylePane.style.cssText = 'display:flex;flex-direction:column;gap:7px;';

    const makeFieldRow = (labelText: string, control: HTMLElement): HTMLDivElement => {
      const row = document.createElement('div');
      row.style.cssText =
        'display:flex;align-items:center;justify-content:space-between;gap:8px;padding:6px 9px;border-radius:10px;background:rgba(18,10,6,0.45);border:1px solid rgba(235,180,106,0.18);';
      const lbl = document.createElement('span');
      lbl.textContent = labelText;
      lbl.style.cssText = 'font-size:11px;font-weight:600;color:#e6cfa8;';
      control.style.flex = '1';
      control.style.maxWidth = '175px';
      row.append(lbl, control);
      return row;
    };

    const selectStyle =
      'background:#2b1910;color:#fff2dc;border:1px solid rgba(255,214,155,0.35);border-radius:9px;padding:5px 8px;font:inherit;font-size:11px;cursor:pointer;';

    const wallSelect = document.createElement('select');
    wallSelect.setAttribute('style', selectStyle);
    for (const w of WALL_FINISH_OPTIONS) {
      const opt = document.createElement('option');
      opt.value = w.id;
      opt.textContent = w.name;
      wallSelect.appendChild(opt);
    }
    wallSelect.addEventListener('change', () => {
      const wOpt = WALL_FINISH_OPTIONS.find((item) => item.id === wallSelect.value);
      if (wOpt && this.activeRoomScene) {
        this.activeRoomScene.setWallStyle(wOpt.wallColor, wOpt.accentColor);
      }
    });

    const floorSelect = document.createElement('select');
    floorSelect.setAttribute('style', selectStyle);
    for (const f of FLOOR_FINISH_OPTIONS) {
      const opt = document.createElement('option');
      opt.value = f.id;
      opt.textContent = f.name;
      floorSelect.appendChild(opt);
    }
    floorSelect.addEventListener('change', () => {
      const fOpt = FLOOR_FINISH_OPTIONS.find((item) => item.id === floorSelect.value);
      if (fOpt && this.activeRoomScene) {
        const mappedTerrain = FLOOR_PATTERN_TO_TERRAIN[fOpt.pattern] ?? 'wood';
        this.activeRoomScene.setFloorStyle(mappedTerrain);
      }
    });

    const lightSelect = document.createElement('select');
    lightSelect.setAttribute('style', selectStyle);
    const lightModes: ReadonlyArray<{ value: RoomLightingMode; label: string }> = [
      { value: 'daylight', label: 'Gündüz' },
      { value: 'cozy-evening', label: 'Sıcak Akşam' },
      { value: 'holiday-glow', label: 'Yılbaşı Loş' },
    ];
    for (const m of lightModes) {
      const opt = document.createElement('option');
      opt.value = m.value;
      opt.textContent = m.label;
      lightSelect.appendChild(opt);
    }
    lightSelect.addEventListener('change', () => {
      const mode = lightSelect.value as RoomLightingMode;
      this.activeRoomScene?.setLightingMode(mode);
      this.romanticHoliday.setRoomLighting(mode);
    });

    stylePane.append(
      makeFieldRow('Duvar', wallSelect),
      makeFieldRow('Zemin', floorSelect),
      makeFieldRow('Işık', lightSelect),
    );

    const setRoomSection = (section: RoomPanelSection): void => {
      activeRoomSection = section;
      sectionItemsBtn.classList.toggle('is-active', section === 'items');
      sectionStyleBtn.classList.toggle('is-active', section === 'room-style');
      itemsPane.style.display = section === 'items' ? 'flex' : 'none';
      stylePane.style.display = section === 'room-style' ? 'flex' : 'none';
    };

    sectionItemsBtn.addEventListener('click', () => setRoomSection('items'));
    sectionStyleBtn.addEventListener('click', () => setRoomSection('room-style'));

    renderDecorList();
    decorBox.append(modeHeaderRow, selectedInfoLine, itemsPane, stylePane);

    const setGardenToolbarsVisible = (visible: boolean): void => {
      if (!visible) {
        this.toolbar.element.hidden = true;
        this.terrainToolbar.element.hidden = true;
        this.houseToolbar.element.hidden = true;
        this.toolbar.element.style.display = 'none';
        this.terrainToolbar.element.style.display = 'none';
        this.houseToolbar.element.style.display = 'none';
        return;
      }

      this.toolbar.element.hidden = toolMode !== 'objects';
      this.terrainToolbar.element.hidden = toolMode !== 'terrain';
      this.houseToolbar.element.hidden = toolMode !== 'houses';
      this.toolbar.element.style.display = toolMode === 'objects' ? 'flex' : 'none';
      this.terrainToolbar.element.style.display = toolMode === 'terrain' ? 'flex' : 'none';
      this.houseToolbar.element.style.display = toolMode === 'houses' ? 'flex' : 'none';
    };

    const setToolMode = (mode: EditorToolMode): void => {
      if (this.viewMode === 'room-detail') {
        toolMode = 'objects';
        objectsTabBtn.classList.add('is-active');
        terrainTabBtn.classList.remove('is-active');
        housesTabBtn.classList.remove('is-active');
        setGardenToolbarsVisible(false);
        decorBox.hidden = false;
        decorBox.style.display = 'flex';
        rotateLeftBtn.hidden = false;
        rotateRightBtn.hidden = false;
        clearAllPreviews();
        return;
      }

      toolMode = mode;
      objectsTabBtn.classList.toggle('is-active', mode === 'objects');
      terrainTabBtn.classList.toggle('is-active', mode === 'terrain');
      housesTabBtn.classList.toggle('is-active', mode === 'houses');

      setGardenToolbarsVisible(true);
      decorBox.hidden = true;
      decorBox.style.display = 'none';

      const showRotate = mode === 'objects';
      rotateLeftBtn.hidden = !showRotate;
      rotateRightBtn.hidden = !showRotate;

      clearAllPreviews();
    };

    const applyDockPosition = (side: 'left' | 'right'): void => {
      if (this.viewMode !== 'room-detail') return;
      drawer.style.setProperty('top', '80px', 'important');
      drawer.style.setProperty('bottom', 'auto', 'important');
      if (side === 'left') {
        drawer.style.setProperty('left', '16px', 'important');
        drawer.style.setProperty('right', 'auto', 'important');
      } else {
        drawer.style.setProperty('right', '16px', 'important');
        drawer.style.setProperty('left', 'auto', 'important');
      }
    };

    const syncDrawerForView = (mode: ViewMode): void => {
      drawer.hidden = false;
      drawer.classList.remove('is-collapsed');
      drawerToggleBtn.textContent = 'Gizle ▾';
      this.uiManager.layout.toolPanel.hidden = false;

      if (mode === 'room-detail') {
        updateSelectedInfo();
        objectsTabBtn.hidden = false;
        objectsTabBtn.textContent = 'Oda';
        objectsTabBtn.style.whiteSpace = 'nowrap';
        terrainTabBtn.hidden = true;
        housesTabBtn.hidden = true;
        rotateLeftBtn.hidden = false;
        rotateRightBtn.hidden = false;
        dockLeftBtn.hidden = false;
        dockRightBtn.hidden = false;

        setGardenToolbarsVisible(false);
        decorBox.hidden = false;
        decorBox.style.display = 'flex';
        setRoomSection(activeRoomSection);

        drawer.style.cssText =
          'display: block !important; visibility: visible !important; opacity: 1 !important; position: fixed !important; top: 80px !important; right: 16px !important; bottom: auto !important; left: auto !important; width: 320px !important; max-width: calc(100vw - 32px) !important; max-height: calc(100vh - 172px) !important; overflow-y: auto !important; z-index: 90 !important; transform: none !important;';
        document.body.appendChild(drawer);
        drawerBar.style.cursor = 'grab';
        drawerBar.title = 'Başlıktan sürükleyerek taşıyabilirsin';
      } else {
        objectsTabBtn.hidden = false;
        objectsTabBtn.textContent = 'Nesneler';
        objectsTabBtn.style.whiteSpace = '';
        terrainTabBtn.hidden = false;
        housesTabBtn.hidden = false;
        dockLeftBtn.hidden = true;
        dockRightBtn.hidden = true;
        decorBox.hidden = true;
        decorBox.style.display = 'none';

        drawer.style.cssText = '';
        drawerBar.style.cursor = '';
        drawerBar.title = '';

        setToolMode(toolMode);
      }
    };

    dockLeftBtn.addEventListener('click', () => applyDockPosition('left'));
    dockRightBtn.addEventListener('click', () => applyDockPosition('right'));

    let isDraggingDrawer = false;
    let dragOffsetX = 0;
    let dragOffsetY = 0;

    drawerBar.addEventListener('pointerdown', (e: PointerEvent) => {
      if (this.viewMode !== 'room-detail') return;
      if ((e.target as HTMLElement)?.closest('button')) return;
      const rect = drawer.getBoundingClientRect();
      isDraggingDrawer = true;
      dragOffsetX = e.clientX - rect.left;
      dragOffsetY = e.clientY - rect.top;
      drawer.style.setProperty('left', `${rect.left}px`, 'important');
      drawer.style.setProperty('top', `${rect.top}px`, 'important');
      drawer.style.setProperty('right', 'auto', 'important');
      drawer.style.setProperty('bottom', 'auto', 'important');
      drawerBar.style.cursor = 'grabbing';
      drawerBar.setPointerCapture(e.pointerId);
    });

    drawerBar.addEventListener('pointermove', (e: PointerEvent) => {
      if (!isDraggingDrawer) return;
      const maxX = Math.max(8, window.innerWidth - drawer.offsetWidth - 8);
      const maxY = Math.max(8, window.innerHeight - drawer.offsetHeight - 84);
      const nextX = Math.min(maxX, Math.max(8, e.clientX - dragOffsetX));
      const nextY = Math.min(maxY, Math.max(8, e.clientY - dragOffsetY));
      drawer.style.setProperty('left', `${nextX}px`, 'important');
      drawer.style.setProperty('top', `${nextY}px`, 'important');
    });

    const stopDrawerDrag = (e: PointerEvent): void => {
      if (!isDraggingDrawer) return;
      isDraggingDrawer = false;
      drawerBar.style.cursor = 'grab';
      if (drawerBar.hasPointerCapture(e.pointerId)) {
        drawerBar.releasePointerCapture(e.pointerId);
      }
    };

    drawerBar.addEventListener('pointerup', stopDrawerDrag);
    drawerBar.addEventListener('pointercancel', stopDrawerDrag);

    const triggerRotate = (delta: 1 | -1): void => {
      if (this.viewMode === 'house-arch') return;
      const s = this.application.renderer.screen;

      if (this.viewMode === 'room-detail' && this.activeRoomScene) {
        this.activeRoomScene.placement.updatePreview(null, s.width, s.height);
        this.activeRoomScene.decoration.rotateSelectedOrPreview(
          delta,
          hoveredTile,
          s.width,
          s.height,
        );
        return;
      }

      if (this.viewMode === 'garden' && toolMode !== 'objects') return;
      gardenPreviewEnabled = true;
      getActivePlacement().rotate(delta, hoveredTile, s.width, s.height);
    };

    rotateLeftBtn.addEventListener('click', () => triggerRotate(-1));
    rotateRightBtn.addEventListener('click', () => triggerRotate(1));

    drawerActions.append(
      dockLeftBtn,
      dockRightBtn,
      rotateLeftBtn,
      rotateRightBtn,
      drawerToggleBtn,
    );
    drawerBar.append(drawerTabs, drawerActions);

    const expandDrawer = (): void => {
      drawer.classList.remove('is-collapsed');
      drawerToggleBtn.textContent = 'Gizle ▾';
    };

    objectsTabBtn.addEventListener('click', () => {
      expandDrawer();
      setToolMode('objects');
    });

    terrainTabBtn.addEventListener('click', () => {
      if (this.viewMode !== 'garden') return;
      expandDrawer();
      setToolMode('terrain');
    });

    housesTabBtn.addEventListener('click', () => {
      if (this.viewMode !== 'garden') return;
      expandDrawer();
      setToolMode('houses');
    });

    drawerToggleBtn.addEventListener('click', () => {
      const collapsed = drawer.classList.toggle('is-collapsed');
      drawerToggleBtn.textContent = collapsed ? 'Katalog ▴' : 'Gizle ▾';
    });

    // VIEW TRANSITIONS

    const openArchitecturalViewForTemplate = (
      houseInstanceId: string,
      template: HouseTemplate,
    ): void => {
      runSceneTransition(template.name, 'Mimari Bakış • Oda Seç', () => {
        clearAllPreviews();
        const s = this.application.renderer.screen;
        this.grid.setHoveredTile(null, s.width, s.height);

        this.viewMode = 'house-arch';
        this.activeRoomScene = null;
        this.activeArchScene = new HouseArchitecturalScene(
          houseInstanceId,
          template,
        );
        hoveredTile = null;

        this.application.renderer.background.color = GAME_CONFIG.renderer.backgroundColor;

        this.interiorContainer.removeChildren();
        this.interiorContainer.addChild(this.activeArchScene.container);

        this.gardenContainer.visible = false;
        this.interiorContainer.visible = true;
        this.snowfall.container.visible = false;
        this.romanticHoliday.container.visible = true;
        this.romanticHoliday.setSceneMode('house-arch');

        this.plotSizeControls.element.hidden = true;
        sceneHeader.hidden = false;
        backToArchBtn.hidden = true;
        sceneHeaderTitle.textContent = `${template.name} • Mimari Bakış`;

        resetCamera();
        this.uiManager.navigate('editor');
        syncDrawerForView('house-arch');
        drawer.hidden = true;
        updateSceneLayout();
      });
    };

    const enterArchitecturalView = (houseInstance: GardenHouse): void => {
      openArchitecturalViewForTemplate(
        houseInstance.instanceId,
        houseInstance.getHouse(),
      );
    };

    const enterRoomDetail = (
      houseInstanceId: string,
      house: HouseTemplate,
      room: RoomTemplate,
    ): void => {
      runSceneTransition(room.name, `${house.name} • Detaylı Bakış`, () => {
        clearAllPreviews();
        selectedDecorItem = null;
        currentRoomHouseInstanceId = houseInstanceId;
        currentRoomHouseTemplate = house;

        const roomKey = `${houseInstanceId}:${room.id}`;
        let scene = this.roomScenes.get(roomKey);

        if (!scene) {
          scene = new RoomScene(
            house,
            room,
            defaultInteriorTexture,
            this.application.ticker,
            undefined,
            () => updateSelectedInfo(),
          );
          this.roomScenes.set(roomKey, scene);
        }

        this.viewMode = 'room-detail';
        this.activeRoomScene = scene;
        hoveredTile = null;

        this.application.renderer.background.color = GAME_CONFIG.renderer.backgroundColor;

        this.interiorContainer.removeChildren();
        this.interiorContainer.addChild(scene.container);

        this.gardenContainer.visible = false;
        this.interiorContainer.visible = true;
        this.snowfall.container.visible = false;
        this.romanticHoliday.container.visible = true;
        this.romanticHoliday.setSceneMode('room-detail');

        selectedInteriorObjectId = this.toolbar.setScope(
          'interior',
          selectedInteriorObjectId,
        );

        this.plotSizeControls.element.hidden = true;
        sceneHeader.hidden = false;
        backToArchBtn.hidden = false;
        sceneHeaderTitle.textContent = `${house.name} • ${room.name}`;

        applySelectedObject(scene.placement, selectedInteriorObjectId);
        resetCamera();

        this.uiManager.navigate('editor');
        syncDrawerForView('room-detail');
        renderDecorList();
        updateSceneLayout();
        this.progression.recordRoomEntered();

        if (!firstRoomDialogueShown) {
          firstRoomDialogueShown = true;
          const seq = DIALOGUE_SEQUENCES['first-room'];
          if (seq) {
            setTimeout(() => this.dialogueOverlay.show(seq), 280);
          }
        }
      });
    };

    const exitToGarden = (animated = true): void => {
      if (this.viewMode === 'garden') {
        return;
      }

      const performExit = (): void => {
        clearAllPreviews();
        gardenPreviewEnabled = false;
        gardenHousePreviewEnabled = false;
        this.viewMode = 'garden';
        this.activeArchScene = null;
        this.activeRoomScene = null;
        currentRoomHouseTemplate = null;
        currentRoomHouseInstanceId = null;
        hoveredTile = null;

        this.application.renderer.background.color = 0x241926;

        this.interiorContainer.removeChildren();
        this.interiorContainer.visible = false;
        this.gardenContainer.visible = true;
        this.snowfall.container.visible = true;
        this.romanticHoliday.container.visible = true;
        this.romanticHoliday.setSceneMode('garden');

        this.plotSizeControls.element.hidden = false;
        sceneHeader.hidden = true;

        selectedGardenObjectId = this.toolbar.setScope(
          'garden',
          selectedGardenObjectId,
        );
        applySelectedObject(this.placement, selectedGardenObjectId);
        resetCamera();
        this.uiManager.navigate('editor');
        syncDrawerForView('garden');
        this.uiManager.setToolPanel(drawer);
        updateSceneLayout();
      };

      if (animated) {
        runSceneTransition('Kış Bahçesi', 'The Winter Atelier', performExit);
      } else {
        performExit();
      }
    };

    // HOUSE PLACEMENT HELPERS

    const canPlaceHouseAt = (
      position: GridPosition,
      template: HouseTemplate,
    ): boolean => {
      const fp = template.gardenFootprint;

      for (let c = 0; c < fp.columns; c++) {
        for (let r = 0; r < fp.rows; r++) {
          const cell = {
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
    };

    const findHouseAt = (position: GridPosition): GardenHouse | null => {
      for (const house of this.placedHouses) {
        if (house.occupiesTile(position)) {
          return house;
        }
      }
      return null;
    };

    const placeHouseAt = (
      position: GridPosition,
      template: HouseTemplate,
    ): GardenHouse | null => {
      if (!canPlaceHouseAt(position, template)) {
        return null;
      }

      this.houseCounter++;
      const instanceId = `house-${this.houseCounter}`;
      const newHouse = new GardenHouse(
        instanceId,
        this.coordinates,
        template,
        position,
        this.application.ticker,
        {
          isPreview: false,
          onEnterHouse: (_h, id) => {
            if (this.viewMode !== 'garden' || toolMode === 'houses') {
              return;
            }
            const target = this.placedHouses.find((item) => item.instanceId === id);
            if (target) {
              enterArchitecturalView(target);
            }
          },
        },
      );

      const s = this.application.renderer.screen;
      newHouse.updatePosition(s.width, s.height);

      this.placement.getPlacedObjectLayer().addChild(newHouse.container);
      this.placedHouses.push(newHouse);
      this.progression.recordHousePlaced();

      if (!firstHouseDialogueShown) {
        firstHouseDialogueShown = true;
        const seq = DIALOGUE_SEQUENCES['first-house'];
        if (seq) {
          this.dialogueOverlay.show(seq);
        }
      }

      return newHouse;
    };

    // TOP HEADER FOR ARCHITECTURAL / ROOM VIEWS

    const sceneHeader = document.createElement('div');
    sceneHeader.className = 'atelier-room-header';
    sceneHeader.hidden = true;

    const sceneHeaderTitle = document.createElement('span');
    sceneHeaderTitle.className = 'atelier-room-header__title';

    const backToArchBtn = document.createElement('button');
    backToArchBtn.type = 'button';
    backToArchBtn.className = 'atelier-room-header__btn';
    backToArchBtn.textContent = '← Mimari Bakış';

    const backToGardenBtn = document.createElement('button');
    backToGardenBtn.type = 'button';
    backToGardenBtn.className = 'atelier-room-header__btn';
    backToGardenBtn.textContent = 'Bahçeye Dön';

    sceneHeader.append(
      sceneHeaderTitle,
      backToArchBtn,
      backToGardenBtn,
    );
    this.uiManager.addTopBarElement(sceneHeader);

    // POINTER STATE

    let hoveredTile: GridPosition | null = null;
    let isDraggingObject = false;
    let isDraggingRoomDecor = false;
    let isPaintingFoundation = false;
    let isErasingFoundation = false;
    let lastFoundationStrokePosition: GridPosition | null = null;
    let isPaintingTerrain = false;
    let isErasingTerrain = false;
    let lastTerrainStrokePosition: GridPosition | null = null;

    // TOOLBARS

    this.toolbar = new ObjectToolbar(
      (objectId) => {
        if (this.viewMode === 'room-detail') {
          return;
        }
        selectedGardenObjectId = objectId;
        gardenPreviewEnabled = true;
        setToolMode('objects');
        gardenPreviewEnabled = true;
        applySelectedObject(getActivePlacement(), objectId);
        const s = this.application.renderer.screen;
        getActivePlacement().updatePreview(hoveredTile, s.width, s.height);
        updateCustomCursorVisual('active');
      },
      DEFAULT_OBJECT_ID,
      'garden',
    );

    this.terrainToolbar = new TerrainToolbar((terrain) => {
      if (this.viewMode !== 'garden') return;
      selectedTerrain = terrain;
      setToolMode('terrain');
    });
    this.terrainToolbar.element.hidden = true;

    this.houseToolbar = new HouseToolbar((house) => {
      if (this.viewMode !== 'garden') return;
      selectedHouseTemplate = house;
      gardenHousePreviewEnabled = true;
      this.housePreview.setHouse(house);
      setToolMode('houses');
      gardenHousePreviewEnabled = true;
      if (hoveredTile) {
        const s = this.application.renderer.screen;
        this.housePreview.setGridPosition(hoveredTile, s.width, s.height);
        this.housePreview.setPlacementValid(canPlaceHouseAt(hoveredTile, house));
        this.housePreview.setVisible(true);
      }
      updateCustomCursorVisual('active');
    });
    this.houseToolbar.element.hidden = true;

    drawerBody.append(
      this.toolbar.element,
      this.terrainToolbar.element,
      this.houseToolbar.element,
      decorBox,
    );

    drawer.append(drawerBar, drawerBody);
    this.uiManager.setToolPanel(drawer);

    backToArchBtn.addEventListener('click', () => {
      const template =
        currentRoomHouseTemplate ?? this.activeRoomScene?.house ?? null;
      const instanceId =
        currentRoomHouseInstanceId ??
        this.activeArchScene?.houseInstanceId ??
        'quick-house';

      if (template) {
        openArchitecturalViewForTemplate(instanceId, template);
      } else {
        exitToGarden(true);
      }
    });

    backToGardenBtn.addEventListener('click', () => {
      exitToGarden(true);
    });

    // SCREENS (House, Missions, Gifts)

    this.houseScreen = new HouseScreen(
      (house, room) => {
        this.uiManager.navigate('editor');
        enterRoomDetail('quick-house', house, room);
      },
      () => {
        exitToGarden(false);
        this.uiManager.navigate('editor');
      },
    );

    this.missionsScreen = new MissionsScreen(
      this.progression,
      () => this.uiManager.navigate('editor'),
      () => this.uiManager.navigate('gifts'),
    );

    this.giftsScreen = new GiftsScreen(
      this.progression,
      () => this.uiManager.navigate('editor'),
    );

    this.uiManager.registerScreen(this.houseScreen);
    this.uiManager.registerScreen(this.missionsScreen);
    this.uiManager.registerScreen(this.giftsScreen);

    this.progression.onMissionComplete((mission, gift) => {
      this.dialogueOverlay.show({
        id: `reward-${mission.id}`,
        title: 'Görev Tamamlandı!',
        category: 'holiday-magic',
        categoryLabel: 'Yılbaşı',
        icon: '🎁',
        side: 'right',
        lines: [
          {
            speaker: 'Ali',
            mood: 'excited',
            text: `Harika! “${mission.title}” görevini tamamladın.${gift ? ` Hediye Koleksiyonu'nda “${gift.title}” açıldı!` : ''}`,
          },
        ],
      });
    });

    // PLOT SIZE CONTROLS

    this.plotSizeControls = new PlotSizeControls(
      () => this.coordinates.getGridSize(),
      (nextSize) => {
        if (
          this.viewMode !== 'garden' ||
          isDraggingObject ||
          isPaintingTerrain ||
          isPaintingFoundation
        ) {
          return false;
        }

        if (!this.placement.canResizeGrid(nextSize.columns, nextSize.rows)) {
          return false;
        }

        for (const house of this.placedHouses) {
          const pos = house.getGridPosition();
          const fp = house.getHouse().gardenFootprint;
          if (
            pos.column + fp.columns > nextSize.columns ||
            pos.row + fp.rows > nextSize.rows
          ) {
            return false;
          }
        }

        const changed = this.coordinates.setGridSize(
          nextSize.columns,
          nextSize.rows,
        );

        if (!changed) {
          return false;
        }

        hoveredTile = null;
        updateSceneLayout();
        this.plotSizeControls.refresh();

        return true;
      },
    );

    this.uiManager.addTopBarElement(this.plotSizeControls.element);

    // SCREEN TO GRID

    const getGridPosition = (
      event: PointerEvent | MouseEvent,
    ): GridPosition | null => {
      const rect = canvas.getBoundingClientRect();

      if (rect.width <= 0 || rect.height <= 0) {
        return null;
      }

      const s = this.application.renderer.screen;
      const screenX = ((event.clientX - rect.left) / rect.width) * s.width;
      const screenY = ((event.clientY - rect.top) / rect.height) * s.height;

      const worldPosition = this.camera.screenToWorld(screenX, screenY);

      return getActiveCoordinates().screenToGrid(
        worldPosition.x,
        worldPosition.y,
        s.width,
        s.height,
      );
    };

    const setActiveHover = (
      position: GridPosition | null,
      width: number,
      height: number,
    ): void => {
      if (this.viewMode === 'house-arch' && this.activeArchScene) {
        this.activeArchScene.setHoveredPosition(position);
      } else if (this.viewMode === 'room-detail' && this.activeRoomScene) {
        this.activeRoomScene.setHoveredTile(position, width, height);
      } else {
        this.grid.setHoveredTile(position, width, height);
      }
    };

    // POINTER MOVE

    const handlePointerMove = (event: PointerEvent): void => {
      if (this.camera.isPanning) {
        return;
      }

      hoveredTile = getGridPosition(event);
      const s = this.application.renderer.screen;

      setActiveHover(hoveredTile, s.width, s.height);

      if (this.viewMode === 'garden') {
        this.presetWorldBuilder.evaluateDiscoveryAt(hoveredTile);
      }

      if (this.viewMode === 'house-arch') {
        return;
      }

      if (this.viewMode === 'room-detail' && this.activeRoomScene) {
        this.activeRoomScene.placement.updatePreview(null, s.width, s.height);
        if (isDraggingRoomDecor) {
          this.activeRoomScene.decoration.updateDrag(
            hoveredTile,
            s.width,
            s.height,
          );
          return;
        }
        if (selectedDecorItem) {
          this.activeRoomScene.decoration.updatePreview(
            selectedDecorItem,
            hoveredTile,
            s.width,
            s.height,
          );
        } else {
          this.activeRoomScene.decoration.updatePreview(null, null, s.width, s.height);
        }
        return;
      }

      const activePlacement = getActivePlacement();

      if (this.viewMode === 'garden' && toolMode === 'houses') {
        activePlacement.updatePreview(null, s.width, s.height);

        if (gardenHousePreviewEnabled && hoveredTile) {
          this.housePreview.setGridPosition(hoveredTile, s.width, s.height);
          this.housePreview.setPlacementValid(
            canPlaceHouseAt(hoveredTile, selectedHouseTemplate),
          );
          this.housePreview.setVisible(true);
        } else {
          this.housePreview.setVisible(false);
        }
        return;
      }

      if (isPaintingTerrain && this.viewMode === 'garden') {
        if (hoveredTile && lastTerrainStrokePosition) {
          if (isErasingTerrain) {
            this.grid.eraseTerrainLine(lastTerrainStrokePosition, hoveredTile);
          } else {
            this.grid.paintTerrainLine(
              lastTerrainStrokePosition,
              hoveredTile,
              selectedTerrain,
            );
          }
          lastTerrainStrokePosition = { ...hoveredTile };
        }
        return;
      }

      if (toolMode === 'terrain' && this.viewMode === 'garden') {
        activePlacement.updatePreview(null, s.width, s.height);
        return;
      }

      if (isPaintingFoundation) {
        if (hoveredTile && lastFoundationStrokePosition) {
          if (isErasingFoundation) {
            activePlacement.eraseFoundationLine(
              lastFoundationStrokePosition,
              hoveredTile,
            );
          } else {
            activePlacement.paintFoundationLine(
              lastFoundationStrokePosition,
              hoveredTile,
              s.width,
              s.height,
            );
          }
          lastFoundationStrokePosition = { ...hoveredTile };
        }
        return;
      }

      if (isDraggingObject) {
        activePlacement.updateDrag(hoveredTile, s.width, s.height);
        return;
      }

      if (toolMode === 'objects' && gardenPreviewEnabled) {
        activePlacement.updatePreview(hoveredTile, s.width, s.height);
      } else {
        activePlacement.updatePreview(null, s.width, s.height);
      }
    };

    // POINTER DOWN

    const handlePointerDown = (event: PointerEvent): void => {
      if (event.button !== 0 || this.camera.isPanning) {
        return;
      }

      canvas.focus();

      const position = getGridPosition(event);
      if (!position) {
        return;
      }

      const s = this.application.renderer.screen;

      if (this.viewMode === 'house-arch' && this.activeArchScene) {
        const room = this.activeArchScene.getRoomAt(position);
        if (room) {
          enterRoomDetail(
            this.activeArchScene.houseInstanceId,
            this.activeArchScene.house,
            room,
          );
        }
        return;
      }

      if (this.viewMode === 'garden' && toolMode === 'houses') {
        if (gardenHousePreviewEnabled) {
          const placed = placeHouseAt(position, selectedHouseTemplate);
          if (placed) {
            gardenHousePreviewEnabled = false;
            this.housePreview.setVisible(false);
            updateCustomCursorVisual('default');
            triggerGridRomanticBurst(position);
          }
        }
        return;
      }

      if (this.viewMode === 'room-detail' && this.activeRoomScene) {
        if (!this.activeRoomScene.coordinates.isInsideGrid(position.column, position.row)) {
          return;
        }

        const existingDecor = this.activeRoomScene.decoration.startDragAt(
          position,
          s.width,
          s.height,
        );
        if (existingDecor) {
          isDraggingRoomDecor = true;
          canvas.setPointerCapture(event.pointerId);
          updateCustomCursorVisual('grab');
          updateSelectedInfo();
          return;
        }

        this.activeRoomScene.decoration.selectItem(null, s.width, s.height);
        if (selectedDecorItem) {
          this.activeRoomScene.placeInteriorDecor(
            selectedDecorItem,
            position,
            this.activeRoomScene.decoration.getPreviewRotation(),
          );
          selectedDecorItem = null;
          this.activeRoomScene.decoration.updatePreview(null, null, s.width, s.height);
          renderDecorList();
          updateCustomCursorVisual('default');
          triggerGridRomanticBurst(position);
        }
        return;
      }

      const activePlacement = getActivePlacement();

      if (toolMode === 'terrain' && this.viewMode === 'garden') {
        isPaintingTerrain = true;
        isErasingTerrain = event.shiftKey;
        lastTerrainStrokePosition = { ...position };
        canvas.setPointerCapture(event.pointerId);

        if (isErasingTerrain) {
          this.grid.eraseTerrainLine(position, position);
        } else {
          this.grid.paintTerrainLine(position, position, selectedTerrain);
        }
        return;
      }

      if (getCurrentSelectedObjectId() === 'foundation-tile' && gardenPreviewEnabled) {
        isPaintingFoundation = true;
        isErasingFoundation = event.shiftKey;
        lastFoundationStrokePosition = { ...position };
        canvas.setPointerCapture(event.pointerId);

        if (isErasingFoundation) {
          activePlacement.eraseFoundationLine(position, position);
        } else {
          activePlacement.paintFoundationLine(position, position, s.width, s.height);
        }
        return;
      }

      if (this.viewMode === 'garden' && findHouseAt(position)) {
        return;
      }

      if (activePlacement.startDrag(position)) {
        isDraggingObject = true;
        canvas.setPointerCapture(event.pointerId);
        updateCustomCursorVisual('grab');
        return;
      }

      if (gardenPreviewEnabled && activePlacement.place(position, s.width, s.height)) {
        this.progression.recordObjectPlaced(getCurrentSelectedObjectId());
        gardenPreviewEnabled = false;
        activePlacement.updatePreview(null, s.width, s.height);
        updateCustomCursorVisual('default');
        triggerGridRomanticBurst(position);
      }

      hoveredTile = position;
      setActiveHover(position, s.width, s.height);
    };

    // DOUBLE CLICK ON HOUSE -> ENTER ARCHITECTURAL VIEW

    const handleDoubleClick = (event: MouseEvent): void => {
      if (this.viewMode !== 'garden') {
        return;
      }

      const position = getGridPosition(event);
      if (!position) {
        return;
      }

      const clickedHouse = findHouseAt(position);
      if (clickedHouse) {
        enterArchitecturalView(clickedHouse);
      }
    };

    // POINTER UP

    const handlePointerUp = (event: PointerEvent): void => {
      const s = this.application.renderer.screen;
      const activePlacement = getActivePlacement();

      if (isDraggingRoomDecor && this.activeRoomScene) {
        isDraggingRoomDecor = false;
        const position = getGridPosition(event);
        const moved = this.activeRoomScene.decoration.endDrag(position, s.width, s.height);
        if (canvas.hasPointerCapture(event.pointerId)) {
          canvas.releasePointerCapture(event.pointerId);
        }
        if (moved && position) {
          triggerGridRomanticBurst(position);
        }
        hoveredTile = position;
        setActiveHover(position, s.width, s.height);
        updateSelectedInfo();
        updateCustomCursorVisual(selectedDecorItem ? 'active' : 'default');
        return;
      }

      if (isPaintingTerrain) {
        const position = getGridPosition(event);

        if (this.viewMode === 'garden' && position && lastTerrainStrokePosition) {
          if (isErasingTerrain) {
            this.grid.eraseTerrainLine(lastTerrainStrokePosition, position);
          } else {
            this.grid.paintTerrainLine(
              lastTerrainStrokePosition,
              position,
              selectedTerrain,
            );
          }
        }

        isPaintingTerrain = false;
        isErasingTerrain = false;
        lastTerrainStrokePosition = null;

        if (canvas.hasPointerCapture(event.pointerId)) {
          canvas.releasePointerCapture(event.pointerId);
        }

        hoveredTile = position;
        setActiveHover(position, s.width, s.height);
        return;
      }

      if (isPaintingFoundation) {
        const position = getGridPosition(event);

        if (position && lastFoundationStrokePosition) {
          if (isErasingFoundation) {
            activePlacement.eraseFoundationLine(lastFoundationStrokePosition, position);
          } else {
            activePlacement.paintFoundationLine(
              lastFoundationStrokePosition,
              position,
              s.width,
              s.height,
            );
          }
        }

        isPaintingFoundation = false;
        isErasingFoundation = false;
        lastFoundationStrokePosition = null;

        if (canvas.hasPointerCapture(event.pointerId)) {
          canvas.releasePointerCapture(event.pointerId);
        }

        hoveredTile = position;
        setActiveHover(position, s.width, s.height);
        if (gardenPreviewEnabled) {
          activePlacement.updatePreview(position, s.width, s.height);
        }
        return;
      }

      if (!isDraggingObject) {
        return;
      }

      isDraggingObject = false;

      const position = getGridPosition(event);
      activePlacement.endDrag(position, s.width, s.height);

      if (canvas.hasPointerCapture(event.pointerId)) {
        canvas.releasePointerCapture(event.pointerId);
      }

      hoveredTile = position;
      setActiveHover(position, s.width, s.height);
      if (gardenPreviewEnabled) {
        activePlacement.updatePreview(position, s.width, s.height);
      }
      updateCustomCursorVisual(gardenPreviewEnabled ? 'active' : 'default');
    };

    // POINTER CANCEL & LEAVE

    const handlePointerCancel = (event: PointerEvent): void => {
      if (isDraggingRoomDecor && this.activeRoomScene) {
        isDraggingRoomDecor = false;
        const s = this.application.renderer.screen;
        this.activeRoomScene.decoration.cancelDrag(s.width, s.height);
        if (canvas.hasPointerCapture(event.pointerId)) {
          canvas.releasePointerCapture(event.pointerId);
        }
        updateSelectedInfo();
        updateCustomCursorVisual('default');
        return;
      }

      if (isPaintingTerrain) {
        isPaintingTerrain = false;
        isErasingTerrain = false;
        lastTerrainStrokePosition = null;
        if (canvas.hasPointerCapture(event.pointerId)) {
          canvas.releasePointerCapture(event.pointerId);
        }
        return;
      }

      if (isPaintingFoundation) {
        isPaintingFoundation = false;
        isErasingFoundation = false;
        lastFoundationStrokePosition = null;
        if (canvas.hasPointerCapture(event.pointerId)) {
          canvas.releasePointerCapture(event.pointerId);
        }
        return;
      }

      if (!isDraggingObject) return;
      isDraggingObject = false;

      const activePlacement = getActivePlacement();
      activePlacement.cancelDrag();

      const s = this.application.renderer.screen;
      setActiveHover(null, s.width, s.height);
      activePlacement.updatePreview(null, s.width, s.height);
      updateCustomCursorVisual('default');
    };

    const handlePointerLeave = (): void => {
      customCursor.style.display = 'none';
      canvas.style.cursor = '';

      if (
        isDraggingObject ||
        isDraggingRoomDecor ||
        isPaintingFoundation ||
        isPaintingTerrain ||
        this.camera.isPanning
      ) {
        return;
      }

      hoveredTile = null;
      const s = this.application.renderer.screen;
      setActiveHover(null, s.width, s.height);
      clearAllPreviews();
    };

    // KEYBOARD CONTROLS

    const handleKeyDown = (event: KeyboardEvent): void => {
      if (this.uiManager.getCurrentSection() !== 'editor') {
        return;
      }

      if (event.key === 'Escape' && this.dialogueOverlay.isOpen()) {
        this.dialogueOverlay.close();
        return;
      }

      if (this.viewMode === 'house-arch') {
        if (event.key === 'Escape') {
          exitToGarden(true);
        }
        return;
      }

      const key = event.key.toLowerCase();

      if (key === 'r' && !event.repeat) {
        event.preventDefault();
        triggerRotate(1);
        return;
      }

      if (key === 'q' && !event.repeat) {
        event.preventDefault();
        triggerRotate(-1);
        return;
      }

      if (this.viewMode === 'room-detail' && this.activeRoomScene) {
        if (event.key === 'Delete' || event.key === 'Backspace') {
          event.preventDefault();
          const s = this.application.renderer.screen;
          this.activeRoomScene.decoration.deleteSelected(s.width, s.height);
          updateSelectedInfo();
        } else if (event.key === 'Escape') {
          if (isDraggingRoomDecor) {
            isDraggingRoomDecor = false;
            const s = this.application.renderer.screen;
            this.activeRoomScene.decoration.cancelDrag(s.width, s.height);
          } else if (selectedDecorItem) {
            clearFreeRoamPreview();
            renderDecorList();
          } else {
            this.activeRoomScene.decoration.selectItem(null);
          }
          updateSelectedInfo();
        }
        return;
      }

      const activePlacement = getActivePlacement();

      if (event.key === 'Delete' || event.key === 'Backspace') {
        event.preventDefault();
        activePlacement.deleteSelected();
      }

      if (event.key === 'Escape') {
        if (isDraggingObject) {
          isDraggingObject = false;
          activePlacement.cancelDrag();
        } else {
          clearFreeRoamPreview();
        }
      }
    };

    // EVENT LISTENERS

    canvas.addEventListener('pointermove', handlePointerMove);
    canvas.addEventListener('pointerdown', handlePointerDown);
    canvas.addEventListener('pointerup', handlePointerUp);
    canvas.addEventListener('pointercancel', handlePointerCancel);
    canvas.addEventListener('pointerleave', handlePointerLeave);
    canvas.addEventListener('dblclick', handleDoubleClick);

    window.addEventListener('keydown', handleKeyDown);

    this.cleanupListeners = (): void => {
      if (transitionTimer) clearTimeout(transitionTimer);
      if (transitionEndTimer) clearTimeout(transitionEndTimer);
      if (welcomeTimer) clearTimeout(welcomeTimer);
      window.removeEventListener('pointermove', handleWindowPointerMoveCursor);
      document.removeEventListener('pointerleave', handleWindowPointerLeaveCursor);
      canvas.removeEventListener('pointermove', handlePointerMove);
      canvas.removeEventListener('pointerdown', handlePointerDown);
      canvas.removeEventListener('pointerup', handlePointerUp);
      canvas.removeEventListener('pointercancel', handlePointerCancel);
      canvas.removeEventListener('pointerleave', handlePointerLeave);
      canvas.removeEventListener('dblclick', handleDoubleClick);
      window.removeEventListener('keydown', handleKeyDown);
      customCursor.remove();
      canvas.style.cursor = '';
    };

    // INITIALIZE

    const initScreen = this.application.renderer.screen;
    this.presetWorldBuilder.buildInitialWorld(initScreen.width, initScreen.height);
    this.plotSizeControls.refresh();
    updateSceneLayout();

    this.romanticHoliday.spawnRomanticBurst(
      initScreen.width * 0.5,
      initScreen.height * 0.45,
      18,
    );

    this.resizeObserver = new ResizeObserver(updateSceneLayout);
    this.resizeObserver.observe(this.uiManager.layout.world);

    this.initialized = true;

    welcomeTimer = setTimeout(() => {
      const welcome = DIALOGUE_SEQUENCES.welcome;
      if (welcome) {
        this.dialogueOverlay.show(welcome);
      }
    }, 650);

    console.log('[GAME] The Winter Atelier başarıyla başlatıldı.');
  }

  destroy(): void {
    if (!this.initialized) {
      return;
    }

    this.cleanupListeners?.();
    this.cleanupListeners = null;

    this.resizeObserver?.disconnect();
    this.resizeObserver = null;

    this.dialogueOverlay.destroy();
    this.presetWorldBuilder.destroy();
    this.romanticHoliday.destroy();
    this.housePreview.destroy();
    for (const house of this.placedHouses) {
      house.destroy();
    }
    this.placedHouses.length = 0;

    for (const scene of this.roomScenes.values()) {
      scene.container.destroy({ children: true });
    }
    this.roomScenes.clear();

    this.camera.destroy();
    this.snowfall.destroy();
    this.uiManager.destroy();

    this.application.destroy(true);
    this.initialized = false;
  }
}