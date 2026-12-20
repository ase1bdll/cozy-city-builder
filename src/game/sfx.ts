/** Лёгкие звуки и фоновая музыка на WebAudio — без внешних файлов. */
class Sfx {
  ctx: AudioContext | null = null;
  sound = true; music = true; private mt = 0; private started = false; private master!: GainNode;
  init() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    try { this.ctx = new (window.AudioContext || (window as any).webkitAudioContext)(); this.master = this.ctx.createGain(); this.master.gain.value = 0.5; this.master.connect(this.ctx.destination); } catch { this.ctx = null; return; }
    if (!this.started) { this.started = true; this.loop(); }
  }
  private tone(freq: number, t0: number, dur: number, vol: number, type: OscillatorType = 'sine', dest?: AudioNode) {
    if (!this.ctx) return; const o = this.ctx.createOscillator(), g = this.ctx.createGain();
    o.type = type; o.frequency.value = freq; g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(vol, t0 + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g); g.connect(dest || this.master); o.start(t0); o.stop(t0 + dur + 0.05);
  }
  play(name: 'click' | 'build' | 'coin' | 'levelup' | 'error' | 'remove' | 'quest') {
    if (!this.sound || !this.ctx) return; const t = this.ctx.currentTime;
    switch (name) {
      case 'click': this.tone(660, t, 0.08, 0.12, 'triangle'); break;
      case 'build': this.tone(330, t, 0.12, 0.2, 'triangle'); this.tone(494, t + 0.07, 0.16, 0.18, 'triangle'); this.tone(659, t + 0.14, 0.2, 0.16, 'triangle'); break;
      case 'coin': this.tone(988, t, 0.1, 0.16, 'square'); this.tone(1319, t + 0.07, 0.25, 0.14, 'square'); break;
      case 'quest': [523, 659, 784].forEach((f, i) => this.tone(f, t + i * 0.08, 0.25, 0.15, 'triangle')); break;
      case 'levelup': [523, 659, 784, 1047, 1319].forEach((f, i) => this.tone(f, t + i * 0.11, 0.5, 0.18, 'triangle')); break;
      case 'error': this.tone(180, t, 0.18, 0.18, 'sawtooth'); break;
      case 'remove': this.tone(300, t, 0.1, 0.16, 'triangle'); this.tone(200, t + 0.08, 0.16, 0.16, 'triangle'); break;
    }
  }
  private loop = () => {
    setTimeout(this.loop, 1700);
    if (!this.ctx || !this.music || this.ctx.state !== 'running') return;
    const sc = [261.6, 293.7, 329.6, 392, 440, 523.3, 587.3];
    const t = this.ctx.currentTime, base = sc[Math.floor(Math.random() * 5)], chord = this.mt++ % 4 === 0;
    this.tone(base, t, 2.4, 0.035, 'sine'); if (chord) { this.tone(base * 1.5, t + 0.05, 2.4, 0.025, 'sine'); this.tone(base * 2, t + 0.9, 1.8, 0.02, 'sine'); }
    if (Math.random() < 0.5) this.tone(sc[Math.floor(Math.random() * 7)] * 2, t + 0.6, 1.4, 0.022, 'triangle');
  };
}
export const sfx = new Sfx();
