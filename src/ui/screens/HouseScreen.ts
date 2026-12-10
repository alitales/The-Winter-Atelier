
import {
  HOUSE_TEMPLATES,
  type HouseTemplate,
  type RoomTemplate,
} from '../../data/houses/HouseTemplates';

import { HouseRenderer } from '../../world/houses/HouseRenderer';

import './HouseScreen.css';

export class HouseScreen {
  readonly element: HTMLElement;

  private readonly renderer: HouseRenderer;

  private readonly onEnterRoom: (
    house: HouseTemplate,
    room: RoomTemplate,
  ) => void;

  private selectedHouse: HouseTemplate | null = null;

  constructor(
    onEnterRoom: (
      house: HouseTemplate,
      room: RoomTemplate,
    ) => void,
  ) {
    this.onEnterRoom = onEnterRoom;
    this.renderer = new HouseRenderer();

    this.element = document.createElement('section');
    this.element.className = 'house-screen';

    this.showHouseSelection();
  }

  show(): void {
    this.element.classList.add('is-visible');
  }

  hide(): void {
    this.element.classList.remove('is-visible');
  }

  private showHouseSelection(): void {
    this.element.replaceChildren();

    const heading = document.createElement('h1');
    heading.textContent = 'EVİMİZ';

    const description = document.createElement('p');
    description.textContent =
      'Bir ev seç ve kendi yaşam alanını oluştur.';

    const cards = document.createElement('div');
    cards.className = 'house-template-list';

    for (const house of HOUSE_TEMPLATES) {
      const card = document.createElement('button');

      card.type = 'button';
      card.className = 'house-template-card';

      const title = document.createElement('h2');
      title.textContent = house.name;

      const detail = document.createElement('p');
      detail.textContent = house.description;

      const size = document.createElement('span');
      size.textContent = `${house.columns} × ${house.rows}`;

      card.append(title, detail, size);

      card.addEventListener('click', () => {
        this.selectHouse(house);
      });

      cards.appendChild(card);
    }

    this.element.append(heading, description, cards);
  }

  private selectHouse(house: HouseTemplate): void {
    this.selectedHouse = house;

    this.renderer.render(house, (room) => {
      this.onEnterRoom(house, room);
    });

    const backButton = document.createElement('button');

    backButton.type = 'button';
    backButton.className = 'house-back-button';
    backButton.textContent = '← Ev seçimine dön';

    backButton.addEventListener('click', () => {
      this.showHouseSelection();
    });

    this.element.replaceChildren(
      backButton,
      this.renderer.element,
    );
  }

  getSelectedHouse(): HouseTemplate | null {
    return this.selectedHouse;
  }
}
