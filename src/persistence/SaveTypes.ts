
export const SAVE_SCHEMA_VERSION = 1;

export const SAVE_STORAGE_KEY = 'the-winter-atelier-save';

// ==========================================
// JSON TYPES
// ==========================================

export type JsonPrimitive =
  | string
  | number
  | boolean
  | null;

export type JsonValue =
  | JsonPrimitive
  | JsonValue[]
  | { [key: string]: JsonValue };

export interface GridSize {
  columns: number;
  rows: number;
}

// ==========================================
// PROJECT
// ==========================================

export interface ProjectSaveData {
  id: string;
  title: string;
  plotId: string;
  createdAt: string;
  updatedAt: string;
  revision: number;
}

// ==========================================
// PLACED OBJECT
// ==========================================

export interface PlacedObjectSaveData {
  stableId: string;
  catalogId: string;
  position: {
    column: number;
    row: number;
  };
  rotation: number;
  footprint: {
    columns: number;
    rows: number;
  };
}

// ==========================================
// WORLD
// ==========================================

export interface WorldSaveData {
  gridSize: GridSize;
  terrain: Record<string, JsonValue>;
  buildings: JsonValue[];
  placedObjects: PlacedObjectSaveData[];
  environment: Record<string, JsonValue>;
}

// ==========================================
// PROGRESS
// ==========================================

export interface ProgressSaveData {
  completedMissionIds: string[];
  claimedRewardIds: string[];
  storyState: Record<string, JsonValue>;
}

// ==========================================
// SAVE ENVELOPE
// ==========================================

export interface SaveEnvelope {
  schemaVersion: number;
  project: ProjectSaveData;
  contentPackIds: string[];
  state: {
    world: WorldSaveData;
  };
  progress: ProgressSaveData;
}

// ==========================================
// SAVE RESULT
// ==========================================

export interface SaveResult {
  success: boolean;
  message: string;
  timestamp?: string;
}
