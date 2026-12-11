import { Application, Assets, Container, type Texture } from 'pixi.js';
import { GAME_CONFIG } from './GameConfig';
import { IsometricGrid } from '../world/isometric/IsometricGrid';
import {
  IsometricCoordinates,
  type GridPosition,
} from '../world/isometric/IsometricCoordinates';
import { PlacementSystem } from '../systems/placement/PlacementSystem';
import { SnowfallSystem } from '../systems/environment/SnowfallSystem';
import { RomanticHolidaySystem } from '../systems/environment/RomanticHolidaySystem';
import { PresetAtelierWorld } from '../world/preset/PresetAtelierWorld';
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
import { createRotatedFurnitureTextures } from '../data/objects/FurnitureTextureFactory';
import type { HouseTemplate, RoomTemplate } from '../data/houses/HouseTemplates';
import {
  DIALOGUE_SEQUENCES,
  DIALOGUE_CATALOG,
} from '../data/dialogue/DialogueData';
import { RoomScene } from '../world/houses/RoomScene';
import type { GardenHouse } from '../world/houses/GardenHouse';
import { HouseArchitecturalScene } from '../world/houses/HouseArchitecturalScene';
import { HousePlacementController } from '../world/houses/HousePlacementController';
import { UIManager } from '../ui/core/UIManager';
import { HouseScreen } from '../ui/screens/HouseScreen';
import { MissionsScreen } from '../ui/screens/MissionsScreen';
import { GiftsScreen } from '../ui/screens/GiftsScreen';
import { DialogueOverlay } from '../ui/dialogue/DialogueOverlay';
import { CustomCursor } from '../ui/cursor/CustomCursor';
import { EditorDrawer, type ViewMode } from '../ui/drawer/EditorDrawer';

export class Game {
  private readonly application: Application;
  private readonly grid: IsometricGrid;
  private readonly coordinates: IsometricCoordinates;
  private readonly world = new Container();
  private readonly gardenContainer = new Container();
  private readonly interiorContainer = new Container();
  private readonly uiManager: UIManager;
  private readonly progression = new ProgressionSystem();
  private readonly roomScenes = new Map<string, RoomScene>();

  private viewMode: ViewMode = 'garden';
  private activeArchScene: HouseArchitecturalScene | null = null;
  private activeRoomScene: RoomScene | null = null;

  private placement!: PlacementSystem;
  private housePlacement!: HousePlacementController;
  private snowfall!: SnowfallSystem;
  private romanticHoliday!: RomanticHolidaySystem;
  private presetWorldBuilder!: PresetAtelierWorld;
  private toolbar!: ObjectToolbar;
  private terrainToolbar!: TerrainToolbar;
  private houseToolbar!: HouseToolbar;
  private editorDrawer!: EditorDrawer;
  private customCursor!: CustomCursor;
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

    const textures = new Map<PlaceableObjectId, readonly Texture[]>(textureEntries);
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

    // DURUM DEĞİŞKENLERİ
    let selectedGardenObjectId: PlaceableObjectId = DEFAULT_OBJECT_ID;
    let selectedInteriorObjectId: PlaceableObjectId = DEFAULT_INTERIOR_OBJECT_ID;
    let gardenPreviewEnabled = false;
    let gardenHousePreviewEnabled = false;
    let selectedTerrain: TerrainType = 'snow';
    let currentRoomHouseTemplate: HouseTemplate | null = null;
    let currentRoomHouseInstanceId: string | null = null;

    let hoveredTile: GridPosition | null = null;
    let lastDiscoveryTile: GridPosition | null = null;
    let isDraggingObject = false;
    let isDraggingRoomDecor = false;
    let isPaintingFoundation = false;
    let isErasingFoundation = false;
    let lastFoundationStrokePosition: GridPosition | null = null;
    let isPaintingTerrain = false;
    let isErasingTerrain = false;
    let lastTerrainStrokePosition: GridPosition | null = null;

    let chatIndex = 0;
    let firstHouseDialogueShown = false;
    let firstRoomDialogueShown = false;

    let transitionTimer: ReturnType<typeof setTimeout> | null = null;
    let transitionEndTimer: ReturnType<typeof setTimeout> | null = null;
    let welcomeTimer: ReturnType<typeof setTimeout> | null = null;
    let firstRoomTimer: ReturnType<typeof setTimeout> | null = null;

