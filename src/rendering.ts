import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { LifetimeEntity, type LifetimeFrame } from './lifetime-entity';
import { RenderingContext } from './rendering-context';
import { createFilmLookPass } from './shaders/film-look-pass';

const MAX_PIXEL_RATIO = 2;
const LANDSCAPE_VERTICAL_FOV = 40;
const MSAA_SAMPLES = 4;

const getCameraFov = (aspect: number) => {
  if (aspect >= 1) return LANDSCAPE_VERTICAL_FOV;

  const landscapeFovRadians = THREE.MathUtils.degToRad(LANDSCAPE_VERTICAL_FOV);
  return THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(landscapeFovRadians / 2) / aspect));
};

const getViewport = () => ({
  width: window.innerWidth,
  height: window.innerHeight,
  pixelRatio: Math.min(window.devicePixelRatio, MAX_PIXEL_RATIO),
});

export class RenderingPipeline extends LifetimeEntity {
  readonly camera: THREE.PerspectiveCamera;
  readonly renderer: THREE.WebGLRenderer;

  private readonly clock = new THREE.Clock(false);
  private readonly composer: EffectComposer;
  private readonly filmLookPass: ReturnType<typeof createFilmLookPass>;
  private readonly container: HTMLElement;
  private readonly updateScene: (frame: LifetimeFrame) => void;

  constructor(
    scene: THREE.Scene,
    container: HTMLElement,
    updateScene: (frame: LifetimeFrame) => void,
  ) {
    super();

    this.container = container;
    this.updateScene = updateScene;

    const viewport = getViewport();
    this.camera = new THREE.PerspectiveCamera(
      getCameraFov(viewport.width / viewport.height),
      viewport.width / viewport.height,
      0.001,
      1000,
    );
    this.camera.position.z = 1.75;

    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance',
    });
    this.renderer.setSize(viewport.width, viewport.height);
    this.renderer.setPixelRatio(viewport.pixelRatio);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.22;

    this.composer = new EffectComposer(this.renderer);
    this.composer.renderTarget1.samples = MSAA_SAMPLES;
    this.composer.renderTarget2.samples = MSAA_SAMPLES;
    this.composer.addPass(new RenderPass(scene, this.camera));
    this.composer.addPass(
      new UnrealBloomPass(new THREE.Vector2(viewport.width, viewport.height), 0.18, 0.45, 0.68),
    );
    this.composer.addPass(new OutputPass());

    this.filmLookPass = createFilmLookPass(viewport.width, viewport.height, viewport.pixelRatio);
    this.composer.addPass(this.filmLookPass);
    RenderingContext.activate(this.camera, this.renderer.domElement);
  }

  protected onStart() {
    this.container.appendChild(this.renderer.domElement);
    window.addEventListener('resize', this.resize);
    this.clock.start();
    this.renderer.setAnimationLoop(this.animate);
  }

  protected onUpdate({ elapsedTime }: LifetimeFrame) {
    this.filmLookPass.uniforms.uTime!.value = elapsedTime;
    this.composer.render();
  }

  protected onDispose() {
    this.renderer.setAnimationLoop(null);
    RenderingContext.deactivate(this.camera);
    window.removeEventListener('resize', this.resize);
    this.clock.stop();
    this.composer.dispose();
    this.renderer.dispose();
    this.renderer.domElement.remove();
  }

  private animate: XRFrameRequestCallback = () => {
    const frame = {
      deltaTime: this.clock.getDelta(),
      elapsedTime: this.clock.elapsedTime,
    };

    this.updateScene(frame);
    this.update(frame);
  };

  private resize = () => {
    const nextViewport = getViewport();

    this.camera.aspect = nextViewport.width / nextViewport.height;
    this.camera.fov = getCameraFov(this.camera.aspect);
    this.camera.updateProjectionMatrix();
    this.renderer.setPixelRatio(nextViewport.pixelRatio);
    this.renderer.setSize(nextViewport.width, nextViewport.height);
    this.composer.setPixelRatio(nextViewport.pixelRatio);
    this.composer.setSize(nextViewport.width, nextViewport.height);
    this.filmLookPass.uniforms.uTexelSize!.value.set(
      1 / (nextViewport.width * nextViewport.pixelRatio),
      1 / (nextViewport.height * nextViewport.pixelRatio),
    );
  };
}
