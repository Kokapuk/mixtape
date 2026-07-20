import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { AudioManager, Sound } from './audio-manager';
import { JewelCaseOpen } from './jewel-case-open';
import { JewelCaseStickers } from './jewel-case-stickers';
import { JewelCaseTilt } from './jewel-case-tilt';
import { LifetimeEntity, type LifetimeFrame } from './lifetime-entity';

const JEWEL_CASE_URL = '/assets/jewel-case.glb';
const REFLECTION_LAYER_NAME = 'LightReflectionLayer';
const LOAD_ANIMATION_SMOOTHING = 3;
const LOAD_ANIMATION_EPSILON = 0.001;

export class JewelCase extends LifetimeEntity {
  private readonly opener: JewelCaseOpen;
  private readonly stickers: JewelCaseStickers;
  private readonly tilt: JewelCaseTilt;
  private readonly root: THREE.Object3D;
  private readonly reflectionMaterial: THREE.Material;
  private revealStarted = false;

  private constructor(
    root: THREE.Object3D,
    reflectionMaterial: THREE.Material,
    scene: THREE.Scene,
  ) {
    super();

    this.root = root;
    this.reflectionMaterial = reflectionMaterial;
    this.stickers = new JewelCaseStickers(root);
    this.opener = new JewelCaseOpen(root, this.stickers.excludedClickTargets);
    this.stickers.setFocusChangeHandler((focused) => this.opener.setClickEnabled(!focused));
    this.tilt = new JewelCaseTilt(root);
    this.root.name = 'Root';
    this.root.rotation.x = THREE.MathUtils.degToRad(90);
    AudioManager.instance.preload(Sound.jewelCaseLoad);

    const reflectionLayer = this.root.getObjectByName(REFLECTION_LAYER_NAME);
    if (reflectionLayer instanceof THREE.Mesh) {
      reflectionLayer.material = reflectionMaterial;
    }

    this.prepareStartupAnimation();
    scene.add(this.root);
  }

  static async load(scene: THREE.Scene, reflectionMaterial: THREE.Material) {
    const { scene: root } = await new GLTFLoader().loadAsync(JEWEL_CASE_URL);
    return new JewelCase(root, reflectionMaterial, scene);
  }

  begin() {
    if (!this.isStarted || this.revealStarted) return false;

    this.revealStarted = true;
    AudioManager.instance.play(Sound.jewelCaseLoad);
    return true;
  }

  protected onStart() {
    this.opener.start();
    this.tilt.start();
    this.stickers.start();
  }

  protected onUpdate(frame: LifetimeFrame) {
    if (this.revealStarted) this.updateStartupAnimation(frame.deltaTime);
    this.opener.update(frame);
    this.stickers.update(frame);
    this.tilt.setCursorTiltEnabled(!this.opener.open && !this.stickers.isFocused);
    this.tilt.update(frame);
  }

  protected onDispose() {
    this.stickers.dispose();
    this.opener.dispose();
    this.tilt.dispose();
    this.root.removeFromParent();
    this.disposeModelResources();
  }

  private prepareStartupAnimation() {
    this.root.scale.setScalar(0);
    this.root.rotation.z = -Math.PI;
  }

  private updateStartupAnimation(deltaTime: number) {
    const scale = THREE.MathUtils.damp(this.root.scale.x, 1, LOAD_ANIMATION_SMOOTHING, deltaTime);
    this.root.scale.setScalar(scale);
    this.root.rotation.z = THREE.MathUtils.damp(
      this.root.rotation.z,
      0,
      LOAD_ANIMATION_SMOOTHING,
      deltaTime,
    );

    if (1 - scale > LOAD_ANIMATION_EPSILON) return;
    if (Math.abs(this.root.rotation.z) > LOAD_ANIMATION_EPSILON) return;

    this.root.scale.setScalar(1);
    this.root.rotation.z = 0;
  }

  private disposeModelResources() {
    const materials = new Set<THREE.Material>();
    const textures = new Set<THREE.Texture>();

    this.root.traverse((object) => {
      if (!(object instanceof THREE.Mesh)) return;

      object.geometry.dispose();
      const meshMaterials = Array.isArray(object.material) ? object.material : [object.material];
      meshMaterials.forEach((material) => {
        if (material !== this.reflectionMaterial) materials.add(material);
      });
    });

    materials.forEach((material) => {
      Object.values(material).forEach((value) => {
        if (value instanceof THREE.Texture) textures.add(value);
      });
      material.dispose();
    });
    textures.forEach((texture) => texture.dispose());
  }
}
