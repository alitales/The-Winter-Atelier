
import { Container, Graphics } from 'pixi.js';

export type CharacterMode = 'npc' | 'player';

export type CharacterDirection =
  | 'north'
  | 'south'
  | 'east'
  | 'west';

export type CharacterState =
  | 'idle'
  | 'walking'
  | 'interacting'
  | 'carrying';

export interface CharacterPosition {
  column: number;
  row: number;
}

interface MovementPoint {
  x: number;
  y: number;
}

export class Character {
  public readonly container = new Container();

  private readonly visual = new Graphics();

  private mode: CharacterMode = 'npc';
  private state: CharacterState = 'idle';
  private direction: CharacterDirection = 'south';

  private position: CharacterPosition;

  private animationTime = 0;
  private walkPhase = 0;

  private velocityX = 0;
  private velocityY = 0;

  private readonly acceleration = 900;
  private readonly maxSpeed = 115;
  private readonly friction = 10;

  private readonly pressedKeys = new Set<string>();

  private movementBounds: MovementPoint[] = [];

  constructor(position: CharacterPosition) {
    this.position = { ...position };

    this.container.label = 'Ali';
    this.container.eventMode = 'none';

    this.container.addChild(this.visual);

    this.createPlaceholder();
  }

  private createPlaceholder(): void {
    this.visual.clear();

    const walking = this.state === 'walking';

    const swing = walking
      ? Math.sin(this.walkPhase) * 3
      : 0;

    const bob = walking
      ? Math.abs(Math.sin(this.walkPhase)) * -2.5
      : Math.sin(this.animationTime * 0.035) * 0.7;

    this.visual.y = bob;

    this.visual
      .ellipse(0, 0, 12, 5)
      .fill({ color: 0x000000, alpha: 0.25 });

    this.visual
      .rect(-7 + swing, -15, 6, 15)
      .rect(1 - swing, -15, 6, 15)
      .fill(0x26354a);

    this.visual
      .roundRect(-10, -32, 20, 18, 3)
      .fill(0x365d49);

    this.visual
      .rect(-14, -30 - swing, 4, 14)
      .rect(10, -30 + swing, 4, 14)
      .fill(0x365d49);

    this.visual
      .roundRect(-8, -46, 16, 14, 3)
      .fill(0xae7c5b);

    this.visual
      .rect(-9, -49, 18, 6)
      .rect(-9, -43, 3, 7)
      .fill(0x30251f);

    this.visual
      .rect(-5, -40, 2, 2)
      .rect(3, -40, 2, 2)
      .fill(0x202020);

    this.visual
      .rect(-10, -32, 20, 4)
      .rect(4, -28, 5, 9)
      .fill(0xa63838);
  }

  public update(deltaTime: number): void {
    const dt = Math.min(deltaTime / 60, 0.033);

    this.animationTime += deltaTime;

    let inputX = 0;
    let inputY = 0;

    if (this.mode === 'player') {
      if (
        this.pressedKeys.has('a') ||
        this.pressedKeys.has('arrowleft')
      ) inputX--;

      if (
        this.pressedKeys.has('d') ||
        this.pressedKeys.has('arrowright')
      ) inputX++;

      if (
        this.pressedKeys.has('w') ||
        this.pressedKeys.has('arrowup')
      ) inputY--;

      if (
        this.pressedKeys.has('s') ||
        this.pressedKeys.has('arrowdown')
      ) inputY++;
    }

    const inputLength = Math.hypot(inputX, inputY);

    if (inputLength > 0) {
      inputX /= inputLength;
      inputY /= inputLength;

      this.velocityX += inputX * this.acceleration * dt;
      this.velocityY += inputY * this.acceleration * dt;

      if (Math.abs(inputX) > Math.abs(inputY)) {
        this.direction = inputX > 0 ? 'east' : 'west';
      } else {
        this.direction = inputY > 0 ? 'south' : 'north';
      }
    } else {
      const damping = Math.exp(-this.friction * dt);

      this.velocityX *= damping;
      this.velocityY *= damping;
    }

    const speed = Math.hypot(
      this.velocityX,
      this.velocityY,
    );

    if (speed > this.maxSpeed) {
      const factor = this.maxSpeed / speed;

      this.velocityX *= factor;
      this.velocityY *= factor;
    }

    const nextX =
      this.container.x + this.velocityX * dt;

    const nextY =
      this.container.y + this.velocityY * dt;

    const allowedPosition = this.clampToBounds(
      nextX,
      nextY,
    );

    this.container.position.set(
      allowedPosition.x,
      allowedPosition.y,
    );

    // Sınıra çarpan yöndeki hızı sıfırla.
    if (Math.abs(allowedPosition.x - nextX) > 0.01) {
      this.velocityX = 0;
    }

    if (Math.abs(allowedPosition.y - nextY) > 0.01) {
      this.velocityY = 0;
    }

    const actualSpeed = Math.hypot(
      this.velocityX,
      this.velocityY,
    );

    this.state = actualSpeed > 5 ? 'walking' : 'idle';

    if (actualSpeed > 5) {
      this.walkPhase += deltaTime * 0.2;
    }

    this.container.zIndex = this.container.y;

    this.createPlaceholder();
  }

