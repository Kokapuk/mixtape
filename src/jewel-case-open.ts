import * as THREE from 'three';
import { AudioManager, Sound } from './audio-manager';
import { LifetimeEntity, type LifetimeFrame } from './lifetime-entity';
import { MixtapePlayerElement } from './mixtape-player';
import { RaycastClickHandler } from './raycast-click-handler';
import { RenderingContext } from './rendering-context';

const LID_NAME = 'Lid';
const CASE_ROOT_NAME = 'CaseRoot';
const DISC_ROOT_NAME = 'DiscRoot';
const OPEN_ANGLE_RADIANS = THREE.MathUtils.degToRad(110);
const OPEN_SMOOTHING = 4;
const DISC_ASCENT = 1;
const DISC_ROTATION_SPEED = 0.35;
const OPACITY_EPSILON = 0.001;

interface MaterialState {
  readonly material: THREE.Material;
  readonly opacity: number;
  readonly transparent: boolean;
}

/** Opens and closes the jewel-case lid when the case is clicked. */
export class JewelCaseOpen extends LifetimeEntity {
  private readonly caseMaterials: MaterialState[];
  private readonly clickHandler: RaycastClickHandler;
  private readonly closedDiscPosition: THREE.Vector3;
  private readonly closedDiscRotationZ: number;
  private readonly closedLidRotationZ: number;
  private readonly disc: THREE.Object3D;
  private readonly discParent: THREE.Object3D;
  private readonly discExitPlane = new THREE.Plane();
  private readonly discExitRay = new THREE.Raycaster();
  private readonly discExitNormal = new THREE.Vector3();
  private readonly discViewportPosition = new THREE.Vector2();
  private readonly lid: THREE.Object3D;
  private readonly player = new MixtapePlayerElement();
  private readonly targetDiscPosition = new THREE.Vector3();
  private readonly shouldHandleClick: (object: THREE.Object3D) => boolean;
  private clickEnabled = true;
  private isOpen = false;

  get open() {
    return this.isOpen;
  }

  setClickEnabled(enabled: boolean) {
    this.clickEnabled = enabled;
  }

  constructor(
    root: THREE.Object3D,
    excludedClickTargets: readonly THREE.Object3D[] = [],
  ) {
    super();

    const lid = root.getObjectByName(LID_NAME);
    if (!lid) throw new Error(`Jewel case model is missing an object named "${LID_NAME}"`);

    const disc = root.getObjectByName(DISC_ROOT_NAME);
    if (!disc) throw new Error(`Jewel case model is missing an object named "${DISC_ROOT_NAME}"`);
    if (!disc.parent) throw new Error(`Jewel case model has no parent for "${DISC_ROOT_NAME}"`);

    const caseRoot = root.getObjectByName(CASE_ROOT_NAME);
    if (!caseRoot) throw new Error(`Jewel case model is missing an object named "${CASE_ROOT_NAME}"`);

    this.lid = lid;
    this.closedLidRotationZ = lid.rotation.z;
    this.disc = disc;
    this.discParent = disc.parent;
    this.closedDiscPosition = disc.position.clone();
    this.closedDiscRotationZ = disc.rotation.z;
    this.caseMaterials = this.getMaterialStates(caseRoot);
    this.shouldHandleClick = (object) => !excludedClickTargets.some((target) => {
      let current: THREE.Object3D | null = object;
      while (current) {
        if (current === target) return true;
        current = current.parent;
      }
      return false;
    });
    this.clickHandler = new RaycastClickHandler(root, this.handleClick);
    AudioManager.instance.preload(Sound.jewelCaseOpen, Sound.jewelCaseClose);
  }

  protected onStart() {
    this.clickHandler.start();
    document.querySelector('#app')?.append(this.player);
  }

