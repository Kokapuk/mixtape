import * as THREE from 'three';
import fragmentShader from './cd-reflection.frag.glsl?raw';
import vertexShader from './cd-reflection.vert.glsl?raw';

export const createCdReflectionMaterial = (lightDirection: THREE.Vector3) =>
  new THREE.ShaderMaterial({
    name: 'CD diffraction reflection',
    vertexShader,
    fragmentShader,
    uniforms: {
      uLightDirection: { value: lightDirection },
      uGratingDistance: { value: 1600 },
      uStrength: { value: 0.5 },
      uBaseReflectionStrength: { value: 0.2 },
      uBaseOpacity: { value: 1 },
    },
    blending: THREE.CustomBlending,
    blendEquation: THREE.AddEquation,
    blendSrc: THREE.OneFactor,
    blendDst: THREE.SrcAlphaFactor,
    blendEquationAlpha: THREE.AddEquation,
    blendSrcAlpha: THREE.OneFactor,
    blendDstAlpha: THREE.OneMinusSrcAlphaFactor,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
    side: THREE.DoubleSide,
    toneMapped: true,
    transparent: true,
  });
