import { Pause, Play, SkipBack, SkipForward, Volume2, createElement } from 'lucide';
import { AudioManager, Sound } from './audio-manager';

export interface Track {
  readonly name: string;
  readonly artist: string;
  readonly cover: string;
  readonly audio: string;
}

export const TRACKS: readonly Track[] = [
  {
    name: 'Witchi Tai To',
    artist: 'Harpers Bizarre',
    cover: '/track-list/witchi-tai-to/cover.jpg',
    audio: '/track-list/witchi-tai-to/track.mp3',
  },
  {
    name: 'glacier',
    artist: 'Ryuichi Sakamoto',
    cover: '/track-list/glacier/cover.jpg',
    audio: '/track-list/glacier/track.mp3',
  },
];

const PLAYER_TAG = 'mixtape-player';
const SEEK_STEPS = 1_000;
const PLAYER_BUTTON_SOUNDS = [
  Sound.settingsClick1,
  Sound.settingsClick2,
  Sound.settingsClick3,
  Sound.settingsClick4,
] as const;

const styles = `
  :host {
    --ink: #eee0c0;
    --muted-ink: #bdaa82;
    --line: rgba(238, 224, 192, 0.42);
    --half-disc-screen-radius: 18vw;
    position: absolute;
    z-index: 2;
    top: 50%;
    left: calc(50vw - var(--half-disc-screen-radius));
    width: min(28rem, calc(50vw - 2rem));
    color: var(--ink);
    opacity: 1;
    transform: translate(-50%, -50%);
    transition: opacity 450ms ease, transform 450ms ease;
  }

  :host(:not([visible])) {
    opacity: 0;
    pointer-events: none;
    transform: translate(calc(-50% - 0.75rem), -50%);
  }

  * { box-sizing: border-box; }

  .player {
    display: grid;
    grid-template-columns: 4rem minmax(0, 1fr);
    gap: 0.8rem 1rem;
  }

  .cover {
    grid-row: 1 / 3;
    width: 4rem;
    height: 4rem;
    border: 1px solid var(--line);
    object-fit: cover;
    filter: sepia(0.16) saturate(0.85) contrast(1.05);
  }

  .heading { min-width: 0; align-self: center; }

  .name,
  .artist {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .name {
    font: 0.9rem/1.3 'Rubik Spray Paint', system-ui;
    letter-spacing: 0.025em;
  }

  .artist {
    margin-top: 0.12rem;
    color: var(--muted-ink);
    font: 0.68rem/1.3 system-ui, sans-serif;
    letter-spacing: 0.08em;
    text-transform: uppercase;
  }

  .controls {
    display: grid;
    grid-template-columns: auto auto auto minmax(4rem, 1fr) auto minmax(3.5rem, 0.45fr);
    align-items: center;
    gap: 0.4rem;
    min-width: 0;
  }

  button {
    display: grid;
    place-items: center;
    width: 1.85rem;
    height: 1.85rem;
    padding: 0;
    border: 0;
    background: transparent;
    color: var(--ink);
    cursor: pointer;
    opacity: 0.82;
    transition: opacity 140ms ease, transform 140ms ease;
  }

  button:hover:not(:disabled) {
    opacity: 1;
    transform: scale(1.1);
  }

  button:focus-visible {
    outline: 1px dotted currentColor;
    outline-offset: 0.15rem;
  }

  button:disabled { color: rgba(238, 224, 192, 0.25); cursor: default; opacity: 1; }

  svg { width: 1rem; height: 1rem; fill: currentColor; stroke: currentColor; stroke-width: 1.5; }
  .play svg { width: 1.08rem; height: 1.08rem; }

  input[type='range'] {
    --progress: 0%;
    width: 100%;
    height: 1rem;
    margin: 0;
    appearance: none;
    background: transparent;
    cursor: pointer;
  }

  input[type='range']::-webkit-slider-runnable-track {
    height: 2px;
    background: linear-gradient(to right, var(--ink) var(--progress), rgba(238, 224, 192, 0.22) var(--progress));
  }

  input[type='range']::-moz-range-track {
    height: 2px;
    background: rgba(238, 224, 192, 0.22);
  }

  input[type='range']::-moz-range-progress { height: 2px; background: var(--ink); }

  input[type='range']::-webkit-slider-thumb {
    width: 0.55rem;
    height: 0.55rem;
    margin-top: -0.22rem;
    appearance: none;
    border: 0;
    border-radius: 50%;
    background: var(--ink);
  }

  input[type='range']::-moz-range-thumb {
    width: 0.55rem;
    height: 0.55rem;
    border: 0;
    border-radius: 50%;
    background: var(--ink);
  }

  .volume-icon { width: 0.9rem; height: 0.9rem; color: var(--muted-ink); }
  .volume-icon svg { fill: none; }

  @media (orientation: landscape) and (max-width: 55rem) {
    .player { grid-template-columns: 3.5rem minmax(0, 1fr); }
    .cover { grid-row: 1; width: 3.5rem; height: 3.5rem; }
    .controls { grid-column: 1 / -1; }
  }

  @media (orientation: portrait) {
    :host {
      top: calc(50vh + var(--half-disc-screen-radius));
      bottom: auto;
      left: 50%;
      width: min(34rem, calc(100% - 2rem));
      transform: translate(-50%, -50%);
    }

    :host(:not([visible])) {
      transform: translate(-50%, calc(-50% + 0.75rem));
    }
  }

  @media (max-width: 30rem) {
    .player { grid-template-columns: 3.5rem minmax(0, 1fr); }
    .cover { grid-row: 1; width: 3.5rem; height: 3.5rem; }
    .controls {
      grid-column: 1 / -1;
      grid-template-columns: auto auto auto minmax(3rem, 1fr) auto minmax(3rem, 0.45fr);
    }
  }
`;

