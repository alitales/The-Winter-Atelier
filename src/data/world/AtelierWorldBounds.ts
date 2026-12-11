export const ATELIER_GRID_SIZE = {
  columns: 64,
  rows: 64,
} as const;

export type AtelierZoneId =
  | 'upper-stream'
  | 'waterfall-pond'
  | 'atelier-house'
  | 'holiday-plaza'
  | 'fire-nook';

export interface AtelierZoneSpec {
  readonly id: AtelierZoneId;
  readonly label: string;
  readonly minColumn: number;
  readonly maxColumn: number;
  readonly minRow: number;
  readonly maxRow: number;
}

export const ATELIER_ZONES: readonly AtelierZoneSpec[] = [
  {
    id: 'upper-stream',
    label: 'Yukarı Dere',
    minColumn: 8,
    maxColumn: 24,
    minRow: 4,
    maxRow: 24,
  },
  {
    id: 'waterfall-pond',
    label: 'Şelaleli Gölet',
    minColumn: 18,
    maxColumn: 36,
    minRow: 24,
    maxRow: 42,
  },
  {
    id: 'atelier-house',
    label: 'Kış Atölyesi',
    minColumn: 28,
    maxColumn: 44,
    minRow: 10,
    maxRow: 26,
  },
  {
    id: 'holiday-plaza',
    label: 'Yılbaşı Meydanı',
    minColumn: 38,
    maxColumn: 58,
    minRow: 14,
    maxRow: 36,
  },
  {
    id: 'fire-nook',
    label: 'Ateş Köşesi',
    minColumn: 10,
    maxColumn: 24,
    minRow: 34,
    maxRow: 52,
  },
];