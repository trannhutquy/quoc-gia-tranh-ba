export type TrackKind =
  | "ambient"
  | "heroic"
  | "mystery"
  | "court"
  | "trade"
  | "festival"
  | "storm";

type Track = {
  id: TrackKind;
  nameVi: string;
  pattern: number[];
  chords: number[][];
  bpm: number;
  leadType: OscillatorType;
  padType: OscillatorType;
  leadGain: number;
  padGain: number;
};

const MUSIC_TRACK_KEY = "qgtb_music_track";

// G3-C5 pentatonic-ish scale (frequency in Hz).
const NOTES = [196, 220, 261.63, 293.66, 329.63, 392, 440, 523.25];

const TRACKS: Track[] = [
  {
    id: "ambient",
    nameVi: "Triều đình yên bình",
    pattern: [0, 2, 4, 5, 4, 2, 3, 5, 7, 5, 4, 2, 1, 2, 4, 3],
    chords: [[0, 2, 4], [1, 3, 5], [0, 2, 4], [1, 3, 5]],
    bpm: 80,
    leadType: "sine",
    padType: "triangle",
    leadGain: 0.055,
    padGain: 0.024,
  },
  {
    id: "heroic",
    nameVi: "Khát vọng dựng nước",
    pattern: [0, 4, 7, 4, 5, 4, 2, 4, 0, 4, 7, 5, 4, 2, 1, 2],
    chords: [[0, 4, 7], [1, 4, 6], [0, 3, 5], [1, 4, 6]],
    bpm: 96,
    leadType: "triangle",
    padType: "sawtooth",
    leadGain: 0.05,
    padGain: 0.018,
  },
  {
    id: "mystery",
    nameVi: "Mật lệnh đêm khuya",
    pattern: [0, 1, 3, 1, 5, 3, 1, 0, 4, 5, 7, 5, 3, 1, 0, 1],
    chords: [[0, 3, 5], [0, 2, 5], [1, 3, 6], [0, 3, 5]],
    bpm: 70,
    leadType: "sine",
    padType: "triangle",
    leadGain: 0.05,
    padGain: 0.02,
  },
  {
    id: "court",
    nameVi: "Nghi lễ triều đình",
    pattern: [0, 2, 4, 2, 5, 4, 2, 0, 7, 5, 4, 2, 4, 2, 1, 0],
    chords: [[0, 2, 5], [0, 3, 5], [1, 3, 5], [0, 2, 4]],
    bpm: 84,
    leadType: "triangle",
    padType: "triangle",
    leadGain: 0.055,
    padGain: 0.022,
  },
  {
    id: "trade",
    nameVi: "Chợ búa phồn hoa",
    pattern: [0, 1, 2, 4, 2, 1, 5, 4, 2, 1, 0, 2, 4, 5, 7, 5],
    chords: [[0, 2, 4], [1, 3, 5], [2, 4, 6], [0, 2, 4]],
    bpm: 104,
    leadType: "triangle",
    padType: "triangle",
    leadGain: 0.05,
    padGain: 0.018,
  },
  {
    id: "festival",
    nameVi: "Lễ hội mùa xuân",
    pattern: [0, 2, 4, 7, 4, 5, 4, 2, 0, 2, 5, 7, 5, 4, 2, 0],
    chords: [[0, 2, 5], [0, 3, 5], [1, 4, 6], [0, 2, 5]],
    bpm: 112,
    leadType: "triangle",
    padType: "sine",
    leadGain: 0.05,
    padGain: 0.02,
  },
  {
    id: "storm",
    nameVi: "Gió bão biên cương",
    pattern: [0, 1, 0, 3, 1, 0, 1, 5, 0, 1, 3, 1, 0, 4, 3, 1],
    chords: [[0, 1, 3], [0, 1, 4], [0, 2, 3], [0, 1, 3]],
    bpm: 88,
    leadType: "sawtooth",
    padType: "triangle",
    leadGain: 0.035,
    padGain: 0.022,
  },
];

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let timer: number | null = null;
let started = false;
let step = 0;
let current: Track = loadSavedTrack();

function getCtx(): AudioContext | null {
  if (typeof window === "undefined") return null;
  const Ctor =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;
  if (!ctx) ctx = new Ctor();
  return ctx;
}

