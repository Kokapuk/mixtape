import * as THREE from 'three';

const ORBIT_TILT_RADIANS = THREE.MathUtils.degToRad(1.8);
const CURSOR_TILT_RADIANS = THREE.MathUtils.degToRad(5.5);
const ORBIT_PERIOD_SECONDS = 12;
const TILT_SMOOTHING = 5;

/** Composes a slow idle orbit with a stronger tilt toward the cursor. */
export class JewelCaseTilt {
  private readonly cursorPosition = new THREE.Vector2();
  private readonly openSound = new Audio('/assets/sfx/sfx_ui_Chapters_Open.wav');
  private readonly closeSound = new Audio('/assets/sfx/sfx_ui_Chapters_Close.wav');
  private isFlipped = false;

  constructor() {
    this.openSound.preload = 'auto';
    this.closeSound.preload = 'auto';
    window.addEventListener('pointermove', this.handlePointerMove);
  }

  update(pivot: THREE.Object3D, elapsedTime: number, delta: number) {
    const orbitPhase = (elapsedTime / ORBIT_PERIOD_SECONDS) * Math.PI * 2;
    const targetX =
      -this.cursorPosition.y * CURSOR_TILT_RADIANS + Math.cos(orbitPhase) * ORBIT_TILT_RADIANS;
    const targetY =
      (this.isFlipped ? Math.PI : 0) +
      this.cursorPosition.x * CURSOR_TILT_RADIANS +
      Math.sin(orbitPhase) * ORBIT_TILT_RADIANS;

    pivot.rotation.x = THREE.MathUtils.damp(pivot.rotation.x, targetX, TILT_SMOOTHING, delta);
    pivot.rotation.y = THREE.MathUtils.damp(pivot.rotation.y, targetY, TILT_SMOOTHING, delta);
  }

  dispose() {
    window.removeEventListener('pointermove', this.handlePointerMove);
    this.openSound.pause();
    this.closeSound.pause();
  }

  toggleFlip() {
    this.isFlipped = !this.isFlipped;
    const sound = this.isFlipped ? this.openSound : this.closeSound;
    sound.currentTime = 0;
    sound.volume = 0.5;
    void sound.play();
  }

  private handlePointerMove = (event: PointerEvent) => {
    this.cursorPosition.set(
      (event.clientX / window.innerWidth) * 2 - 1,
      (event.clientY / window.innerHeight) * 2 - 1,
    );
  };
}
