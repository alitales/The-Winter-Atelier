import type { TerrainType } from '../../world/environment/SnowTerrain';
import {
  FLOOR_FINISH_OPTIONS,
  INTERIOR_CATALOG,
  WALL_FINISH_OPTIONS,
  type InteriorCategory,
  type InteriorItemDefinition,
  type RoomLightingMode,
} from '../../data/objects/InteriorCatalog';

export type EditorToolMode = 'objects' | 'terrain' | 'houses';
export type ViewMode = 'garden' | 'house-arch' | 'room-detail';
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

export interface EditorDrawerOptions {
  readonly toolbars: {
    readonly objects: HTMLElement;
    readonly terrain: HTMLElement;
    readonly houses: HTMLElement;
  };
  readonly getViewMode: () => ViewMode;
  readonly getSelectedPlacedDecorName: () => string | null;
  readonly onToolModeChange: (mode: EditorToolMode) => void;
  readonly onRotate: (delta: 1 | -1) => void;
  readonly onFreeRoam: () => void;
  readonly onSelectDecorItem: (item: InteriorItemDefinition | null) => void;
  readonly onDeleteSelectedDecor: () => void;
  readonly onClearDecor: () => void;
  readonly onWallStyleChange: (
    option: (typeof WALL_FINISH_OPTIONS)[number],
  ) => void;
  readonly onFloorStyleChange: (terrain: TerrainType) => void;
  readonly onLightingModeChange: (mode: RoomLightingMode) => void;
}

export class EditorDrawer {
  readonly element: HTMLDivElement;

  private readonly options: EditorDrawerOptions;
  private readonly drawerBar: HTMLDivElement;
  private readonly objectsTabBtn: HTMLButtonElement;
  private readonly terrainTabBtn: HTMLButtonElement;
  private readonly housesTabBtn: HTMLButtonElement;
  private readonly dockLeftBtn: HTMLButtonElement;
  private readonly dockRightBtn: HTMLButtonElement;
  private readonly rotateLeftBtn: HTMLButtonElement;
  private readonly rotateRightBtn: HTMLButtonElement;
  private readonly drawerToggleBtn: HTMLButtonElement;

  private readonly decorBox: HTMLDivElement;
  private readonly sectionItemsBtn: HTMLButtonElement;
  private readonly sectionStyleBtn: HTMLButtonElement;
  private readonly deleteDecorBtn: HTMLButtonElement;
  private readonly selectedInfoLine: HTMLDivElement;
  private readonly itemsPane: HTMLDivElement;
  private readonly stylePane: HTMLDivElement;
  private readonly decorListRow: HTMLDivElement;

  private toolMode: EditorToolMode = 'objects';
  private activeDecorCategory: InteriorCategory = 'all';
  private activeRoomSection: RoomPanelSection = 'items';
  private selectedDecorItem: InteriorItemDefinition | null = null;

  private isDraggingDrawer = false;
  private dragOffsetX = 0;
  private dragOffsetY = 0;

