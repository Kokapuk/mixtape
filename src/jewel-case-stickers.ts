import * as THREE from 'three';
import { AudioManager, Sound } from './audio-manager';
import { LifetimeEntity, type LifetimeFrame } from './lifetime-entity';
import { RaycastClickHandler } from './raycast-click-handler';
import { RenderingContext } from './rendering-context';

const SOCIAL_LINKS = {
  Telegram: 'https://t.me/kokapuk',
  LinkedIn: 'https://www.linkedin.com/in/kokapuk',
  Github: 'https://github.com/Kokapuk',
  Email: 'mailto:yarik.pavlov.971@gmail.com',
} as const;
const SOCIAL_LINK_SOUNDS = [
  Sound.settingsCategory1,
  Sound.settingsCategory2,
  Sound.settingsCategory3,
] as const;
const RESUME_NAME = 'Resume';
const FOCUS_CAMERA_DISTANCE = 0.85;
const FOCUS_SMOOTHING = 5;

/** Handles the jewel case's social-link and resume sticker interactions. */
export class JewelCaseStickers extends LifetimeEntity {
  readonly excludedClickTargets: readonly THREE.Object3D[];

  private readonly cameraForward = new THREE.Vector3();
  private readonly resume: THREE.Object3D | null;
  private readonly resumeHandler: RaycastClickHandler | null;
  private readonly resumeParent: THREE.Object3D | null;
  private readonly resumeRestPosition: THREE.Vector3 | null;
  private readonly focusedPosition = new THREE.Vector3();
  private readonly socialLinkHandlers: RaycastClickHandler[];
  private readonly targetPosition = new THREE.Vector3();
  private element: HTMLElement | null = null;
  private focused = false;
  private onFocusChange: ((focused: boolean) => void) | null = null;

  get isFocused() {
    return this.focused;
  }

  constructor(root: THREE.Object3D) {
    super();

    const socialLinks = Object.entries(SOCIAL_LINKS).flatMap(([name, url]) => {
      const target = root.getObjectByName(name);
      return target ? [{ target, url }] : [];
    });
    const resume = root.getObjectByName(RESUME_NAME);
    this.resume = resume?.parent ? resume : null;
    this.resumeParent = this.resume?.parent ?? null;
    this.resumeRestPosition = this.resume?.position.clone() ?? null;
    if (this.resume) this.resume.renderOrder = 1;
    if (this.resumeRestPosition) this.targetPosition.copy(this.resumeRestPosition);

    this.excludedClickTargets = [
      ...socialLinks.map(({ target }) => target),
      ...(resume ? [resume] : []),
    ];
    this.socialLinkHandlers = socialLinks.map(
      ({ target, url }) =>
        new RaycastClickHandler(target, () => {
          AudioManager.instance.playRandom(SOCIAL_LINK_SOUNDS);
          window.open(url, '_blank', 'noopener,noreferrer');
        }),
    );
    this.resumeHandler = this.resume
      ? new RaycastClickHandler(this.resume, this.focusResume)
      : null;

    AudioManager.instance.preload(
      ...SOCIAL_LINK_SOUNDS,
      Sound.orientationOpen,
      Sound.orientationClose,
    );
  }

  setFocusChangeHandler(handler: (focused: boolean) => void) {
    this.onFocusChange = handler;
  }

  protected onStart() {
    this.element = RenderingContext.domElement;
    this.element.addEventListener('click', this.handleScreenClick, true);
    this.socialLinkHandlers.forEach((handler) => handler.start());
    this.resumeHandler?.start();
  }

  protected onUpdate(frame: LifetimeFrame) {
    if (!this.resume || !this.resumeRestPosition) return;
    if (this.focused) this.updateFocusedPosition();

    this.resume.position.x = THREE.MathUtils.damp(
      this.resume.position.x,
      this.targetPosition.x,
      FOCUS_SMOOTHING,
      frame.deltaTime,
    );
    this.resume.position.y = THREE.MathUtils.damp(
      this.resume.position.y,
      this.targetPosition.y,
      FOCUS_SMOOTHING,
      frame.deltaTime,
    );
    this.resume.position.z = THREE.MathUtils.damp(
      this.resume.position.z,
      this.targetPosition.z,
      FOCUS_SMOOTHING,
      frame.deltaTime,
    );
  }

  protected onDispose() {
    this.socialLinkHandlers.forEach((handler) => handler.dispose());
    this.resumeHandler?.dispose();
    this.element?.removeEventListener('click', this.handleScreenClick, true);
  }

  private focusResume = () => {
    if (this.focused) return;
    this.focused = true;
    this.onFocusChange?.(true);
    AudioManager.instance.play(Sound.orientationOpen);
  };

  private handleScreenClick = (event: MouseEvent) => {
    if (!this.focused || !this.resumeRestPosition) return;
    event.stopImmediatePropagation();
    this.focused = false;
    this.targetPosition.copy(this.resumeRestPosition);
    this.onFocusChange?.(false);
    AudioManager.instance.play(Sound.orientationClose);
  };

  private updateFocusedPosition() {
    if (!this.resumeParent) return;

    const camera = RenderingContext.camera;
    camera.getWorldDirection(this.cameraForward);
    this.focusedPosition
      .copy(camera.position)
      .addScaledVector(this.cameraForward, FOCUS_CAMERA_DISTANCE);
    this.resumeParent.updateWorldMatrix(true, false);
    this.targetPosition.copy(this.focusedPosition);
    this.resumeParent.worldToLocal(this.targetPosition);
  }
}
