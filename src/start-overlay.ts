const START_PROMPT = 'Tap anywhere to begin';

export class StartOverlay {
  private readonly element = document.createElement('button');

  constructor(container: HTMLElement) {
    this.element.className = 'start-overlay';
    this.element.type = 'button';
    this.element.disabled = true;
    this.element.textContent = 'Loading...';
    container.append(this.element);
  }

  setReady() {
    this.element.disabled = false;
    this.element.textContent = START_PROMPT;
  }

  onStart(start: () => boolean) {
    this.element.addEventListener('click', () => {
      if (!start()) return;

      this.dismiss();
    });
  }

  dispose() {
    this.element.remove();
  }

  private dismiss() {
    this.element.classList.add('is-hidden');
    this.element.addEventListener('transitionend', () => this.dispose(), { once: true });
  }
}