  private clampToBounds(
    x: number,
    y: number,
  ): MovementPoint {
    if (this.movementBounds.length < 3) {
      return { x, y };
    }

    const polygon = this.movementBounds;

    let inside = true;

    for (let i = 0; i < polygon.length; i++) {
      const a = polygon[i];
      const b = polygon[(i + 1) % polygon.length];

      const cross =
        (b.x - a.x) * (y - a.y) -
        (b.y - a.y) * (x - a.x);

      if (cross < -0.001) {
        inside = false;
        break;
      }
    }

    if (inside) {
      return { x, y };
    }

    let nearest = { x: polygon[0].x, y: polygon[0].y };
    let nearestDistance = Infinity;

    for (let i = 0; i < polygon.length; i++) {
      const a = polygon[i];
      const b = polygon[(i + 1) % polygon.length];

      const dx = b.x - a.x;
      const dy = b.y - a.y;

      const lengthSquared = dx * dx + dy * dy;

      const t = lengthSquared === 0
        ? 0
        : Math.max(
            0,
            Math.min(
              1,
              ((x - a.x) * dx + (y - a.y) * dy) /
                lengthSquared,
            ),
          );

      const candidate = {
        x: a.x + t * dx,
        y: a.y + t * dy,
      };

      const distance = Math.hypot(
        x - candidate.x,
        y - candidate.y,
      );

      if (distance < nearestDistance) {
        nearestDistance = distance;
        nearest = candidate;
      }
    }

    return nearest;
  }

  public setMovementBounds(points: MovementPoint[]): void {
    this.movementBounds = points.map((point) => ({
      x: point.x,
      y: point.y,
    }));
  }

  public handleKeyDown(key: string): void {
    this.pressedKeys.add(key.toLowerCase());
  }

  public handleKeyUp(key: string): void {
    this.pressedKeys.delete(key.toLowerCase());
  }

  public clearKeys(): void {
    this.pressedKeys.clear();
  }

  public setMode(mode: CharacterMode): void {
    this.mode = mode;
    this.clearKeys();
    this.state = 'idle';
    this.velocityX = 0;
    this.velocityY = 0;
  }

  public getMode(): CharacterMode {
    return this.mode;
  }

  public getState(): CharacterState {
    return this.state;
  }

  public getDirection(): CharacterDirection {
    return this.direction;
  }

  public setDirection(direction: CharacterDirection): void {
    this.direction = direction;
  }

  public setPosition(position: CharacterPosition): void {
    this.position = { ...position };
  }

  public getPosition(): CharacterPosition {
    return { ...this.position };
  }

  public setScreenPosition(x: number, y: number): void {
    this.container.position.set(x, y);
    this.container.zIndex = y;
  }

  public destroy(): void {
    this.container.destroy({
      children: true,
    });
  }
}
