export const Sound = {
  jewelCaseLoad: 'jewel-case-load',
  jewelCaseOpen: 'jewel-case-open',
  jewelCaseClose: 'jewel-case-close',
  settingsCategory1: 'settings-category-1',
  settingsCategory2: 'settings-category-2',
  settingsCategory3: 'settings-category-3',
  orientationOpen: 'orientation-open',
  orientationClose: 'orientation-close',
  settingsClick1: 'settings-click-1',
  settingsClick2: 'settings-click-2',
  settingsClick3: 'settings-click-3',
  settingsClick4: 'settings-click-4',
} as const;

export type Sound = (typeof Sound)[keyof typeof Sound];

const SOUND_DEFINITIONS: Record<Sound, string> = {
  [Sound.jewelCaseLoad]: '/assets/sfx/sfx_ui_PauseClose.wav',
  [Sound.jewelCaseOpen]: '/assets/sfx/sfx_ui_Chapters_Open.wav',
  [Sound.jewelCaseClose]: '/assets/sfx/sfx_ui_Chapters_Close.wav',
  [Sound.settingsCategory1]: '/assets/sfx/sfx_ui_SettingsCategory1.wav',
  [Sound.settingsCategory2]: '/assets/sfx/sfx_ui_SettingsCategory2.wav',
  [Sound.settingsCategory3]: '/assets/sfx/sfx_ui_SettingsCategory3.wav',
  [Sound.orientationOpen]: '/assets/sfx/sfx_Roadtrip_Orientation_Open.wav',
  [Sound.orientationClose]: '/assets/sfx/sfx_Roadtrip_Orientation_Close.wav',
  [Sound.settingsClick1]: '/assets/sfx/sfx_ui_SettingsClick1.wav',
  [Sound.settingsClick2]: '/assets/sfx/sfx_ui_SettingsClick2.wav',
  [Sound.settingsClick3]: '/assets/sfx/sfx_ui_SettingsClick3.wav',
  [Sound.settingsClick4]: '/assets/sfx/sfx_ui_SettingsClick4.wav',
};

/** Shared, page-lifetime audio playback. */
export class AudioManager {
  static readonly instance = new AudioManager();

  private readonly sounds = new Map<Sound, HTMLAudioElement>();
  private readonly lastRandomSounds = new Map<string, Sound>();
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

  /** Plays a random sound from the group without repeating its previous choice. */
  playRandom(soundNames: readonly Sound[]) {
    if (soundNames.length === 0) return;

    const groupKey = [...soundNames].sort().join('|');
    const previousSound = this.lastRandomSounds.get(groupKey);
    const candidates = soundNames.length > 1
      ? soundNames.filter((soundName) => soundName !== previousSound)
      : soundNames;
    const soundName = candidates[Math.floor(Math.random() * candidates.length)];

    this.lastRandomSounds.set(groupKey, soundName);
    this.play(soundName);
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
