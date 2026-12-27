import { Howl, Howler } from 'howler';
import { AUDIO_ASSETS, assetURL } from '../config/assets.js';

const musicKeys = ['menuLoop', 'championFanfare'];
const levels = { crowdLoop: 0.25, disappointed: 0.55, defeat: 0.68 };
const variations = { disappointed: ['goalCheer', 0.68], defeat: ['whistleEnd', 0.8] };
export class AudioService {
  constructor(settings) {
    this.settings = settings;
    this.sounds = {};
    this.unlocked = false;
    this.last = {};
  }
  volume(key) {
    return (musicKeys.includes(key) ? this.settings.music : this.settings.sfx) * (levels[key] ?? 1);
  }
  get(key) {
    if (this.sounds[key]) return this.sounds[key];
    const [source, rate] = variations[key] ?? [key, 1],
      a = AUDIO_ASSETS[source];
    if (!a) return null;
    const sound = new Howl({
      src: a.src.map(assetURL),
      format: ['ogg', 'mp3'],
      rate,
      loop: a.loop,
      volume: this.volume(key),
    });
    sound.on('loaderror', () => console.warn('Unable to decode local sound', key));
    if (key === 'championFanfare') sound.on('end', () => this.mode('menu'));
    this.sounds[key] = sound;
    return sound;
  }
  unlock() {
    if (this.unlocked) return;
    this.unlocked = true;
    Howler.ctx?.resume();
    this.apply(this.settings);
    this.mode('menu');
  }
  apply(settings) {
    this.settings = settings;
    Howler.mute(settings.muted);
    for (const [key, s] of Object.entries(this.sounds)) s.volume(this.volume(key));
  }
  play(key) {
    if (!this.unlocked) return;
    const now = performance.now();
    if (now - (this.last[key] ?? -Infinity) < 90) return;
    this.last[key] = now;
    this.get(key)?.play();
  }
  mode(mode) {
    if (!this.unlocked) return;
    const music = this.get('menuLoop'),
      crowd = this.get('crowdLoop');
    for (const [name, sound] of Object.entries(this.sounds)) {
      if (!['uiSelect', 'menuLoop', 'crowdLoop', 'championFanfare'].includes(name)) sound.stop();
    }
    if (mode === 'match') {
      this.sounds.championFanfare?.stop();
      music.stop();
      if (!crowd.playing()) crowd.play();
    } else if (mode === 'champion') {
      crowd.stop();
      music.stop();
      this.play('championFanfare');
    } else {
      this.sounds.championFanfare?.stop();
      crowd.stop();
      if (!music.playing()) music.play();
    }
  }
  event(e) {
    const key = {
      goal: e.side === 0 ? 'goalCheer' : 'disappointed',
      target: 'goalCheer',
      miss: 'uiSelect',
      kick: 'kick',
      header: 'header',
      post: 'post',
      crossbar: 'post',
      whistleStart: 'whistleStart',
      whistleEnd: 'whistleEnd',
    }[e.type];
    if (key) this.play(key);
  }
}
