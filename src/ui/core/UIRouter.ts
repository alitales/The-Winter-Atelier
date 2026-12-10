
import type { UIScreen } from './UIScreen';

export class UIRouter {
  private readonly screens = new Map<string, UIScreen>();

  private readonly outlet: HTMLElement;

  private activeScreen: UIScreen | null = null;

  constructor(outlet: HTMLElement) {
    this.outlet = outlet;
  }

  register(screen: UIScreen): void {
    if (this.screens.has(screen.id)) {
      throw new Error(`Screen already registered: ${screen.id}`);
    }

    screen.element.hidden = true;

    this.screens.set(screen.id, screen);
    this.outlet.appendChild(screen.element);
  }

  navigate(id: string): boolean {
    const next = this.screens.get(id);

    if (!next) {
      console.warn(`[UI] Screen not found: ${id}`);
      return false;
    }

    if (next === this.activeScreen) {
      return true;
    }

    this.clear();

    this.activeScreen = next;
    next.element.hidden = false;
    next.onEnter?.();

    return true;
  }

  clear(): void {
    if (!this.activeScreen) return;

    this.activeScreen.onLeave?.();
    this.activeScreen.element.hidden = true;
    this.activeScreen = null;
  }

  getActiveScreen(): string | null {
    return this.activeScreen?.id ?? null;
  }

  unregister(id: string): void {
    const screen = this.screens.get(id);

    if (!screen) return;

    if (screen === this.activeScreen) {
      this.clear();
    }

    screen.element.remove();
    screen.destroy?.();

    this.screens.delete(id);
  }

  destroy(): void {
    for (const id of [...this.screens.keys()]) {
      this.unregister(id);
    }

    this.clear();
  }
}
