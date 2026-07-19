import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const JEWEL_CASE_URL = '/assets/jewel-case.glb';
const REFLECTION_LAYER_NAME = 'LightReflectionLayer';
const LOAD_SOUND_URL = '/assets/sfx/sfx_ui_PauseClose.wav';
const LOAD_ANIMATION_SMOOTHING = 3;
const LOAD_ANIMATION_EPSILON = 0.001;

const loadSound = new Audio(LOAD_SOUND_URL);
loadSound.preload = 'auto';

const centerOnPivot = (model: THREE.Object3D) => {
  const center = new THREE.Box3().setFromObject(model).getCenter(new THREE.Vector3());
  const pivot = new THREE.Group();

  model.position.sub(center);
  pivot.position.copy(center);
  pivot.add(model);

  return pivot;
};

const prepareLoadAnimation = (pivot: THREE.Group) => {
  pivot.scale.setScalar(0);
  pivot.rotation.z = -Math.PI;
};

const playLoadSound = () => {
  loadSound.currentTime = 0;
  void loadSound.play().catch(() => undefined);
};

export const animateJewelCaseLoad = (pivot: THREE.Group) => {
  let previousTime = 0;
  playLoadSound();

  const update = (now: number) => {
    const delta = (now - previousTime) / 1000;
    previousTime = now;

    const scale = THREE.MathUtils.damp(pivot.scale.x, 1, LOAD_ANIMATION_SMOOTHING, delta);
    pivot.scale.setScalar(scale);
    pivot.rotation.z = THREE.MathUtils.damp(pivot.rotation.z, 0, LOAD_ANIMATION_SMOOTHING, delta);

    if (1 - scale > LOAD_ANIMATION_EPSILON || Math.abs(pivot.rotation.z) > LOAD_ANIMATION_EPSILON) {
      requestAnimationFrame(update);
      return;
    }

    pivot.scale.setScalar(1);
    pivot.rotation.z = 0;
  };

  // Let the starting pose render once before applying the first damped step.
  requestAnimationFrame(() => {
    previousTime = performance.now();
    requestAnimationFrame(update);
  });
};

export const loadJewelCase = (
  reflectionMaterial: THREE.Material,
  onLoad: (pivot: THREE.Group) => void,
) => {
  new GLTFLoader().load(JEWEL_CASE_URL, ({ scene }) => {
    scene.rotation.x = THREE.MathUtils.degToRad(90);

    const reflectionLayer = scene.getObjectByName(REFLECTION_LAYER_NAME);
    if (reflectionLayer instanceof THREE.Mesh) {
      reflectionLayer.material = reflectionMaterial;
    }

    const pivot = centerOnPivot(scene);
    prepareLoadAnimation(pivot);
    onLoad(pivot);
  });
};
