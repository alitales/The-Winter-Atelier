import type { UIScreen } from '../core/UIScreen';
import { MISSIONS_DATA } from '../../data/progression/MissionsAndGiftsData';
import type { ProgressionSystem } from '../../systems/progression/ProgressionSystem';

import './MissionsScreen.css';

export class MissionsScreen implements UIScreen {
  readonly id = 'missions';
  readonly element: HTMLDivElement;

  private readonly progression: ProgressionSystem;
  private readonly onBack: () => void;
  private readonly onOpenGifts: () => void;

  private readonly summaryEl: HTMLSpanElement;
  private readonly listEl: HTMLDivElement;
  private readonly unsubscribe: () => void;

  constructor(
    progression: ProgressionSystem,
    onBack: () => void,
    onOpenGifts: () => void,
  ) {
    this.progression = progression;
    this.onBack = onBack;
    this.onOpenGifts = onOpenGifts;

    this.element = document.createElement('div');
    this.element.className = 'atelier-missions-screen';

    const panel = document.createElement('div');
    panel.className = 'atelier-missions-panel';

    const header = document.createElement('div');
    header.className = 'atelier-missions-header';

    const title = document.createElement('h1');
    title.className = 'atelier-missions-title';
    title.textContent = 'Birlikte Yapılacaklar';

    this.summaryEl = document.createElement('span');
    this.summaryEl.className = 'atelier-missions-summary';

    header.append(title, this.summaryEl);

    this.listEl = document.createElement('div');
    this.listEl.className = 'atelier-missions-list';

    const footer = document.createElement('div');
    footer.className = 'atelier-missions-footer';

    const backBtn = document.createElement('button');
    backBtn.type = 'button';
    backBtn.className = 'atelier-missions-back';
    backBtn.textContent = 'Atölyeye Dön';
    backBtn.addEventListener('click', () => this.onBack());

    footer.appendChild(backBtn);
    panel.append(header, this.listEl, footer);
    this.element.appendChild(panel);

    this.unsubscribe = this.progression.subscribe(() => this.render());
    this.render();
  }

  private render(): void {
    const completed = this.progression.getCompletedMissionCount();
    this.summaryEl.textContent = `${completed} / ${MISSIONS_DATA.length} Tamamlandı`;

    this.listEl.replaceChildren();

    for (const mission of MISSIONS_DATA) {
      const progress = this.progression.getMissionProgress(mission.id);
      const isDone = this.progression.isMissionCompleted(mission.id);
      const percent = Math.round((progress / mission.targetCount) * 100);

      const card = document.createElement('div');
      card.className = 'atelier-mission-card';
      card.classList.toggle('is-completed', isDone);

      const icon = document.createElement('div');
      icon.className = 'atelier-mission-icon';
      icon.textContent = mission.icon;

      const body = document.createElement('div');
      body.className = 'atelier-mission-body';

      const top = document.createElement('div');
      top.className = 'atelier-mission-top';

      const name = document.createElement('span');
      name.className = 'atelier-mission-name';
      name.textContent = mission.title;

      const progText = document.createElement('span');
      progText.className = 'atelier-mission-progress-text';
      progText.textContent = isDone
        ? '✓ Tamamlandı'
        : `${progress} / ${mission.targetCount}`;

      top.append(name, progText);

      const desc = document.createElement('p');
      desc.className = 'atelier-mission-desc';
      desc.textContent = mission.description;

      const bar = document.createElement('div');
      bar.className = 'atelier-mission-bar';

      const fill = document.createElement('div');
      fill.className = 'atelier-mission-bar__fill';
      fill.style.width = `${percent}%`;
      bar.appendChild(fill);

      body.append(top, desc, bar);
      card.append(icon, body);

      if (isDone) {
        const giftBtn = document.createElement('button');
        giftBtn.type = 'button';
        giftBtn.className = 'atelier-mission-gift-btn';
        giftBtn.textContent = '🎁 Hediye';
        giftBtn.addEventListener('click', () => this.onOpenGifts());
        card.appendChild(giftBtn);
      }

      this.listEl.appendChild(card);
    }
  }

  destroy(): void {
    this.unsubscribe();
    this.element.remove();
  }
}