function loadSavedTrack(): Track {
  if (typeof window === "undefined") return TRACKS[0];
  try {
    const id = window.localStorage.getItem(MUSIC_TRACK_KEY) as TrackKind | null;
    return TRACKS.find((t) => t.id === id) ?? TRACKS[0];
  } catch {
    return TRACKS[0];
  }
}

function saveTrack(id: TrackKind): void {
  try {
    window.localStorage.setItem(MUSIC_TRACK_KEY, id);
  } catch {
    // ignore storage restriction
  }
}

export type MusicTrackInfo = { id: TrackKind; nameVi: string };

export function getMusicTracks(): MusicTrackInfo[] {
  return TRACKS.map(({ id, nameVi }) => ({ id, nameVi }));
}

export function getCurrentTrack(): MusicTrackInfo {
  return { id: current.id, nameVi: current.nameVi };
}

function playNote(freq: number, when: number, dur: number, vol: number, type: OscillatorType): void {
  if (!ctx || !master) return;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  const filter = ctx.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.value = 2600;
  osc.type = type;
  osc.frequency.setValueAtTime(freq, when);
  gain.gain.setValueAtTime(0.0001, when);
  gain.gain.exponentialRampToValueAtTime(vol, when + 0.035);
  gain.gain.exponentialRampToValueAtTime(0.0001, when + dur);
  osc.connect(filter);
  filter.connect(gain);
  gain.connect(master);
  osc.start(when);
  osc.stop(when + dur + 0.02);
}

function schedule(): void {
  if (!ctx || !master) return;
  const now = ctx.currentTime + 0.02;
  const beat = 60 / current.bpm;
  const idx = current.pattern[step % current.pattern.length];
  const freq = NOTES[idx] ?? NOTES[0];

  // Melody.
  playNote(freq, now, beat * 1.15, current.leadGain, current.leadType);
  // Light shimmer every 8 steps.
  if (step % 8 === 7) playNote(freq * 2, now + 0.02, beat * 0.85, 0.012, "sine");

  // Chord pad every 4 steps.
  if (step % 4 === 0) {
    const chord = current.chords[Math.floor(step / 4) % current.chords.length] ?? current.chords[0];
    chord.forEach((noteIdx, chordIdx) => {
      const bass = (NOTES[noteIdx] ?? NOTES[0]) / (chordIdx === 0 ? 2 : 1);
      playNote(bass, now, beat * 3.6, current.padGain, current.padType);
    });
  }

  step++;
}

function clearTimer(): void {
  if (timer !== null) {
    window.clearInterval(timer);
    timer = null;
  }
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
  const now = c.currentTime;
  master.gain.cancelScheduledValues(now);
  master.gain.setValueAtTime(Math.max(0.0001, master.gain.value), now);
  master.gain.exponentialRampToValueAtTime(0.7, now + 1.2);
  schedule();
  clearTimer();
  timer = window.setInterval(schedule, (60 / current.bpm) * 1000);
}

export function stopMusic(): void {
  if (!ctx || !master) {
    started = false;
    clearTimer();
    return;
  }
  const now = ctx.currentTime;
  try {
    master.gain.cancelScheduledValues(now);
    master.gain.setValueAtTime(Math.max(0.0001, master.gain.value), now);
    master.gain.exponentialRampToValueAtTime(0.0001, now + 0.2);
  } catch {
    // ignore audio errors
  }
  clearTimer();
  started = false;
}

export function syncMusicWithMute(muted: boolean): void {
  if (muted) stopMusic();
  else void startMusic();
}

function isAudioMutedFromStorage(): boolean {
  try {
    return window.localStorage.getItem("qgtb_audio_muted") === "1";
  } catch {
    return false;
  }
}

export async function setMusicTrack(id: TrackKind): Promise<void> {
  const next = TRACKS.find((t) => t.id === id) ?? TRACKS[0];
  const shouldPlay = started || !isAudioMutedFromStorage();
  if (started) stopMusic();
  current = next;
  saveTrack(next.id);
  step = 0;
  // User click is a gesture, so starting here is allowed when not muted.
  if (shouldPlay && !isAudioMutedFromStorage()) await startMusic();
}
