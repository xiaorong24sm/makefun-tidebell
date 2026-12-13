// Synthesized WebAudio: bell ring (the signature), water ambience, reel clicks,
// tension creak, catch fanfare, and a gentle generative plucked loop per day phase.
export class AudioEngine {
  constructor() {
    this.ctx = null; this.master = null; this.muted = false; this.volume = 0.8;
    this.phase = 0; this.nextNote = 0; this.noteIdx = 0; this.creakOsc = null; this.creakGain = null;
  }
  ensure() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = this.muted ? 0 : this.volume;
    this.master.connect(this.ctx.destination);
    this.startWater();
  }
  setMuted(m) { this.muted = m; if (this.master) this.master.gain.value = m ? 0 : this.volume; }
  setVolume(v) { this.volume = v; if (this.master && !this.muted) this.master.gain.value = v; }

  tone(freq, dur, { type = 'sine', gain = 0.15, slide = 0, delay = 0 } = {}) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime + delay;
    const o = this.ctx.createOscillator(), g = this.ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t + dur);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(gain, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(this.master); o.start(t); o.stop(t + dur + 0.05);
  }
  noise(dur, { gain = 0.12, freq = 800, q = 0.8, delay = 0, sweep = 0 } = {}) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime + delay;
    const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const ch = buf.getChannelData(0);
    for (let i = 0; i < len; i++) ch[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource(); src.buffer = buf;
    const f = this.ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.setValueAtTime(freq, t); f.Q.value = q;
    if (sweep) f.frequency.exponentialRampToValueAtTime(Math.max(60, freq + sweep), t + dur);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f).connect(g).connect(this.master); src.start(t);
  }
  startWater() {
    const len = this.ctx.sampleRate * 2;
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const ch = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) { const w = Math.random() * 2 - 1; last = (last + 0.02 * w) / 1.02; ch[i] = last * 3.2; }
    const src = this.ctx.createBufferSource(); src.buffer = buf; src.loop = true;
    const f = this.ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 420;
    const g = this.ctx.createGain(); g.gain.value = 0.05;
    const lfo = this.ctx.createOscillator(), lg = this.ctx.createGain();
    lfo.frequency.value = 0.09; lg.gain.value = 0.022;
    lfo.connect(lg).connect(g.gain);
    src.connect(f).connect(g).connect(this.master); src.start(); lfo.start();
  }
  // The bell: inharmonic partials, long shimmer. Bigger bells ring lower.
  bell(power = 1) {
    const base = 1180 / Math.sqrt(power);
    [[1, 0.20, 1.6], [2.02, 0.12, 1.1], [2.94, 0.07, 0.7], [4.2, 0.04, 0.45], [0.5, 0.08, 1.9]]
      .forEach(([m, g, d]) => this.tone(base * m, d, { gain: g }));
    this.noise(0.05, { gain: 0.05, freq: 4200, q: 2 });
  }
  cast() { this.noise(0.35, { gain: 0.06, freq: 1600, sweep: -1100 }); }
  splash(big = 1) { this.noise(0.4 * big, { gain: 0.14 * big, freq: 900, sweep: -500 }); this.tone(320, 0.18, { gain: 0.05, slide: -180 }); }
  nibble() { this.tone(880, 0.07, { type: 'triangle', gain: 0.06 }); }
  bite() { this.tone(1560, 0.22, { type: 'triangle', gain: 0.18, slide: 500 }); this.splash(0.8); }
  hook(perfect) {
    this.tone(perfect ? 1320 : 880, 0.16, { type: 'triangle', gain: 0.16 });
    if (perfect) { this.tone(1760, 0.24, { type: 'triangle', gain: 0.14, delay: 0.07 }); this.bell(1.4); }
  }
  reelClick() { this.noise(0.03, { gain: 0.045, freq: 2600, q: 3 }); }
  surgeWarn(big) { const f = big ? 392 : 520; this.tone(f, 0.14, { type: 'square', gain: 0.045 }); this.tone(f, 0.14, { type: 'square', gain: 0.045, delay: 0.18 }); if (big) this.tone(f, 0.16, { type: 'square', gain: 0.05, delay: 0.36 }); }
  feint() { this.tone(660, 0.12, { type: 'triangle', gain: 0.05, slide: -260 }); } // fake-out: pitch falls away
  snap() { this.noise(0.12, { gain: 0.2, freq: 3200, q: 1 }); this.tone(220, 0.4, { gain: 0.12, slide: -140 }); }
  coin() { this.tone(1568, 0.1, { type: 'triangle', gain: 0.1 }); this.tone(2093, 0.22, { type: 'triangle', gain: 0.1, delay: 0.07 }); }
  fanfare(legendary) {
    [523, 659, 784, 1047].forEach((f, i) => this.tone(f, 0.34, { type: 'triangle', gain: 0.13, delay: i * 0.09 }));
    if (legendary) { this.bell(2); [1319, 1568].forEach((f, i) => this.tone(f, 0.5, { type: 'triangle', gain: 0.12, delay: 0.4 + i * 0.12 })); }
  }
  ui() { this.tone(740, 0.06, { type: 'triangle', gain: 0.05 }); }
  // Rising creak while the line is loaded; call every frame with tension 0..100.
  creak(tension, holding) {
    if (!this.ctx) return;
    if (!this.creakOsc) {
      this.creakOsc = this.ctx.createOscillator(); this.creakOsc.type = 'sawtooth';
      const f = this.ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 700; f.Q.value = 6;
      this.creakGain = this.ctx.createGain(); this.creakGain.gain.value = 0;
      this.creakOsc.connect(f).connect(this.creakGain).connect(this.master);
      this.creakOsc.start();
    }
    const t = this.ctx.currentTime;
    const target = holding && tension > 45 ? Math.min(0.05, (tension - 45) / 900) : 0;
    this.creakGain.gain.setTargetAtTime(target, t, 0.06);
    this.creakOsc.frequency.setTargetAtTime(90 + tension * 2.4, t, 0.06);
  }
  // Generative plucked loop; scale/mood shifts with the day phase.
  musicTick(now) {
    if (!this.ctx || this.muted) return;
    if (now < this.nextNote) return;
    const scales = [
      [262, 294, 330, 392, 440, 523],       // dawn: warm pentatonic
      [294, 330, 370, 440, 494, 587],       // noon: brighter
      [247, 294, 330, 370, 440, 494],       // dusk: wistful
      [220, 262, 294, 349, 392, 440],       // night: low and sparse
    ];
    const scale = scales[this.phase] || scales[0];
    const step = [0, 2, 4, 3, 5, 4, 2, 1, 0, 2, 3, 4, 5, 3, 2, 1][this.noteIdx % 16];
    this.noteIdx++;
    const sparse = this.phase === 3 ? 0.55 : 0.8;
    if (Math.random() < sparse) {
      this.tone(scale[step % scale.length], 0.9, { type: 'triangle', gain: 0.045 });
      if (this.noteIdx % 8 === 0) this.tone(scale[0] / 2, 1.8, { type: 'sine', gain: 0.05 });
    }
    this.nextNote = now + (this.phase === 3 ? 0.62 : 0.46);
  }
}
