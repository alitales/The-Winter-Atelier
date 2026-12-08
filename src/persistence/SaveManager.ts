
import {
  SAVE_SCHEMA_VERSION,
  SAVE_STORAGE_KEY,
  type GridSize,
  type SaveEnvelope,
  type SaveResult,
  type PlacedObjectSaveData,
} from './SaveTypes';

// ==========================================
// SAVE MANAGER
// ==========================================

export class SaveManager {

  // ========================================
  // CONFIGURATION
  // ========================================

  private readonly storageKey: string;

  private autosaveTimer:
    ReturnType<typeof setTimeout> | null = null;

  private readonly autosaveDelay = 700;

  // ========================================
  // CONSTRUCTOR
  // ========================================

  constructor(
    storageKey: string = SAVE_STORAGE_KEY,
  ) {
    this.storageKey = storageKey;
  }

  // ========================================
  // CREATE NEW SAVE
  // ========================================

  createNewSave(
    gridSize: GridSize,
    title = 'My Winter Atelier',
  ): SaveEnvelope {
    const now = new Date().toISOString();

    return {
      schemaVersion: SAVE_SCHEMA_VERSION,

      project: {
        id: this.createId(),
        title,
        plotId: 'main-plot',
        createdAt: now,
        updatedAt: now,
        revision: 1,
      },

      contentPackIds: [
        'winter-atelier-2026',
      ],

      state: {
        world: {
          gridSize: {
            columns: gridSize.columns,
            rows: gridSize.rows,
          },

          terrain: {},

          buildings: [],

          placedObjects: [],

          environment: {},
        },
      },

      progress: {
        completedMissionIds: [],
        claimedRewardIds: [],
        storyState: {},
      },
    };
  }

  // ========================================
  // SAVE
  // ========================================

  save(
    envelope: SaveEnvelope,
  ): SaveResult {
    try {
      if (!this.isValidSave(envelope)) {
        throw new Error(
          'Invalid save data.',
        );
      }

      const snapshot = this.clone(envelope);

      snapshot.schemaVersion = SAVE_SCHEMA_VERSION;

      snapshot.project.updatedAt =
        new Date().toISOString();

      snapshot.project.revision++;

      localStorage.setItem(
        this.storageKey,
        JSON.stringify(snapshot),
      );

      console.log(
        '[SAVE] Game saved successfully.',
        snapshot.project.revision,
      );

      return {
        success: true,
        message: 'Game saved successfully.',
        timestamp: snapshot.project.updatedAt,
      };

    } catch (error) {
      console.error(
        '[SAVE] Save failed:',
        error,
      );

      return {
        success: false,
        message:
          error instanceof Error
            ? error.message
            : 'Unknown save error.',
      };
    }
  }

  // ========================================
  // LOAD
  // ========================================

  load(): SaveEnvelope | null {
    const rawData = localStorage.getItem(
      this.storageKey,
    );

    if (!rawData) {
      console.log(
        '[SAVE] No previous save found.',
      );

      return null;
    }

    try {
      const parsed: unknown = JSON.parse(rawData);

      if (!this.isValidSave(parsed)) {
        throw new Error(
          'Save data structure is invalid.',
        );
      }

      if (
        parsed.schemaVersion !== SAVE_SCHEMA_VERSION
      ) {
        throw new Error(
          `Unsupported save version: ${parsed.schemaVersion}`,
        );
      }

      console.log(
        '[SAVE] Game loaded successfully.',
        parsed.project.id,
      );

      return parsed;

    } catch (error) {
      console.error(
        '[SAVE] Load failed:',
        error,
      );

      throw error;
    }
  }

  // ========================================
  // HAS SAVE
  // ========================================

  hasSave(): boolean {
    return localStorage.getItem(
      this.storageKey,
    ) !== null;
  }

  // ========================================
  // DELETE SAVE
  // ========================================

  deleteSave(): void {
    this.cancelAutosave();

    localStorage.removeItem(
      this.storageKey,
    );

    console.log(
      '[SAVE] Save deleted.',
    );
  }

  // ========================================
  // AUTOSAVE
  // ========================================

  scheduleAutosave(
    envelope: SaveEnvelope,
    onComplete?: (result: SaveResult) => void,
  ): void {
    this.cancelAutosave();

    const snapshot = this.clone(envelope);

    this.autosaveTimer = setTimeout(() => {
      this.autosaveTimer = null;

      const result = this.save(snapshot);

      onComplete?.(result);

    }, this.autosaveDelay);
  }

  // ========================================
  // CANCEL AUTOSAVE
  // ========================================

  cancelAutosave(): void {
    if (this.autosaveTimer === null) {
      return;
    }

    clearTimeout(this.autosaveTimer);

    this.autosaveTimer = null;
  }

  // ========================================
  // EXPORT JSON
  // ========================================

  exportToFile(
    envelope?: SaveEnvelope,
  ): void {
    const saveData = envelope ?? this.load();

    if (!saveData) {
      throw new Error(
        'There is no save to export.',
      );
    }

    const json = JSON.stringify(
      saveData,
      null,
      2,
    );

    const blob = new Blob(
      [json],
      {
        type: 'application/json',
      },
    );

    const url = URL.createObjectURL(blob);

    const link = document.createElement('a');

    link.href = url;

    link.download =
      `winter-atelier-${saveData.project.id}.json`;

    document.body.appendChild(link);

    link.click();

    link.remove();

    URL.revokeObjectURL(url);

    console.log(
      '[SAVE] Backup exported.',
    );
  }

  // ========================================
  // IMPORT JSON
  // ========================================

