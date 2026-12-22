export class GameAudio {
  private ctx: AudioContext | null = null;
  private crowd: GainNode | null = null;

  unlock(): void {
    if (!this.ctx) {
      this.ctx = new AudioContext();
      this.startCrowd();
    }
    if (this.ctx.state === "suspended") {
      void this.ctx.resume();
    }
  }

  bounce(): void {
    this.blip(180, 0.05, "sine", 0.05);
  }

  pass(): void {
    this.blip(420, 0.06, "triangle", 0.04);
  }

  swish(): void {
    this.noise(0.18, 0.08, 1800);
    this.blip(660, 0.12, "sine", 0.05);
  }

  clank(): void {
    this.blip(240, 0.08, "square", 0.04);
  }

  buzzer(): void {
    this.blip(140, 0.45, "sawtooth", 0.07);
  }

  whistle(): void {
    this.blip(880, 0.16, "square", 0.035);
    this.blip(1240, 0.12, "square", 0.025);
  }

  squeak(): void {
    this.blip(1400, 0.04, "triangle", 0.02);
  }

  cheer(): void {
    this.noise(0.45, 0.07, 500);
    if (this.crowd) this.crowd.gain.setTargetAtTime(0.07, this.ctx?.currentTime ?? 0, 0.05);
    window.setTimeout(() => {
      if (this.crowd && this.ctx) this.crowd.gain.setTargetAtTime(0.03, this.ctx.currentTime, 0.4);
    }, 700);
  }

  dunk(): void {
    this.blip(90, 0.16, "sawtooth", 0.06);
    this.noise(0.12, 0.05, 300);
  }

  private startCrowd(): void {
    if (!this.ctx) return;
    const buffer = this.ctx.createBuffer(1, this.ctx.sampleRate * 2, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i += 1) {
      data[i] = (Math.random() * 2 - 1) * 0.35;
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    src.loop = true;
    const filter = this.ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.value = 420;
    this.crowd = this.ctx.createGain();
    this.crowd.gain.value = 0.03;
    src.connect(filter);
    filter.connect(this.crowd);
    this.crowd.connect(this.ctx.destination);
    src.start();
  }

  private blip(freq: number, dur: number, type: OscillatorType, gain: number): void {
    if (!this.ctx) return;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    g.gain.value = gain;
    g.gain.exponentialRampToValueAtTime(0.0001, this.ctx.currentTime + dur);
    osc.connect(g);
    g.connect(this.ctx.destination);
    osc.start();
    osc.stop(this.ctx.currentTime + dur);
  }

  private noise(dur: number, gain: number, cutoff: number): void {
    if (!this.ctx) return;
    const buffer = this.ctx.createBuffer(1, this.ctx.sampleRate * dur, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i += 1) {
      data[i] = Math.random() * 2 - 1;
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = "highpass";
    filter.frequency.value = cutoff;
    const g = this.ctx.createGain();
    g.gain.value = gain;
    g.gain.exponentialRampToValueAtTime(0.0001, this.ctx.currentTime + dur);
    src.connect(filter);
    filter.connect(g);
    g.connect(this.ctx.destination);
    src.start();
  }
}
