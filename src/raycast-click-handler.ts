import * as THREE from 'three';
import { LifetimeEntity, type LifetimeFrame } from './lifetime-entity';
import { RenderingContext } from './rendering-context';

export interface RaycastClickEvent {
  readonly intersection: THREE.Intersection<THREE.Object3D>;
  readonly originalEvent: MouseEvent;
}

export type RaycastClickCallback = (event: RaycastClickEvent) => void;

/** Adds hit-tested click and hover behavior to an Object3D and its descendants. */
export class RaycastClickHandler extends LifetimeEntity {
  private static readonly handlersByElement = new Map<HTMLElement, Set<RaycastClickHandler>>();
  private static readonly originalCursorByElement = new Map<HTMLElement, string>();

  private readonly raycaster = new THREE.Raycaster();
  private readonly pointer = new THREE.Vector2();
  private readonly clientPointer = new THREE.Vector2();
  private readonly target: THREE.Object3D;
  private readonly callback: RaycastClickCallback;
  private camera: THREE.Camera | null = null;
  private element: HTMLElement | null = null;
  private hasPointer = false;
  private isHovered = false;

  constructor(target: THREE.Object3D, callback: RaycastClickCallback) {
    super();

    this.target = target;
    this.callback = callback;
  }

  protected onStart() {
    this.camera = RenderingContext.camera;
    this.element = RenderingContext.domElement;
    this.registerHoverHandler();
    this.element.addEventListener('click', this.handleClick);
    this.element.addEventListener('pointermove', this.handlePointerMove);
    this.element.addEventListener('pointerleave', this.handlePointerLeave);
  }

  protected onUpdate(_frame: LifetimeFrame) {
    this.updateHover();
  }

  protected onDispose() {
    if (!this.element) return;

    this.element.removeEventListener('click', this.handleClick);
    this.element.removeEventListener('pointermove', this.handlePointerMove);
    this.element.removeEventListener('pointerleave', this.handlePointerLeave);
    this.unregisterHoverHandler();
    this.camera = null;
    this.element = null;
  }

  private handleClick = (originalEvent: MouseEvent) => {
    const intersection = this.getIntersection(originalEvent.clientX, originalEvent.clientY);
    if (!intersection) return;

    this.callback({ intersection, originalEvent });
  };

  private handlePointerMove = (event: PointerEvent) => {
    this.clientPointer.set(event.clientX, event.clientY);
    this.hasPointer = true;
    this.updateHover();
  };

  private handlePointerLeave = () => {
    this.hasPointer = false;
    this.setHovered(false);
  };

  private updateHover() {
    if (!this.hasPointer) return;
    this.setHovered(this.getIntersection(this.clientPointer.x, this.clientPointer.y) !== null);
  }

  private setHovered(isHovered: boolean) {
    if (this.isHovered === isHovered) return;
    this.isHovered = isHovered;
    if (this.element) RaycastClickHandler.updateElementCursor(this.element);
  }

  private getIntersection(clientX: number, clientY: number) {
    if (!this.camera || !this.element) return null;

    const bounds = this.element.getBoundingClientRect();
    if (bounds.width === 0 || bounds.height === 0) return null;

    this.pointer.set(
      ((clientX - bounds.left) / bounds.width) * 2 - 1,
      -((clientY - bounds.top) / bounds.height) * 2 + 1,
    );
    this.camera.updateWorldMatrix(true, false);
    this.target.updateWorldMatrix(true, true);
    this.raycaster.setFromCamera(this.pointer, this.camera);

    return this.raycaster.intersectObject(this.target, true)[0] ?? null;
  }

  private registerHoverHandler() {
    if (!this.element) return;

    let handlers = RaycastClickHandler.handlersByElement.get(this.element);
    if (!handlers) {
      handlers = new Set();
      RaycastClickHandler.handlersByElement.set(this.element, handlers);
      RaycastClickHandler.originalCursorByElement.set(this.element, this.element.style.cursor);
    }
    handlers.add(this);
  }

  private unregisterHoverHandler() {
    if (!this.element) return;

    const handlers = RaycastClickHandler.handlersByElement.get(this.element);
    if (!handlers) return;

    this.isHovered = false;
    handlers.delete(this);

    if (handlers.size > 0) {
      RaycastClickHandler.updateElementCursor(this.element);
      return;
    }

    this.element.style.cursor =
      RaycastClickHandler.originalCursorByElement.get(this.element) ?? '';
    RaycastClickHandler.handlersByElement.delete(this.element);
    RaycastClickHandler.originalCursorByElement.delete(this.element);
  }

  private static updateElementCursor(element: HTMLElement) {
    const handlers = RaycastClickHandler.handlersByElement.get(element);
    const isAnyTargetHovered = [...(handlers ?? [])].some((handler) => handler.isHovered);
    element.style.cursor = isAnyTargetHovered
      ? 'pointer'
      : (RaycastClickHandler.originalCursorByElement.get(element) ?? '');
  }
}
