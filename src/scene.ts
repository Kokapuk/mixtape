import * as THREE from 'three';
import { LifetimeEntity, type LifetimeFrame } from './lifetime-entity';
import { createCdReflectionMaterial } from './shaders/cd-reflection-material';

export class MixtapeScene extends LifetimeEntity {
  readonly scene = new THREE.Scene();
  readonly lightDirection = new THREE.Vector3();
  readonly reflectionMaterial = createCdReflectionMaterial(this.lightDirection);

  private readonly sun = new THREE.DirectionalLight(0xffe5d3, 3.8);

  constructor() {
    super();

    this.scene.background = new THREE.Color(0x050303);
    this.sun.position.set(2, 2, 2);
    this.scene.add(this.sun);
    this.scene.add(new THREE.HemisphereLight(0xe8ddff, 0x160807, 0.28));
  }

  protected onStart() {}

  protected onUpdate(_frame: LifetimeFrame) {
    this.lightDirection.subVectors(this.sun.position, this.sun.target.position).normalize();
  }

  protected onDispose() {
    this.reflectionMaterial.dispose();
    this.scene.clear();
  }
}

export const createMixtapeScene = () => new MixtapeScene();
