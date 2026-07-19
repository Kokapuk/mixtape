import * as THREE from 'three';
import { RGBELoader } from 'three/addons/loaders/RGBELoader.js';

const ENVIRONMENT_URL = '/assets/citrus_orchard_road_puresky_4k.hdr';

export const loadEnvironment = (
  renderer: THREE.WebGLRenderer,
  onLoad: (environment: THREE.Texture) => void,
) => {
  const pmremGenerator = new THREE.PMREMGenerator(renderer);
  pmremGenerator.compileEquirectangularShader();

  new RGBELoader().load(
    ENVIRONMENT_URL,
    (hdrTexture) => {
      const environment = pmremGenerator.fromEquirectangular(hdrTexture).texture;
      hdrTexture.dispose();
      pmremGenerator.dispose();
      onLoad(environment);
    },
    undefined,
    () => pmremGenerator.dispose(),
  );
};
