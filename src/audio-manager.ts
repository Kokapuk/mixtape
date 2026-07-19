export const Sound = {
  jewelCaseLoad: 'jewel-case-load',
  jewelCaseOpen: 'jewel-case-open',
  jewelCaseClose: 'jewel-case-close',
} as const;

export type Sound = (typeof Sound)[keyof typeof Sound];

const SOUND_DEFINITIONS: Record<Sound, string> = {
  [Sound.jewelCaseLoad]: '/assets/sfx/sfx_ui_PauseClose.wav',
  [Sound.jewelCaseOpen]: '/assets/sfx/sfx_ui_Chapters_Open.wav',
  [Sound.jewelCaseClose]: '/assets/sfx/sfx_ui_Chapters_Close.wav',
};

/** Shared, page-lifetime audio playback. */
export class AudioManager {
  static readonly instance = new AudioManager();

  private readonly sounds = new Map<Sound, HTMLAudioElement>();
  private volume = 0.5;

  preload(...soundNames: Sound[]) {
    soundNames.forEach((soundName) => {
      const sound = this.getSound(soundName);
      sound.preload = 'auto';
      sound.load();
    });
  }

  play(soundName: Sound) {
    const sound = this.getSound(soundName);
    sound.currentTime = 0;
    void sound.play().catch(() => undefined);
  }

  setVolume(volume: number) {
    this.volume = Math.min(Math.max(volume, 0), 1);
    this.sounds.forEach((sound) => this.applyVolume(sound));
  }

  private getSound(soundName: Sound) {
    let sound = this.sounds.get(soundName);

    if (!sound) {
      const src = SOUND_DEFINITIONS[soundName];
      sound = new Audio(src);
      this.applyVolume(sound);
      this.sounds.set(soundName, sound);
    }

    return sound;
  }

  private applyVolume(sound: HTMLAudioElement) {
    sound.volume = this.volume;
  }
}