  constructor(options: EditorDrawerOptions) {
    this.options = options;

    this.element = document.createElement('div');
    this.element.className = 'atelier-drawer';

    this.drawerBar = document.createElement('div');
    this.drawerBar.className = 'atelier-drawer__bar';

    const drawerTabs = document.createElement('div');
    drawerTabs.className = 'atelier-drawer__tabs';

    this.objectsTabBtn = this.createButton('atelier-drawer__tab is-active', 'Nesneler');
    this.terrainTabBtn = this.createButton('atelier-drawer__tab', 'Zemin');
    this.housesTabBtn = this.createButton('atelier-drawer__tab', 'Evler');
    drawerTabs.append(this.objectsTabBtn, this.terrainTabBtn, this.housesTabBtn);

    const drawerActions = document.createElement('div');
    drawerActions.className = 'atelier-drawer__tabs';

    this.dockLeftBtn = this.createButton('atelier-drawer__toggle', '⇤ Sol', 'Sola Yasla');
    this.dockLeftBtn.hidden = true;

    this.dockRightBtn = this.createButton('atelier-drawer__toggle', 'Sağ ⇥', 'Sağa Yasla');
    this.dockRightBtn.hidden = true;

    this.rotateLeftBtn = this.createButton('atelier-drawer__toggle', '↺ Q', '90° Sola Döndür (Q)');
    this.rotateRightBtn = this.createButton('atelier-drawer__toggle', '↻ R', '90° Sağa Döndür (R)');
    this.drawerToggleBtn = this.createButton('atelier-drawer__toggle', 'Gizle ▾');

    drawerActions.append(
      this.dockLeftBtn,
      this.dockRightBtn,
      this.rotateLeftBtn,
      this.rotateRightBtn,
      this.drawerToggleBtn,
    );
    this.drawerBar.append(drawerTabs, drawerActions);

    const drawerBody = document.createElement('div');
    drawerBody.className = 'atelier-drawer__body';

    // Oda içi dekorasyon ve ortam kutusu
    this.decorBox = document.createElement('div');
    this.decorBox.className = 'atelier-decor-box';
    this.decorBox.hidden = true;
    this.decorBox.style.cssText = 'display:flex;flex-direction:column;gap:8px;';

    const modeHeaderRow = document.createElement('div');
    modeHeaderRow.style.cssText =
      'display:flex;align-items:center;justify-content:space-between;gap:6px;';

    const sectionSwitch = document.createElement('div');
    sectionSwitch.style.cssText = 'display:flex;align-items:center;gap:4px;';

    this.sectionItemsBtn = this.createButton('atelier-drawer__tab is-active', 'Eşyalar');
    this.sectionStyleBtn = this.createButton('atelier-drawer__tab', 'Ortam');
    sectionSwitch.append(this.sectionItemsBtn, this.sectionStyleBtn);

    const actionButtonsGroup = document.createElement('div');
    actionButtonsGroup.style.cssText = 'display:flex;align-items:center;gap:4px;';

    const roamBtn = this.createButton(
      'atelier-drawer__toggle',
      'Gezin',
      'Önizlemeyi kapat ve serbest gezin (Esc)',
    );
    roamBtn.addEventListener('click', () => {
      this.selectedDecorItem = null;
      this.options.onFreeRoam();
      this.renderDecorList();
    });

    this.deleteDecorBtn = this.createButton(
      'atelier-drawer__toggle',
      'Sil',
      'Seçili oda eşyasını sil (Delete)',
    );
    this.deleteDecorBtn.disabled = true;
    this.deleteDecorBtn.style.opacity = '0.5';
    this.deleteDecorBtn.addEventListener('click', () => {
      this.options.onDeleteSelectedDecor();
      this.updateSelectedInfo();
    });

    const clearDecorBtn = this.createButton(
      'atelier-drawer__toggle',
      'Temizle',
      'Odadaki tüm yerleşik eşyaları temizle',
    );
    clearDecorBtn.addEventListener('click', () => {
      this.options.onClearDecor();
      this.updateSelectedInfo();
    });

    actionButtonsGroup.append(roamBtn, this.deleteDecorBtn, clearDecorBtn);
    modeHeaderRow.append(sectionSwitch, actionButtonsGroup);

    this.selectedInfoLine = document.createElement('div');
    this.selectedInfoLine.style.cssText =
      'font-size:11px;color:#e7cfa6;padding:4px 8px;border-radius:8px;background:rgba(18,10,6,0.45);border:1px solid rgba(235,180,106,0.18);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;';

    // 1. Bölüm: İç Mekân Eşyaları
    this.itemsPane = document.createElement('div');
    this.itemsPane.style.cssText = 'display:flex;flex-direction:column;gap:8px;';

    const decorCatRow = document.createElement('div');
    decorCatRow.className = 'toolbar-categories';

    this.decorListRow = document.createElement('div');
    this.decorListRow.style.cssText =
      'display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px;max-height:220px;overflow-y:auto;padding-right:2px;';

    for (const cat of DECOR_CATEGORIES) {
      const btn = this.createButton('toolbar-category-button', cat.label);
      btn.classList.toggle('is-active', this.activeDecorCategory === cat.id);
      btn.addEventListener('click', () => {
        this.activeDecorCategory = cat.id;
        for (const el of decorCatRow.querySelectorAll('button')) {
          el.classList.toggle('is-active', el === btn);
        }
        this.renderDecorList();
      });
      decorCatRow.appendChild(btn);
    }

    this.itemsPane.append(decorCatRow, this.decorListRow);

    // 2. Bölüm: Oda Ortamı
    this.stylePane = this.buildStylePane();

    this.decorBox.append(
      modeHeaderRow,
      this.selectedInfoLine,
      this.itemsPane,
      this.stylePane,
    );

    drawerBody.append(
      options.toolbars.objects,
      options.toolbars.terrain,
      options.toolbars.houses,
      this.decorBox,
    );

    this.element.append(this.drawerBar, drawerBody);

    this.bindEvents();
    this.renderDecorList();
  }