  protected onUpdate(frame: LifetimeFrame) {
    if (this.player.playing) {
      this.disc.rotation.y -= DISC_ROTATION_SPEED * frame.deltaTime;
    }

    const targetRotationZ = this.closedLidRotationZ + (this.isOpen ? OPEN_ANGLE_RADIANS : 0);
    this.lid.rotation.z = THREE.MathUtils.damp(
      this.lid.rotation.z,
      targetRotationZ,
      OPEN_SMOOTHING,
      frame.deltaTime,
    );
    const targetDiscPosition = this.isOpen ? this.getOpenDiscPosition() : this.closedDiscPosition;
    this.disc.position.x = THREE.MathUtils.damp(
      this.disc.position.x,
      targetDiscPosition.x,
      OPEN_SMOOTHING,
      frame.deltaTime,
    );
    this.disc.position.y = THREE.MathUtils.damp(
      this.disc.position.y,
      targetDiscPosition.y,
      OPEN_SMOOTHING,
      frame.deltaTime,
    );
    this.disc.position.z = THREE.MathUtils.damp(
      this.disc.position.z,
      targetDiscPosition.z,
      OPEN_SMOOTHING,
      frame.deltaTime,
    );
    this.disc.rotation.z = THREE.MathUtils.damp(
      this.disc.rotation.z,
      this.closedDiscRotationZ + (this.isOpen ? Math.PI : 0),
      OPEN_SMOOTHING,
      frame.deltaTime,
    );
    this.caseMaterials.forEach(({ material, opacity, transparent }) => {
      material.opacity = THREE.MathUtils.damp(
        material.opacity,
        this.isOpen ? 0 : opacity,
        OPEN_SMOOTHING,
        frame.deltaTime,
      );
      if (!this.isOpen && Math.abs(material.opacity - opacity) < OPACITY_EPSILON) {
        material.opacity = opacity;
        if (material.transparent !== transparent) {
          material.transparent = transparent;
          material.needsUpdate = true;
        }
      }
    });
    this.clickHandler.update(frame);
  }

  protected onDispose() {
    this.clickHandler.dispose();
    this.player.remove();
    this.caseMaterials.forEach(({ material, opacity, transparent }) => {
      material.opacity = opacity;
      material.transparent = transparent;
      material.needsUpdate = true;
    });
  }

  private toggle = () => {
    this.isOpen = !this.isOpen;
    this.player.visible = this.isOpen;
    if (this.isOpen) {
      this.caseMaterials.forEach(({ material }) => {
        material.transparent = true;
        material.needsUpdate = true;
      });
    }
    AudioManager.instance.play(this.isOpen ? Sound.jewelCaseOpen : Sound.jewelCaseClose);
  };

  private handleClick = ({ intersection }: { intersection: THREE.Intersection<THREE.Object3D> }) => {
    if (this.clickEnabled && this.shouldHandleClick(intersection.object)) this.toggle();
  };

  private getMaterialStates(root: THREE.Object3D) {
    const materials = new Set<THREE.Material>();
    root.traverse((object) => {
      if (!(object instanceof THREE.Mesh)) return;
      const meshMaterials = Array.isArray(object.material) ? object.material : [object.material];
      meshMaterials.forEach((material) => materials.add(material));
    });

    return [...materials].map((material) => {
      const state = { material, opacity: material.opacity, transparent: material.transparent };
      material.transparent = true;
      material.needsUpdate = true;
      return state;
    });
  }

  private getOpenDiscPosition() {
    const camera = RenderingContext.camera;
    this.discParent.updateWorldMatrix(true, false);
    camera.updateWorldMatrix(true, false);

    const isPortrait = camera.aspect < 1;
    this.targetDiscPosition.copy(this.closedDiscPosition);
    this.targetDiscPosition.z += DISC_ASCENT;
    this.discParent.localToWorld(this.targetDiscPosition);
    this.discExitNormal.set(0, 0, 1).transformDirection(this.discParent.matrixWorld);
    this.discExitPlane.setFromNormalAndCoplanarPoint(
      this.discExitNormal,
      this.targetDiscPosition,
    );
    this.discViewportPosition.set(isPortrait ? 0 : 1, isPortrait ? 1 : 0);
    this.discExitRay.setFromCamera(this.discViewportPosition, camera);

    if (!this.discExitRay.ray.intersectPlane(this.discExitPlane, this.targetDiscPosition)) {
      return this.closedDiscPosition;
    }

    return this.discParent.worldToLocal(this.targetDiscPosition);
  }
}
