
import {
  OBJECT_CATALOG,
  DEFAULT_OBJECT_ID,
  type ObjectCategory,
  type PlaceableObjectId,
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

  private readonly objectButtons = new Map<
    PlaceableObjectId,
    HTMLButtonElement
  >();

  private readonly optionsElement: HTMLDivElement;

  private activeCategory: ObjectCategory;
  private activeObject: PlaceableObjectId;

private readonly onSelect: (
  objectId: PlaceableObjectId,
) => void;

constructor(
  onSelect: (
    objectId: PlaceableObjectId,
  ) => void,
  initialObjectId: PlaceableObjectId = DEFAULT_OBJECT_ID,
) {
  this.onSelect = onSelect;

  const initialItem = OBJECT_CATALOG.find(
    (item) => item.id === initialObjectId,
  );

    if (!initialItem) {
      throw new Error(
        `Unknown initial object: ${initialObjectId}`,
      );
    }

    this.activeCategory = initialItem.category;
    this.activeObject = initialItem.id;

    this.element = document.createElement('div');
    this.element.className = 'game-object-toolbar';

    this.element.setAttribute('role', 'toolbar');
    this.element.setAttribute(
      'aria-label',
      'Nesne seçim araç çubuğu',
    );

    const heading = document.createElement('div');

    heading.className = 'toolbar-heading';
    heading.textContent = 'NESNE KATALOĞU';

    const categoriesElement = document.createElement('div');

    categoriesElement.className = 'toolbar-categories';
    categoriesElement.setAttribute('role', 'tablist');

    this.optionsElement = document.createElement('div');

    this.optionsElement.className = 'toolbar-options';
    this.optionsElement.setAttribute('role', 'group');

    const categories: CategoryOption[] = [];

    for (const item of OBJECT_CATALOG) {
      if (
        !categories.some(
          (category) => category.id === item.category,
        )
      ) {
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
      categoriesElement.appendChild(button);
    }

    this.element.append(
      heading,
      categoriesElement,
      this.optionsElement,
    );

    this.updateCategoryButtons();
    this.renderObjects();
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

      button.setAttribute(
        'aria-selected',
        String(active),
      );
    }
  }

  private renderObjects(): void {
    this.optionsElement.replaceChildren();
    this.objectButtons.clear();

    const items = OBJECT_CATALOG.filter(
      (item) => item.category === this.activeCategory,
    );

    for (const item of items) {
      const button = document.createElement('button');

      button.type = 'button';
      button.className = 'toolbar-object-button';

      button.textContent = `${item.icon} ${item.label}`;

      button.setAttribute('aria-label', item.label);

      button.setAttribute(
        'aria-pressed',
        String(item.id === this.activeObject),
      );

      button.classList.toggle(
        'is-active',
        item.id === this.activeObject,
      );

      button.addEventListener('click', () => {
        this.activeObject = item.id;

        this.renderObjects();
        this.onSelect(item.id);
      });

      this.objectButtons.set(item.id, button);
      this.optionsElement.appendChild(button);
    }
  }
}