    // ÖZEL İMLEÇ
    this.customCursor = new CustomCursor(canvas, () => {
      if (isDraggingObject || isDraggingRoomDecor) return 'grab';
      if (
        this.editorDrawer.getSelectedDecorItem() ||
        gardenPreviewEnabled ||
        gardenHousePreviewEnabled
      ) {
        return 'active';
      }
      return 'default';
    });

    // DİYALOG VE SAHNE GEÇİŞİ
    this.dialogueOverlay = new DialogueOverlay();
    this.uiManager.addModal(this.dialogueOverlay.element);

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

    const transitionOverlay = document.createElement('div');
    transitionOverlay.className = 'atelier-scene-transition';
    const transitionLabel = document.createElement('div');
    transitionLabel.className = 'atelier-scene-transition__label';
    const transitionSub = document.createElement('div');
    transitionSub.className = 'atelier-scene-transition__sub';
    transitionOverlay.append(transitionLabel, transitionSub);
    this.uiManager.addModal(transitionOverlay);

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

    // DÜNYA, KAMERA VE ATMOSFER
    this.application.stage.addChild(this.world);

    this.camera = new CameraController(this.world, canvas, () => ({
      width: this.application.renderer.screen.width,
      height: this.application.renderer.screen.height,
    }));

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
    this.application.stage.addChild(
      this.romanticHoliday.container,
      this.snowfall.container,
    );

    const getActiveCoordinates = (): IsometricCoordinates => {
      if (this.viewMode === 'room-detail' && this.activeRoomScene) {
        return this.activeRoomScene.coordinates;
      }
      if (this.viewMode === 'house-arch' && this.activeArchScene) {
        return this.activeArchScene.coordinates;
      }
      return this.coordinates;
    };

    const getActivePlacement = (): PlacementSystem =>
      this.activeRoomScene ? this.activeRoomScene.placement : this.placement;

    const getCurrentSelectedObjectId = (): PlaceableObjectId =>
      this.viewMode === 'room-detail'
        ? selectedInteriorObjectId
        : selectedGardenObjectId;

    const triggerGridRomanticBurst = (position: GridPosition): void => {
      const s = this.application.renderer.screen;
      const worldPos = getActiveCoordinates().gridToScreen(
        position.column,
        position.row,
        s.width,
        s.height,
      );
      const screenX = this.world.position.x + worldPos.x * this.world.scale.x;
      const screenY = this.world.position.y + worldPos.y * this.world.scale.y;
      this.romanticHoliday.spawnRomanticBurst(screenX, screenY - 10, 14);
    };

    const applySelectedObject = (
      targetPlacement: PlacementSystem,
      objectId: PlaceableObjectId,
    ): void => {
      const catalogItem = OBJECT_CATALOG.find((item) => item.id === objectId);
      const textureList = textures.get(objectId);
      if (!catalogItem || !textureList) return;

      targetPlacement.setSelectedObject(
        textureList,
        catalogItem.decorationStyle,
        catalogItem.scale,
        catalogItem.footprint,
        catalogItem.placementLayer,
        catalogItem.assetPath === null,
      );
    };

    this.placement = new PlacementSystem(
      this.gardenContainer,
      this.coordinates,
      [defaultTexture],
      this.application.ticker,
    );
    applySelectedObject(this.placement, selectedGardenObjectId);

    this.housePlacement = new HousePlacementController({
      coordinates: this.coordinates,
      placement: this.placement,
      ticker: this.application.ticker,
      onEnterHouse: (house) => {
        if (
          this.viewMode === 'garden' &&
          this.editorDrawer.getToolMode() !== 'houses'
        ) {
          enterArchitecturalView(house);
        }
      },
      onHousePlaced: () => {
        this.progression.recordHousePlaced();
        if (!firstHouseDialogueShown) {
          firstHouseDialogueShown = true;
          const seq = DIALOGUE_SEQUENCES['first-house'];
          if (seq) this.dialogueOverlay.show(seq);
        }
      },
    });

