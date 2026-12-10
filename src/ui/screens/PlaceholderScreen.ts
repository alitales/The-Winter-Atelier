
import type { UIScreen } from '../core/UIScreen';

export type PlaceholderScreenConfig = {
  id: string;
  title: string;
  description: string;
  icon: string;
  onBack: () => void;
};

export class PlaceholderScreen implements UIScreen {
  readonly id: string;
  readonly element: HTMLElement;

  constructor(config: PlaceholderScreenConfig) {
    this.id = config.id;

    this.element = document.createElement('section');
    this.element.className = 'atelier-feature-screen';
    this.element.hidden = true;

    const content = document.createElement('div');
    content.className = 'atelier-feature-screen__content';

    const icon = document.createElement('div');
    icon.className = 'atelier-feature-screen__icon';
    icon.textContent = config.icon;

    const title = document.createElement('h1');
    title.textContent = config.title;

    const description = document.createElement('p');
    description.textContent = config.description;

    const status = document.createElement('span');
    status.className = 'atelier-feature-screen__status';
    status.textContent = 'YAKINDA';

    const backButton = document.createElement('button');
    backButton.type = 'button';
    backButton.className = 'atelier-feature-screen__back';
    backButton.textContent = 'Oyuna Geri Dön';

    backButton.addEventListener('click', config.onBack);

    content.append(
      icon,
      title,
      description,
      status,
      backButton,
    );

    this.element.appendChild(content);
  }
}
