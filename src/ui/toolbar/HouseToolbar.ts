import {
  HOUSE_TEMPLATES,
  type HouseTemplate,
} from '../../data/houses/HouseTemplates';

export class HouseToolbar {
  readonly element: HTMLDivElement;

  private readonly buttons = new Map<string, HTMLButtonElement>();
  private selectedHouseId: string = HOUSE_TEMPLATES[0]!.id;
  private readonly onSelect: (house: HouseTemplate) => void;

  constructor(onSelect: (house: HouseTemplate) => void) {
    this.onSelect = onSelect;

    this.element = document.createElement('div');
    this.element.className = 'game-object-toolbar';

    const options = document.createElement('div');
    options.className = 'toolbar-options';

    for (const house of HOUSE_TEMPLATES) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'toolbar-object-button';
      button.textContent = `${house.icon} ${house.name}`;
      button.title = `${house.tag} • ${house.rooms.length} Oda`;

      button.addEventListener('click', () => {
        this.selectedHouseId = house.id;
        this.refresh();
        this.onSelect(house);
      });

      this.buttons.set(house.id, button);
      options.appendChild(button);
    }

    this.element.appendChild(options);
    this.refresh();
  }

  getSelectedHouse(): HouseTemplate {
    return (
      HOUSE_TEMPLATES.find((h) => h.id === this.selectedHouseId) ??
      HOUSE_TEMPLATES[0]!
    );
  }

  private refresh(): void {
    for (const [id, button] of this.buttons) {
      const active = id === this.selectedHouseId;
      button.classList.toggle('is-active', active);
      button.setAttribute('aria-pressed', String(active));
    }
  }
}