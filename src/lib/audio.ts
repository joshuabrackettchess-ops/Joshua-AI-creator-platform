type Tone = {
  freq: number;
  dur?: number;
  type?: OscillatorType;
  gain?: number;
  slide?: number;
};

let ctx: AudioContext | null = null;
let muted = false;

function context() {
  if (typeof window === "undefined") return null;
  if (!ctx) ctx = new AudioContext();
  if (ctx.state === "suspended") void ctx.resume();
  return ctx;
}

export function setMuted(next: boolean) {
  muted = next;
  if (typeof window !== "undefined") {
    window.localStorage.setItem("lantern-arcade:muted", next ? "1" : "0");
  }
}

export function readMuted() {
  if (typeof window === "undefined") return false;
  return window.localStorage.getItem("lantern-arcade:muted") === "1";
}

export function playTone({
  freq,
  dur = 0.12,
  type = "sine",
  gain = 0.05,
  slide,
}: Tone) {
  if (muted) return;
  const audio = context();
  if (!audio) return;
  const osc = audio.createOscillator();
  const amp = audio.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, audio.currentTime);
  if (slide) osc.frequency.exponentialRampToValueAtTime(slide, audio.currentTime + dur);
  amp.gain.setValueAtTime(gain, audio.currentTime);
  amp.gain.exponentialRampToValueAtTime(0.0001, audio.currentTime + dur);
  osc.connect(amp);
  amp.connect(audio.destination);
  osc.start();
  osc.stop(audio.currentTime + dur);
}

export const sfx = {
  tap: () => playTone({ freq: 520, dur: 0.06, type: "triangle", gain: 0.04 }),
  pickup: () => playTone({ freq: 660, slide: 990, dur: 0.12, type: "sine", gain: 0.05 }),
  hit: () => playTone({ freq: 180, slide: 90, dur: 0.16, type: "sawtooth", gain: 0.04 }),
  clear: () => playTone({ freq: 440, slide: 880, dur: 0.2, type: "triangle", gain: 0.05 }),
  lose: () => playTone({ freq: 220, slide: 70, dur: 0.35, type: "sawtooth", gain: 0.05 }),
  win: () => {
    playTone({ freq: 523, dur: 0.12, type: "triangle", gain: 0.05 });
    window.setTimeout(() => playTone({ freq: 784, dur: 0.18, type: "triangle", gain: 0.05 }), 90);
  },
};