    this.presetWorldBuilder = new PresetAtelierWorld({
      coordinates: this.coordinates,
      grid: this.grid,
      gardenContainer: this.gardenContainer,
      placedObjectLayer: this.placement.getPlacedObjectLayer(),
      ticker: this.application.ticker,
      placedHouses: this.housePlacement.placedHouses,
      onEnterHouseArch: (houseInstance) => {
        if (
          this.viewMode === 'garden' &&
          this.editorDrawer.getToolMode() !== 'houses'
        ) {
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

    const clearAllPreviews = (): void => {
      const s = this.application.renderer.screen;
      this.placement.updatePreview(null, s.width, s.height);
      this.activeRoomScene?.placement.updatePreview(null, s.width, s.height);
      this.activeRoomScene?.decoration.updatePreview(null, null, s.width, s.height);
      this.housePlacement.hidePreview();
    };

    const clearFreeRoamPreview = (): void => {
      gardenPreviewEnabled = false;
      gardenHousePreviewEnabled = false;
      this.editorDrawer.clearSelectedDecorItem();
      clearAllPreviews();
      this.customCursor.setMode('default');
    };

    const destroyActiveArchScene = (): void => {
      if (!this.activeArchScene) return;
      this.activeArchScene.container.destroy({ children: true });
      this.activeArchScene = null;
    };

    const resetCamera = (): void => {
      this.world.position.set(0, 0);
      this.world.scale.set(1);
    };

    // SAHNE YERLEŞİMİ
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

        const selectedDecor = this.editorDrawer.getSelectedDecorItem();
        if (selectedDecor && !isDraggingRoomDecor) {
          this.activeRoomScene.decoration.updatePreview(
            selectedDecor,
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

      this.grid.resize(s.width, s.height);
      this.presetWorldBuilder.resize(s.width, s.height);
      this.housePlacement.updateAllPositions(s.width, s.height);

      if (!isDraggingObject) {
        this.placement.refreshObjectPositions(s.width, s.height);
      }

      this.grid.setHoveredTile(hoveredTile, s.width, s.height);

      const toolMode = this.editorDrawer.getToolMode();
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

      this.housePlacement.updatePreview(
        hoveredTile,
        toolMode === 'houses' && gardenHousePreviewEnabled,
        s.width,
        s.height,
      );

      this.snowfall.resize(s.width, s.height);
      this.romanticHoliday.resize(s.width, s.height);
    };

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

      if (this.viewMode === 'garden' && this.editorDrawer.getToolMode() !== 'objects') {
        return;
      }
      gardenPreviewEnabled = true;
      getActivePlacement().rotate(delta, hoveredTile, s.width, s.height);
    };

    // ARAÇ ÇUBUKLARI VE KATALOG ÇEKMECESİ
    this.toolbar = new ObjectToolbar(
      (objectId) => {
        if (this.viewMode === 'room-detail') return;
        selectedGardenObjectId = objectId;
        this.editorDrawer.setToolMode('objects');
        gardenPreviewEnabled = true;
        applySelectedObject(getActivePlacement(), objectId);
        const s = this.application.renderer.screen;
        getActivePlacement().updatePreview(hoveredTile, s.width, s.height);
        this.customCursor.setMode('active');
      },
      DEFAULT_OBJECT_ID,
      'garden',
    );

    this.terrainToolbar = new TerrainToolbar((terrain) => {
      if (this.viewMode !== 'garden') return;
      selectedTerrain = terrain;
      this.editorDrawer.setToolMode('terrain');
    });
    this.terrainToolbar.element.hidden = true;

    this.houseToolbar = new HouseToolbar((house) => {
      if (this.viewMode !== 'garden') return;
      this.housePlacement.setSelectedTemplate(house);
      this.editorDrawer.setToolMode('houses');
      gardenHousePreviewEnabled = true;
      const s = this.application.renderer.screen;
      this.housePlacement.updatePreview(hoveredTile, true, s.width, s.height);
      this.customCursor.setMode('active');
    });
    this.houseToolbar.element.hidden = true;

    this.editorDrawer = new EditorDrawer({
      toolbars: {
        objects: this.toolbar.element,
        terrain: this.terrainToolbar.element,
        houses: this.houseToolbar.element,
      },
      getViewMode: () => this.viewMode,
      getSelectedPlacedDecorName: () =>
        this.activeRoomScene?.decoration.getSelectedItem()?.item.name ?? null,
      onToolModeChange: () => clearAllPreviews(),
      onRotate: triggerRotate,
      onFreeRoam: () => {
        gardenPreviewEnabled = false;
        gardenHousePreviewEnabled = false;
        clearAllPreviews();
        this.customCursor.setMode('default');
      },
      onSelectDecorItem: (item) => {
        const s = this.application.renderer.screen;
        if (!item) {
          this.activeRoomScene?.decoration.updatePreview(null, null, s.width, s.height);
          this.customCursor.setMode('default');
        } else {
          this.activeRoomScene?.decoration.selectItem(null, s.width, s.height);
          this.activeRoomScene?.placement.updatePreview(null, s.width, s.height);
          this.activeRoomScene?.decoration.updatePreview(item, hoveredTile, s.width, s.height);
          this.customCursor.setMode('active');
        }
      },
      onDeleteSelectedDecor: () => {
        const s = this.application.renderer.screen;
        this.activeRoomScene?.decoration.deleteSelected(s.width, s.height);
      },
      onClearDecor: () => {
        const s = this.application.renderer.screen;
        this.activeRoomScene?.decoration.clearItems(s.width, s.height);
      },
      onWallStyleChange: (wOpt) => {
        this.activeRoomScene?.setWallStyle(wOpt.wallColor, wOpt.accentColor);
      },
      onFloorStyleChange: (terrain) => {
        this.activeRoomScene?.setFloorStyle(terrain);
      },
      onLightingModeChange: (mode) => {
        this.activeRoomScene?.setLightingMode(mode);
        this.romanticHoliday.setRoomLighting(mode);
      },
    });
    this.uiManager.setToolPanel(this.editorDrawer.element);

    // ÜST BAŞLIK (MİMARİ / ODA GÖRÜNÜMÜ)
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

    sceneHeader.append(sceneHeaderTitle, backToArchBtn, backToGardenBtn);
    this.uiManager.addTopBarElement(sceneHeader);

    // SAHNE GEÇİŞ FONKSİYONLARI
    const openArchitecturalViewForTemplate = (
      houseInstanceId: string,
      template: HouseTemplate,
    ): void => {
      runSceneTransition(template.name, 'Mimari Bakış • Oda Seç', () => {
        clearAllPreviews();
        const s = this.application.renderer.screen;
        this.grid.setHoveredTile(null, s.width, s.height);

        destroyActiveArchScene();
        this.viewMode = 'house-arch';
        this.activeRoomScene = null;
        this.activeArchScene = new HouseArchitecturalScene(houseInstanceId, template);
        hoveredTile = null;

        this.application.renderer.background.color =
          GAME_CONFIG.renderer.backgroundColor;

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
        this.editorDrawer.syncForView('house-arch');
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
        this.editorDrawer.clearSelectedDecorItem();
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
          );
          this.roomScenes.set(roomKey, scene);
        }

        destroyActiveArchScene();
        this.viewMode = 'room-detail';
        this.activeRoomScene = scene;
        hoveredTile = null;

        this.application.renderer.background.color =
          GAME_CONFIG.renderer.backgroundColor;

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
        this.uiManager.layout.toolPanel.hidden = false;
        this.editorDrawer.syncForView('room-detail');
        this.editorDrawer.renderDecorList();
        updateSceneLayout();
        this.progression.recordRoomEntered();

        if (!firstRoomDialogueShown) {
          firstRoomDialogueShown = true;
          const seq = DIALOGUE_SEQUENCES['first-room'];
          if (seq) {
            firstRoomTimer = setTimeout(() => this.dialogueOverlay.show(seq), 280);
          }
        }
      });
    };

    const exitToGarden = (animated = true): void => {
      if (this.viewMode === 'garden') return;

      const performExit = (): void => {
        clearAllPreviews();
        destroyActiveArchScene();
        gardenPreviewEnabled = false;
        gardenHousePreviewEnabled = false;
        this.viewMode = 'garden';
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
        this.uiManager.layout.toolPanel.hidden = false;
        this.editorDrawer.syncForView('garden');
        this.uiManager.setToolPanel(this.editorDrawer.element);
        updateSceneLayout();
      };

      if (animated) {
        runSceneTransition('Kış Bahçesi', 'The Winter Atelier', performExit);
      } else {
        performExit();
      }
    };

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

    backToGardenBtn.addEventListener('click', () => exitToGarden(true));

    // EKRANLAR (Ev, Görevler, Hediyeler)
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

    // ARSA BOYUT KONTROLÜ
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
        if (!this.housePlacement.canResizeGrid(nextSize.columns, nextSize.rows)) {
          return false;
        }
        if (!this.coordinates.setGridSize(nextSize.columns, nextSize.rows)) {
          return false;
        }

        hoveredTile = null;
        lastDiscoveryTile = null;
        updateSceneLayout();
        this.plotSizeControls.refresh();
        return true;
      },
    );
    this.uiManager.addTopBarElement(this.plotSizeControls.element);

