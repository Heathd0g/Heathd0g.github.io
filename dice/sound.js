// Synthesized vintage tabletop Web Audio sound effects (zero external audio files)

class SoundEngine {
  constructor() {
    this.enabled = true;
    this.ctx = null;
  }

  _ensure() {
    if (!this.enabled) return null;
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) this.ctx = new AC();
    }
    if (this.ctx && this.ctx.state === "suspended") this.ctx.resume();
    return this.ctx;
  }

  playDiceRoll() {
    const ctx = this._ensure();
    if (!ctx) return;
    const now = ctx.currentTime;
    // 5 crisp wooden clacks decelerating like dice settling on felt/wood
    const offsets = [0.0, 0.06, 0.13, 0.21, 0.30];
    offsets.forEach((dt, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(520 + (i % 3) * 140 + Math.random() * 80, now + dt);
      osc.frequency.exponentialRampToValueAtTime(160, now + dt + 0.035);
      gain.gain.setValueAtTime(0.16 - i * 0.02, now + dt);
      gain.gain.exponentialRampToValueAtTime(0.001, now + dt + 0.04);
      osc.connect(gain).connect(ctx.destination);
      osc.start(now + dt);
      osc.stop(now + dt + 0.045);
    });
  }

  playBatCrack(big = false) {
    const ctx = this._ensure();
    if (!ctx) return;
    const now = ctx.currentTime;
    // Short filtered noise burst + woody thump
    const buf = ctx.createBuffer(1, ctx.sampleRate * 0.12, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (ctx.sampleRate * 0.018));
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const filt = ctx.createBiquadFilter();
    filt.type = "bandpass";
    filt.frequency.value = big ? 1350 : 1050;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(big ? 0.55 : 0.32, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
    src.connect(filt).connect(gain).connect(ctx.destination);
    src.start(now);
  }

  playHomerOrgan() {
    const ctx = this._ensure();
    if (!ctx) return;
    this.playBatCrack(true);
    const now = ctx.currentTime + 0.12;
    // Classic 6-note ballpark "Charge!" fanfare
    const notes = [
      [392.0, 0.00, 0.11], // G4
      [523.25, 0.12, 0.11], // C5
      [659.25, 0.24, 0.11], // E5
      [783.99, 0.36, 0.20], // G5
      [659.25, 0.58, 0.10], // E5
      [783.99, 0.70, 0.34], // G5
    ];
    for (const [freq, dt, dur] of notes) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sawtooth";
      const filt = ctx.createBiquadFilter();
      filt.type = "lowpass";
      filt.frequency.value = 1800;
      osc.frequency.setValueAtTime(freq, now + dt);
      gain.gain.setValueAtTime(0.11, now + dt);
      gain.gain.exponentialRampToValueAtTime(0.001, now + dt + dur);
      osc.connect(filt).connect(gain).connect(ctx.destination);
      osc.start(now + dt);
      osc.stop(now + dt + dur + 0.02);
    }
  }

  playMittPop() {
    const ctx = this._ensure();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(190, now);
    osc.frequency.exponentialRampToValueAtTime(65, now + 0.08);
    gain.gain.setValueAtTime(0.28, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
    osc.connect(gain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.1);
  }
}

export const sound = new SoundEngine();
