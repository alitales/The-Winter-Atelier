import { Container } from 'pixi.js';

interface ScreenSize {
  width: number;
  height: number;
}

interface CameraPoint {
  x: number;
  y: number;
}

export class CameraController {
  private readonly world: Container;
  private readonly canvas: HTMLCanvasElement;
  private readonly getScreenSize: () => ScreenSize;

  private readonly minZoom = 0.6;
  private readonly maxZoom = 2.4;

  private isPanningValue = false;
  private spacePressed = false;

  private activePointerId: number | null = null;
  private lastPointer: CameraPoint | null = null;

  constructor(
    world: Container,
    canvas: HTMLCanvasElement,
    getScreenSize: () => ScreenSize,
  ) {
    this.world = world;
    this.canvas = canvas;
    this.getScreenSize = getScreenSize;

    this.world.scale.set(1);

    this.canvas.style.touchAction = 'none';

    this.canvas.addEventListener(
      'wheel',
      this.handleWheel,
      { passive: false },
    );

    this.canvas.addEventListener(
      'pointerdown',
      this.handlePointerDown,
    );

    this.canvas.addEventListener(
      'pointermove',
      this.handlePointerMove,
    );

    this.canvas.addEventListener(
      'pointerup',
      this.handlePointerUp,
    );

    this.canvas.addEventListener(
      'pointercancel',
      this.handlePointerCancel,
    );

    this.canvas.addEventListener(
      'contextmenu',
      this.handleContextMenu,
    );

    window.addEventListener(
      'keydown',
      this.handleKeyDown,
    );

    window.addEventListener(
      'keyup',
      this.handleKeyUp,
    );

    window.addEventListener(
      'blur',
      this.handleWindowBlur,
    );
  }

  get isPanning(): boolean {
    return this.isPanningValue;
  }

  // Convert screen coordinates into world coordinates.
  screenToWorld(
    x: number,
    y: number,
  ): CameraPoint {
    const scale = this.world.scale.x || 1;

    return {
      x: (x - this.world.position.x) / scale,
      y: (y - this.world.position.y) / scale,
    };
  }

  private clampPosition(): void {
    const screen = this.getScreenSize();
    const scale = this.world.scale.x || 1;

    const maxOffsetX = screen.width * 0.75 * scale;
    const maxOffsetY = screen.height * 0.75 * scale;

    const centerX = (screen.width * (1 - scale)) / 2;
    const centerY = (screen.height * (1 - scale)) / 2;

    this.world.position.x = Math.max(
      centerX - maxOffsetX,
      Math.min(centerX + maxOffsetX, this.world.position.x),
    );

    this.world.position.y = Math.max(
      centerY - maxOffsetY,
      Math.min(centerY + maxOffsetY, this.world.position.y),
    );
  }

  // Convert browser pointer coordinates into game coordinates.
  private getPointerPosition(
    event: PointerEvent | WheelEvent,
  ): CameraPoint {
    const rect = this.canvas.getBoundingClientRect();
    const screen = this.getScreenSize();

    return {
      x:
        ((event.clientX - rect.left) / rect.width) *
        screen.width,

      y:
        ((event.clientY - rect.top) / rect.height) *
        screen.height,
    };
  }

  // Zoom around the mouse position.
  private readonly handleWheel = (
    event: WheelEvent,
  ): void => {
    event.preventDefault();

    const pointer = this.getPointerPosition(event);

    const oldScale = this.world.scale.x;

    const worldPoint = this.screenToWorld(
      pointer.x,
      pointer.y,
    );

    const zoomMultiplier = Math.exp(
      -event.deltaY * 0.001,
    );

    const newScale = Math.max(
      this.minZoom,
      Math.min(
        this.maxZoom,
        oldScale * zoomMultiplier,
      ),
    );

    this.world.scale.set(newScale);

    // Keep the point under the mouse stationary.
    this.world.position.set(
      pointer.x - worldPoint.x * newScale,
      pointer.y - worldPoint.y * newScale,
    );

    this.clampPosition();
  };

