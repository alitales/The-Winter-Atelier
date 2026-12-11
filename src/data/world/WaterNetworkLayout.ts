import type { GridPosition } from '../../world/isometric/IsometricCoordinates';

export interface WaterfallStepSpec {
  readonly id: string;
  readonly position: GridPosition;
  readonly widthTiles: number;
}

export interface PondShoreRockSpec {
  readonly id: string;
  readonly position: GridPosition;
  readonly scale: number;
  readonly snowCap: boolean;
}

export interface BridgeSpec {
  readonly id: string;
  readonly start: GridPosition;
  readonly end: GridPosition;
  readonly archHeight: number;
}

export interface DockSpec {
  readonly id: string;
  readonly anchor: GridPosition;
  readonly lengthTiles: number;
  readonly direction: 'east' | 'south';
}

export const STREAM_WAYPOINTS: readonly GridPosition[] = [
  { column: 10, row: 4 },
  { column: 13, row: 9 },
  { column: 16, row: 14 },
  { column: 20, row: 19 },
  { column: 23, row: 24 },
  { column: 25, row: 28 },
];

export const WATERFALL_STEPS: readonly WaterfallStepSpec[] = [
  { id: 'wf-upper', position: { column: 21, row: 21 }, widthTiles: 2.2 },
  { id: 'wf-lower', position: { column: 25, row: 28 }, widthTiles: 2.6 },
];

export const POND_SPEC = {
  center: { column: 27, row: 34 } satisfies GridPosition,
  radiusX: 7.2,
  radiusY: 5.8,
} as const;

export const POND_SHORE_ROCKS: readonly PondShoreRockSpec[] = [
  { id: 'pond-rock-nw', position: { column: 21, row: 30 }, scale: 1.55, snowCap: true },
  { id: 'pond-rock-w', position: { column: 20, row: 34 }, scale: 1.45, snowCap: true },
  { id: 'pond-rock-sw', position: { column: 22, row: 38 }, scale: 1.65, snowCap: true },
  { id: 'pond-rock-s', position: { column: 27, row: 40 }, scale: 1.5, snowCap: true },
  { id: 'pond-rock-se', position: { column: 32, row: 38 }, scale: 1.6, snowCap: true },
  { id: 'pond-rock-e', position: { column: 34, row: 34 }, scale: 1.4, snowCap: false },
  { id: 'pond-rock-ne', position: { column: 32, row: 29 }, scale: 1.5, snowCap: true },
  { id: 'pond-rock-island', position: { column: 30, row: 33 }, scale: 1.7, snowCap: true },
];

export const POND_BRIDGE: BridgeSpec = {
  id: 'pond-holiday-bridge',
  start: { column: 24, row: 28 },
  end: { column: 29, row: 31 },
  archHeight: 16,
};

export const POND_DOCK: DockSpec = {
  id: 'pond-lantern-dock',
  anchor: { column: 33, row: 35 },
  lengthTiles: 3,
  direction: 'east',
};