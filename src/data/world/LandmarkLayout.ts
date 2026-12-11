import type { GridPosition } from '../../world/isometric/IsometricCoordinates';

export interface MarketStallSpec {
  readonly id: string;
  readonly position: GridPosition;
  readonly awningColor: number;
  readonly orientation: 'se' | 'sw';
}

export interface GiftPileSpec {
  readonly offsetX: number;
  readonly offsetY: number;
  readonly width: number;
  readonly height: number;
  readonly boxColor: number;
  readonly ribbonColor: number;
}

export interface StringLightPoleSpec {
  readonly id: string;
  readonly position: GridPosition;
}

export const HOLIDAY_PLAZA_LAYOUT = {
  center: { column: 48, row: 24 } satisfies GridPosition,
  plazaRadiusX: 7.5,
  plazaRadiusY: 6.2,
  treePosition: { column: 48, row: 23 } satisfies GridPosition,
  snowmanPosition: { column: 53, row: 28 } satisfies GridPosition,
  stalls: [
    {
      id: 'stall-west',
      position: { column: 42, row: 21 },
      awningColor: 0xc93844,
      orientation: 'se',
    },
    {
      id: 'stall-north',
      position: { column: 52, row: 19 },
      awningColor: 0xb8324a,
      orientation: 'sw',
    },
    {
      id: 'stall-east',
      position: { column: 55, row: 25 },
      awningColor: 0xc93844,
      orientation: 'sw',
    },
  ] satisfies readonly MarketStallSpec[],
  lightPoles: [
    { id: 'plaza-pole-1', position: { column: 41, row: 25 } },
    { id: 'plaza-pole-2', position: { column: 44, row: 17 } },
    { id: 'plaza-pole-3', position: { column: 54, row: 18 } },
    { id: 'plaza-pole-4', position: { column: 56, row: 27 } },
  ] satisfies readonly StringLightPoleSpec[],
  giftsAroundTree: [
    { offsetX: -22, offsetY: 6, width: 12, height: 10, boxColor: 0xd94350, ribbonColor: 0xffd15c },
    { offsetX: -10, offsetY: 11, width: 14, height: 11, boxColor: 0x2c6db2, ribbonColor: 0xfff0c2 },
    { offsetX: 8, offsetY: 10, width: 13, height: 10, boxColor: 0xe6a23c, ribbonColor: 0xc93844 },
    { offsetX: 20, offsetY: 5, width: 11, height: 9, boxColor: 0x9b4d96, ribbonColor: 0xffd15c },
    { offsetX: -2, offsetY: 14, width: 10, height: 8, boxColor: 0x3b8c5a, ribbonColor: 0xff8fa3 },
  ] satisfies readonly GiftPileSpec[],
} as const;

export const FIRE_NOOK_LAYOUT = {
  center: { column: 16, row: 43 } satisfies GridPosition,
  patioRadiusX: 4.8,
  patioRadiusY: 4.2,
  firePitPosition: { column: 17, row: 44 } satisfies GridPosition,
  pergolaAnchor: { column: 15, row: 41 } satisfies GridPosition,
  cushionSeats: [
    { id: 'seat-back', position: { column: 15, row: 41 }, facing: 'se' as const },
    { id: 'seat-left', position: { column: 14, row: 43 }, facing: 'ne' as const },
    { id: 'seat-right', position: { column: 19, row: 43 }, facing: 'sw' as const },
  ],
  lanternPositions: [
    { column: 14, row: 46 },
    { column: 20, row: 45 },
  ] satisfies readonly GridPosition[],
} as const;