import type {
  HouseTemplate,
  RoomTemplate,
  RoomType,
} from '../../data/houses/HouseTemplates';

const ROOM_ICONS: Record<RoomType, string> = {
  'living-room': '🔥',
  bedroom: '🛏️',
  kitchen: '☕',
  bathroom: '🛁',
};

export class HouseRenderer {
  readonly element: HTMLDivElement;

  constructor() {
    this.element = document.createElement('div');
    this.element.className = 'house-renderer';
  }

  render(
    house: HouseTemplate,
    onSelect: (room: RoomTemplate) => void,
  ): void {
    this.element.replaceChildren();
    this.element.dataset.theme = house.theme;

    const header = document.createElement('div');
    header.className = 'house-renderer__header';

    const tag = document.createElement('span');
    tag.className = 'house-renderer__tag';
    tag.textContent = house.tag;

    const heading = document.createElement('h2');
    heading.textContent = house.name;

    const subtitle = document.createElement('p');
    subtitle.textContent = 'Dekore etmek istediğin odaya tıkla.';

    header.append(tag, heading, subtitle);

    const floor = document.createElement('div');
    floor.className = `house-floor house-floor--${house.theme}`;

    floor.style.gridTemplateColumns = `repeat(${house.columns}, minmax(0, 1fr))`;
    floor.style.gridTemplateRows = `repeat(${house.rows}, minmax(0, 1fr))`;

    for (const room of house.rooms) {
      const roomElement = document.createElement('button');

      roomElement.type = 'button';
      roomElement.className = `house-room room-${room.type}`;

      roomElement.style.gridColumn = `${room.x + 1} / span ${room.columns}`;
      roomElement.style.gridRow = `${room.y + 1} / span ${room.rows}`;

      const icon = document.createElement('span');
      icon.className = 'house-room__icon';
      icon.textContent = ROOM_ICONS[room.type];

      const name = document.createElement('span');
      name.className = 'house-room__name';
      name.textContent = room.name;

      const meta = document.createElement('span');
      meta.className = 'house-room__meta';
      meta.textContent = `${room.columns} × ${room.rows}`;

      roomElement.append(icon, name, meta);

      roomElement.addEventListener('click', () => onSelect(room));

      floor.appendChild(roomElement);
    }

    this.element.append(header, floor);
  }
}