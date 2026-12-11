import type {
  HouseTemplate,
  RoomTemplate,
} from '../../data/houses/HouseTemplates';

export type ViewMode = 'garden' | 'interior';

export interface HouseTransitionState {
  mode: ViewMode;
  activeHouse: HouseTemplate | null;
  activeRoom: RoomTemplate | null;
}

export type HouseTransitionListener = (state: HouseTransitionState) => void;

export class HouseTransitionManager {
  private mode: ViewMode = 'garden';
  private activeHouse: HouseTemplate | null = null;
  private activeRoom: RoomTemplate | null = null;
  private readonly listeners = new Set<HouseTransitionListener>();

  getState(): HouseTransitionState {
    return {
      mode: this.mode,
      activeHouse: this.activeHouse,
      activeRoom: this.activeRoom,
    };
  }

  subscribe(listener: HouseTransitionListener): () => void {
    this.listeners.add(listener);
    listener(this.getState());
    return () => {
      this.listeners.delete(listener);
    };
  }

  enterHouse(house: HouseTemplate, preferredRoomId?: string): void {
    const targetRoom =
      house.rooms.find((room) => room.id === preferredRoomId) ??
      house.rooms[0] ??
      null;

    this.activeHouse = house;
    this.activeRoom = targetRoom;
    this.mode = 'interior';
    this.emit();
  }

  selectRoom(roomId: string): boolean {
    if (!this.activeHouse) {
      return false;
    }

    const found = this.activeHouse.rooms.find((room) => room.id === roomId);
    if (!found) {
      return false;
    }

    this.activeRoom = found;
    this.mode = 'interior';
    this.emit();
    return true;
  }

  exitToGarden(): void {
    this.mode = 'garden';
    this.activeRoom = null;
    this.emit();
  }

  private emit(): void {
    const snapshot = this.getState();
    for (const listener of this.listeners) {
      listener(snapshot);
    }
  }
}