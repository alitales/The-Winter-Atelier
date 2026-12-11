import {
  DIALOGUE_CATALOG,
  type DialogueCategoryId,
  type DialogueChoice,
  type DialogueLine,
  type DialogueSequence,
} from '../../data/dialogue/DialogueData';

import { PortraitRenderer } from './PortraitRenderer';

import './DialogueOverlay.css';

type FilterCategory = 'all' | DialogueCategoryId;

export class DialogueOverlay {
  readonly element: HTMLDivElement;

  private readonly portrait: PortraitRenderer;
  private readonly speakerEl: HTMLSpanElement;
  private readonly topicEl: HTMLSpanElement;
  private readonly catalogBtn: HTMLButtonElement;
  private readonly textEl: HTMLParagraphElement;
  private readonly choicesEl: HTMLDivElement;
  private readonly catalogEl: HTMLDivElement;
  private readonly catalogCatsEl: HTMLDivElement;
  private readonly catalogListEl: HTMLDivElement;
  private readonly hintEl: HTMLSpanElement;

  private activeSequence: DialogueSequence | null = null;
  private lineIndex = 0;
  private customReplyLine: DialogueLine | null = null;
  private catalogOpen = false;
  private activeCategory: FilterCategory = 'all';

  private fullText = '';
  private typedLength = 0;
  private typeTimer: ReturnType<typeof setInterval> | null = null;

  constructor() {
    this.element = document.createElement('div');
    this.element.className = 'atelier-dialogue-overlay';
    this.element.setAttribute('role', 'dialog');
    this.element.setAttribute('aria-live', 'polite');

    const portraitFrame = document.createElement('div');
    portraitFrame.className = 'atelier-dialogue-portrait-frame';

    const portraitInner = document.createElement('div');
    portraitInner.className = 'atelier-dialogue-portrait-inner';

    this.portrait = new PortraitRenderer();
    portraitInner.appendChild(this.portrait.canvas);
    portraitFrame.appendChild(portraitInner);

    const outer = document.createElement('div');
    outer.className = 'atelier-dialogue-outer';

    const box = document.createElement('div');
    box.className = 'atelier-dialogue-box';

    const header = document.createElement('div');
    header.className = 'atelier-dialogue-header';

    const titleGroup = document.createElement('div');
    titleGroup.className = 'atelier-dialogue-title-group';

    this.speakerEl = document.createElement('span');
    this.speakerEl.className = 'atelier-dialogue-speaker';

    this.topicEl = document.createElement('span');
    this.topicEl.className = 'atelier-dialogue-topic';

    titleGroup.append(this.speakerEl, this.topicEl);

    const controls = document.createElement('div');
    controls.className = 'atelier-dialogue-controls';

    this.catalogBtn = document.createElement('button');
    this.catalogBtn.type = 'button';
    this.catalogBtn.className = 'atelier-dialogue-catalog-btn';
    this.catalogBtn.textContent = 'Katalog';
    this.catalogBtn.addEventListener('click', (event) => {
      event.stopPropagation();
      this.toggleCatalog();
    });

    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'atelier-dialogue-close';
    closeBtn.textContent = '×';
    closeBtn.setAttribute('aria-label', 'Diyaloğu kapat');
    closeBtn.addEventListener('click', (event) => {
      event.stopPropagation();
      this.close();
    });

    controls.append(this.catalogBtn, closeBtn);
    header.append(titleGroup, controls);

    this.textEl = document.createElement('p');
    this.textEl.className = 'atelier-dialogue-text';

    this.choicesEl = document.createElement('div');
    this.choicesEl.className = 'atelier-dialogue-choices';

    this.catalogEl = document.createElement('div');
    this.catalogEl.className = 'atelier-dialogue-catalog';
    this.catalogEl.hidden = true;
    this.catalogEl.addEventListener('click', (event) => {
      event.stopPropagation();
    });

    this.catalogCatsEl = document.createElement('div');
    this.catalogCatsEl.className = 'atelier-dialogue-catalog__cats';

    this.catalogListEl = document.createElement('div');
    this.catalogListEl.className = 'atelier-dialogue-catalog__list';

    this.catalogEl.append(this.catalogCatsEl, this.catalogListEl);

    this.hintEl = document.createElement('span');
    this.hintEl.className = 'atelier-dialogue-hint';

    box.append(header, this.textEl, this.choicesEl, this.catalogEl, this.hintEl);

    box.addEventListener('click', () => {
      this.handleBoxClick();
    });

    outer.appendChild(box);
    this.element.append(portraitFrame, outer);

    this.buildCatalogCategories();
    this.renderCatalogItems();
  }

  isOpen(): boolean {
    return this.activeSequence !== null;
  }

  show(sequence: DialogueSequence, openCatalog = false): void {
    this.stopTyping();
    this.activeSequence = sequence;
    this.lineIndex = 0;
    this.customReplyLine = null;
    this.catalogOpen = openCatalog;

    this.catalogBtn.classList.toggle('is-active', this.catalogOpen);
    this.catalogEl.hidden = !this.catalogOpen;

    this.element.classList.toggle('is-right', sequence.side === 'right');
    this.element.classList.add('is-visible');

    this.renderCurrentLine();
  }

  close(): void {
    this.stopTyping();
    this.activeSequence = null;
    this.customReplyLine = null;
    this.catalogOpen = false;
    this.catalogEl.hidden = true;
    this.catalogBtn.classList.remove('is-active');
    this.element.classList.remove('is-visible');
  }

