import * as THREE from 'three';
import { LifetimeEntity, type LifetimeFrame } from './lifetime-entity';

const ORBIT_TILT_RADIANS = THREE.MathUtils.degToRad(1.8);
const CURSOR_TILT_RADIANS = THREE.MathUtils.degToRad(5.5);
const ORBIT_PERIOD_SECONDS = 12;
const TILT_SMOOTHING = 5;

/** Composes a slow idle orbit with a stronger tilt toward the cursor. */
export class JewelCaseTilt extends LifetimeEntity {
  private readonly cursorPosition = new THREE.Vector2();
  private readonly pivot: THREE.Object3D;
  private cursorTiltEnabled = true;
  private isFlipped = false;

  constructor(pivot: THREE.Object3D) {
    super();

    this.pivot = pivot;
  }

  protected onStart() {
    window.addEventListener('pointermove', this.handlePointerMove);
  }

  protected onUpdate({ elapsedTime, deltaTime }: LifetimeFrame) {
    const orbitPhase = (elapsedTime / ORBIT_PERIOD_SECONDS) * Math.PI * 2;
    const cursorTiltX = this.cursorTiltEnabled
      ? -this.cursorPosition.y * CURSOR_TILT_RADIANS
      : 0;
    const cursorTiltY = this.cursorTiltEnabled
      ? this.cursorPosition.x * CURSOR_TILT_RADIANS
      : 0;
    const targetX =
      cursorTiltX + Math.cos(orbitPhase) * ORBIT_TILT_RADIANS;
    const targetY =
      (this.isFlipped ? Math.PI : 0) +
      cursorTiltY +
      Math.sin(orbitPhase) * ORBIT_TILT_RADIANS;

    this.pivot.rotation.x = THREE.MathUtils.damp(
      this.pivot.rotation.x,
      targetX,
      TILT_SMOOTHING,
      deltaTime,
    );
    this.pivot.rotation.y = THREE.MathUtils.damp(
      this.pivot.rotation.y,
      targetY,
      TILT_SMOOTHING,
      deltaTime,
    );
  }

  protected onDispose() {
    window.removeEventListener('pointermove', this.handlePointerMove);
  }

  setCursorTiltEnabled(enabled: boolean) {
    this.cursorTiltEnabled = enabled;
  }

  private handlePointerMove = (event: PointerEvent) => {
    this.cursorPosition.set(
      (event.clientX / window.innerWidth) * 2 - 1,
      (event.clientY / window.innerHeight) * 2 - 1,
    );
  };
}
