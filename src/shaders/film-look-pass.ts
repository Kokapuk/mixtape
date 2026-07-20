import { Vector2 } from 'three';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import fragmentShader from './film-look.frag.glsl?raw';
import vertexShader from './film-look.vert.glsl?raw';

export const createFilmLookPass = (width: number, height: number, pixelRatio: number) =>
  new ShaderPass({
    name: 'Retro dreamy photographic finish',
    uniforms: {
      tDiffuse: { value: null },
      uTime: { value: 0 },
      uResolution: { value: new Vector2(width * pixelRatio, height * pixelRatio) },
    },
    vertexShader,
    fragmentShader,
  });
