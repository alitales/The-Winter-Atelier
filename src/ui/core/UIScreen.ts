
export interface UIScreen {
  readonly id: string;
  readonly element: HTMLElement;

  onEnter?(): void;
  onLeave?(): void;
  destroy?(): void;
}
