import { useSyncExternalStore } from 'react';

/**
 * Every sound is made here with the Web Audio API, so there are no audio files to load or license.
 * Any element can carry data-sound to replace the normal click, or data-sound="none" to stay silent.
 */
const KEY = 'streetseek.sound';
const MUTED_KEY = 'streetseek.muted';
const VOLUME = 0.5;
/** Several parts of the screen may ask for the same sound at once. */
const MIN_GAP_MS = 60;

interface Tone { at?: number; from: number; to?: number; length: number; gain: number; type?: OscillatorType }
interface Noise { at?: number; frequency: number; q?: number; length: number; gain: number }

let context: AudioContext | null = null;
let output: GainNode;
/** One second of noise. Exists after connect(). */
export let noiseBuffer: AudioBuffer;

/** The one audio context of the page, made on first use. */
export function connect(): AudioContext {
  if (context) return context;
  context = new AudioContext();
  output = context.createGain();
  output.gain.value = isSoundOn() ? VOLUME : 0;
  // Keeps sounds that overlap from distorting.
  output.connect(context.createDynamicsCompressor()).connect(context.destination);
  noiseBuffer = context.createBuffer(1, context.sampleRate, context.sampleRate);
  const samples = noiseBuffer.getChannelData(0);
  for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
  return context;
}

/** Where other sounds of the game go in, so that the volume and the mute count for them too. Exists after connect(). */
export const outlet = (): AudioNode => output;

/** A quick attack and a natural fade. */
function envelope(audio: AudioContext, start: number, length: number, gain: number): GainNode {
  const node = audio.createGain();
  node.gain.setValueAtTime(0.0001, start);
  node.gain.exponentialRampToValueAtTime(gain, start + 0.003);
  node.gain.exponentialRampToValueAtTime(0.0001, start + length);
  node.connect(output);
  return node;
}

function tone({ at = 0, from, to = from, length, gain, type = 'sine' }: Tone): void {
  const audio = connect();
  const start = audio.currentTime + at;
  const source = audio.createOscillator();
  source.type = type;
  source.frequency.setValueAtTime(from, start);
  source.frequency.exponentialRampToValueAtTime(to, start + length * 0.6);
  source.connect(envelope(audio, start, length, gain));
  source.start(start);
  source.stop(start + length);
}

function noise({ at = 0, frequency, q = 1, length, gain }: Noise): void {
  const audio = connect();
  const start = audio.currentTime + at;
  const source = audio.createBufferSource();
  source.buffer = noiseBuffer;
  const filter = audio.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = frequency;
  filter.Q.value = q;
  source.connect(filter).connect(envelope(audio, start, length, gain));
  source.start(start, Math.random() * 0.5, length);
}

/** A soft mallet note: the pitch, and a short overtone for the strike. */
function bell(from: number, at: number, length = 0.5, gain = 0.3): void {
  tone({ at, from, length, gain, type: 'triangle' });
  tone({ at, from: from * 4, length: length * 0.25, gain: gain * 0.25 });
}

const C5 = 523.25, E5 = 659.25, G5 = 783.99, A5 = 880, C6 = 1046.5, E6 = 1318.5, G6 = 1568;