  getToolMode(): EditorToolMode {
    return this.toolMode;
  }

  getSelectedDecorItem(): InteriorItemDefinition | null {
    return this.selectedDecorItem;
  }

  clearSelectedDecorItem(): void {
    this.selectedDecorItem = null;
    this.renderDecorList();
  }

  setHidden(hidden: boolean): void {
    this.element.hidden = hidden;
  }

  setToolMode(mode: EditorToolMode): void {
    if (this.options.getViewMode() === 'room-detail') {
      this.toolMode = 'objects';
      this.objectsTabBtn.classList.add('is-active');
      this.terrainTabBtn.classList.remove('is-active');
      this.housesTabBtn.classList.remove('is-active');
      this.setGardenToolbarsVisible(false);
      this.decorBox.hidden = false;
      this.decorBox.style.display = 'flex';
      this.rotateLeftBtn.hidden = false;
      this.rotateRightBtn.hidden = false;
      this.options.onToolModeChange('objects');
      return;
    }

    this.toolMode = mode;
    this.objectsTabBtn.classList.toggle('is-active', mode === 'objects');
    this.terrainTabBtn.classList.toggle('is-active', mode === 'terrain');
    this.housesTabBtn.classList.toggle('is-active', mode === 'houses');

    this.setGardenToolbarsVisible(true);
    this.decorBox.hidden = true;
    this.decorBox.style.display = 'none';

    const showRotate = mode === 'objects';
    this.rotateLeftBtn.hidden = !showRotate;
    this.rotateRightBtn.hidden = !showRotate;

    this.options.onToolModeChange(mode);
  }

  syncForView(mode: ViewMode): void {
    this.element.hidden = mode === 'house-arch';
    this.element.classList.remove('is-collapsed');
    this.drawerToggleBtn.textContent = 'Gizle ▾';

    if (mode === 'room-detail') {
      this.updateSelectedInfo();
      this.objectsTabBtn.hidden = false;
      this.objectsTabBtn.textContent = 'Oda';
      this.objectsTabBtn.style.whiteSpace = 'nowrap';
      this.terrainTabBtn.hidden = true;
      this.housesTabBtn.hidden = true;
      this.rotateLeftBtn.hidden = false;
      this.rotateRightBtn.hidden = false;
      this.dockLeftBtn.hidden = false;
      this.dockRightBtn.hidden = false;

      this.setGardenToolbarsVisible(false);
      this.decorBox.hidden = false;
      this.decorBox.style.display = 'flex';
      this.setRoomSection(this.activeRoomSection);

      this.element.style.cssText =
        'display: block !important; visibility: visible !important; opacity: 1 !important; position: fixed !important; top: 80px !important; right: 16px !important; bottom: auto !important; left: auto !important; width: 320px !important; max-width: calc(100vw - 32px) !important; max-height: calc(100vh - 172px) !important; overflow-y: auto !important; z-index: 90 !important; transform: none !important;';
      document.body.appendChild(this.element);
      this.drawerBar.style.cursor = 'grab';
      this.drawerBar.title = 'Başlıktan sürükleyerek taşıyabilirsin';
    } else {
      this.objectsTabBtn.hidden = false;
      this.objectsTabBtn.textContent = 'Nesneler';
      this.objectsTabBtn.style.whiteSpace = '';
      this.terrainTabBtn.hidden = false;
      this.housesTabBtn.hidden = false;
      this.dockLeftBtn.hidden = true;
      this.dockRightBtn.hidden = true;
      this.decorBox.hidden = true;
      this.decorBox.style.display = 'none';

      this.element.style.cssText = '';
      this.drawerBar.style.cursor = '';
      this.drawerBar.title = '';

      this.setToolMode(this.toolMode);
    }
  }

