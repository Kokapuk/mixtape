import { LifetimeEntity, type LifetimeFrame } from './lifetime-entity';

const START_PROMPT = 'Tap anywhere to begin';

export class StartOverlay extends LifetimeEntity {
  private readonly element = document.createElement('button');
  private readonly container: HTMLElement;
  private begin: (() => boolean) | null = null;

  constructor(container: HTMLElement) {
    super();

    this.container = container;
    this.element.className = 'start-overlay';
    this.element.type = 'button';
    this.element.disabled = true;
    this.element.textContent = 'Loading...';
  }

  setReady() {
    if (this.isDisposed) return;

    this.element.disabled = false;
    this.element.textContent = START_PROMPT;
  }

  onBegin(begin: () => boolean) {
    this.begin = begin;
  }

  protected onStart() {
    this.container.append(this.element);
    this.element.addEventListener('click', this.handleClick);
  }

  protected onUpdate(_frame: LifetimeFrame) {}

  protected onDispose() {
    this.element.removeEventListener('click', this.handleClick);
    this.element.remove();
    this.begin = null;
  }

  private handleClick = () => {
    if (!this.begin?.()) return;

    this.element.classList.add('is-hidden');
    this.element.addEventListener('transitionend', () => this.dispose(), { once: true });
  };
}
