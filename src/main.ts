
import './style.css';
import { Game } from './app/Game';

const appRoot = document.querySelector<HTMLDivElement>('#app');

if (!appRoot) {
  throw new Error('Game root element (#app) was not found.');
}

const game = new Game();

game.init(appRoot).catch((error: unknown) => {
  console.error('The Winter Atelier initialization failed:', error);

  const errorElement = document.createElement('p');
  errorElement.className = 'game-error';
  errorElement.textContent =
    'Oyun başlatılamadı. Lütfen sayfayı yenileyin.';

  appRoot.replaceChildren(errorElement);
});
