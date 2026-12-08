
import {
  ISOMETRIC_GRID_LIMITS,
  type GridSize,
} from '../../world/isometric/IsometricCoordinates';

// ==========================================
// TYPES
// ==========================================

type GridAxis = 'columns' | 'rows';

interface AxisControls {
  value: HTMLSpanElement;
  minus: HTMLButtonElement;
  plus: HTMLButtonElement;
}

// ==========================================
// PLOT SIZE CONTROLS
// ==========================================

export class PlotSizeControls {

  // ========================================
  // ELEMENTS
  // ========================================

  readonly element = document.createElement('section');

  private readonly axisControls = new Map<
    GridAxis,
    AxisControls
  >();

  private readonly statusElement =
    document.createElement('p');

  // ========================================
  // DEPENDENCIES
  // ========================================

  private readonly getGridSize: () => GridSize;

  private readonly onResize: (
    size: GridSize,
  ) => boolean;

  // ========================================
  // CONSTRUCTOR
  // ========================================

  constructor(
    getGridSize: () => GridSize,
    onResize: (size: GridSize) => boolean,
  ) {
    this.getGridSize = getGridSize;
    this.onResize = onResize;

    this.element.className = 'plot-size-controls';

    this.element.setAttribute(
      'aria-label',
      'Arsa boyutlandırma kontrolleri',
    );

    Object.assign(this.element.style, {
      position: 'absolute',
      top: '16px',
      right: '16px',
      zIndex: '20',
      display: 'grid',
      gap: '10px',
      minWidth: '190px',
      padding: '12px 14px',
      border: '1px solid rgba(255,255,255,0.16)',
      borderRadius: '12px',
      background: 'rgba(15,23,42,0.92)',
      color: '#f8fafc',
      fontFamily: 'system-ui, sans-serif',
      fontSize: '13px',
      boxShadow: '0 8px 24px rgba(0,0,0,0.25)',
      backdropFilter: 'blur(8px)',
    });

    const title = document.createElement('strong');

    title.textContent = 'Arsa boyutu';
    title.style.fontSize = '14px';

    this.element.appendChild(title);

    this.createAxisRow('Genişlik', 'columns');
    this.createAxisRow('Derinlik', 'rows');

    this.statusElement.style.cssText = [
      'margin:0',
      'font-size:11px',
      'line-height:1.4',
      'color:#cbd5e1',
    ].join(';');

    this.statusElement.setAttribute(
      'aria-live',
      'polite',
    );

    this.element.appendChild(
      this.statusElement,
    );

    this.refresh();
  }

  // ========================================
  // CREATE AXIS ROW
  // ========================================

  private createAxisRow(
    label: string,
    axis: GridAxis,
  ): void {
    const row = document.createElement('div');

    Object.assign(row.style, {
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: '12px',
    });

    const labelElement =
      document.createElement('span');

    labelElement.textContent = label;
    labelElement.style.color = '#cbd5e1';

    const controls = document.createElement('div');

    Object.assign(controls.style, {
      display: 'flex',
      alignItems: 'center',
      gap: '8px',
    });

    const value = document.createElement('span');

    Object.assign(value.style, {
      width: '26px',
      textAlign: 'center',
      fontWeight: '600',
      fontVariantNumeric: 'tabular-nums',
    });

    const minus = this.createButton(
      '−',
      `${label} azalt`,
      () => this.changeSize(axis, -1),
    );

    const plus = this.createButton(
      '+',
      `${label} artır`,
      () => this.changeSize(axis, 1),
    );

    controls.append(
      minus,
      value,
      plus,
    );

    row.append(
      labelElement,
      controls,
    );

    this.element.appendChild(row);

    this.axisControls.set(axis, {
      value,
      minus,
      plus,
    });
  }

  // ========================================
  // CREATE BUTTON
  // ========================================

  private createButton(
    text: string,
    ariaLabel: string,
    onClick: () => void,
  ): HTMLButtonElement {
    const button = document.createElement('button');

    button.type = 'button';
    button.textContent = text;

    button.setAttribute(
      'aria-label',
      ariaLabel,
    );

    Object.assign(button.style, {
      width: '30px',
      height: '30px',
      border: '1px solid rgba(255,255,255,0.2)',
      borderRadius: '7px',
      background: 'rgba(255,255,255,0.1)',
      color: '#ffffff',
      fontSize: '18px',
      cursor: 'pointer',
    });

    button.addEventListener('click', onClick);

    return button;
  }

  // ========================================
  // CHANGE SIZE
  // ========================================

  private changeSize(
    axis: GridAxis,
    amount: number,
  ): void {
    const current = this.getGridSize();

    const next: GridSize = {
      ...current,
    };

    next[axis] += amount;

    const minimum =
      axis === 'columns'
        ? ISOMETRIC_GRID_LIMITS.minColumns
        : ISOMETRIC_GRID_LIMITS.minRows;

    const maximum =
      axis === 'columns'
        ? ISOMETRIC_GRID_LIMITS.maxColumns
        : ISOMETRIC_GRID_LIMITS.maxRows;

    if (
      next[axis] < minimum ||
      next[axis] > maximum
    ) {
      return;
    }

    const success = this.onResize(next);

    if (!success) {
      this.statusElement.textContent =
        'Mevcut nesneler bu boyuta sığmıyor. Önce nesneleri taşı veya sil.';

      return;
    }

    this.statusElement.textContent =
      'Arsa boyutu güncellendi.';

    this.refresh();
  }

  // ========================================
  // REFRESH
  // ========================================

  refresh(): void {
    const size = this.getGridSize();

    const columns =
      this.axisControls.get('columns');

    const rows =
      this.axisControls.get('rows');

    if (!columns || !rows) {
      return;
    }

    columns.value.textContent =
      String(size.columns);

    rows.value.textContent =
      String(size.rows);

    columns.minus.disabled =
      size.columns <=
      ISOMETRIC_GRID_LIMITS.minColumns;

    columns.plus.disabled =
      size.columns >=
      ISOMETRIC_GRID_LIMITS.maxColumns;

    rows.minus.disabled =
      size.rows <=
      ISOMETRIC_GRID_LIMITS.minRows;

    rows.plus.disabled =
      size.rows >=
      ISOMETRIC_GRID_LIMITS.maxRows;

    for (const controls of this.axisControls.values()) {
      for (const button of [
        controls.minus,
        controls.plus,
      ]) {
        button.style.opacity =
          button.disabled ? '0.4' : '1';

        button.style.cursor =
          button.disabled
            ? 'not-allowed'
            : 'pointer';
      }
    }
  }
}