    // KOORDİNAT & GİRDİ YARDIMCILARI
    const getGridPosition = (
      event: PointerEvent | MouseEvent,
    ): GridPosition | null => {
      const rect = canvas.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return null;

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

    // POINTER & KLAVYE OLAYLARI
    const handlePointerMove = (event: PointerEvent): void => {
      if (this.camera.isPanning) return;

      hoveredTile = getGridPosition(event);
      const s = this.application.renderer.screen;
      setActiveHover(hoveredTile, s.width, s.height);

      if (
        this.viewMode === 'garden' &&
        hoveredTile &&
        (!lastDiscoveryTile ||
          lastDiscoveryTile.column !== hoveredTile.column ||
          lastDiscoveryTile.row !== hoveredTile.row)
      ) {
        lastDiscoveryTile = { ...hoveredTile };
        this.presetWorldBuilder.evaluateDiscoveryAt(hoveredTile);
      }

      if (this.viewMode === 'house-arch') return;

      if (this.viewMode === 'room-detail' && this.activeRoomScene) {
        this.activeRoomScene.placement.updatePreview(null, s.width, s.height);
        if (isDraggingRoomDecor) {
          this.activeRoomScene.decoration.updateDrag(hoveredTile, s.width, s.height);
          return;
        }
        const selectedDecor = this.editorDrawer.getSelectedDecorItem();
        if (selectedDecor) {
          this.activeRoomScene.decoration.updatePreview(
            selectedDecor,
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
      const toolMode = this.editorDrawer.getToolMode();

      if (toolMode === 'houses') {
        activePlacement.updatePreview(null, s.width, s.height);
        this.housePlacement.updatePreview(
          hoveredTile,
          gardenHousePreviewEnabled,
          s.width,
          s.height,
        );
        return;
      }

      if (isPaintingTerrain) {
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

      if (toolMode === 'terrain') {
        activePlacement.updatePreview(null, s.width, s.height);
        return;
      }

      if (isPaintingFoundation) {
        if (hoveredTile && lastFoundationStrokePosition) {
          if (isErasingFoundation) {
            activePlacement.eraseFoundationLine(lastFoundationStrokePosition, hoveredTile);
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

    const handlePointerDown = (event: PointerEvent): void => {
      if (event.button !== 0 || this.camera.isPanning) return;
      canvas.focus();

      const position = getGridPosition(event);
      if (!position) return;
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

      const toolMode = this.editorDrawer.getToolMode();

      if (this.viewMode === 'garden' && toolMode === 'houses') {
        if (gardenHousePreviewEnabled) {
          const placed = this.housePlacement.placeAt(position, s.width, s.height);
          if (placed) {
            gardenHousePreviewEnabled = false;
            this.housePlacement.hidePreview();
            this.customCursor.setMode('default');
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
          this.customCursor.setMode('grab');
          this.editorDrawer.updateSelectedInfo();
          return;
        }

        this.activeRoomScene.decoration.selectItem(null, s.width, s.height);
        const selectedDecor = this.editorDrawer.getSelectedDecorItem();
        if (selectedDecor) {
          this.activeRoomScene.placeInteriorDecor(
            selectedDecor,
            position,
            this.activeRoomScene.decoration.getPreviewRotation(),
          );
          this.editorDrawer.clearSelectedDecorItem();
          this.activeRoomScene.decoration.updatePreview(null, null, s.width, s.height);
          this.customCursor.setMode('default');
          triggerGridRomanticBurst(position);
        }
        return;
      }

      const activePlacement = getActivePlacement();

      if (toolMode === 'terrain') {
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

      if (this.housePlacement.findHouseAt(position)) return;

      if (activePlacement.startDrag(position)) {
        isDraggingObject = true;
        canvas.setPointerCapture(event.pointerId);
        this.customCursor.setMode('grab');
        return;
      }

      if (gardenPreviewEnabled && activePlacement.place(position, s.width, s.height)) {
        this.progression.recordObjectPlaced(getCurrentSelectedObjectId());
        gardenPreviewEnabled = false;
        activePlacement.updatePreview(null, s.width, s.height);
        this.customCursor.setMode('default');
        triggerGridRomanticBurst(position);
      }

      hoveredTile = position;
      setActiveHover(position, s.width, s.height);
    };

    const handleDoubleClick = (event: MouseEvent): void => {
      if (this.viewMode !== 'garden') return;
      const position = getGridPosition(event);
      if (!position) return;
      const clickedHouse = this.housePlacement.findHouseAt(position);
      if (clickedHouse) enterArchitecturalView(clickedHouse);
    };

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
        if (moved && position) triggerGridRomanticBurst(position);
        hoveredTile = position;
        setActiveHover(position, s.width, s.height);
        this.editorDrawer.updateSelectedInfo();
        this.customCursor.setMode(
          this.editorDrawer.getSelectedDecorItem() ? 'active' : 'default',
        );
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

      if (!isDraggingObject) return;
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
      this.customCursor.setMode(gardenPreviewEnabled ? 'active' : 'default');
    };

    const handlePointerCancel = (event: PointerEvent): void => {
      if (isDraggingRoomDecor && this.activeRoomScene) {
        isDraggingRoomDecor = false;
        const s = this.application.renderer.screen;
        this.activeRoomScene.decoration.cancelDrag(s.width, s.height);
        if (canvas.hasPointerCapture(event.pointerId)) {
          canvas.releasePointerCapture(event.pointerId);
        }
        this.editorDrawer.updateSelectedInfo();
        this.customCursor.setMode('default');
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
      this.customCursor.setMode('default');
    };

    const handlePointerLeave = (): void => {
      this.customCursor.hide();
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

    const handleKeyDown = (event: KeyboardEvent): void => {
      if (this.uiManager.getCurrentSection() !== 'editor') return;

      if (event.key === 'Escape' && this.dialogueOverlay.isOpen()) {
        this.dialogueOverlay.close();
        return;
      }

      if (this.viewMode === 'house-arch') {
        if (event.key === 'Escape') exitToGarden(true);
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
          this.editorDrawer.updateSelectedInfo();
        } else if (event.key === 'Escape') {
          if (isDraggingRoomDecor) {
            isDraggingRoomDecor = false;
            const s = this.application.renderer.screen;
            this.activeRoomScene.decoration.cancelDrag(s.width, s.height);
          } else if (this.editorDrawer.getSelectedDecorItem()) {
            clearFreeRoamPreview();
          } else {
            this.activeRoomScene.decoration.selectItem(null);
          }
          this.editorDrawer.updateSelectedInfo();
        }
        return;
      }

      const activePlacement = getActivePlacement();
      if (event.key === 'Delete' || event.key === 'Backspace') {
        event.preventDefault();
        activePlacement.deleteSelected();
      } else if (event.key === 'Escape') {
        if (isDraggingObject) {
          isDraggingObject = false;
          activePlacement.cancelDrag();
        } else {
          clearFreeRoamPreview();
        }
      }
    };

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
      if (firstRoomTimer) clearTimeout(firstRoomTimer);
      canvas.removeEventListener('pointermove', handlePointerMove);
      canvas.removeEventListener('pointerdown', handlePointerDown);
      canvas.removeEventListener('pointerup', handlePointerUp);
      canvas.removeEventListener('pointercancel', handlePointerCancel);
      canvas.removeEventListener('pointerleave', handlePointerLeave);
      canvas.removeEventListener('dblclick', handleDoubleClick);
      window.removeEventListener('keydown', handleKeyDown);
    };

    // BAŞLATMA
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
      if (welcome) this.dialogueOverlay.show(welcome);
    }, 650);
  }

  destroy(): void {
    if (!this.initialized) return;

    this.cleanupListeners?.();
    this.cleanupListeners = null;

    this.resizeObserver?.disconnect();
    this.resizeObserver = null;

    this.activeArchScene?.container.destroy({ children: true });
    this.activeArchScene = null;

    this.customCursor.destroy();
    this.editorDrawer.destroy();
    this.dialogueOverlay.destroy();
    this.presetWorldBuilder.destroy();
    this.romanticHoliday.destroy();
    this.housePlacement.destroy();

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