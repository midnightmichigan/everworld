// EVERWORLD — WebAudio synthesis engine. No audio files, everything generated.
export class AudioEngine {
  constructor() {
    this.ctx = null;
    this.started = false;
    this.vol = { music: 0.6, sfx: 0.8, amb: 0.7 };
    this.zone = 'meadow';
    this.finaleMode = false;
  }

  init() {
    if (this.started) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    const c = this.ctx;
    this.master = c.createGain(); this.master.gain.value = 0.9; this.master.connect(c.destination);
    this.musicBus = c.createGain(); this.musicBus.connect(this.master);
    this.sfxBus = c.createGain(); this.sfxBus.connect(this.master);
    this.ambBus = c.createGain(); this.ambBus.connect(this.master);
    this._applyVolumes();
    this._startAmbience();
    this._startMusic();
    this.started = true;
  }

  resume() { if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume(); }
  setVolume(kind, v) { this.vol[kind] = v; if (this.started) this._applyVolumes(); }
  _applyVolumes() {
    this.musicBus.gain.value = this.vol.music * 0.5;
    this.sfxBus.gain.value = this.vol.sfx;
    this.ambBus.gain.value = this.vol.amb;
  }

  _noiseBuffer(seconds) {
    const c = this.ctx, len = Math.floor(c.sampleRate * seconds);
    const buf = c.createBuffer(1, len, c.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    return buf;
  }

  _noiseLoop(filterFreq, type, gainVal) {
    const c = this.ctx;
    const src = c.createBufferSource(); src.buffer = this._noiseBuffer(3); src.loop = true;
    const f = c.createBiquadFilter(); f.type = type; f.frequency.value = filterFreq;
    const g = c.createGain(); g.gain.value = gainVal;
    src.connect(f); f.connect(g); g.connect(this.ambBus); src.start();
    return { filter: f, gain: g };
  }

  _startAmbience() {
    // Wind: lowpassed noise, slowly wandering filter.
    this.wind = this._noiseLoop(420, 'lowpass', 0.16);
    const c = this.ctx;
    const lfo = c.createOscillator(); lfo.frequency.value = 0.07;
    const lfoG = c.createGain(); lfoG.gain.value = 130;
    lfo.connect(lfoG); lfoG.connect(this.wind.filter.frequency); lfo.start();
    // Water: bandpassed noise, gain driven by zone (near waterfall = loud).
    this.water = this._noiseLoop(900, 'bandpass', 0.0);
    // Cave/room tone: very low hum, gain by zone.
    this.hum = this._noiseLoop(140, 'lowpass', 0.0);
  }

  setZone(zone) {
    if (!this.started || zone === this.zone) return;
    this.zone = zone;
    const t = this.ctx.currentTime;
    const waterTarget = zone === 'waterfall' ? 0.34 : zone === 'shore' ? 0.10 : 0.03;
    const humTarget = zone === 'cave' ? 0.22 : 0.0;
    const windTarget = zone === 'cave' ? 0.05 : (zone === 'forest' || zone === 'grove') ? 0.11 : 0.16;
    this.water.gain.gain.linearRampToValueAtTime(waterTarget, t + 1.2);
    this.hum.gain.gain.linearRampToValueAtTime(humTarget, t + 1.2);
    this.wind.gain.gain.linearRampToValueAtTime(windTarget, t + 1.2);
  }

  _tone(freq, { type = 'sine', dur = 0.3, vol = 0.2, when = 0, slideTo = null, bus = null } = {}) {
    if (!this.started) return;
    const c = this.ctx, t = c.currentTime + when;
    const o = c.createOscillator(); o.type = type; o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(bus || this.sfxBus);
    o.start(t); o.stop(t + dur + 0.05);
  }

  collect() { this._tone(880, { dur: 0.18, vol: 0.25 }); this._tone(1318, { dur: 0.3, vol: 0.22, when: 0.07 }); this._tone(1760, { dur: 0.4, vol: 0.14, when: 0.14 }); }
  jump() { this._tone(300, { dur: 0.14, vol: 0.08, slideTo: 520, type: 'triangle' }); }
  quest() { [523, 659, 784].forEach((f, i) => this._tone(f, { dur: 0.35, vol: 0.18, when: i * 0.11, type: 'triangle' })); }
  unlock() { [392, 523, 659, 784, 1046].forEach((f, i) => this._tone(f, { dur: 0.5, vol: 0.16, when: i * 0.09, type: 'triangle' })); }
  craft() { this._tone(196, { dur: 0.12, vol: 0.2, type: 'square' }); this._tone(147, { dur: 0.16, vol: 0.18, type: 'square', when: 0.1 }); this._tone(523, { dur: 0.3, vol: 0.14, when: 0.22 }); }
  finale() {
    this.finaleMode = true;
    [262, 330, 392, 523, 659, 784, 1046].forEach((f, i) => this._tone(f, { dur: 1.6, vol: 0.13, when: i * 0.16, type: 'triangle' }));
  }
  step() { this._tone(90 + Math.random() * 30, { dur: 0.06, vol: 0.035, type: 'triangle' }); }
  // Proximity cue for the guidance target: a soft two-tone sonar blip.
  // strength 0..1 (main.js derives it from distance) lifts the volume
  // slightly as the player closes in. Routed through the SFX bus like
  // every other cue, so the SFX volume slider governs it; no audio files.
  ping(strength = 0.5) {
    const s = Math.min(1, Math.max(0, strength));
    this._tone(1318, { dur: 0.22, vol: 0.04 + 0.09 * s, type: 'sine' });
    this._tone(1975, { dur: 0.3, vol: 0.02 + 0.05 * s, type: 'sine', when: 0.03 });
  }

  _startMusic() {
    // Gentle pentatonic pad: a slow chord tone every ~4s, state-aware root.
    const roots = { meadow: 196, forest: 175, waterfall: 220, cave: 147, ruins: 165, sanctuary: 262, temple: 208, shore: 196 };
    const scale = [1, 9 / 8, 5 / 4, 3 / 2, 5 / 3, 2];
    const tick = () => {
      if (!this.started) return;
      const root = this.finaleMode ? 262 : (roots[this.zone] || 196);
      const pick = scale[Math.floor(Math.random() * scale.length)];
      const pick2 = scale[Math.floor(Math.random() * scale.length)];
      this._tone(root, { dur: 3.8, vol: 0.05, type: 'sine', bus: this.musicBus });
      this._tone(root * pick, { dur: 3.4, vol: 0.035, type: 'triangle', bus: this.musicBus });
      if (Math.random() < 0.6) this._tone(root * pick2 * 2, { dur: 1.8, vol: 0.02, type: 'sine', when: 1.2, bus: this.musicBus });
      this._musicTimer = setTimeout(tick, 3600 + Math.random() * 900);
    };
    tick();
  }
}
