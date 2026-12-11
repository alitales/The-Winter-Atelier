import type { RoomType } from '../houses/HouseTemplates';

export type InteriorCategory =
  | 'all'
  | 'seating'
  | 'bedroom'
  | 'kitchen-dining'
  | 'bathroom'
  | 'study-hobby'
  | 'decor-plants'
  | 'lighting-cozy';

export type RoomLightingMode = 'daylight' | 'cozy-evening' | 'holiday-glow';

export interface WallFinishOption {
  id: string;
  name: string;
  wallColor: number;
  trimColor: number;
  accentColor: number;
  pattern: 'plaster' | 'wood-panel' | 'brick' | 'stone' | 'wallpaper';
}

export interface FloorFinishOption {
  id: string;
  name: string;
  floorColor: number;
  lineColor: number;
  pattern: 'oak-plank' | 'walnut-plank' | 'herringbone' | 'marble-tile' | 'stone-flag' | 'woven-rug';
}

export interface InteriorItemDefinition {
  id: string;
  name: string;
  category: Exclude<InteriorCategory, 'all'>;
  preferredRooms: readonly RoomType[];
  footprint: { columns: number; rows: number };
  wallMounted?: boolean;
  interactiveAction?: 'toggle-light' | 'toggle-fire' | 'play-music' | 'cozy-sparkle';
  baseColor: number;
  accentColor: number;
  glowColor?: number;
  tag: string;
}

export const WALL_FINISH_OPTIONS: readonly WallFinishOption[] = [
  { id: 'warm-cream', name: 'Sıcak Krem Sıva', wallColor: 0xf4ead8, trimColor: 0x8a5a36, accentColor: 0xd9c3a3, pattern: 'plaster' },
  { id: 'cedar-panel', name: 'Sedir Lambri', wallColor: 0x8b5834, trimColor: 0x4f2e18, accentColor: 0xb57a4c, pattern: 'wood-panel' },
  { id: 'nordic-pine', name: 'Açık Çam Panel', wallColor: 0xd6b48c, trimColor: 0x7a5230, accentColor: 0xe8cfa9, pattern: 'wood-panel' },
  { id: 'terracotta-brick', name: 'Kış Tuğlası', wallColor: 0xa64b38, trimColor: 0x59271d, accentColor: 0xc9735b, pattern: 'brick' },
  { id: 'alpine-stone', name: 'Dağ Taşı', wallColor: 0x7b8691, trimColor: 0x464e57, accentColor: 0xa3aeb8, pattern: 'stone' },
  { id: 'sage-mist', name: 'Adaçayı Yeşili', wallColor: 0x9bb09f, trimColor: 0x556959, accentColor: 0xc2d4c5, pattern: 'plaster' },
  { id: 'midnight-slate', name: 'Gece Arduvazı', wallColor: 0x3b4759, trimColor: 0x222936, accentColor: 0x5b6b82, pattern: 'plaster' },
  { id: 'festive-berry', name: 'Yılbaşı Bordosu', wallColor: 0x7d2935, trimColor: 0x47141b, accentColor: 0xb54857, pattern: 'wallpaper' },
  { id: 'linen-weave', name: 'Keten Duvar Kağıdı', wallColor: 0xe6decb, trimColor: 0x8c785d, accentColor: 0xc9bca1, pattern: 'wallpaper' },
  { id: 'frost-blue', name: 'Buz Mavisi', wallColor: 0xc3d8e8, trimColor: 0x627c91, accentColor: 0xe3eff7, pattern: 'plaster' },
];