export class MixtapePlayerElement extends HTMLElement {
  static readonly observedAttributes = ['visible'];

  private readonly audio = new Audio();
  private readonly artistElement: HTMLElement;
  private readonly coverElement: HTMLImageElement;
  private readonly nameElement: HTMLElement;
  private readonly nextButton: HTMLButtonElement;
  private readonly playButton: HTMLButtonElement;
  private readonly previousButton: HTMLButtonElement;
  private readonly seekInput: HTMLInputElement;
  private readonly volumeInput: HTMLInputElement;
  private connected = false;
  private trackIndex = 0;

  get visible() {
    return this.hasAttribute('visible');
  }

  get playing() {
    return !this.audio.paused;
  }

  set visible(value: boolean) {
    this.toggleAttribute('visible', value);
  }

  constructor() {
    super();

    const shadow = this.attachShadow({ mode: 'open' });
    shadow.innerHTML = `
      <style>${styles}</style>
      <section class="player" aria-label="Music player">
        <img class="cover" alt="" />
        <div class="heading">
          <div class="name"></div>
          <div class="artist"></div>
        </div>
        <div class="controls">
          <button class="previous" type="button" aria-label="Previous track"></button>
          <button class="play" type="button" aria-label="Play"></button>
          <button class="next" type="button" aria-label="Next track"></button>
          <input class="seek" type="range" min="0" max="${SEEK_STEPS}" value="0" aria-label="Track position" />
          <span class="volume-icon" aria-hidden="true"></span>
          <input class="volume" type="range" min="0" max="100" value="50" aria-label="Volume" />
        </div>
      </section>
    `;

    this.artistElement = this.requireElement(shadow, '.artist');
    this.coverElement = this.requireElement(shadow, '.cover');
    this.nameElement = this.requireElement(shadow, '.name');
    this.nextButton = this.requireElement(shadow, '.next');
    this.playButton = this.requireElement(shadow, '.play');
    this.previousButton = this.requireElement(shadow, '.previous');
    this.seekInput = this.requireElement(shadow, '.seek');
    this.volumeInput = this.requireElement(shadow, '.volume');

    this.previousButton.append(createElement(SkipBack));
    this.nextButton.append(createElement(SkipForward));
    this.requireElement<HTMLElement>(shadow, '.volume-icon').append(createElement(Volume2));
    this.audio.preload = 'metadata';
    this.audio.volume = Number(this.volumeInput.value) / 100;
    AudioManager.instance.preload(...PLAYER_BUTTON_SOUNDS);
    this.updateRangeFill(this.volumeInput);
    this.loadTrack(0);
  }

  connectedCallback() {
    if (this.connected) return;
    this.connected = true;
    this.previousButton.addEventListener('click', this.handlePrevious);
    this.playButton.addEventListener('click', this.handlePlay);
    this.nextButton.addEventListener('click', this.handleNext);
    this.seekInput.addEventListener('input', this.handleSeek);
    this.volumeInput.addEventListener('input', this.handleVolume);
    this.audio.addEventListener('timeupdate', this.updateProgress);
    this.audio.addEventListener('durationchange', this.updateProgress);
    this.audio.addEventListener('play', this.updatePlaybackButton);
    this.audio.addEventListener('pause', this.updatePlaybackButton);
    this.audio.addEventListener('ended', this.handleEnded);
  }

