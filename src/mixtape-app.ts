import * as THREE from 'three';
import { loadEnvironment } from './environment';
import { animateJewelCaseLoad, loadJewelCase } from './jewel-case-model';
import { JewelCaseTilt } from './jewel-case-tilt';
import { createRenderingPipeline } from './rendering';
import { createMixtapeScene } from './scene';
import { createCdReflectionMaterial } from './shaders/cd-reflection-material';

export class MixtapeApp {
  private readonly stage = createMixtapeScene();
  private readonly rendering = createRenderingPipeline(this.stage.scene);
  private readonly tilt = new JewelCaseTilt();
  private readonly clock = new THREE.Clock();
  private readonly lightDirection = new THREE.Vector3();
  private readonly reflectionMaterial = createCdReflectionMaterial(this.lightDirection);
  private resolveJewelCaseReady: (() => void) | null = null;
  private resolveEnvironmentReady: (() => void) | null = null;
  private readonly jewelCaseReady = new Promise<void>((resolve) => {
    this.resolveJewelCaseReady = resolve;
  });
  private readonly environmentReady = new Promise<void>((resolve) => {
    this.resolveEnvironmentReady = resolve;
  });
  private readonly sceneReady = Promise.all([this.jewelCaseReady, this.environmentReady]).then(
    () => undefined,
  );
  private readonly container: HTMLElement;
  private jewelCasePivot: THREE.Group | null = null;
  private revealStarted = false;
  private started = false;

  constructor(container: HTMLElement) {
    this.container = container;
    this.rendering.camera.position.z = 1.5;
  }

  start() {
    if (this.started) return this.sceneReady;
    this.started = true;

    this.container.appendChild(this.rendering.renderer.domElement);
    this.rendering.renderer.domElement.addEventListener('click', this.handleCaseClick);
    window.addEventListener('resize', this.rendering.resize);

    loadEnvironment(this.rendering.renderer, this.setEnvironment);
    loadJewelCase(this.reflectionMaterial, this.addJewelCase);
    this.rendering.renderer.setAnimationLoop(this.animate);

    return this.sceneReady;
  }

  begin() {
    if (!this.jewelCasePivot || this.revealStarted) return false;

    this.revealStarted = true;
    animateJewelCaseLoad(this.jewelCasePivot);
    return true;
  }

  dispose() {
    if (!this.started) return;
    this.started = false;

    this.rendering.renderer.setAnimationLoop(null);
    this.rendering.renderer.domElement.removeEventListener('click', this.handleCaseClick);
    window.removeEventListener('resize', this.rendering.resize);
    this.tilt.dispose();
    this.stage.scene.environment?.dispose();
    this.reflectionMaterial.dispose();
    this.rendering.composer.dispose();
    this.rendering.renderer.dispose();
    this.rendering.renderer.domElement.remove();
  }

  private setEnvironment = (environment: THREE.Texture) => {
    if (!this.started) {
      environment.dispose();
      return;
    }

    this.stage.scene.environment = environment;
    this.stage.scene.environmentIntensity = 0.58;
    this.resolveEnvironmentReady?.();
    this.resolveEnvironmentReady = null;
  };

  private addJewelCase = (pivot: THREE.Group) => {
    if (!this.started) return;
    this.jewelCasePivot = pivot;
    this.stage.scene.add(pivot);
    this.resolveJewelCaseReady?.();
    this.resolveJewelCaseReady = null;
  };

  private handleCaseClick = () => this.tilt.toggleFlip();

  private animate: XRFrameRequestCallback = () => {
    const delta = this.clock.getDelta();
    const elapsedTime = this.clock.elapsedTime;

    this.rendering.filmLookPass.uniforms.uTime!.value = elapsedTime;
    this.lightDirection
      .subVectors(this.stage.sun.position, this.stage.sun.target.position)
      .normalize();

    if (this.jewelCasePivot) {
      this.tilt.update(this.jewelCasePivot, elapsedTime, delta);
    }

    this.rendering.composer.render();
  };
}
