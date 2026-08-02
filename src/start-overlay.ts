const START_OVERLAY_TAG = 'mixtape-start-overlay';
const START_PROMPT = 'Tap anywhere to begin';

const styles = `
  :host {
    position: absolute;
    inset: 0;
    z-index: 1;
    display: block;
  }

  * { box-sizing: border-box; }

  .overlay {
    position: absolute;
    inset: 0;
    z-index: 1;
    border: 0;
    background: #020001;
    color: #eee0c0;
    cursor: pointer;
    font: inherit;
    font-size: clamp(1.5rem, 4vw, 3.5rem);
    text-shadow:
      0 0 0.2em rgba(255, 244, 210, 0.3),
      0 0 0.5em rgba(255, 196, 122, 0.12);
    transition: opacity 350ms ease;
  }

  .overlay:disabled { cursor: wait; }

  :host([closing]) .overlay,
  :host([closing]) .credit {
    opacity: 0;
    pointer-events: none;
  }

  .credit {
    position: fixed;
    right: 1.25rem;
    bottom: 1rem;
    z-index: 3;
    color: rgba(238, 224, 192, 0.6);
    font-size: 0.65rem;
    pointer-events: auto;
    transition: opacity 350ms ease;
  }

  .credit a { color: inherit; }
`;

export class StartOverlay extends HTMLElement {
  private readonly credit: HTMLElement;
  private readonly overlay: HTMLButtonElement;
  private begin: (() => boolean) | null = null;
  private connected = false;

  constructor() {
    super();

    const shadow = this.attachShadow({ mode: 'open' });
    shadow.innerHTML = `
      <style>${styles}</style>
      <button class="overlay" type="button" disabled>Loading...</button>
      <p class="credit">Inspired by <a href="https://mixtape.game" target="_blank" rel="noopener noreferrer">Mixtape</a></p>
    `;

    this.overlay = this.requireElement(shadow, '.overlay');
    this.credit = this.requireElement(shadow, '.credit');
  }

  setReady() {
    this.overlay.disabled = false;
    this.overlay.textContent = START_PROMPT;
  }

  onBegin(begin: () => boolean) {
    this.begin = begin;
  }

  connectedCallback() {
    if (this.connected) return;
    this.connected = true;
    this.overlay.addEventListener('click', this.handleClick);
    this.credit.addEventListener('click', this.handleCreditClick);
  }

  disconnectedCallback() {
    if (!this.connected) return;
    this.connected = false;
    this.overlay.removeEventListener('click', this.handleClick);
    this.credit.removeEventListener('click', this.handleCreditClick);
  }

  dispose() {
    this.begin = null;
    this.remove();
  }

  private handleClick = () => {
    if (!this.begin?.()) return;

    this.setAttribute('closing', '');
    this.overlay.addEventListener('transitionend', () => this.dispose(), { once: true });
  };

  private handleCreditClick = (event: MouseEvent) => {
    event.stopPropagation();
  };

  private requireElement<T extends Element>(root: ShadowRoot, selector: string) {
    const element = root.querySelector<T>(selector);
    if (!element) throw new Error(`Start overlay is missing "${selector}"`);
    return element;
  }
}

if (!customElements.get(START_OVERLAY_TAG)) {
  customElements.define(START_OVERLAY_TAG, StartOverlay);
}

declare global {
  interface HTMLElementTagNameMap {
    [START_OVERLAY_TAG]: StartOverlay;
  }
}
