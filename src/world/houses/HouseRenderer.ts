
import type { HouseTemplate, RoomTemplate } from '../../data/houses/HouseTemplates';

export class HouseRenderer {
  readonly element: HTMLDivElement;

  constructor() {
    this.element = document.createElement('div');
    this.element.className = 'house-renderer';
  }

  render(house: HouseTemplate, onSelect: (room: RoomTemplate) => void): void {
    this.element.replaceChildren();

    const heading = document.createElement('h2');
    heading.textContent = house.name;

    const subtitle = document.createElement('p');
    subtitle.textContent = 'Dekore etmek için bir oda seç.';

    const floor = document.createElement('div');
    floor.className = 'house-floor';

    floor.style.gridTemplateColumns = `repeat(${house.columns}, minmax(0, 1fr))`;
    floor.style.gridTemplateRows = `repeat(${house.rows}, minmax(0, 1fr))`;

    for (const room of house.rooms) {
      const roomElement = document.createElement('button');

      roomElement.type = 'button';
      roomElement.className = `house-room room-${room.type}`;

      roomElement.textContent = room.name;

      roomElement.style.gridColumn = `${room.x + 1} / span ${room.columns}`;
      roomElement.style.gridRow = `${room.y + 1} / span ${room.rows}`;

      roomElement.addEventListener('click', () => onSelect(room));

      floor.appendChild(roomElement);
    }

    this.element.append(heading, subtitle, floor);
  }
}
