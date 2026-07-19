import { Vector2 } from 'three';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import fragmentShader from './film-look.frag.glsl?raw';
import vertexShader from './film-look.vert.glsl?raw';

export const createFilmLookPass = (width: number, height: number, pixelRatio: number) =>
  new ShaderPass({
    name: 'Dreamy retro photographic finish',
    uniforms: {
      tDiffuse: { value: null },
      uTime: { value: 0 },
      uTexelSize: {
        value: new Vector2(1 / (width * pixelRatio), 1 / (height * pixelRatio)),
      },
      uSoftness: { value: 1.2 },
      uSoftMix: { value: 0.68 },
    },
    vertexShader,
    fragmentShader,
  });