  updateSelectedInfo(): void {
    const placedName = this.options.getSelectedPlacedDecorName();
    this.deleteDecorBtn.disabled = !placedName;
    this.deleteDecorBtn.style.opacity = placedName ? '1' : '0.45';

    if (placedName) {
      this.selectedInfoLine.textContent = `Seçili: ${placedName} • Sürükle veya Sil`;
      return;
    }

    if (!this.selectedDecorItem) {
      this.selectedInfoLine.textContent = 'Gezinme modu • Önizleme kapalı (Eşya seç veya Esc)';
      return;
    }

    this.selectedInfoLine.textContent = `Önizleme: ${this.selectedDecorItem.name} • Karoya bırak`;
  }

  renderDecorList(): void {
    this.decorListRow.replaceChildren();
    this.updateSelectedInfo();

    const filtered =
      this.activeDecorCategory === 'all'
        ? INTERIOR_CATALOG
        : INTERIOR_CATALOG.filter((i) => i.category === this.activeDecorCategory);

    for (const item of filtered) {
      const btn = this.createButton('toolbar-object-button', item.name, item.name);
      btn.style.cssText =
        'width:100%;text-align:left;padding:7px 9px;font-size:11px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;';
      const isCurrent = this.selectedDecorItem?.id === item.id;
      btn.classList.toggle('is-active', isCurrent);

      btn.addEventListener('click', () => {
        this.selectedDecorItem = isCurrent ? null : item;
        this.options.onSelectDecorItem(this.selectedDecorItem);
        this.renderDecorList();
      });

      this.decorListRow.appendChild(btn);
    }
  }

  destroy(): void {
    this.element.remove();
  }

  private createButton(
    className: string,
    text: string,
    title?: string,
  ): HTMLButtonElement {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = className;
    btn.textContent = text;
    if (title) btn.title = title;
    return btn;
  }

  private buildStylePane(): HTMLDivElement {
    const pane = document.createElement('div');
    pane.hidden = true;
    pane.style.cssText = 'display:flex;flex-direction:column;gap:7px;';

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
      if (wOpt) this.options.onWallStyleChange(wOpt);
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
      if (fOpt) {
        this.options.onFloorStyleChange(
          FLOOR_PATTERN_TO_TERRAIN[fOpt.pattern] ?? 'wood',
        );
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
      this.options.onLightingModeChange(lightSelect.value as RoomLightingMode);
    });

