
import { GameLayout } from '../layout/GameLayout';
import { BottomDock } from '../layout/BottomDock';
import { UIRouter } from './UIRouter';
import type { UIScreen } from './UIScreen';
import { PlaceholderScreen } from '../screens/PlaceholderScreen';

export class UIManager {
  readonly layout: GameLayout;
  readonly router: UIRouter;
  readonly navigation: BottomDock;

  private mounted = false;

  private currentSection = 'editor';

  constructor() {
    this.layout = new GameLayout();

    this.router = new UIRouter(
      this.layout.screenOutlet,
    );

    this.navigation = new BottomDock((id) => {
      this.navigate(id);
    });

    this.layout.setNavigation(
      this.navigation.element,
    );

    this.registerDefaultScreens();

    this.navigation.setActive('editor');
  }

  private registerDefaultScreens(): void {
    const screens = [
      {
        id: 'house',
        title: 'Hayalindeki Ev',
        description:
          'Kendi evini tasarlayacağın alan burada hazırlanıyor.',
        icon: '⌂',
      },
      {
        id: 'missions',
        title: 'Birlikte Yapılacaklar',
        description:
          'Sana özel romantik görevler burada yer alacak.',
        icon: '◇',
      },
      {
        id: 'gifts',
        title: 'Hediye Koleksiyonu',
        description:
          'Aldığın dijital hediyeleri burada saklayacaksın.',
        icon: '☆',
      },
      {
        id: 'dialogue',
        title: 'Ali ile Konuş',
        description:
          'Karakterimle yapacağın diyaloglar burada başlayacak.',
        icon: '…',
      },
    ];

    for (const config of screens) {
      this.router.register(
        new PlaceholderScreen({
          ...config,
          onBack: () => this.navigate('editor'),
        }),
      );
    }
  }

  mount(host: HTMLElement): void {
    if (this.mounted) {
      throw new Error('UIManager is already mounted.');
    }

    this.layout.mount(host);

    this.mounted = true;

    this.setEditorVisibility(true);
    this.navigation.setActive('editor');
  }

  setWorld(element: HTMLElement): void {
    this.layout.setWorld(element);
  }

  setToolPanel(element: HTMLElement | null): void {
    this.layout.setToolPanel(element);
  }

  addTopBarElement(element: HTMLElement): void {
    this.layout.addTopBarElement(element);
  }

  addModal(element: HTMLElement): void {
    this.layout.addModal(element);
  }

  registerScreen(screen: UIScreen): void {
    this.router.register(screen);
  }

  navigate(id: string): boolean {
    // Ana düzenleme ekranına dön.
    if (id === 'editor') {
      this.router.clear();

      this.currentSection = 'editor';

      this.setEditorVisibility(true);
      this.navigation.setActive('editor');

      return true;
    }

    // Diğer ekranlara geçiş.
    const navigated = this.router.navigate(id);

    if (!navigated) {
      console.warn(`[UI] Screen could not be opened: ${id}`);
      return false;
    }

    this.currentSection = id;

    this.setEditorVisibility(false);
    this.navigation.setActive(id);

    return true;
  }

  private setEditorVisibility(visible: boolean): void {
    this.layout.world.hidden = !visible;
    this.layout.toolPanel.hidden = !visible;
    this.layout.topBar.hidden = !visible;
  }

  getCurrentSection(): string {
    return this.currentSection;
  }

  destroy(): void {
    this.router.destroy();
    this.navigation.destroy();

    this.layout.element.remove();

    this.mounted = false;
  }
}
