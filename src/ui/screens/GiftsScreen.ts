import type { UIScreen } from '../core/UIScreen';
import {
  GIFTS_DATA,
  type GiftDefinition,
} from '../../data/progression/MissionsAndGiftsData';
import type { ProgressionSystem } from '../../systems/progression/ProgressionSystem';

import './GiftsScreen.css';

export class GiftsScreen implements UIScreen {
  readonly id = 'gifts';
  readonly element: HTMLDivElement;

  private readonly progression: ProgressionSystem;
  private readonly onBack: () => void;

  private readonly countEl: HTMLSpanElement;
  private readonly gridEl: HTMLDivElement;
  private readonly readerEl: HTMLDivElement;
  private readonly readerTitleEl: HTMLSpanElement;
  private readonly readerMsgEl: HTMLParagraphElement;

  private selectedGift: GiftDefinition | null = null;
  private readonly unsubscribe: () => void;

  constructor(progression: ProgressionSystem, onBack: () => void) {
    this.progression = progression;
    this.onBack = onBack;

    this.element = document.createElement('div');
    this.element.className = 'atelier-gifts-screen';

    const panel = document.createElement('div');
    panel.className = 'atelier-gifts-panel';

    const header = document.createElement('div');
    header.className = 'atelier-gifts-header';

    const title = document.createElement('h1');
    title.className = 'atelier-gifts-title';
    title.textContent = 'Hediye Koleksiyonu';

    this.countEl = document.createElement('span');
    this.countEl.className = 'atelier-gifts-count';

    header.append(title, this.countEl);

    this.gridEl = document.createElement('div');
    this.gridEl.className = 'atelier-gifts-grid';

    this.readerEl = document.createElement('div');
    this.readerEl.className = 'atelier-gift-reader';
    this.readerEl.hidden = true;

    const readerHead = document.createElement('div');
    readerHead.className = 'atelier-gift-reader__head';

    this.readerTitleEl = document.createElement('span');
    this.readerTitleEl.className = 'atelier-gift-reader__title';

    const closeReaderBtn = document.createElement('button');
    closeReaderBtn.type = 'button';
    closeReaderBtn.className = 'atelier-gift-reader__close';
    closeReaderBtn.textContent = 'Kapat';
    closeReaderBtn.addEventListener('click', () => {
      this.selectedGift = null;
      this.readerEl.hidden = true;
    });

    readerHead.append(this.readerTitleEl, closeReaderBtn);

    this.readerMsgEl = document.createElement('p');
    this.readerMsgEl.className = 'atelier-gift-reader__msg';

    this.readerEl.append(readerHead, this.readerMsgEl);

    const footer = document.createElement('div');
    footer.className = 'atelier-gifts-footer';

    const backBtn = document.createElement('button');
    backBtn.type = 'button';
    backBtn.className = 'atelier-gifts-back';
    backBtn.textContent = 'Atölyeye Dön';
    backBtn.addEventListener('click', () => this.onBack());

    footer.appendChild(backBtn);
    panel.append(header, this.gridEl, this.readerEl, footer);
    this.element.appendChild(panel);

    this.unsubscribe = this.progression.subscribe(() => this.render());
    this.render();
  }

  private openGift(gift: GiftDefinition): void {
    this.selectedGift = gift;
    this.progression.markGiftOpened(gift.id);
    this.readerTitleEl.textContent = `${gift.icon} ${gift.title}`;
    this.readerMsgEl.textContent = gift.message;
    this.readerEl.hidden = false;
  }

  private render(): void {
    const unlockedCount = this.progression.getUnlockedGiftCount();
    this.countEl.textContent = `${unlockedCount} / ${GIFTS_DATA.length} Açıldı`;

    this.gridEl.replaceChildren();

    for (const gift of GIFTS_DATA) {
      const unlocked = this.progression.isGiftUnlocked(gift.id);
      const opened = this.progression.isGiftOpened(gift.id);

      const card = document.createElement('button');
      card.type = 'button';
      card.className = 'atelier-gift-card';
      card.classList.toggle('is-unlocked', unlocked);
      card.disabled = !unlocked;

      const icon = document.createElement('div');
      icon.className = 'atelier-gift-card__icon';
      icon.textContent = unlocked ? gift.icon : '🎁';

      const title = document.createElement('div');
      title.className = 'atelier-gift-card__title';
      title.textContent = unlocked ? gift.title : 'Kilitli Hediye';

      const sub = document.createElement('div');
      sub.className = 'atelier-gift-card__sub';
      sub.textContent = unlocked ? gift.subtitle : gift.unlockHint;

      card.append(icon, title, sub);

      if (unlocked) {
        const badge = document.createElement('span');
        badge.className = 'atelier-gift-card__badge';
        badge.textContent = opened ? 'Okundu ✓' : 'Açmak için tıkla';
        card.appendChild(badge);

        card.addEventListener('click', () => this.openGift(gift));
      }

      this.gridEl.appendChild(card);
    }

    if (this.selectedGift) {
      this.readerTitleEl.textContent = `${this.selectedGift.icon} ${this.selectedGift.title}`;
      this.readerMsgEl.textContent = this.selectedGift.message;
      this.readerEl.hidden = false;
    }
  }

  destroy(): void {
    this.unsubscribe();
    this.element.remove();
  }
}