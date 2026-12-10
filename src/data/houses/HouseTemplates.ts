
export type RoomType =
  | 'living-room'
  | 'bedroom'
  | 'kitchen'
  | 'bathroom';

export interface RoomTemplate {
  id: string;
  name: string;
  type: RoomType;
  x: number;
  y: number;
  columns: number;
  rows: number;
}

export interface HouseTemplate {
  id: string;
  name: string;
  description: string;
  columns: number;
  rows: number;
  rooms: RoomTemplate[];
}

export const HOUSE_TEMPLATES: HouseTemplate[] = [
  {
    id: 'small-cottage',
    name: 'Küçük Kış Evi',
    description: 'Sıcak ve samimi, küçük bir başlangıç evi.',
    columns: 8,
    rows: 6,
    rooms: [
      {
        id: 'living-room',
        name: 'Salon',
        type: 'living-room',
        x: 0,
        y: 0,
        columns: 5,
        rows: 4,
      },
      {
        id: 'kitchen',
        name: 'Mutfak',
        type: 'kitchen',
        x: 5,
        y: 0,
        columns: 3,
        rows: 3,
      },
      {
        id: 'bedroom',
        name: 'Yatak Odası',
        type: 'bedroom',
        x: 5,
        y: 3,
        columns: 3,
        rows: 3,
      },
      {
        id: 'bathroom',
        name: 'Banyo',
        type: 'bathroom',
        x: 0,
        y: 4,
        columns: 2,
        rows: 2,
      },
    ],
  },
  {
    id: 'classic-house',
    name: 'Klasik Ev',
    description: 'Geniş salonlu, dengeli bir aile evi.',
    columns: 10,
    rows: 8,
    rooms: [
      {
        id: 'living-room',
        name: 'Salon',
        type: 'living-room',
        x: 0,
        y: 0,
        columns: 6,
        rows: 5,
      },
      {
        id: 'kitchen',
        name: 'Mutfak',
        type: 'kitchen',
        x: 6,
        y: 0,
        columns: 4,
        rows: 3,
      },
      {
        id: 'bedroom',
        name: 'Yatak Odası',
        type: 'bedroom',
        x: 6,
        y: 3,
        columns: 4,
        rows: 5,
      },
      {
        id: 'bathroom',
        name: 'Banyo',
        type: 'bathroom',
        x: 0,
        y: 5,
        columns: 3,
        rows: 3,
      },
    ],
  },
  {
    id: 'modern-house',
    name: 'Modern Ev',
    description: 'Açık planlı, geniş ve ferah bir ev.',
    columns: 12,
    rows: 8,
    rooms: [
      {
        id: 'living-room',
        name: 'Salon',
        type: 'living-room',
        x: 0,
        y: 0,
        columns: 7,
        rows: 5,
      },
      {
        id: 'kitchen',
        name: 'Mutfak',
        type: 'kitchen',
        x: 7,
        y: 0,
        columns: 5,
        rows: 4,
      },
      {
        id: 'bedroom',
        name: 'Yatak Odası',
        type: 'bedroom',
        x: 7,
        y: 4,
        columns: 5,
        rows: 4,
      },
      {
        id: 'bathroom',
        name: 'Banyo',
        type: 'bathroom',
        x: 0,
        y: 5,
        columns: 3,
        rows: 3,
      },
    ],
  },
];
