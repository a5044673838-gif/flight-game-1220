// audio.js — generated WebAudio: engine hum, ring chime, thermal shimmer, thud.
export class SurveyAudio {
  constructor() { this.ctx = null; this.muted = false; this.engine = null; }
  ensure() {
    if (this.ctx || typeof AudioContext === "undefined") return;
    this.ctx = new AudioContext();
    const osc = this.ctx.createOscillator(), gain = this.ctx.createGain();
    osc.type = "sawtooth"; osc.frequency.value = 72; gain.gain.value = 0.0;
    const filter = this.ctx.createBiquadFilter();
    filter.type = "lowpass"; filter.frequency.value = 420;
    osc.connect(filter).connect(gain).connect(this.ctx.destination);
    osc.start();
    this.engine = { osc, gain };
  }
  setEngine(throttle, speed, flying) {
    if (!this.ctx || !this.engine) return;
    const t = this.ctx.currentTime;
    this.engine.osc.frequency.setTargetAtTime(58 + throttle * 74 + speed * 0.12, t, 0.08);
    this.engine.gain.gain.setTargetAtTime(this.muted || !flying ? 0 : 0.018 + throttle * 0.03, t, 0.1);
  }
  tone(freq, dur, type = "sine", vol = 0.12, when = 0) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime + when;
    const o = this.ctx.createOscillator(), g = this.ctx.createGain();
    o.type = type; o.frequency.value = freq;
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(this.ctx.destination);
    o.start(t); o.stop(t + dur + 0.02);
  }
  ring() { this.tone(880, 0.35); this.tone(1318, 0.5, "sine", 0.1, 0.09); }
  thermal() { this.tone(523, 0.6, "triangle", 0.06); this.tone(784, 0.7, "triangle", 0.05, 0.12); }
  thud() { this.tone(72, 0.4, "square", 0.16); }
  win() { [523, 659, 784, 1046].forEach((f, i) => this.tone(f, 0.55, "triangle", 0.11, i * 0.14)); }
  lose() { [392, 330, 262].forEach((f, i) => this.tone(f, 0.6, "triangle", 0.11, i * 0.18)); }
  toggleMute() { this.muted = !this.muted; return this.muted; }
}
