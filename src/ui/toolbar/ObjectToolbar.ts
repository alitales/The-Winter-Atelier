import {
  OBJECT_CATALOG,
  DEFAULT_OBJECT_ID,
  type ObjectCategory,
  type PlaceableObjectId,
  type SceneScope,
} from '../../data/objects/ObjectCatalog';

import './ObjectToolbar.css';

interface CategoryOption {
  id: ObjectCategory;
  label: string;
}

export class ObjectToolbar {
  readonly element: HTMLDivElement;

  private readonly categoryButtons = new Map<
    ObjectCategory,
    HTMLButtonElement
  >();

  private readonly categoriesElement: HTMLDivElement;
  private readonly optionsElement: HTMLDivElement;

  private activeScope: SceneScope;
  private activeCategory: ObjectCategory;
  private activeObject: PlaceableObjectId;

  private readonly onSelect: (objectId: PlaceableObjectId) => void;

  constructor(
    onSelect: (objectId: PlaceableObjectId) => void,
    initialObjectId: PlaceableObjectId = DEFAULT_OBJECT_ID,
    initialScope: SceneScope = 'garden',
  ) {
    this.onSelect = onSelect;
    this.activeScope = initialScope;

    const initialItem = OBJECT_CATALOG.find(
      (item) => item.id === initialObjectId,
    );

    if (!initialItem) {
      throw new Error(`Unknown initial object: ${initialObjectId}`);
    }

    this.activeCategory = initialItem.category;
    this.activeObject = initialItem.id;

    this.element = document.createElement('div');
    this.element.className = 'game-object-toolbar';

    this.element.setAttribute('role', 'toolbar');
    this.element.setAttribute('aria-label', 'Nesne seçim araç çubuğu');

    const heading = document.createElement('div');
    heading.className = 'toolbar-heading';
    heading.textContent = 'NESNE KATALOĞU';

    this.categoriesElement = document.createElement('div');
    this.categoriesElement.className = 'toolbar-categories';
    this.categoriesElement.setAttribute('role', 'tablist');

    this.optionsElement = document.createElement('div');
    this.optionsElement.className = 'toolbar-options';
    this.optionsElement.setAttribute('role', 'group');

    this.element.append(
      heading,
      this.categoriesElement,
      this.optionsElement,
    );

    this.rebuildForScope(initialObjectId);
  }

  setScope(
    scope: SceneScope,
    preferredObjectId?: PlaceableObjectId,
  ): PlaceableObjectId {
    this.activeScope = scope;
    return this.rebuildForScope(preferredObjectId);
  }

  private getScopedItems() {
    return OBJECT_CATALOG.filter(
      (item) => item.scope === this.activeScope || item.scope === 'both',
    );
  }

  private rebuildForScope(
    preferredObjectId?: PlaceableObjectId,
  ): PlaceableObjectId {
    const scopedItems = this.getScopedItems();
    const targetItem =
      scopedItems.find((item) => item.id === preferredObjectId) ??
      scopedItems.find((item) => item.id === this.activeObject) ??
      scopedItems[0]!;

    this.activeObject = targetItem.id;
    this.activeCategory = targetItem.category;

    this.categoriesElement.replaceChildren();
    this.categoryButtons.clear();

    const categories: CategoryOption[] = [];
    for (const item of scopedItems) {
      if (!categories.some((c) => c.id === item.category)) {
        categories.push({
          id: item.category,
          label: item.categoryLabel,
        });
      }
    }

    for (const category of categories) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'toolbar-category-button';
      button.textContent = category.label;
      button.setAttribute('role', 'tab');

      button.addEventListener('click', () => {
        this.setActiveCategory(category.id);
      });

      this.categoryButtons.set(category.id, button);
      this.categoriesElement.appendChild(button);
    }

    this.updateCategoryButtons();
    this.renderObjects();

    return this.activeObject;
  }

  private setActiveCategory(category: ObjectCategory): void {
    this.activeCategory = category;
    this.updateCategoryButtons();
    this.renderObjects();
  }

  private updateCategoryButtons(): void {
    for (const [id, button] of this.categoryButtons) {
      const active = id === this.activeCategory;
      button.classList.toggle('is-active', active);
      button.setAttribute('aria-selected', String(active));
    }
  }

  private renderObjects(): void {
    this.optionsElement.replaceChildren();

    const items = this.getScopedItems().filter(
      (item) => item.category === this.activeCategory,
    );

    for (const item of items) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'toolbar-object-button';
      button.textContent = `${item.icon} ${item.label}`;
      button.setAttribute('aria-label', item.label);
      button.setAttribute('aria-pressed', String(item.id === this.activeObject));
      button.classList.toggle('is-active', item.id === this.activeObject);

      button.addEventListener('click', () => {
        this.activeObject = item.id;
        this.renderObjects();
        this.onSelect(item.id);
      });

      this.optionsElement.appendChild(button);
    }
  }
}