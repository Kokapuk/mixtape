import * as THREE from 'three';
import { RGBELoader } from 'three/addons/loaders/RGBELoader.js';
import { LifetimeEntity, type LifetimeFrame } from './lifetime-entity';

const ENVIRONMENT_URL = '/assets/citrus_orchard_road_puresky_4k.hdr';

export class SceneEnvironment extends LifetimeEntity<Promise<void>> {
  private environment: THREE.Texture | null = null;
  private pmremGenerator: THREE.PMREMGenerator | null = null;
  private readonly scene: THREE.Scene;
  private readonly renderer: THREE.WebGLRenderer;

  constructor(
    scene: THREE.Scene,
    renderer: THREE.WebGLRenderer,
  ) {
    super();
    this.scene = scene;
    this.renderer = renderer;
  }

  protected async onStart() {
    const pmremGenerator = new THREE.PMREMGenerator(this.renderer);
    this.pmremGenerator = pmremGenerator;
    pmremGenerator.compileEquirectangularShader();

    try {
      const hdrTexture = await new RGBELoader().loadAsync(ENVIRONMENT_URL);

      try {
        if (this.isDisposed) return;

        this.environment = pmremGenerator.fromEquirectangular(hdrTexture).texture;
        this.scene.environment = this.environment;
        this.scene.environmentIntensity = 0.58;
      } finally {
        hdrTexture.dispose();
      }
    } finally {
      pmremGenerator.dispose();
      if (this.pmremGenerator === pmremGenerator) this.pmremGenerator = null;
    }
  }

  protected onUpdate(_frame: LifetimeFrame) {}

  protected onDispose() {
    if (this.scene.environment === this.environment) {
      this.scene.environment = null;
    }

    this.environment?.dispose();
    this.environment = null;
    this.disposeGenerator();
  }

  private disposeGenerator() {
    this.pmremGenerator?.dispose();
    this.pmremGenerator = null;
  }
}