  destroy(): void {
    this.close();
    this.element.remove();
  }

  private toggleCatalog(): void {
    this.catalogOpen = !this.catalogOpen;
    this.catalogBtn.classList.toggle('is-active', this.catalogOpen);
    this.catalogEl.hidden = !this.catalogOpen;
    if (this.catalogOpen) {
      this.renderCatalogItems();
    }
  }

  private buildCatalogCategories(): void {
    const categories: { id: FilterCategory; label: string }[] = [
      { id: 'all', label: 'Tümü' },
      { id: 'winter-talk', label: 'Kış Sohbeti' },
      { id: 'atelier-home', label: 'Ev & Oda' },
      { id: 'holiday-magic', label: 'Yılbaşı' },
    ];

    this.catalogCatsEl.replaceChildren();
    for (const cat of categories) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'atelier-dialogue-cat-btn';
      btn.textContent = cat.label;
      btn.classList.toggle('is-active', cat.id === this.activeCategory);

      btn.addEventListener('click', () => {
        this.activeCategory = cat.id;
        this.buildCatalogCategories();
        this.renderCatalogItems();
      });

      this.catalogCatsEl.appendChild(btn);
    }
  }

  private renderCatalogItems(): void {
    this.catalogListEl.replaceChildren();

    const items =
      this.activeCategory === 'all'
        ? DIALOGUE_CATALOG
        : DIALOGUE_CATALOG.filter((d) => d.category === this.activeCategory);

    for (const seq of items) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'atelier-dialogue-item-btn';
      btn.textContent = `${seq.icon} ${seq.title}`;

      btn.addEventListener('click', () => {
        this.show(seq, false);
      });

      this.catalogListEl.appendChild(btn);
    }
  }

  private getCurrentLine(): DialogueLine | null {
    if (this.customReplyLine) {
      return this.customReplyLine;
    }
    if (!this.activeSequence) {
      return null;
    }
    return this.activeSequence.lines[this.lineIndex] ?? null;
  }

  private renderCurrentLine(): void {
    const line = this.getCurrentLine();
    if (!line || !this.activeSequence) {
      this.close();
      return;
    }

    this.portrait.render(line.mood);
    this.speakerEl.textContent = line.speaker;
    this.topicEl.textContent = this.activeSequence.title;
    this.choicesEl.replaceChildren();
    this.choicesEl.hidden = true;
    this.hintEl.textContent = '';

    this.startTyping(line.text, () => {
      if (line.choices && line.choices.length > 0) {
        this.renderChoices(line.choices);
      } else {
        const hasNext =
          !this.customReplyLine &&
          this.activeSequence !== null &&
          this.lineIndex < this.activeSequence.lines.length - 1;
        this.hintEl.textContent = hasNext ? 'Devam et ▸' : 'Kapat ✓';
      }
    });
  }

  private renderChoices(choices: readonly DialogueChoice[]): void {
    this.choicesEl.replaceChildren();
    this.choicesEl.hidden = false;

    for (const choice of choices) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'atelier-dialogue-choice';
      btn.textContent = choice.label;

      btn.addEventListener('click', (event) => {
        event.stopPropagation();
        this.selectChoice(choice);
      });

      this.choicesEl.appendChild(btn);
    }
  }

  private selectChoice(choice: DialogueChoice): void {
    if (choice.replyText) {
      this.customReplyLine = {
        speaker: 'Ali',
        mood: choice.replyMood ?? 'warm',
        text: choice.replyText,
      };
      this.renderCurrentLine();
      return;
    }

    if (choice.nextLineIndex !== undefined) {
      this.lineIndex = choice.nextLineIndex;
      this.renderCurrentLine();
      return;
    }

    this.advance();
  }

  private handleBoxClick(): void {
    if (!this.activeSequence) return;

    if (this.typedLength < this.fullText.length) {
      this.finishTypingImmediately();
      return;
    }

    const line = this.getCurrentLine();
    if (line?.choices && line.choices.length > 0) {
      return;
    }

    this.advance();
  }

  private advance(): void {
    if (this.customReplyLine) {
      this.close();
      return;
    }

    if (!this.activeSequence) return;

    this.lineIndex++;
    if (this.lineIndex >= this.activeSequence.lines.length) {
      this.close();
      return;
    }

    this.renderCurrentLine();
  }

  private startTyping(text: string, onDone: () => void): void {
    this.stopTyping();
    this.fullText = text;
    this.typedLength = 0;
    this.textEl.textContent = '';

    this.typeTimer = setInterval(() => {
      this.typedLength = Math.min(this.fullText.length, this.typedLength + 2);
      this.textEl.textContent = this.fullText.slice(0, this.typedLength);

      if (this.typedLength >= this.fullText.length) {
        this.stopTyping();
        onDone();
      }
    }, 22);
  }

  private finishTypingImmediately(): void {
    this.stopTyping();
    this.typedLength = this.fullText.length;
    this.textEl.textContent = this.fullText;

    const line = this.getCurrentLine();
    if (line?.choices && line.choices.length > 0) {
      this.renderChoices(line.choices);
    } else {
      const hasNext =
        !this.customReplyLine &&
        this.activeSequence !== null &&
        this.lineIndex < this.activeSequence.lines.length - 1;
      this.hintEl.textContent = hasNext ? 'Devam et ▸' : 'Kapat ✓';
    }
  }

  private stopTyping(): void {
    if (this.typeTimer !== null) {
      clearInterval(this.typeTimer);
      this.typeTimer = null;
    }
  }
}