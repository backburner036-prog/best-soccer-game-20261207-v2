// Liga Nusantara — suara synth WebAudio (tanpa file audio eksternal).
// Semua bunyi dibuat dari osilator + noise buffer di tempat.

export class SoundSynth {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.cheerLevel = 0;
  }

  ensure() {
    if (this.ctx) return true;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      this.ctx = new AC();
      return true;
    } catch {
      return false;
    }
  }

  resume() {
    if (this.ensure() && this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
  }

  tone(freq, dur, type = 'sine', vol = 0.15, slideTo = null) {
    if (!this.ensure() || this.muted) return;
    try {
      const t = this.ctx.currentTime;
      const o = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      o.type = type;
      o.frequency.setValueAtTime(freq, t);
      if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t + dur);
      g.gain.setValueAtTime(vol, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + dur);
      o.connect(g).connect(this.ctx.destination);
      o.start(t);
      o.stop(t + dur + 0.02);
    } catch { /* suara gagal = game tetap jalan */ }
  }

  noise(dur, vol = 0.2, filterFreq = 1200) {
    if (!this.ensure() || this.muted) return;
    try {
      const t = this.ctx.currentTime;
      const len = Math.floor(this.ctx.sampleRate * dur);
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      const f = this.ctx.createBiquadFilter();
      f.type = 'bandpass';
      f.frequency.value = filterFreq;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(vol, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + dur);
      src.connect(f).connect(g).connect(this.ctx.destination);
      src.start(t);
    } catch { /* abaikan */ }
  }

  click() { this.tone(660, 0.06, 'square', 0.06); }
  kick(power = 0.5) {
    this.noise(0.09, 0.12 + power * 0.2, 900);
    this.tone(140 - power * 50, 0.12, 'sine', 0.18, 60);
  }
  pass() { this.tone(440, 0.07, 'triangle', 0.1, 520); }
  whistle(long = false) {
    this.tone(2350, long ? 0.9 : 0.25, 'square', 0.07);
    if (long) setTimeout(() => this.tone(2350, 0.7, 'square', 0.07), 950);
  }
  goalCheer() {
    this.noise(1.6, 0.35, 1000);
    this.tone(523, 0.5, 'triangle', 0.12);
    setTimeout(() => this.tone(659, 0.5, 'triangle', 0.12), 150);
    setTimeout(() => this.tone(784, 0.8, 'triangle', 0.14), 300);
    this.cheerLevel = 1;
  }
  saveCheer() { this.noise(0.7, 0.18, 1400); this.tone(392, 0.3, 'triangle', 0.1); }
  chargeTick(level) { this.tone(300 + level * 500, 0.05, 'sine', 0.05); }
}
