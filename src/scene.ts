import * as THREE from 'three';
import { LifetimeEntity, type LifetimeFrame } from './lifetime-entity';
import { createCdReflectionMaterial } from './shaders/cd-reflection-material';

export class MixtapeScene extends LifetimeEntity {
  readonly scene = new THREE.Scene();
  readonly diffractionDirection = new THREE.Vector3(0.5, 0.8, 2).normalize();

  private readonly keyLight = new THREE.DirectionalLight(0xfffaf4, 3.2);
  private readonly fillLight = new THREE.DirectionalLight(0xffa166, 0.58);
  private readonly rimLight = new THREE.DirectionalLight(0x9bc4ff, 0.46);
  readonly reflectionMaterial = createCdReflectionMaterial({
    diffractionDirection: this.diffractionDirection,
    keyPosition: this.keyLight.position,
    keyColor: this.keyLight.color,
    fillPosition: this.fillLight.position,
    fillColor: this.fillLight.color,
    rimPosition: this.rimLight.position,
    rimColor: this.rimLight.color,
  });

  constructor() {
    super();

    this.scene.background = new THREE.Color(0x030203);
    this.keyLight.position.set(0.5, 0.8, 2);
    this.fillLight.position.set(-1.35, -0.45, 1.15);
    this.rimLight.position.set(-1.1, 1.0, 0.45);
    this.scene.add(this.keyLight, this.fillLight, this.rimLight);
    this.scene.add(new THREE.HemisphereLight(0xdde8ff, 0x100708, 0.1));
  }

  protected onStart() {}

  protected onUpdate(_frame: LifetimeFrame) {}

  protected onDispose() {
    this.reflectionMaterial.dispose();
    this.scene.clear();
  }
}

export const createMixtapeScene = () => new MixtapeScene();
