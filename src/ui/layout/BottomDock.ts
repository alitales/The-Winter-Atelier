
export type NavigationItem = {
  id: string;
  label: string;
  icon: string;
};

export class BottomDock {
  readonly element: HTMLElement;

  private readonly buttons = new Map<string, HTMLButtonElement>();

  private readonly onNavigate: (id: string) => void;

  private activeId: string | null = null;

  constructor(
    onNavigate: (id: string) => void,
    items: NavigationItem[] = [
      { id: 'editor', label: 'Düzenle', icon: '✎' },
      { id: 'house', label: 'Ev', icon: '⌂' },
      { id: 'missions', label: 'Görevler', icon: '◇' },
      { id: 'gifts', label: 'Hediyeler', icon: '☆' },
      { id: 'dialogue', label: 'Diyalog', icon: '…' },
    ],
  ) {
    this.onNavigate = onNavigate;

    this.element = document.createElement('nav');
    this.element.className = 'atelier-dock';

    this.element.setAttribute(
      'aria-label',
      'Ana navigasyon',
    );

    for (const item of items) {
      const button = document.createElement('button');

      button.type = 'button';
      button.className = 'atelier-dock__item';
      button.dataset.screen = item.id;

      button.setAttribute('aria-label', item.label);

      const icon = document.createElement('span');

      icon.className = 'atelier-dock__icon';
      icon.textContent = item.icon;
      icon.setAttribute('aria-hidden', 'true');

      const label = document.createElement('span');

      label.className = 'atelier-dock__label';
      label.textContent = item.label;

      button.append(icon, label);

      button.addEventListener('click', () => {
        this.onNavigate(item.id);
      });

      this.buttons.set(item.id, button);
      this.element.appendChild(button);
    }
  }

  setActive(id: string | null): void {
    this.activeId = id;

    for (const [itemId, button] of this.buttons) {
      const active = itemId === id;

      button.classList.toggle('is-active', active);

      button.setAttribute(
        'aria-current',
        active ? 'page' : 'false',
      );
    }
  }

  getActive(): string | null {
    return this.activeId;
  }

  destroy(): void {
    this.buttons.clear();
    this.element.remove();
  }
}
