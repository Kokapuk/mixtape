import type * as THREE from 'three';

/** Globally exposes the active camera and renderer element to rendering-aware components. */
export class RenderingContext {
  private static activeCamera: THREE.PerspectiveCamera | null = null;
  private static activeDomElement: HTMLElement | null = null;

  static get camera() {
    if (!this.activeCamera) throw new Error('RenderingContext is not active');
    return this.activeCamera;
  }

  static get domElement() {
    if (!this.activeDomElement) throw new Error('RenderingContext is not active');
    return this.activeDomElement;
  }

  static activate(camera: THREE.PerspectiveCamera, domElement: HTMLElement) {
    this.activeCamera = camera;
    this.activeDomElement = domElement;
  }

  static deactivate(camera: THREE.PerspectiveCamera) {
    if (this.activeCamera !== camera) return;
    this.activeCamera = null;
    this.activeDomElement = null;
  }
}