  async importFromFile(
    file: File,
  ): Promise<SaveResult> {
    try {
      if (
        file.type !== 'application/json' &&
        !file.name.toLowerCase().endsWith('.json')
      ) {
        throw new Error(
          'Please select a JSON save file.',
        );
      }

      const text = await file.text();

      const parsed: unknown = JSON.parse(text);

      if (!this.isValidSave(parsed)) {
        throw new Error(
          'Imported save data is invalid.',
        );
      }

      if (
        parsed.schemaVersion !== SAVE_SCHEMA_VERSION
      ) {
        throw new Error(
          `Unsupported save version: ${parsed.schemaVersion}`,
        );
      }

      return this.save(parsed);

    } catch (error) {
      console.error(
        '[SAVE] Import failed:',
        error,
      );

      return {
        success: false,
        message:
          error instanceof Error
            ? error.message
            : 'Unknown import error.',
      };
    }
  }

  // ========================================
  // VALIDATE SAVE
  // ========================================

  private isValidSave(
    value: unknown,
  ): value is SaveEnvelope {
    if (!this.isRecord(value)) {
      return false;
    }

    if (
      typeof value.schemaVersion !== 'number' ||
      !this.isRecord(value.project) ||
      !this.isRecord(value.state) ||
      !this.isRecord(value.state.world) ||
      !this.isRecord(value.progress)
    ) {
      return false;
    }

    const project = value.project;
    const world = value.state.world;
    const progress = value.progress;

    if (
      typeof project.id !== 'string' ||
      typeof project.title !== 'string' ||
      typeof project.plotId !== 'string' ||
      typeof project.createdAt !== 'string' ||
      typeof project.updatedAt !== 'string' ||
      !Number.isInteger(project.revision) ||
      (project.revision as number) < 0
    ) {
      return false;
    }

    if (
      !this.isRecord(world.gridSize) ||
      !this.isValidGridSize(world.gridSize) ||
      !this.isRecord(world.terrain) ||
      !Array.isArray(world.buildings) ||
      !Array.isArray(world.placedObjects) ||
      !this.isRecord(world.environment)
    ) {
      return false;
    }

    if (
      !world.buildings.every(
        (item) => this.isJsonValue(item),
      )
    ) {
      return false;
    }

    if (
      !world.placedObjects.every(
        (item) => this.isValidPlacedObject(item),
      )
    ) {
      return false;
    }

    if (
      !this.isJsonRecord(world.terrain) ||
      !this.isJsonRecord(world.environment) ||
      !Array.isArray(value.contentPackIds) ||
      !value.contentPackIds.every(
        (item) => typeof item === 'string',
      )
    ) {
      return false;
    }

    if (
      !Array.isArray(progress.completedMissionIds) ||
      !progress.completedMissionIds.every(
        (item) => typeof item === 'string',
      ) ||
      !Array.isArray(progress.claimedRewardIds) ||
      !progress.claimedRewardIds.every(
        (item) => typeof item === 'string',
      ) ||
      !this.isJsonRecord(progress.storyState)
    ) {
      return false;
    }

    return true;
  }

  // ========================================
  // VALIDATE GRID SIZE
  // ========================================

  private isValidGridSize(
    value: Record<string, unknown>,
  ): boolean {
    return (
      Number.isInteger(value.columns) &&
      Number.isInteger(value.rows) &&
      (value.columns as number) >= 1 &&
      (value.rows as number) >= 1
    );
  }

  // ========================================
  // VALIDATE PLACED OBJECT
  // ========================================

  private isValidPlacedObject(
    value: unknown,
  ): value is PlacedObjectSaveData {
    if (!this.isRecord(value)) {
      return false;
    }

    if (
      typeof value.stableId !== 'string' ||
      typeof value.catalogId !== 'string' ||
      typeof value.rotation !== 'number' ||
      !Number.isFinite(value.rotation) ||
      !this.isRecord(value.position) ||
      !this.isRecord(value.footprint)
    ) {
      return false;
    }

    return (
      Number.isInteger(value.position.column) &&
      Number.isInteger(value.position.row) &&
      Number.isInteger(value.footprint.columns) &&
      Number.isInteger(value.footprint.rows) &&
      (value.footprint.columns as number) > 0 &&
      (value.footprint.rows as number) > 0
    );
  }

  // ========================================
  // VALIDATE JSON RECORD
  // ========================================

  private isJsonRecord(
    value: unknown,
  ): boolean {
    if (!this.isRecord(value)) {
      return false;
    }

    return Object.values(value).every(
      (item) => this.isJsonValue(item),
    );
  }

  // ========================================
  // VALIDATE JSON VALUE
  // ========================================

  private isJsonValue(
    value: unknown,
  ): boolean {
    if (
      value === null ||
      typeof value === 'string' ||
      typeof value === 'boolean'
    ) {
      return true;
    }

    if (typeof value === 'number') {
      return Number.isFinite(value);
    }

    if (Array.isArray(value)) {
      return value.every(
        (item) => this.isJsonValue(item),
      );
    }

    if (this.isRecord(value)) {
      return Object.values(value).every(
        (item) => this.isJsonValue(item),
      );
    }

    return false;
  }

  // ========================================
  // OBJECT CHECK
  // ========================================

  private isRecord(
    value: unknown,
  ): value is Record<string, any> {
    return (
      typeof value === 'object' &&
      value !== null &&
      !Array.isArray(value)
    );
  }

  // ========================================
  // CLONE
  // ========================================

  private clone<T>(value: T): T {
    return JSON.parse(
      JSON.stringify(value),
    ) as T;
  }

  // ========================================
  // CREATE ID
  // ========================================

  private createId(): string {
    if (
      typeof crypto !== 'undefined' &&
      typeof crypto.randomUUID === 'function'
    ) {
      return crypto.randomUUID();
    }

    return [
      Date.now().toString(36),
      Math.random().toString(36).slice(2),
    ].join('-');
  }
}
