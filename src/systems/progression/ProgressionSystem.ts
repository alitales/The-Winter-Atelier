import {
  GIFTS_DATA,
  MISSIONS_DATA,
  type GiftDefinition,
  type MissionDefinition,
} from '../../data/progression/MissionsAndGiftsData';

import type { PlaceableObjectId } from '../../data/objects/ObjectCatalog';

interface PersistedProgression {
  counts: Record<string, number>;
  completedMissions: string[];
  unlockedGifts: string[];
  openedGifts: string[];
  placedFireplace: boolean;
  placedRug: boolean;
}

const STORAGE_KEY = 'winter-atelier-progression-v1';

export type ProgressionChangeListener = () => void;
export type MissionCompleteListener = (
  mission: MissionDefinition,
  gift: GiftDefinition | null,
) => void;

export class ProgressionSystem {
  private state: PersistedProgression;
  private readonly changeListeners = new Set<ProgressionChangeListener>();
  private readonly completeListeners = new Set<MissionCompleteListener>();

  constructor() {
    this.state = this.load();
  }

  subscribe(listener: ProgressionChangeListener): () => void {
    this.changeListeners.add(listener);
    return () => {
      this.changeListeners.delete(listener);
    };
  }

  onMissionComplete(listener: MissionCompleteListener): () => void {
    this.completeListeners.add(listener);
    return () => {
      this.completeListeners.delete(listener);
    };
  }

  getMissionProgress(missionId: string): number {
    const mission = MISSIONS_DATA.find((m) => m.id === missionId);
    if (!mission) return 0;
    const raw = this.state.counts[missionId] ?? 0;
    return Math.min(mission.targetCount, raw);
  }

  isMissionCompleted(missionId: string): boolean {
    return this.state.completedMissions.includes(missionId);
  }

  isGiftUnlocked(giftId: string): boolean {
    return this.state.unlockedGifts.includes(giftId);
  }

  isGiftOpened(giftId: string): boolean {
    return this.state.openedGifts.includes(giftId);
  }

  markGiftOpened(giftId: string): void {
    if (!this.isGiftUnlocked(giftId)) return;
    if (this.state.openedGifts.includes(giftId)) return;

    this.state.openedGifts.push(giftId);
    this.save();
    this.notifyChange();
  }

  getCompletedMissionCount(): number {
    return this.state.completedMissions.length;
  }

  getUnlockedGiftCount(): number {
    return this.state.unlockedGifts.length;
  }

  recordObjectPlaced(objectId: PlaceableObjectId): void {
    if (
      objectId === 'small-tree' ||
      objectId === 'medium-tree' ||
      objectId === 'large-tree' ||
      objectId === 'indoor-tree'
    ) {
      this.incrementMission('mission-pine-garden', 1);
    }

    if (objectId === 'fireplace' && !this.state.placedFireplace) {
      this.state.placedFireplace = true;
      this.incrementMission('mission-cozy-hearth', 1);
    }

    if (objectId === 'cozy-rug' && !this.state.placedRug) {
      this.state.placedRug = true;
      this.incrementMission('mission-cozy-hearth', 1);
    }

    if (objectId === 'gift-red') {
      this.incrementMission('mission-holiday-surprise', 1);
    }
  }

  recordHousePlaced(): void {
    this.incrementMission('mission-first-home', 1);
  }

  recordRoomEntered(): void {
    this.incrementMission('mission-enter-room', 1);
  }

  private incrementMission(missionId: string, amount: number): void {
    const mission = MISSIONS_DATA.find((m) => m.id === missionId);
    if (!mission) return;
    if (this.isMissionCompleted(missionId)) return;

    const current = this.state.counts[missionId] ?? 0;
    const next = Math.min(mission.targetCount, current + amount);
    this.state.counts[missionId] = next;

    let justCompleted = false;
    let unlockedGift: GiftDefinition | null = null;

    if (next >= mission.targetCount) {
      this.state.completedMissions.push(missionId);
      justCompleted = true;

      if (!this.state.unlockedGifts.includes(mission.rewardGiftId)) {
        this.state.unlockedGifts.push(mission.rewardGiftId);
      }

      unlockedGift =
        GIFTS_DATA.find((g) => g.id === mission.rewardGiftId) ?? null;
    }

    this.save();
    this.notifyChange();

    if (justCompleted) {
      for (const listener of this.completeListeners) {
        listener(mission, unlockedGift);
      }
    }
  }

  private notifyChange(): void {
    for (const listener of this.changeListeners) {
      listener();
    }
  }

  private load(): PersistedProgression {
    const fallback: PersistedProgression = {
      counts: {},
      completedMissions: [],
      unlockedGifts: [],
      openedGifts: [],
      placedFireplace: false,
      placedRug: false,
    };

    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return fallback;
      const parsed = JSON.parse(raw) as Partial<PersistedProgression>;
      return {
        counts: parsed.counts ?? {},
        completedMissions: Array.isArray(parsed.completedMissions)
          ? parsed.completedMissions
          : [],
        unlockedGifts: Array.isArray(parsed.unlockedGifts)
          ? parsed.unlockedGifts
          : [],
        openedGifts: Array.isArray(parsed.openedGifts)
          ? parsed.openedGifts
          : [],
        placedFireplace: Boolean(parsed.placedFireplace),
        placedRug: Boolean(parsed.placedRug),
      };
    } catch {
      return fallback;
    }
  }

  private save(): void {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(this.state));
    } catch {
      // Storage unavailable
    }
  }
}