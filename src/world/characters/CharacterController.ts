
import { Character } from './Character';

import {
  IsometricCoordinates,
} from '../isometric/IsometricCoordinates';

interface ViewportSize {
  width: number;
  height: number;
}

export class CharacterController {
  private readonly character: Character;
  private readonly coordinates: IsometricCoordinates;
  private readonly getViewport: () => ViewportSize;

  private initialized = false;

  private readonly handledKeys = new Set([
    'w',
    'a',
    's',
    'd',
    'arrowup',
    'arrowdown',
    'arrowleft',
    'arrowright',
  ]);

  constructor(
    character: Character,
    coordinates: IsometricCoordinates,
    getViewport: () => ViewportSize,
  ) {
    this.character = character;
    this.coordinates = coordinates;
    this.getViewport = getViewport;

    // Tuş bırakma olayını canvas dışından da yakala.
    window.addEventListener(
      'keyup',
      this.handleGlobalKeyUp,
    );

    window.addEventListener(
      'blur',
      this.handleWindowBlur,
    );
  }

  handleKeyDown(event: KeyboardEvent): void {
    const key = event.key.toLowerCase();

    if (key === 'e' && !event.repeat) {
      this.toggleMode();
      event.preventDefault();
      return;
    }

    if (
      this.character.getMode() !== 'player' ||
      !this.handledKeys.has(key)
    ) {
      return;
    }

    event.preventDefault();
    this.character.handleKeyDown(key);
  }

  private handleGlobalKeyUp = (
    event: KeyboardEvent,
  ): void => {
    this.character.handleKeyUp(event.key);
  };

  private handleWindowBlur = (): void => {
    this.character.clearKeys();
  };

  handleKeyUp(event: KeyboardEvent): void {
    this.character.handleKeyUp(event.key);
  }

  handleBlur(): void {
    this.character.clearKeys();
  }

  private toggleMode(): void {
    const nextMode =
      this.character.getMode() === 'npc'
        ? 'player'
        : 'npc';

    this.character.setMode(nextMode);

    console.log('[CHARACTER] Mode:', nextMode);
  }

  updateScreenPosition(): void {
    if (this.initialized) {
      return;
    }

    const gridSize = this.coordinates.getGridSize();

    const viewport = this.getViewport();

    const halfWidth =
      this.coordinates.getGridSize().columns > 0
        ? 32
        : 32;

    const halfHeight = 16;

    const top = this.coordinates.gridToScreen(
      0,
      0,
      viewport.width,
      viewport.height,
    );

    const right = this.coordinates.gridToScreen(
      gridSize.columns - 1,
      0,
      viewport.width,
      viewport.height,
    );

    const bottom = this.coordinates.gridToScreen(
      gridSize.columns - 1,
      gridSize.rows - 1,
      viewport.width,
      viewport.height,
    );

    const left = this.coordinates.gridToScreen(
      0,
      gridSize.rows - 1,
      viewport.width,
      viewport.height,
    );

    this.character.setMovementBounds([
      { x: top.x, y: top.y - halfHeight },
      { x: right.x + halfWidth, y: right.y },
      { x: bottom.x, y: bottom.y + halfHeight },
      { x: left.x - halfWidth, y: left.y },
    ]);

    const startColumn = Math.floor(gridSize.columns / 2) + 2;
    const startRow = Math.floor(gridSize.rows / 2) + 2;

    const start = this.coordinates.gridToScreen(
      Math.min(startColumn, gridSize.columns - 1),
      Math.min(startRow, gridSize.rows - 1),
      viewport.width,
      viewport.height,
    );

    this.character.setPosition({
      column: Math.min(startColumn, gridSize.columns - 1),
      row: Math.min(startRow, gridSize.rows - 1),
    });

    this.character.setScreenPosition(
      start.x,
      start.y,
    );

    this.initialized = true;
  }

  destroy(): void {
    window.removeEventListener(
      'keyup',
      this.handleGlobalKeyUp,
    );

    window.removeEventListener(
      'blur',
      this.handleWindowBlur,
    );

    this.character.clearKeys();
  }
}
