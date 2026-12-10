
import './GameLayout.css';

export class GameLayout {
  readonly element: HTMLElement;
  readonly world: HTMLElement;
  readonly topBar: HTMLElement;
  readonly toolPanel: HTMLElement;
  readonly bottomDock: HTMLElement;
  readonly screenOutlet: HTMLElement;
  readonly modalLayer: HTMLElement;

  constructor() {
    this.element = document.createElement('div');
    this.element.className = 'atelier-layout';

    this.world = this.createRegion('atelier-world');
    this.topBar = this.createRegion('atelier-topbar');
    this.toolPanel = this.createRegion('atelier-tool-panel');
    this.bottomDock = this.createRegion('atelier-bottom-dock');
    this.screenOutlet = this.createRegion('atelier-screen-outlet');
    this.modalLayer = this.createRegion('atelier-modal-layer');

    this.element.append(
      this.world,
      this.topBar,
      this.toolPanel,
      this.bottomDock,
      this.screenOutlet,
      this.modalLayer,
    );
  }

  mount(host: HTMLElement): void {
    host.classList.add('atelier-host');
    host.replaceChildren(this.element);
  }

  setWorld(element: HTMLElement): void {
    this.world.replaceChildren(element);
    this.world.hidden = false;
  }

  setToolPanel(element: HTMLElement | null): void {
    this.toolPanel.replaceChildren();

    if (element) {
      this.toolPanel.appendChild(element);
      this.toolPanel.hidden = false;
      element.hidden = false;
    }
  }

  setNavigation(element: HTMLElement): void {
    this.bottomDock.replaceChildren(element);
  }

  addTopBarElement(element: HTMLElement): void {
    this.topBar.appendChild(element);
  }

  addModal(element: HTMLElement): void {
    this.modalLayer.appendChild(element);
  }

  private createRegion(className: string): HTMLElement {
    const element = document.createElement('section');
    element.className = className;
    return element;
  }
}
