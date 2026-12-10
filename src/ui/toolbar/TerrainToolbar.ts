
import type { TerrainType } from '../../world/environment/SnowTerrain';

import './TerrainToolbar.css';

interface TerrainOption {
  id: TerrainType;
  label: string;
  color: string;
}

const TERRAIN_OPTIONS: TerrainOption[] = [
  { id: 'snow', label: 'Kar', color: '#e4edf3' },
  { id: 'stone', label: 'Taş', color: '#929da5' },
  { id: 'wood', label: 'Ahşap', color: '#9a6848' },
  { id: 'path', label: 'Yol', color: '#555e68' },
];

export class TerrainToolbar {
  readonly element: HTMLDivElement;

  private readonly buttons = new Map<
    TerrainType,
    HTMLButtonElement
  >();

  private selectedTerrain: TerrainType = 'snow';

  private readonly onSelect: (terrain: TerrainType) => void;

  constructor(
    onSelect: (terrain: TerrainType) => void,
  ) {
    this.onSelect = onSelect;

    this.element = document.createElement('div');
    this.element.className = 'terrain-toolbar';

    const heading = document.createElement('div');
    heading.className = 'terrain-toolbar-heading';
    heading.textContent = 'ZEMİN KATALOĞU';

    const options = document.createElement('div');
    options.className = 'terrain-toolbar-options';

    this.element.append(heading, options);

    for (const terrain of TERRAIN_OPTIONS) {
      const button = document.createElement('button');

      button.type = 'button';
      button.className = 'terrain-option';
      button.dataset.terrain = terrain.id;

      const swatch = document.createElement('span');
      swatch.className = 'terrain-swatch';
      swatch.style.backgroundColor = terrain.color;

      const label = document.createElement('span');
      label.textContent = terrain.label;

      button.append(swatch, label);

      button.addEventListener('click', () => {
        this.select(terrain.id);
      });

      options.appendChild(button);
      this.buttons.set(terrain.id, button);
    }

    this.refresh();
  }

  private select(terrain: TerrainType): void {
    this.selectedTerrain = terrain;
    this.refresh();
    this.onSelect(terrain);
  }

  private refresh(): void {
    for (const [terrain, button] of this.buttons) {
      const active = terrain === this.selectedTerrain;

      button.classList.toggle('active', active);
      button.setAttribute(
        'aria-pressed',
        String(active),
      );
    }
  }
}