export const FLOOR_FINISH_OPTIONS: readonly FloorFinishOption[] = [
  { id: 'honey-oak', name: 'Bal Rengi Meşe', floorColor: 0xc7945b, lineColor: 0x8f6232, pattern: 'oak-plank' },
  { id: 'dark-walnut', name: 'Koyu Ceviz', floorColor: 0x6e472b, lineColor: 0x422815, pattern: 'walnut-plank' },
  { id: 'herringbone-pine', name: 'Balıksırtı Çam', floorColor: 0xd4a66a, lineColor: 0x996e3b, pattern: 'herringbone' },
  { id: 'cream-marble', name: 'Krem Mermer Karo', floorColor: 0xe8e2d5, lineColor: 0xbab09e, pattern: 'marble-tile' },
  { id: 'slate-stone', name: 'Koyu Taş Karo', floorColor: 0x64707d, lineColor: 0x3f4752, pattern: 'stone-flag' },
  { id: 'woven-carpet', name: 'Dokuma Kilim Zemin', floorColor: 0x9e473a, lineColor: 0x692920, pattern: 'woven-rug' },
];

export const INTERIOR_CATALOG: readonly InteriorItemDefinition[] = [
  // Oturma & Salon (9 seçenek)
  { id: 'velvet-sofa', name: 'Kadife Kanepe', category: 'seating', preferredRooms: ['living-room'], footprint: { columns: 3, rows: 1 }, baseColor: 0x8f343e, accentColor: 0x541b22, tag: 'Salon' },
  { id: 'l-sectional-sofa', name: 'Köşe L-Koltuk', category: 'seating', preferredRooms: ['living-room'], footprint: { columns: 3, rows: 2 }, baseColor: 0x4d647a, accentColor: 0x2f3f4f, tag: 'Salon' },
  { id: 'armchair-cozy', name: 'Tekli Berjer', category: 'seating', preferredRooms: ['living-room', 'bedroom'], footprint: { columns: 1, rows: 1 }, baseColor: 0xc47d3b, accentColor: 0x7a481b, tag: 'Oturma' },
  { id: 'pouf-ottoman', name: 'Örgü Puf', category: 'seating', preferredRooms: ['living-room', 'bedroom'], footprint: { columns: 1, rows: 1 }, baseColor: 0xe6dac3, accentColor: 0xb5a68b, tag: 'Oturma' },
  { id: 'coffee-table', name: 'Ahşap Orta Sehpa', category: 'seating', preferredRooms: ['living-room'], footprint: { columns: 2, rows: 1 }, baseColor: 0x8c5832, accentColor: 0x593419, tag: 'Sehpa' },
  { id: 'side-table', name: 'Yan Sehpa', category: 'seating', preferredRooms: ['living-room', 'bedroom'], footprint: { columns: 1, rows: 1 }, baseColor: 0x9e673e, accentColor: 0x633d21, tag: 'Sehpa' },
  { id: 'bookshelf-tall', name: 'Yüksek Kitaplık', category: 'seating', preferredRooms: ['living-room'], footprint: { columns: 2, rows: 1 }, wallMounted: true, baseColor: 0x6e4326, accentColor: 0xc95b49, tag: 'Raf' },
  { id: 'turntable-stand', name: 'Plakçalar Sehpası', category: 'seating', preferredRooms: ['living-room'], footprint: { columns: 1, rows: 1 }, interactiveAction: 'play-music', baseColor: 0x5c3a24, accentColor: 0x24292e, tag: 'Müzik' },
  { id: 'tv-console', name: 'Medya Konsolu', category: 'seating', preferredRooms: ['living-room'], footprint: { columns: 2, rows: 1 }, baseColor: 0x4a3525, accentColor: 0x2c353d, tag: 'Salon' },

  // Yatak Odası (7 seçenek)
  { id: 'double-bed', name: 'Çift Kişilik Yatak', category: 'bedroom', preferredRooms: ['bedroom'], footprint: { columns: 3, rows: 2 }, baseColor: 0x526d82, accentColor: 0xf0e7d8, tag: 'Yatak' },
  { id: 'single-bed', name: 'Tek Kişilik Yatak', category: 'bedroom', preferredRooms: ['bedroom'], footprint: { columns: 2, rows: 2 }, baseColor: 0x6d8b74, accentColor: 0xf2ece1, tag: 'Yatak' },
  { id: 'nightstand', name: 'Komodin', category: 'bedroom', preferredRooms: ['bedroom'], footprint: { columns: 1, rows: 1 }, baseColor: 0x8f5d38, accentColor: 0xffd27d, tag: 'Yatak Odası' },
  { id: 'wardrobe-closet', name: 'Ahşap Gardırop', category: 'bedroom', preferredRooms: ['bedroom'], footprint: { columns: 2, rows: 1 }, wallMounted: true, baseColor: 0x6b4226, accentColor: 0x422613, tag: 'Dolap' },
  { id: 'vanity-desk', name: 'Makyaj Masası', category: 'bedroom', preferredRooms: ['bedroom'], footprint: { columns: 2, rows: 1 }, baseColor: 0xd9c7b2, accentColor: 0x9c8266, tag: 'Yatak Odası' },
  { id: 'plush-rug', name: 'Peluş Halı', category: 'bedroom', preferredRooms: ['bedroom', 'living-room'], footprint: { columns: 2, rows: 2 }, baseColor: 0xede5d5, accentColor: 0xc9beab, tag: 'Halı' },
  { id: 'pillow-stack', name: 'Yastık Minderleri', category: 'bedroom', preferredRooms: ['bedroom', 'living-room'], footprint: { columns: 1, rows: 1 }, baseColor: 0xb85d43, accentColor: 0xf5ebd6, tag: 'Yatak Odası' },

  // Mutfak & Yemek (8 seçenek)
  { id: 'kitchen-counter', name: 'Mutfak Tezgahı', category: 'kitchen-dining', preferredRooms: ['kitchen'], footprint: { columns: 2, rows: 1 }, wallMounted: true, baseColor: 0xd9d2c5, accentColor: 0x7a4e2d, tag: 'Mutfak' },
  { id: 'corner-counter', name: 'Köşe Tezgah', category: 'kitchen-dining', preferredRooms: ['kitchen'], footprint: { columns: 2, rows: 2 }, baseColor: 0xcfc7b8, accentColor: 0x694225, tag: 'Mutfak' },
  { id: 'stove-oven', name: 'Ocak & Fırın', category: 'kitchen-dining', preferredRooms: ['kitchen'], footprint: { columns: 1, rows: 1 }, interactiveAction: 'toggle-fire', baseColor: 0x3b424a, accentColor: 0xff7b38, glowColor: 0xff9d42, tag: 'Mutfak' },
  { id: 'retro-fridge', name: 'Retro Buzdolabı', category: 'kitchen-dining', preferredRooms: ['kitchen'], footprint: { columns: 1, rows: 1 }, baseColor: 0xc94a38, accentColor: 0xe6dfd3, tag: 'Mutfak' },
  { id: 'kitchen-island', name: 'Ada Mutfak Tezgahı', category: 'kitchen-dining', preferredRooms: ['kitchen', 'living-room'], footprint: { columns: 3, rows: 1 }, baseColor: 0x855532, accentColor: 0xe8e2d5, tag: 'Mutfak' },
  { id: 'dining-table', name: 'Yemek Masası', category: 'kitchen-dining', preferredRooms: ['kitchen', 'living-room'], footprint: { columns: 2, rows: 2 }, baseColor: 0x8a5732, accentColor: 0x57341b, tag: 'Yemek' },
  { id: 'dining-chair', name: 'Ahşap Sandalye', category: 'kitchen-dining', preferredRooms: ['kitchen', 'living-room', 'study-hobby' as RoomType], footprint: { columns: 1, rows: 1 }, baseColor: 0x9c643b, accentColor: 0x633c20, tag: 'Sandalye' },
  { id: 'coffee-bar', name: 'Kahve Köşesi', category: 'kitchen-dining', preferredRooms: ['kitchen', 'living-room'], footprint: { columns: 1, rows: 1 }, interactiveAction: 'toggle-light', baseColor: 0x5c3c24, accentColor: 0xd9a76a, glowColor: 0xffd27d, tag: 'Mutfak' },

  // Banyo (5 seçenek)
  { id: 'clawfoot-tub', name: 'Ayaklı Küvet', category: 'bathroom', preferredRooms: ['bathroom'], footprint: { columns: 2, rows: 1 }, baseColor: 0xf2f5f7, accentColor: 0xc49a45, tag: 'Banyo' },
  { id: 'shower-cabin', name: 'Cam Duş Alanı', category: 'bathroom', preferredRooms: ['bathroom'], footprint: { columns: 2, rows: 2 }, baseColor: 0xb7d5e5, accentColor: 0x5e7485, tag: 'Banyo' },
  { id: 'sink-vanity', name: 'Lavabo Dolabı', category: 'bathroom', preferredRooms: ['bathroom'], footprint: { columns: 2, rows: 1 }, wallMounted: true, baseColor: 0x855b3c, accentColor: 0xeef3f7, tag: 'Banyo' },
  { id: 'towel-rack', name: 'Havluluk', category: 'bathroom', preferredRooms: ['bathroom'], footprint: { columns: 1, rows: 1 }, baseColor: 0xd9d2c7, accentColor: 0x63889e, tag: 'Banyo' },
  { id: 'bath-mat', name: 'Banyo Paspası', category: 'bathroom', preferredRooms: ['bathroom'], footprint: { columns: 1, rows: 1 }, baseColor: 0x7ea394, accentColor: 0xe8f0ec, tag: 'Halı' },

  // Çalışma, Hobi & Müzik (6 seçenek)
  { id: 'study-desk', name: 'Çalışma Masası', category: 'study-hobby', preferredRooms: ['bedroom', 'living-room'], footprint: { columns: 2, rows: 1 }, baseColor: 0x7d4e2d, accentColor: 0x36414d, tag: 'Çalışma' },
  { id: 'art-easel', name: 'Resim Şövalesi', category: 'study-hobby', preferredRooms: ['living-room', 'bedroom'], footprint: { columns: 1, rows: 1 }, interactiveAction: 'cozy-sparkle', baseColor: 0x9c693e, accentColor: 0xf7f3eb, tag: 'Hobi' },
  { id: 'upright-piano', name: 'Duvar Piyanosu', category: 'study-hobby', preferredRooms: ['living-room'], footprint: { columns: 2, rows: 1 }, interactiveAction: 'play-music', baseColor: 0x26292e, accentColor: 0xf5f5f5, tag: 'Müzik' },
  { id: 'acoustic-guitar', name: 'Gitar Standı', category: 'study-hobby', preferredRooms: ['bedroom', 'living-room'], footprint: { columns: 1, rows: 1 }, interactiveAction: 'play-music', baseColor: 0xb87333, accentColor: 0x472810, tag: 'Müzik' },
  { id: 'craft-table', name: 'Atölye Tezgahı', category: 'study-hobby', preferredRooms: ['kitchen', 'living-room'], footprint: { columns: 2, rows: 1 }, baseColor: 0x8a5d3b, accentColor: 0xd99b52, tag: 'Atölye' },
  { id: 'globe-stand', name: 'Küre & Masa', category: 'study-hobby', preferredRooms: ['bedroom', 'living-room'], footprint: { columns: 1, rows: 1 }, baseColor: 0x6b9ac4, accentColor: 0x9c663b, tag: 'Dekor' },

  // Dekor, Bitki & Duvar Öğeleri (8 seçenek)
  { id: 'potted-pine', name: 'Saksıda Çam', category: 'decor-plants', preferredRooms: ['living-room', 'kitchen', 'bedroom'], footprint: { columns: 1, rows: 1 }, baseColor: 0x2e6b48, accentColor: 0x8c5332, tag: 'Bitki' },
  { id: 'fern-planter', name: 'Eğrelti Saksısı', category: 'decor-plants', preferredRooms: ['living-room', 'bathroom'], footprint: { columns: 1, rows: 1 }, baseColor: 0x458554, accentColor: 0xb56d45, tag: 'Bitki' },
  { id: 'wall-painting', name: 'Manzara Tablosu', category: 'decor-plants', preferredRooms: ['living-room', 'bedroom'], footprint: { columns: 2, rows: 1 }, wallMounted: true, baseColor: 0x5c3a21, accentColor: 0x8bb8d9, tag: 'Duvar' },
  { id: 'wall-shelf', name: 'Duvar Rafı', category: 'decor-plants', preferredRooms: ['living-room', 'kitchen', 'bedroom', 'bathroom'], footprint: { columns: 2, rows: 1 }, wallMounted: true, baseColor: 0x8c5b34, accentColor: 0xd9534f, tag: 'Duvar' },
  { id: 'wall-clock', name: 'Duvar Saati', category: 'decor-plants', preferredRooms: ['living-room', 'kitchen'], footprint: { columns: 1, rows: 1 }, wallMounted: true, baseColor: 0x5e3b23, accentColor: 0xf7f2e6, tag: 'Duvar' },
  { id: 'wall-mirror', name: 'Duvar Aynası', category: 'decor-plants', preferredRooms: ['bedroom', 'bathroom'], footprint: { columns: 1, rows: 1 }, wallMounted: true, baseColor: 0xb88b4a, accentColor: 0xd9eef7, tag: 'Duvar' },
  { id: 'holiday-wreath', name: 'Yılbaşı Çelengi', category: 'decor-plants', preferredRooms: ['living-room', 'kitchen', 'bedroom'], footprint: { columns: 1, rows: 1 }, wallMounted: true, interactiveAction: 'cozy-sparkle', baseColor: 0x2c6e49, accentColor: 0xd93848, tag: 'Yılbaşı' },
  { id: 'gift-pile', name: 'Hediye Kutuları', category: 'decor-plants', preferredRooms: ['living-room', 'bedroom'], footprint: { columns: 1, rows: 1 }, baseColor: 0xc93b4b, accentColor: 0xf2c94c, tag: 'Yılbaşı' },

  // Aydınlatma & Kış Şömine Köşesi (6 seçenek)
  { id: 'stone-fireplace', name: 'Şömine', category: 'lighting-cozy', preferredRooms: ['living-room'], footprint: { columns: 2, rows: 1 }, wallMounted: true, interactiveAction: 'toggle-fire', baseColor: 0x6e7882, accentColor: 0xff8c3b, glowColor: 0xffb35c, tag: 'Şömine' },
  { id: 'floor-lamp', name: 'Lambader', category: 'lighting-cozy', preferredRooms: ['living-room', 'bedroom'], footprint: { columns: 1, rows: 1 }, interactiveAction: 'toggle-light', baseColor: 0x4d3624, accentColor: 0xffe08a, glowColor: 0xffd269, tag: 'Işık' },
  { id: 'christmas-tree', name: 'Yılbaşı Ağacı', category: 'lighting-cozy', preferredRooms: ['living-room'], footprint: { columns: 2, rows: 2 }, interactiveAction: 'toggle-light', baseColor: 0x235c3d, accentColor: 0xff6b6b, glowColor: 0xffdf73, tag: 'Yılbaşı' },
  { id: 'log-basket', name: 'Odun Sepeti', category: 'lighting-cozy', preferredRooms: ['living-room', 'kitchen'], footprint: { columns: 1, rows: 1 }, baseColor: 0x7d4e2d, accentColor: 0xb57b4e, tag: 'Kış' },
  { id: 'candle-stand', name: 'Mumluk & Fener', category: 'lighting-cozy', preferredRooms: ['living-room', 'bedroom', 'bathroom'], footprint: { columns: 1, rows: 1 }, interactiveAction: 'toggle-light', baseColor: 0x8c6d46, accentColor: 0xfff1ba, glowColor: 0xffcf66, tag: 'Işık' },
  { id: 'string-lights-wall', name: 'Duvar Işık Zinciri', category: 'lighting-cozy', preferredRooms: ['bedroom', 'living-room'], footprint: { columns: 3, rows: 1 }, wallMounted: true, interactiveAction: 'toggle-light', baseColor: 0x363b42, accentColor: 0xffe28a, glowColor: 0xffd466, tag: 'Işık' },
];