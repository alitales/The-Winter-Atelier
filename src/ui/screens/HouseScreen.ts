import {
  HOUSE_TEMPLATES,
  type HouseTemplate,
  type RoomTemplate,
} from '../../data/houses/HouseTemplates';

import {
  FLOOR_FINISH_OPTIONS,
  WALL_FINISH_OPTIONS,
  type InteriorCategory,
  type InteriorItemDefinition,
  type RoomLightingMode,
} from '../../data/objects/InteriorCatalog';

import type { UIScreen } from '../core/UIScreen';
import { HouseRenderer } from '../../world/houses/HouseRenderer';
import type { InteriorDecorationSystem } from '../../world/houses/InteriorDecorationSystem';

import './HouseScreen.css';

const INTERIOR_CATEGORIES: ReadonlyArray<{ id: InteriorCategory; label: string }> = [
  { id: 'all', label: 'Tümü' },
  { id: 'seating', label: 'Oturma' },
  { id: 'bedroom', label: 'Yatak' },
  { id: 'kitchen-dining', label: 'Mutfak & Yemek' },
  { id: 'bathroom', label: 'Banyo' },
  { id: 'study-hobby', label: 'Çalışma & Hobi' },
  { id: 'decor-plants', label: 'Dekor & Duvar' },
  { id: 'lighting-cozy', label: 'Işık & Şömine' },
];

export class InteriorDecoratorPanel {
  readonly element: HTMLDivElement;

  private readonly system: InteriorDecorationSystem;
  private readonly getViewport: () => { width: number; height: number };
  private readonly onSelectItem: (item: InteriorItemDefinition) => void;

  private activeCategory: InteriorCategory = 'all';
  private readonly itemsContainer: HTMLDivElement;

  constructor(
    system: InteriorDecorationSystem,
    getViewport: () => { width: number; height: number },
    onSelectItem: (item: InteriorItemDefinition) => void,
  ) {
    this.system = system;
    this.getViewport = getViewport;
    this.onSelectItem = onSelectItem;

    this.element = document.createElement('div');
    this.element.className = 'interior-decorator-panel';
    this.element.style.cssText =
      'display:flex;flex-direction:column;gap:8px;padding:8px;background:rgba(18,24,33,0.9);color:#f3f6fa;border-radius:10px;max-height:240px;overflow:auto;';

    const controlsRow = document.createElement('div');
    controlsRow.style.cssText = 'display:flex;flex-wrap:wrap;gap:6px;align-items:center;';

    const wallSelect = document.createElement('select');
    wallSelect.setAttribute('aria-label', 'Duvar Rengi ve Kaplaması');
    for (const w of WALL_FINISH_OPTIONS) {
      const opt = document.createElement('option');
      opt.value = w.id;
      opt.textContent = `Duvar: ${w.name}`;
      wallSelect.appendChild(opt);
    }
    wallSelect.addEventListener('change', () => {
      const vp = this.getViewport();
      this.system.setWallFinish(wallSelect.value, vp.width, vp.height);
    });

    const floorSelect = document.createElement('select');
    floorSelect.setAttribute('aria-label', 'Zemin Kaplaması');
    for (const f of FLOOR_FINISH_OPTIONS) {
      const opt = document.createElement('option');
      opt.value = f.id;
      opt.textContent = `Zemin: ${f.name}`;
      floorSelect.appendChild(opt);
    }
    floorSelect.addEventListener('change', () => {
      const vp = this.getViewport();
      this.system.setFloorFinish(floorSelect.value, vp.width, vp.height);
    });

    const lightSelect = document.createElement('select');
    lightSelect.setAttribute('aria-label', 'Oda Işık Modu');
    const lightModes: ReadonlyArray<{ value: RoomLightingMode; label: string }> = [
      { value: 'daylight', label: 'Işık: Gündüz' },
      { value: 'cozy-evening', label: 'Işık: Sıcak Akşam' },
      { value: 'holiday-glow', label: 'Işık: Yılbaşı Loş' },
    ];
    for (const m of lightModes) {
      const opt = document.createElement('option');
      opt.value = m.value;
      opt.textContent = m.label;
      lightSelect.appendChild(opt);
    }
    lightSelect.addEventListener('change', () => {
      const vp = this.getViewport();
      this.system.setLightingMode(
        lightSelect.value as RoomLightingMode,
        vp.width,
        vp.height,
      );
    });

    const clearBtn = document.createElement('button');
    clearBtn.type = 'button';
    clearBtn.textContent = 'Eşyaları Temizle';
    clearBtn.addEventListener('click', () => {
      const vp = this.getViewport();
      this.system.clearItems(vp.width, vp.height);
    });

    controlsRow.append(wallSelect, floorSelect, lightSelect, clearBtn);

    const catRow = document.createElement('div');
    catRow.style.cssText = 'display:flex;flex-wrap:wrap;gap:4px;';

    for (const cat of INTERIOR_CATEGORIES) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.textContent = cat.label;
      btn.dataset.category = cat.id;
      btn.addEventListener('click', () => {
        this.activeCategory = cat.id;
        this.renderItems();
      });
      catRow.appendChild(btn);
    }

    this.itemsContainer = document.createElement('div');
    this.itemsContainer.style.cssText = 'display:flex;flex-wrap:wrap;gap:6px;';

