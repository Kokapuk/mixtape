import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { createFilmLookPass } from './shaders/film-look-pass';

const MAX_PIXEL_RATIO = 2;

const getViewport = () => ({
  width: window.innerWidth,
  height: window.innerHeight,
  pixelRatio: Math.min(window.devicePixelRatio, MAX_PIXEL_RATIO),
});

export const createRenderingPipeline = (scene: THREE.Scene) => {
  const viewport = getViewport();
  const camera = new THREE.PerspectiveCamera(40, viewport.width / viewport.height, 0.1, 1000);
  const renderer = new THREE.WebGLRenderer({
    antialias: true,
    powerPreference: 'high-performance',
  });

  renderer.setSize(viewport.width, viewport.height);
  renderer.setPixelRatio(viewport.pixelRatio);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.22;

  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  composer.addPass(
    new UnrealBloomPass(
      new THREE.Vector2(viewport.width, viewport.height),
      0.18,
      0.45,
      0.68,
    ),
  );
  composer.addPass(new OutputPass());

  const filmLookPass = createFilmLookPass(
    viewport.width,
    viewport.height,
    viewport.pixelRatio,
  );
  composer.addPass(filmLookPass);

  const resize = () => {
    const nextViewport = getViewport();

    camera.aspect = nextViewport.width / nextViewport.height;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(nextViewport.pixelRatio);
    renderer.setSize(nextViewport.width, nextViewport.height);
    composer.setPixelRatio(nextViewport.pixelRatio);
    composer.setSize(nextViewport.width, nextViewport.height);
    filmLookPass.uniforms.uTexelSize!.value.set(
      1 / (nextViewport.width * nextViewport.pixelRatio),
      1 / (nextViewport.height * nextViewport.pixelRatio),
    );
  };

  return { camera, renderer, composer, filmLookPass, resize };
};
