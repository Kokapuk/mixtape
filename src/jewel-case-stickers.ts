import * as THREE from 'three';
import { AudioManager, Sound } from './audio-manager';
import { LifetimeEntity, type LifetimeFrame } from './lifetime-entity';
import { RaycastClickHandler } from './raycast-click-handler';
import { RenderingContext } from './rendering-context';

const SOCIAL_LINKS = {
  Telegram: 'https://t.me/kokapuk',
  LinkedIn: 'https://www.linkedin.com/in/kokapuk',
  Github: 'https://github.com/Kokapuk',
} as const;
const SOCIAL_LINK_SOUNDS = [
  Sound.settingsCategory1,
  Sound.settingsCategory2,
  Sound.settingsCategory3,
] as const;
const CV_EMAIL_NAME = 'CvEmail';
const FOCUS_CAMERA_DISTANCE = 0.85;
const FOCUS_SMOOTHING = 5;

/** Handles the jewel case's social-link and CV-email sticker interactions. */
export class JewelCaseStickers extends LifetimeEntity {
  readonly excludedClickTargets: readonly THREE.Object3D[];

  private readonly cameraForward = new THREE.Vector3();
  private readonly cvEmail: THREE.Object3D | null;
  private readonly cvEmailHandler: RaycastClickHandler | null;
  private readonly cvEmailParent: THREE.Object3D | null;
  private readonly cvEmailRestPosition: THREE.Vector3 | null;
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
    const cvEmail = root.getObjectByName(CV_EMAIL_NAME);
    this.cvEmail = cvEmail?.parent ? cvEmail : null;
    this.cvEmailParent = this.cvEmail?.parent ?? null;
    this.cvEmailRestPosition = this.cvEmail?.position.clone() ?? null;
    if (this.cvEmailRestPosition) this.targetPosition.copy(this.cvEmailRestPosition);

    this.excludedClickTargets = [
      ...socialLinks.map(({ target }) => target),
      ...(cvEmail ? [cvEmail] : []),
    ];
    this.socialLinkHandlers = socialLinks.map(({ target, url }) => new RaycastClickHandler(
      target,
      () => {
        AudioManager.instance.playRandom(SOCIAL_LINK_SOUNDS);
        window.open(url, '_blank', 'noopener,noreferrer');
      },
    ));
    this.cvEmailHandler = this.cvEmail
      ? new RaycastClickHandler(this.cvEmail, this.focusCvEmail)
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
    this.cvEmailHandler?.start();
  }

  protected onUpdate(frame: LifetimeFrame) {
    if (!this.cvEmail || !this.cvEmailRestPosition) return;
    if (this.focused) this.updateFocusedPosition();

    this.cvEmail.position.x = THREE.MathUtils.damp(
      this.cvEmail.position.x,
      this.targetPosition.x,
      FOCUS_SMOOTHING,
      frame.deltaTime,
    );
    this.cvEmail.position.y = THREE.MathUtils.damp(
      this.cvEmail.position.y,
      this.targetPosition.y,
      FOCUS_SMOOTHING,
      frame.deltaTime,
    );
    this.cvEmail.position.z = THREE.MathUtils.damp(
      this.cvEmail.position.z,
      this.targetPosition.z,
      FOCUS_SMOOTHING,
      frame.deltaTime,
    );
  }

  protected onDispose() {
    this.socialLinkHandlers.forEach((handler) => handler.dispose());
    this.cvEmailHandler?.dispose();
    this.element?.removeEventListener('click', this.handleScreenClick, true);
  }

  private focusCvEmail = () => {
    if (this.focused) return;
    this.focused = true;
    this.onFocusChange?.(true);
    AudioManager.instance.play(Sound.orientationOpen);
  };

  private handleScreenClick = (event: MouseEvent) => {
    if (!this.focused || !this.cvEmailRestPosition) return;
    event.stopImmediatePropagation();
    this.focused = false;
    this.targetPosition.copy(this.cvEmailRestPosition);
    this.onFocusChange?.(false);
    AudioManager.instance.play(Sound.orientationClose);
  };

  private updateFocusedPosition() {
    if (!this.cvEmailParent) return;

    const camera = RenderingContext.camera;
    camera.getWorldDirection(this.cameraForward);
    this.focusedPosition.copy(camera.position).addScaledVector(
      this.cameraForward,
      FOCUS_CAMERA_DISTANCE,
    );
    this.cvEmailParent.updateWorldMatrix(true, false);
    this.targetPosition.copy(this.focusedPosition);
    this.cvEmailParent.worldToLocal(this.targetPosition);
  }
}
