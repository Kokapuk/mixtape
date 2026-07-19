import * as THREE from 'three';
import { LifetimeEntity, type LifetimeFrame } from './lifetime-entity';
import { RenderingContext } from './rendering-context';

const movementKeys = new Set(['KeyW', 'KeyA', 'KeyS', 'KeyD', 'Space', 'ShiftLeft', 'ShiftRight']);

/** Temporary first-person camera controls for inspecting the scene. */
export class DebugCameraFlight extends LifetimeEntity {
  private readonly keys = new Set<string>();
  private readonly move = new THREE.Vector3();
  private readonly forward = new THREE.Vector3();
  private readonly right = new THREE.Vector3();
  private readonly camera: THREE.PerspectiveCamera;
  private readonly element: HTMLElement;
  private readonly speed: number;

  constructor(speed = 5) {
    super();
    this.camera = RenderingContext.camera;
    this.element = RenderingContext.domElement;
    this.speed = speed;
    this.camera.rotation.order = 'YXZ';
  }

  protected onStart() {
    this.element.addEventListener('click', this.lockPointer);
    document.addEventListener('mousemove', this.look);
    document.addEventListener('keydown', this.keyDown);
    document.addEventListener('keyup', this.keyUp);
  }

  protected onUpdate({ deltaTime }: LifetimeFrame) {
    this.move.set(
      Number(this.keys.has('KeyD')) - Number(this.keys.has('KeyA')),
      Number(this.keys.has('Space')) - Number(this.keys.has('ShiftLeft') || this.keys.has('ShiftRight')),
      Number(this.keys.has('KeyW')) - Number(this.keys.has('KeyS')),
    );

    if (this.move.lengthSq() === 0) return;

    this.forward.set(0, 0, -1).applyQuaternion(this.camera.quaternion);
    this.right.set(1, 0, 0).applyQuaternion(this.camera.quaternion);
    this.camera.position
      .addScaledVector(this.right, this.move.x * this.speed * deltaTime)
      .addScaledVector(this.forward, this.move.z * this.speed * deltaTime)
      .addScaledVector(THREE.Object3D.DEFAULT_UP, this.move.y * this.speed * deltaTime);
  }

  protected onDispose() {
    this.element.removeEventListener('click', this.lockPointer);
    document.removeEventListener('mousemove', this.look);
    document.removeEventListener('keydown', this.keyDown);
    document.removeEventListener('keyup', this.keyUp);
    this.keys.clear();
  }

  private lockPointer = () => this.element.requestPointerLock();

  private look = (event: MouseEvent) => {
    if (document.pointerLockElement !== this.element) return;
    this.camera.rotation.y -= event.movementX * 0.002;
    this.camera.rotation.x = THREE.MathUtils.clamp(
      this.camera.rotation.x - event.movementY * 0.002,
      -Math.PI / 2,
      Math.PI / 2,
    );
  };

  private keyDown = (event: KeyboardEvent) => {
    if (!movementKeys.has(event.code)) return;
    this.keys.add(event.code);
    event.preventDefault();
  };

  private keyUp = (event: KeyboardEvent) => {
    this.keys.delete(event.code);
  };
}