  // Start camera movement.
  private readonly handlePointerDown = (
    event: PointerEvent,
  ): void => {
    const shouldPan =
      event.button === 1 ||
      event.button === 2 ||
      (event.button === 0 && this.spacePressed);

    if (!shouldPan) {
      return;
    }

    event.preventDefault();

    this.isPanningValue = true;
    this.activePointerId = event.pointerId;

    this.lastPointer = this.getPointerPosition(event);

    this.canvas.setPointerCapture(event.pointerId);

    this.canvas.style.cursor = 'grabbing';
  };

  // Move the camera.
  private readonly handlePointerMove = (
    event: PointerEvent,
  ): void => {
    if (
      !this.isPanningValue ||
      this.activePointerId !== event.pointerId ||
      !this.lastPointer
    ) {
      return;
    }

    const currentPointer = this.getPointerPosition(event);

    const deltaX =
      currentPointer.x - this.lastPointer.x;

    const deltaY =
      currentPointer.y - this.lastPointer.y;

    this.world.position.x += deltaX;
    this.world.position.y += deltaY;

    this.clampPosition();

    this.lastPointer = currentPointer;
  };

  // Finish camera movement.
  private readonly handlePointerUp = (
    event: PointerEvent,
  ): void => {
    if (this.activePointerId !== event.pointerId) {
      return;
    }

    this.finishPanning(event);
  };

  private readonly handlePointerCancel = (
    event: PointerEvent,
  ): void => {
    if (this.activePointerId !== event.pointerId) {
      return;
    }

    this.finishPanning(event);
  };

  private finishPanning(event: PointerEvent): void {
    this.isPanningValue = false;
    this.activePointerId = null;
    this.lastPointer = null;

    if (this.canvas.hasPointerCapture(event.pointerId)) {
      this.canvas.releasePointerCapture(event.pointerId);
    }

    this.canvas.style.cursor =
      this.spacePressed ? 'grab' : 'default';
  }

  // Space key enables left-click camera movement.
  private readonly handleKeyDown = (
    event: KeyboardEvent,
  ): void => {
    if (event.code !== 'Space' || this.spacePressed) {
      return;
    }

    this.spacePressed = true;

    if (this.canvas.ownerDocument.activeElement === this.canvas) {
      event.preventDefault();
    }

    if (!this.isPanningValue) {
      this.canvas.style.cursor = 'grab';
    }
  };

  private readonly handleKeyUp = (
    event: KeyboardEvent,
  ): void => {
    if (event.code !== 'Space') {
      return;
    }

    this.spacePressed = false;

    if (!this.isPanningValue) {
      this.canvas.style.cursor = 'default';
    }
  };

  private readonly handleContextMenu = (
    event: MouseEvent,
  ): void => {
    event.preventDefault();
  };

  private readonly handleWindowBlur = (): void => {
    this.spacePressed = false;

    if (this.activePointerId !== null) {
      const pointerId = this.activePointerId;

      if (this.canvas.hasPointerCapture(pointerId)) {
        this.canvas.releasePointerCapture(pointerId);
      }
    }

    this.isPanningValue = false;
    this.activePointerId = null;
    this.lastPointer = null;

    this.canvas.style.cursor = 'default';
  };

  destroy(): void {
    this.canvas.removeEventListener('wheel', this.handleWheel);
    this.canvas.removeEventListener('pointerdown', this.handlePointerDown);
    this.canvas.removeEventListener('pointermove', this.handlePointerMove);
    this.canvas.removeEventListener('pointerup', this.handlePointerUp);
    this.canvas.removeEventListener('pointercancel', this.handlePointerCancel);
    this.canvas.removeEventListener('contextmenu', this.handleContextMenu);

    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    window.removeEventListener('blur', this.handleWindowBlur);
  }
}