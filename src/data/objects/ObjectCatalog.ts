
export const OBJECT_CATALOG = [
  {
    id: 'small-tree',
    label: 'Küçük Çam',
    category: 'trees',
    categoryLabel: 'Ağaçlar',
    icon: '🌲',
    assetPath: '/assets/nature/pine-small.svg',
    decorationStyle: 'tree-lights',
    placementLayer: 'object',
    scale: 1,
    footprint: { columns: 1, rows: 1 },
  },
  {
    id: 'medium-tree',
    label: 'Orta Çam',
    category: 'trees',
    categoryLabel: 'Ağaçlar',
    icon: '🌲',
    assetPath: '/assets/nature/pine-medium.svg',
    decorationStyle: 'tree-lights',
    placementLayer: 'object',
    scale: 1,
    footprint: { columns: 1, rows: 1 },
  },
  {
    id: 'large-tree',
    label: 'Büyük Çam',
    category: 'trees',
    categoryLabel: 'Ağaçlar',
    icon: '🌲',
    assetPath: '/assets/nature/pine-large.svg',
    decorationStyle: 'tree-lights',
    placementLayer: 'object',
    scale: 1,
    footprint: { columns: 1, rows: 1 },
  },
  {
    id: 'foundation-tile',
    label: 'Temel Karosu',
    category: 'architecture',
    categoryLabel: 'Mimari',
    icon: '🧱',
    assetPath: '/assets/buildings/foundation-tile.svg',
    decorationStyle: 'foundation',
    placementLayer: 'foundation',
    scale: 1,
    footprint: { columns: 1, rows: 1 },
  },
  {
    id: 'shrub',
    label: 'Kar Çalısı',
    category: 'nature',
    categoryLabel: 'Doğa',
    icon: '🌿',
    assetPath: '/assets/nature/shrub.svg',
    decorationStyle: 'none',
    placementLayer: 'object',
    scale: 0.55,
    footprint: { columns: 1, rows: 1 },
  },
  {
    id: 'rock',
    label: 'Kar Kayası',
    category: 'nature',
    categoryLabel: 'Doğa',
    icon: '🪨',
    assetPath: '/assets/environment/rock.svg',
    decorationStyle: 'none',
    placementLayer: 'object',
    scale: 0.45,
    footprint: { columns: 1, rows: 1 },
  },
  {
    id: 'street-lamp',
    label: 'Sokak Lambası',
    category: 'lighting',
    categoryLabel: 'Aydınlatma',
    icon: '🏮',
    assetPath: '/assets/decorations/street-lamp.svg',
    decorationStyle: 'street-lamp',
    placementLayer: 'object',
    scale: 0.60,
    footprint: { columns: 1, rows: 1 },
  },
  {
    id: 'fence',
    label: 'Ahşap Çit',
    category: 'structures',
    categoryLabel: 'Yapılar',
    icon: '🪵',
    assetPath: '/assets/buildings/fence.svg',
    decorationStyle: 'none',
    placementLayer: 'object',
    scale: 0.55,
    footprint: { columns: 2, rows: 1 },
  },
  {
    id: 'gift-red',
    label: 'Yılbaşı Hediyesi',
    category: 'gifts',
    categoryLabel: 'Hediyeler',
    icon: '🎁',
    assetPath: '/assets/gifts/gift-red.svg',
    decorationStyle: 'gift-animation',
    placementLayer: 'object',
    scale: 0.40,
    footprint: { columns: 1, rows: 1 },
  },
] as const;

export type PlaceableObjectId =
  (typeof OBJECT_CATALOG)[number]['id'];

export type ObjectCategory =
  (typeof OBJECT_CATALOG)[number]['category'];

export type DecorationStyle =
  (typeof OBJECT_CATALOG)[number]['decorationStyle'];

export type ObjectFootprint =
  (typeof OBJECT_CATALOG)[number]['footprint'];

export type PlacementLayer =
  (typeof OBJECT_CATALOG)[number]['placementLayer'];

export const DEFAULT_OBJECT_ID: PlaceableObjectId =
  'small-tree';

export const TREE_CATALOG = [
  {
    id: 'small',
    label: 'Küçük Çam',
    assetPath: OBJECT_CATALOG[0].assetPath,
  },
  {
    id: 'medium',
    label: 'Orta Çam',
    assetPath: OBJECT_CATALOG[1].assetPath,
  },
  {
    id: 'large',
    label: 'Büyük Çam',
    assetPath: OBJECT_CATALOG[2].assetPath,
  },
] as const;

export type TreeVariant =
  (typeof TREE_CATALOG)[number]['id'];