  disconnectedCallback() {
    if (!this.connected) return;
    this.connected = false;
    this.previousButton.removeEventListener('click', this.handlePrevious);
    this.playButton.removeEventListener('click', this.handlePlay);
    this.nextButton.removeEventListener('click', this.handleNext);
    this.seekInput.removeEventListener('input', this.handleSeek);
    this.volumeInput.removeEventListener('input', this.handleVolume);
    this.audio.removeEventListener('timeupdate', this.updateProgress);
    this.audio.removeEventListener('durationchange', this.updateProgress);
    this.audio.removeEventListener('play', this.updatePlaybackButton);
    this.audio.removeEventListener('pause', this.updatePlaybackButton);
    this.audio.removeEventListener('ended', this.handleEnded);
    this.audio.pause();
    this.audio.removeAttribute('src');
    this.audio.load();
  }

  private loadTrack(index: number, autoplay = false) {
    const track = TRACKS[index];
    if (!track) return;

    this.trackIndex = index;
    this.audio.src = track.audio;
    this.audio.load();
    this.coverElement.src = track.cover;
    this.coverElement.alt = `${track.name} cover`;
    this.nameElement.textContent = track.name;
    this.artistElement.textContent = track.artist;
    this.previousButton.disabled = index === 0;
    this.nextButton.disabled = index === TRACKS.length - 1;
    this.seekInput.value = '0';
    this.updateRangeFill(this.seekInput);
    this.updatePlaybackButton();
    if (autoplay) void this.audio.play().catch(() => undefined);
  }

  private handlePrevious = () => {
    this.playButtonClickSound();
    this.loadTrack(this.trackIndex - 1, !this.audio.paused);
  };

  private handleNext = () => {
    this.playButtonClickSound();
    this.loadTrack(this.trackIndex + 1, !this.audio.paused);
  };

  private handlePlay = () => {
    this.playButtonClickSound();
    if (this.audio.paused) {
      void this.audio.play().catch(() => undefined);
    } else {
      this.audio.pause();
    }
  };

  private playButtonClickSound() {
    AudioManager.instance.playRandom(PLAYER_BUTTON_SOUNDS);
  }

  private handleSeek = () => {
    if (Number.isFinite(this.audio.duration)) {
      this.audio.currentTime = (Number(this.seekInput.value) / SEEK_STEPS) * this.audio.duration;
    }
    this.updateRangeFill(this.seekInput);
  };

  private handleVolume = () => {
    this.audio.volume = Number(this.volumeInput.value) / 100;
    this.updateRangeFill(this.volumeInput);
  };

  private handleEnded = () => {
    if (this.trackIndex < TRACKS.length - 1) {
      this.loadTrack(this.trackIndex + 1, true);
    } else {
      this.updatePlaybackButton();
    }
  };

  private updateProgress = () => {
    const progress =
      Number.isFinite(this.audio.duration) && this.audio.duration > 0
        ? (this.audio.currentTime / this.audio.duration) * SEEK_STEPS
        : 0;
    this.seekInput.value = String(progress);
    this.updateRangeFill(this.seekInput);
  };

  private updatePlaybackButton = () => {
    const isPlaying = !this.audio.paused;
    this.playButton.replaceChildren(createElement(isPlaying ? Pause : Play));
    this.playButton.setAttribute('aria-label', isPlaying ? 'Pause' : 'Play');
  };

  private updateRangeFill(input: HTMLInputElement) {
    const min = Number(input.min);
    const max = Number(input.max);
    const percentage = ((Number(input.value) - min) / (max - min)) * 100;
    input.style.setProperty('--progress', `${percentage}%`);
  }

  private requireElement<T extends Element>(root: ShadowRoot, selector: string) {
    const element = root.querySelector<T>(selector);
    if (!element) throw new Error(`Minimal player is missing "${selector}"`);
    return element;
  }
}

if (!customElements.get(PLAYER_TAG)) {
  customElements.define(PLAYER_TAG, MixtapePlayerElement);
}

declare global {
  interface HTMLElementTagNameMap {
    [PLAYER_TAG]: MixtapePlayerElement;
  }
}