    pane.append(
      makeFieldRow('Duvar', wallSelect),
      makeFieldRow('Zemin', floorSelect),
      makeFieldRow('Işık', lightSelect),
    );
    return pane;
  }

  private setRoomSection(section: RoomPanelSection): void {
    this.activeRoomSection = section;
    this.sectionItemsBtn.classList.toggle('is-active', section === 'items');
    this.sectionStyleBtn.classList.toggle('is-active', section === 'room-style');
    this.itemsPane.style.display = section === 'items' ? 'flex' : 'none';
    this.stylePane.style.display = section === 'room-style' ? 'flex' : 'none';
  }

  private setGardenToolbarsVisible(visible: boolean): void {
    const { objects, terrain, houses } = this.options.toolbars;
    if (!visible) {
      objects.hidden = true;
      terrain.hidden = true;
      houses.hidden = true;
      objects.style.display = 'none';
      terrain.style.display = 'none';
      houses.style.display = 'none';
      return;
    }

    objects.hidden = this.toolMode !== 'objects';
    terrain.hidden = this.toolMode !== 'terrain';
    houses.hidden = this.toolMode !== 'houses';
    objects.style.display = this.toolMode === 'objects' ? 'flex' : 'none';
    terrain.style.display = this.toolMode === 'terrain' ? 'flex' : 'none';
    houses.style.display = this.toolMode === 'houses' ? 'flex' : 'none';
  }

  private applyDockPosition(side: 'left' | 'right'): void {
    if (this.options.getViewMode() !== 'room-detail') return;
    this.element.style.setProperty('top', '80px', 'important');
    this.element.style.setProperty('bottom', 'auto', 'important');
    if (side === 'left') {
      this.element.style.setProperty('left', '16px', 'important');
      this.element.style.setProperty('right', 'auto', 'important');
    } else {
      this.element.style.setProperty('right', '16px', 'important');
      this.element.style.setProperty('left', 'auto', 'important');
    }
  }

  private expand(): void {
    this.element.classList.remove('is-collapsed');
    this.drawerToggleBtn.textContent = 'Gizle ▾';
  }

  private bindEvents(): void {
    this.sectionItemsBtn.addEventListener('click', () => this.setRoomSection('items'));
    this.sectionStyleBtn.addEventListener('click', () => this.setRoomSection('room-style'));

    this.dockLeftBtn.addEventListener('click', () => this.applyDockPosition('left'));
    this.dockRightBtn.addEventListener('click', () => this.applyDockPosition('right'));

    this.rotateLeftBtn.addEventListener('click', () => this.options.onRotate(-1));
    this.rotateRightBtn.addEventListener('click', () => this.options.onRotate(1));

    this.objectsTabBtn.addEventListener('click', () => {
      this.expand();
      this.setToolMode('objects');
    });

    this.terrainTabBtn.addEventListener('click', () => {
      if (this.options.getViewMode() !== 'garden') return;
      this.expand();
      this.setToolMode('terrain');
    });

    this.housesTabBtn.addEventListener('click', () => {
      if (this.options.getViewMode() !== 'garden') return;
      this.expand();
      this.setToolMode('houses');
    });

    this.drawerToggleBtn.addEventListener('click', () => {
      const collapsed = this.element.classList.toggle('is-collapsed');
      this.drawerToggleBtn.textContent = collapsed ? 'Katalog ▴' : 'Gizle ▾';
    });

    this.drawerBar.addEventListener('pointerdown', (e: PointerEvent) => {
      if (this.options.getViewMode() !== 'room-detail') return;
      if ((e.target as HTMLElement)?.closest('button')) return;
      const rect = this.element.getBoundingClientRect();
      this.isDraggingDrawer = true;
      this.dragOffsetX = e.clientX - rect.left;
      this.dragOffsetY = e.clientY - rect.top;
      this.element.style.setProperty('left', `${rect.left}px`, 'important');
      this.element.style.setProperty('top', `${rect.top}px`, 'important');
      this.element.style.setProperty('right', 'auto', 'important');
      this.element.style.setProperty('bottom', 'auto', 'important');
      this.drawerBar.style.cursor = 'grabbing';
      this.drawerBar.setPointerCapture(e.pointerId);
    });

    this.drawerBar.addEventListener('pointermove', (e: PointerEvent) => {
      if (!this.isDraggingDrawer) return;
      const maxX = Math.max(8, window.innerWidth - this.element.offsetWidth - 8);
      const maxY = Math.max(8, window.innerHeight - this.element.offsetHeight - 84);
      const nextX = Math.min(maxX, Math.max(8, e.clientX - this.dragOffsetX));
      const nextY = Math.min(maxY, Math.max(8, e.clientY - this.dragOffsetY));
      this.element.style.setProperty('left', `${nextX}px`, 'important');
      this.element.style.setProperty('top', `${nextY}px`, 'important');
    });

    const stopDrag = (e: PointerEvent): void => {
      if (!this.isDraggingDrawer) return;
      this.isDraggingDrawer = false;
      this.drawerBar.style.cursor = 'grab';
      if (this.drawerBar.hasPointerCapture(e.pointerId)) {
        this.drawerBar.releasePointerCapture(e.pointerId);
      }
    };

    this.drawerBar.addEventListener('pointerup', stopDrag);
    this.drawerBar.addEventListener('pointercancel', stopDrag);
  }
}