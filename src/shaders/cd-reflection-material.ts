import * as THREE from 'three';
import fragmentShader from './cd-reflection.frag.glsl?raw';
import vertexShader from './cd-reflection.vert.glsl?raw';

export interface CdReflectionLighting {
  diffractionDirection: THREE.Vector3;
  keyPosition: THREE.Vector3;
  keyColor: THREE.Color;
  fillPosition: THREE.Vector3;
  fillColor: THREE.Color;
  rimPosition: THREE.Vector3;
  rimColor: THREE.Color;
}

export const createCdReflectionMaterial = (lighting: CdReflectionLighting) =>
  new THREE.ShaderMaterial({
    name: 'CD diffraction reflection',
    vertexShader,
    fragmentShader,
    uniforms: {
      uDiffractionDirection: { value: lighting.diffractionDirection },
      uKeyPosition: { value: lighting.keyPosition },
      uKeyColor: { value: lighting.keyColor },
      uFillPosition: { value: lighting.fillPosition },
      uFillColor: { value: lighting.fillColor },
      uRimPosition: { value: lighting.rimPosition },
      uRimColor: { value: lighting.rimColor },
      uGratingDistance: { value: 1600 },
      uStrength: { value: 0.8 },
      uBaseReflectionStrength: { value: 0.1 },
    },
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
    side: THREE.DoubleSide,
    toneMapped: true,
    transparent: true,
  });
