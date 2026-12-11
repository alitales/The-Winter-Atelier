import type { GridPosition } from '../../world/isometric/IsometricCoordinates';
import { HOUSE_TEMPLATES, type HouseTemplate } from '../houses/HouseTemplates';

export interface OtterSpot {
  readonly id: string;
  readonly position: GridPosition;
  readonly facing: 0 | 1 | 2 | 3;
  readonly swimPhaseOffset: number;
  readonly scale: number;
}

export interface SceneryPropSpot {
  readonly id: string;
  readonly kind: 'pine' | 'rock' | 'lantern-post';
  readonly position: GridPosition;
  readonly scale: number;
}

export interface WorldDiscoveryMission {
  readonly id: string;
  readonly title: string;
  readonly description: string;
  readonly targetPosition: GridPosition;
  readonly radius: number;
}

export const PRESET_WORLD_GRID_SIZE = {
  columns: 64,
  rows: 64,
} as const;

export const PRESET_STREAM_PATH: readonly GridPosition[] = [
  { column: 8, row: 5 },
  { column: 11, row: 10 },
  { column: 14, row: 16 },
  { column: 18, row: 22 },
  { column: 21, row: 27 },
  { column: 24, row: 31 },
];

export const PRESET_POND_CENTER: GridPosition = {
  column: 25,
  row: 33,
};

export const PRESET_POND_RADIUS = 6.5;

export const PRESET_PATH_TILES: readonly GridPosition[] = [
  { column: 37, row: 28 },
  { column: 36, row: 29 },
  { column: 35, row: 30 },
  { column: 34, row: 31 },
  { column: 33, row: 31 },
  { column: 32, row: 32 },
  { column: 31, row: 32 },
];

export const PRESET_OTTER_SPOTS: readonly OtterSpot[] = [
  {
    id: 'otter-pond-center',
    position: { column: 25, row: 33 },
    facing: 1,
    swimPhaseOffset: 0,
    scale: 1.75,
  },
  {
    id: 'otter-pond-east',
    position: { column: 27, row: 34 },
    facing: 2,
    swimPhaseOffset: 1.6,
    scale: 1.65,
  },
  {
    id: 'otter-stream-bend',
    position: { column: 18, row: 22 },
    facing: 1,
    swimPhaseOffset: 3.1,
    scale: 1.65,
  },
];

export const PRESET_SCENERY_PROPS: readonly SceneryPropSpot[] = [
  { id: 'pine-1', kind: 'pine', position: { column: 19, row: 28 }, scale: 1.6 },
  { id: 'pine-2', kind: 'pine', position: { column: 20, row: 38 }, scale: 1.75 },
  { id: 'pine-3', kind: 'pine', position: { column: 31, row: 38 }, scale: 1.65 },
  { id: 'pine-4', kind: 'pine', position: { column: 43, row: 22 }, scale: 1.7 },
  { id: 'pine-5', kind: 'pine', position: { column: 44, row: 32 }, scale: 1.55 },
  { id: 'pine-6', kind: 'pine', position: { column: 12, row: 14 }, scale: 1.6 },
  { id: 'rock-1', kind: 'rock', position: { column: 22, row: 29 }, scale: 1.5 },
  { id: 'rock-2', kind: 'rock', position: { column: 29, row: 30 }, scale: 1.6 },
  { id: 'rock-3', kind: 'rock', position: { column: 23, row: 37 }, scale: 1.45 },
  { id: 'rock-4', kind: 'rock', position: { column: 16, row: 19 }, scale: 1.4 },
  { id: 'post-1', kind: 'lantern-post', position: { column: 36, row: 28 }, scale: 1.5 },
  { id: 'post-2', kind: 'lantern-post', position: { column: 31, row: 32 }, scale: 1.5 },
];

export const PRESET_HOUSE_PLACEMENT: {
  readonly template: HouseTemplate;
  readonly position: GridPosition;
} = {
  template: HOUSE_TEMPLATES[0]!,
  position: { column: 36, row: 23 },
};

export const PRESET_DISCOVERY_MISSIONS: readonly WorldDiscoveryMission[] = [
  {
    id: 'mission-stream-pond',
    title: 'Dere ve Göleti Keşfet',
    description: 'İnce derenin açıldığı gölete ve yüzen su samurlarının yanına uğra.',
    targetPosition: { column: 25, row: 33 },
    radius: 7,
  },
  {
    id: 'mission-house-threshold',
    title: 'Atölye Evi Ziyareti',
    description: 'Patikayı takip ederek evin önüne gel ve iç dünyasını keşfet.',
    targetPosition: { column: 37, row: 26 },
    radius: 6,
  },
  {
    id: 'mission-upper-stream',
    title: 'Yukarı Dere Kıvrımı',
    description: 'Derenin kıvrıldığı karlı kıyı noktasını ziyaret et.',
    targetPosition: { column: 16, row: 19 },
    radius: 6,
  },
];