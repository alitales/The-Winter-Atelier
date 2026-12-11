export type CursorMode = 'default' | 'active' | 'grab';

export class CustomCursor {
  private readonly canvas: HTMLCanvasElement;
  private readonly resolveMode: () => CursorMode;
  private readonly element: HTMLDivElement;
  private readonly starEl: SVGPathElement | null;

  private currentMode: CursorMode = 'default';
  private visible = false;

  private readonly handlePointerMove = (e: PointerEvent): void => {
    if (e.target !== this.canvas) {
      this.hide();
      return;
    }

    if (!this.visible) {
      this.visible = true;
      this.canvas.style.cursor = 'none';
      this.element.style.display = 'block';
    }

    this.element.style.left = `${e.clientX}px`;
    this.element.style.top = `${e.clientY}px`;
    this.setMode(this.resolveMode());
  };

  private readonly handlePointerLeave = (): void => {
    this.hide();
  };

  constructor(canvas: HTMLCanvasElement, resolveMode: () => CursorMode) {
    this.canvas = canvas;
    this.resolveMode = resolveMode;

    this.element = document.createElement('div');
    this.element.className = 'atelier-custom-cursor';
    this.element.setAttribute('aria-hidden', 'true');
    this.element.style.cssText = [
      'position:fixed',
      'left:0',
      'top:0',
      'width:34px',
      'height:34px',
      'pointer-events:none',
      'z-index:120',
      'display:none',
      'transform:translate(-5px,-4px)',
      'transition:transform 75ms ease-out',
      'filter:drop-shadow(0 4px 10px rgba(255,196,88,0.45))',
    ].join(';');

    this.element.innerHTML = `
      <svg width="34" height="34" viewBox="0 0 36 36" fill="none" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <linearGradient id="holidayPointerGrad" x1="4" y1="3" x2="26" y2="28" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stop-color="#e04868"/>
            <stop offset="50%" stop-color="#fff4dc"/>
            <stop offset="100%" stop-color="#c93844"/>
          </linearGradient>
        </defs>
        <path d="M5.5 3.5L26 16.5L16.2 18.6L11.5 28L5.5 3.5Z" fill="url(#holidayPointerGrad)" stroke="#4a1d14" stroke-width="1.8" stroke-linejoin="round"/>
        <path class="holiday-star" d="M24.5 17.5L26.2 21.1L30.1 21.6L27.2 24.3L27.9 28.2L24.5 26.3L21.1 28.2L21.8 24.3L18.9 21.6L22.8 21.1L24.5 17.5Z" fill="#ffd15c" stroke="#5e2318" stroke-width="1.2" stroke-linejoin="round"/>
        <circle cx="11.5" cy="9.5" r="1.4" fill="#ffe680"/>
        <circle cx="16.5" cy="14" r="1.2" fill="#ff8fa3"/>
      </svg>
    `;

    this.starEl = this.element.querySelector('.holiday-star');
    document.body.appendChild(this.element);

    window.addEventListener('pointermove', this.handlePointerMove);
    document.addEventListener('pointerleave', this.handlePointerLeave);
  }

  setMode(mode: CursorMode): void {
    if (mode === this.currentMode) return;
    this.currentMode = mode;

    if (!this.starEl) return;

    if (mode === 'grab') {
      this.starEl.setAttribute('fill', '#ff758f');
      this.element.style.transform = 'translate(-5px,-4px) scale(1.14)';
      this.element.style.filter = 'drop-shadow(0 4px 12px rgba(255,117,143,0.65))';
    } else if (mode === 'active') {
      this.starEl.setAttribute('fill', '#6ee7a8');
      this.element.style.transform = 'translate(-5px,-4px) scale(1.06)';
      this.element.style.filter = 'drop-shadow(0 4px 12px rgba(110,231,168,0.6))';
    } else {
      this.starEl.setAttribute('fill', '#ffd15c');
      this.element.style.transform = 'translate(-5px,-4px) scale(1)';
      this.element.style.filter = 'drop-shadow(0 4px 10px rgba(255,196,88,0.45))';
    }
  }

  hide(): void {
    if (!this.visible) return;
    this.visible = false;
    this.element.style.display = 'none';
    this.canvas.style.cursor = '';
  }

  destroy(): void {
    window.removeEventListener('pointermove', this.handlePointerMove);
    document.removeEventListener('pointerleave', this.handlePointerLeave);
    this.element.remove();
    this.canvas.style.cursor = '';
  }
}