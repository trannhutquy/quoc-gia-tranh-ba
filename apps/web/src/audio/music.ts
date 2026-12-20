let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let timer: number | null = null;
let started = false;
let step = 0;

const NOTES = [196, 220, 261.63, 293.66, 329.63, 392, 440, 523.25]; // G3-C5 pentatonic-ish
const PATTERN = [0, 2, 4, 5, 4, 2, 3, 5, 7, 5, 4, 2, 1, 2, 4, 3];

function getCtx(): AudioContext | null {
  if (typeof window === "undefined") return null;
  const Ctor =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;
  if (!ctx) ctx = new Ctor();
  return ctx;
}

function playNote(freq: number, when: number, dur: number, vol: number, type: OscillatorType) {
  if (!ctx || !master) return;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  const filter = ctx.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.value = 2400;
  osc.type = type;
  osc.frequency.setValueAtTime(freq, when);
  gain.gain.setValueAtTime(0.0001, when);
  gain.gain.exponentialRampToValueAtTime(vol, when + 0.03);
  gain.gain.exponentialRampToValueAtTime(0.0001, when + dur);
  osc.connect(filter);
  filter.connect(gain);
  gain.connect(master);
  osc.start(when);
  osc.stop(when + dur + 0.02);
}

function schedule() {
  if (!ctx || !master) return;
  const now = ctx.currentTime;
  // gentle arpeggio
  const idx = PATTERN[step % PATTERN.length];
  const freq = NOTES[idx];
  playNote(freq, now + 0.01, 0.9, 0.035, "sine");
  // soft harmony every 4 steps
  if (step % 4 === 0) {
    const bass = NOTES[[0, 2, 1, 2][Math.floor(step / 4) % 4]] / 2;
    playNote(bass, now + 0.01, 1.8, 0.02, "triangle");
  }
  // airy shimmer occasionally
  if (step % 8 === 7) {
    playNote(freq * 2, now + 0.02, 0.7, 0.01, "sine");
  }
  step++;
}

export function isMusicStarted(): boolean {
  return started;
}

export async function startMusic(): Promise<void> {
  if (started) return;
  const c = getCtx();
  if (!c) return;
  try {
    if (c.state === "suspended") await c.resume();
  } catch {
    return;
  }
  if (!master) {
    master = c.createGain();
    master.gain.value = 0.0001;
    master.connect(c.destination);
  }
  started = true;
  step = 0;
  // fade in
  const now = c.currentTime;
  master.gain.cancelScheduledValues(now);
  master.gain.setValueAtTime(0.0001, now);
  master.gain.exponentialRampToValueAtTime(0.7, now + 1.2);
  schedule();
  timer = window.setInterval(schedule, 750);
}

export function stopMusic(): void {
  if (!ctx || !master) {
    started = false;
    if (timer) { window.clearInterval(timer); timer = null; }
    return;
  }
  const now = ctx.currentTime;
  try {
    master.gain.cancelScheduledValues(now);
    master.gain.setValueAtTime(Math.max(0.0001, master.gain.value), now);
    master.gain.exponentialRampToValueAtTime(0.0001, now + 0.2);
  } catch {}
  if (timer) {
    window.clearInterval(timer);
    timer = null;
  }
  started = false;
}

export function syncMusicWithMute(muted: boolean): void {
  if (muted) stopMusic();
  else void startMusic();
}
