import * as THREE from 'three';

export const createMixtapeScene = () => {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x050303);

  const sun = new THREE.DirectionalLight(0xffe5d3, 3.8);
  sun.position.set(2, 2, 2);
  scene.add(sun);

  const fill = new THREE.HemisphereLight(0xe8ddff, 0x160807, 0.28);
  scene.add(fill);

  return { scene, sun };
};