    this.element.append(controlsRow, catRow, this.itemsContainer);
    this.renderItems();
  }

  private renderItems(): void {
    this.itemsContainer.replaceChildren();
    const list = this.system.getItemsByCategory(this.activeCategory);

    for (const item of list) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.textContent = `${item.name} (${item.tag})`;
      btn.addEventListener('click', () => {
        this.onSelectItem(item);
      });
      this.itemsContainer.appendChild(btn);
    }
  }
}

export class HouseScreen implements UIScreen {
  readonly id = 'house';
  readonly element: HTMLElement;

  private readonly renderer: HouseRenderer;
  private readonly viewContainer: HTMLDivElement;

  private readonly onEnterRoom: (
    house: HouseTemplate,
    room: RoomTemplate,
  ) => void;

  private readonly onBack: () => void;
  private readonly onSelectHouse?: (house: HouseTemplate) => void;

  private selectedHouse: HouseTemplate | null = null;
  private swapTimer: ReturnType<typeof setTimeout> | null = null;

  constructor(
    onEnterRoom: (
      house: HouseTemplate,
      room: RoomTemplate,
    ) => void,
    onBack: () => void,
    onSelectHouse?: (house: HouseTemplate) => void,
  ) {
    this.onEnterRoom = onEnterRoom;
    this.onBack = onBack;
    this.onSelectHouse = onSelectHouse;
    this.renderer = new HouseRenderer();

    this.element = document.createElement('section');
    this.element.className = 'house-screen';
    this.element.hidden = true;

    this.viewContainer = document.createElement('div');
    this.viewContainer.className = 'house-screen__view';
    this.element.appendChild(this.viewContainer);

    this.showHouseSelection(false);
  }

  onEnter(): void {
    if (this.selectedHouse) {
      this.selectHouse(this.selectedHouse, false);
    } else {
      this.showHouseSelection(false);
    }
  }

  private animateViewSwap(renderFn: () => void): void {
    if (this.swapTimer) {
      clearTimeout(this.swapTimer);
      this.swapTimer = null;
    }

    this.viewContainer.classList.add('is-switching');

    this.swapTimer = setTimeout(() => {
      this.swapTimer = null;
      renderFn();
      requestAnimationFrame(() => {
        this.viewContainer.classList.remove('is-switching');
      });
    }, 140);
  }

  private showHouseSelection(animated = true): void {
    const render = (): void => {
      this.viewContainer.replaceChildren();

      const topBar = document.createElement('div');
      topBar.className = 'house-screen__topbar';

      const backButton = document.createElement('button');
      backButton.type = 'button';
      backButton.className = 'house-back-button';
      backButton.textContent = '← Bahçeye dön';
      backButton.addEventListener('click', () => {
        this.onBack();
      });

      topBar.appendChild(backButton);

      const heading = document.createElement('h1');
      heading.textContent = 'EVİMİZ';

      const description = document.createElement('p');
      description.textContent =
        'Kendi kış sığınağını seç, odalarına gir ve içini dekore et.';

      const cards = document.createElement('div');
      cards.className = 'house-template-list';

      for (const house of HOUSE_TEMPLATES) {
        const card = document.createElement('button');

        card.type = 'button';
        card.className = `house-template-card house-template-card--${house.theme}`;

        const badge = document.createElement('span');
        badge.className = 'house-template-card__tag';
        badge.textContent = house.tag;

        const title = document.createElement('h2');
        title.textContent = house.name;

        const miniPlan = this.createMiniFloorPlan(house);

        const detail = document.createElement('p');
        detail.textContent = house.description;

        const footer = document.createElement('div');
        footer.className = 'house-template-card__footer';
        footer.textContent = `${house.rooms.length} Oda • ${house.columns} × ${house.rows}`;

        card.append(badge, title, miniPlan, detail, footer);

        card.addEventListener('click', () => {
          this.selectHouse(house, true);
        });

        cards.appendChild(card);
      }

      this.viewContainer.append(topBar, heading, description, cards);
    };

    if (animated) {
      this.animateViewSwap(render);
    } else {
      render();
    }
  }

  private createMiniFloorPlan(house: HouseTemplate): HTMLDivElement {
    const preview = document.createElement('div');
    preview.className = 'house-mini-plan';
    preview.style.gridTemplateColumns = `repeat(${house.columns}, minmax(0, 1fr))`;
    preview.style.gridTemplateRows = `repeat(${house.rows}, minmax(0, 1fr))`;

    for (const room of house.rooms) {
      const cell = document.createElement('div');
      cell.className = `house-mini-plan__room room-${room.type}`;
      cell.style.gridColumn = `${room.x + 1} / span ${room.columns}`;
      cell.style.gridRow = `${room.y + 1} / span ${room.rows}`;
      preview.appendChild(cell);
    }

    return preview;
  }

  private selectHouse(house: HouseTemplate, animated = true): void {
    this.selectedHouse = house;
    this.onSelectHouse?.(house);

    const render = (): void => {
      this.renderer.render(house, (room) => {
        this.onEnterRoom(house, room);
      });

      const topBar = document.createElement('div');
      topBar.className = 'house-screen__topbar';

      const backButton = document.createElement('button');
      backButton.type = 'button';
      backButton.className = 'house-back-button';
      backButton.textContent = '← Ev seçimine dön';
      backButton.addEventListener('click', () => {
        this.selectedHouse = null;
        this.showHouseSelection(true);
      });

      topBar.appendChild(backButton);

      this.viewContainer.replaceChildren(
        topBar,
        this.renderer.element,
      );
    };

    if (animated) {
      this.animateViewSwap(render);
    } else {
      render();
    }
  }

  getSelectedHouse(): HouseTemplate | null {
    return this.selectedHouse;
  }
}