const SOUNDS = {
  click: () => {
    const pitch = 0.96 + Math.random() * 0.08;
    tone({ from: 520 * pitch, to: 880 * pitch, length: 0.12, gain: 0.45 });
    noise({ frequency: 2600, length: 0.03, gain: 0.4 });
  },
  pin: () => {
    tone({ from: 900, to: 300, length: 0.18, gain: 0.8 });
    noise({ frequency: 1500, length: 0.05, gain: 0.7 });
  },
  lock: () => {
    noise({ frequency: 1900, q: 2, length: 0.03, gain: 0.35 });
    tone({ from: 330, to: 495, length: 0.12, gain: 0.32, type: 'triangle' });
    tone({ at: 0.08, from: 660, length: 0.2, gain: 0.28, type: 'triangle' });
  },
  start: () => {
    bell(G5, 0, 0.3, 0.2);
    bell(C6, 0.11, 0.5, 0.22);
  },
  tick: () => {
    noise({ frequency: 2800, q: 3, length: 0.06, gain: 1.6 });
    tone({ from: 1100, length: 0.08, gain: 0.4 });
  },
  /** The other player locked in. */
  rival: () => {
    tone({ from: 440, to: 660, length: 0.12, gain: 0.3 });
    tone({ at: 0.11, from: 660, to: 990, length: 0.16, gain: 0.3 });
  },
  /** Two players meet: a rush of air, a thud and a bright chord. */
  versus: () => {
    noise({ frequency: 900, q: 0.7, length: 0.35, gain: 0.7 });
    tone({ from: 150, to: 48, length: 0.5, gain: 0.9 });
    [C5, G5, C6].forEach((note) => bell(note, 0.05, 0.9, 0.17));
  },
  great: () => [C5, E5, G5, C6, E6].forEach((note, i) => bell(note, i * 0.085, i === 4 ? 0.9 : 0.4)),
  good: () => [C5, E5, G5].forEach((note, i) => bell(note, i * 0.1, i === 2 ? 0.6 : 0.35, 0.26)),
  miss: () => {
    tone({ from: 392, to: 370, length: 0.25, gain: 0.26, type: 'triangle' });
    tone({ at: 0.19, from: 311, to: 262, length: 0.45, gain: 0.26, type: 'triangle' });
  },
  finish: () => {
    [G5, C6, G5].forEach((note, i) => bell(note, i * 0.13, 0.35, 0.24));
    [C5, E5, G5, C6].forEach((note) => bell(note, 0.42, 1.1, 0.16));
  },
  win: () => {
    [C5, C5, E5, G5].forEach((note, i) => bell(note, i * 0.11, 0.3, 0.26));
    [C5, G5, C6, E6].forEach((note) => bell(note, 0.48, 1.4, 0.17));
    for (let i = 0; i < 9; i++) noise({ at: 0.5 + i * 0.07, frequency: 5000 + (i % 3) * 1200, q: 3, length: 0.09, gain: 0.12 });
  },
  /** Waits until the sound of the result is over. */
  badge: () => [A5, E6, G6].forEach((note, i) => bell(note, 1 + i * 0.07, 0.6, 0.16)),
};

export type Sound = keyof typeof SOUNDS;

function load(key: string, standard: 'on' | 'off'): boolean {
  try {
    return (localStorage.getItem(key) ?? standard) === 'on';
  } catch {
    return standard === 'on';
  }
}
function save(key: string, on: boolean): void {
  try {
    localStorage.setItem(key, on ? 'on' : 'off');
  } catch {
    // Storage may be blocked. The choice then lasts until the page closes.
  }
}

/** The sounds of the game itself. The music has its own setting. */
let enabled = load(KEY, 'on');
/** Silences the game and the music, and leaves both settings as they are. */
let muted = load(MUTED_KEY, 'off');
const listeners = new Set<() => void>();
const lastPlayed = new Map<Sound, number>();

export function play(sound: Sound): void {
  // Browsers block sound until the visitor has clicked or typed something.
  if (!isSoundOn() || document.hidden || navigator.userActivation?.hasBeenActive === false) return;
  const now = performance.now();
  if (now - (lastPlayed.get(sound) ?? -Infinity) < MIN_GAP_MS) return;
  lastPlayed.set(sound, now);
  try {
    if (connect().state !== 'running') void context!.resume().catch(() => {});
    SOUNDS[sound]();
  } catch {
    // Without audio support the game is simply silent.
  }
}

function changed(): void {
  if (context) output.gain.value = isSoundOn() ? VOLUME : 0;
  listeners.forEach((listener) => listener());
}
export function setMuted(on: boolean): void {
  muted = on;
  save(MUTED_KEY, on);
  changed();
}
/** Whoever turns the sound on wants to hear it, so that also ends the mute. */
export function setSoundOn(on: boolean): void {
  enabled = on;
  save(KEY, on);
  if (on && muted) setMuted(false);
  else changed();
}

export const isMuted = (): boolean => muted;
/** Whether the game can be heard. */
export const isSoundOn = (): boolean => enabled && !muted;
export function onSoundChange(listener: () => void): () => void {
  listeners.add(listener);
  return () => void listeners.delete(listener);
}
export const useSoundOn = (): boolean => useSyncExternalStore(onSoundChange, isSoundOn);
export const useMuted = (): boolean => useSyncExternalStore(onSoundChange, isMuted);
/** The setting itself, which a mute does not change. */
export const useGameSounds = (): boolean => useSyncExternalStore(onSoundChange, () => enabled);

/** Gives every button and link its click, including ones added later. */
export function listenForClicks(): void {
  document.addEventListener('click', (e) => {
    const target = (e.target as Element).closest<HTMLElement>('[data-sound], button, a[href], input[type="radio"]');
    const sound = target?.dataset.sound ?? 'click';
    if (target && sound in SOUNDS) play(sound as Sound);
  }, { capture: true });
}
