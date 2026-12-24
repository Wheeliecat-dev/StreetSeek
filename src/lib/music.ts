import { useEffect, useSyncExternalStore } from 'react';
import { connect, isMuted, noiseBuffer, onSoundChange } from './sound';
import { TUNES, type Tune } from './tunes';

/** Plays the tunes in the menus, with the Web Audio API and without audio files. */
const VOLUME = 0.16;
/** Far enough ahead that a busy page does not interrupt the music. */
const AHEAD_S = 1;
const CHECK_MS = 200;
/** After a game its own fanfare comes first. */
const REST_MS = 2500;
/** The first click of a visit may start a game. Then the music should not begin at all. */
const FIRST_CLICK_MS = 1200;

export interface Note { at: number; length: number; name: string }

/** Reads one bar. Times are parts of the bar. */
export function readBar(bar: string): Note[] {
  const steps = bar.trim().split(/\s+/);
  const notes: Note[] = [];
  let held: Note | undefined;
  steps.forEach((name, i) => {
    if (name === '-') {
      if (held) held.length += 1 / steps.length;
      return;
    }
    held = name === '.' ? undefined : { at: i / steps.length, length: 1 / steps.length, name };
    if (held) notes.push(held);
  });
  return notes;
}

const LETTERS = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const frequency = (midi: number) => 440 * 2 ** ((midi - 69) / 12);
const melodyNote = (name: string) => LETTERS.indexOf(name.slice(0, -1)) + 12 * (Number(name.at(-1)) + 1);

/** The lowest note with this letter from `lowest` up. */
const above = (lowest: number, letter: string) => lowest + (LETTERS.indexOf(letter) - lowest % 12 + 12) % 12;
const ARPEGGIO_LOWEST = 55;
const BASS_LOWEST = 40;
/** Half steps from the root, by what follows its letter. */
const CHORDS: Record<string, number[]> = { '': [0, 4, 7, 12], m: [0, 3, 7, 12], m7: [0, 3, 7, 10], maj7: [0, 4, 7, 11] };
const BASS_STEPS: Record<string, number> = { 1: 0, 5: 7, 8: 12 };

/** A A B A */
const barsOf = ({ a, b }: Tune, voice: 'melody' | 'chords') => [a, a, b, a].flatMap((part) => part[voice].split('|'));

/** What is playing now. Every start gets its own output, so that a stop silences all notes already planned. */
let stage: { output: GainNode; timer: number } | null = null;
let tune = Math.floor(Math.random() * TUNES.length);
let bar = 0;

/** The tune that can be heard, or would be. The next one is planned a moment before it sounds. */
let heard = tune;
const listeners = new Set<() => void>();
function show(index: number): void {
  heard = index;
  listeners.forEach((listener) => listener());
}
export const useTuneName = (): string => useSyncExternalStore(
  (listener) => {
    listeners.add(listener);
    return () => void listeners.delete(listener);
  },
  () => TUNES[heard].name,
);

const waves = new Map<number, PeriodicWave>();
/** A pulse wave of any width. The Web Audio API itself only has the square. */
function pulse(context: AudioContext, width: number): PeriodicWave {
  const known = waves.get(width);
  if (known) return known;
  const real = Float32Array.from({ length: 64 }, (_, n) => (n ? (2 / (n * Math.PI)) * Math.sin(n * Math.PI * width) : 0));
  const wave = context.createPeriodicWave(real, new Float32Array(real.length));
  waves.set(width, wave);
  return wave;
}

interface Voice { /** Without one it is a triangle, like the bass of a console. */ wave?: PeriodicWave; gain: number; /** Volume at the end of a note, as a part of the start. */ fade: number }

function sound(context: AudioContext, output: AudioNode, { wave, gain, fade }: Voice, midi: number, start: number, length: number): void {
  const source = context.createOscillator();
  if (wave) source.setPeriodicWave(wave);
  else source.type = 'triangle';
  source.frequency.value = frequency(midi);
  const volume = context.createGain();
  // Tiny ramps at both ends: without them every note clicks.
  volume.gain.setValueAtTime(0, start);
  volume.gain.linearRampToValueAtTime(gain, start + 0.004);
  volume.gain.linearRampToValueAtTime(gain * fade, start + length - 0.012);
  volume.gain.linearRampToValueAtTime(0, start + length);
  source.connect(volume).connect(output);
  source.start(start);
  source.stop(start + length);
}

function drum(context: AudioContext, output: AudioNode, name: string, start: number): void {
  const volume = context.createGain();
  volume.connect(output);
  if (name === 'k') {
    const source = context.createOscillator();
    source.type = 'triangle';
    source.frequency.setValueAtTime(170, start);
    source.frequency.exponentialRampToValueAtTime(45, start + 0.1);
    volume.gain.setValueAtTime(0.9, start);
    volume.gain.linearRampToValueAtTime(0, start + 0.13);
    source.connect(volume);
    source.start(start);
    source.stop(start + 0.13);
    return;
  }
  const [rate, gain, length] = name === 's' ? [0.35, 0.3, 0.12] : [1, 0.09, 0.035];
  const source = context.createBufferSource();
  source.buffer = noiseBuffer;
  // Slowed down, the noise gets the grain of an old console.
  source.playbackRate.value = rate;
  volume.gain.setValueAtTime(gain, start);
  volume.gain.exponentialRampToValueAtTime(0.001, start + length);
  source.connect(volume);
  source.start(start, Math.random() * 0.5);
  source.stop(start + length);
}

function planBar(context: AudioContext, output: AudioNode, melody: AudioNode, song: Tune, index: number, start: number, seconds: number): void {
  const lead: Voice = { wave: pulse(context, song.width), gain: 0.34, fade: 0.45 };
  for (const { at, length, name } of readBar(barsOf(song, 'melody')[index])) {
    sound(context, melody, lead, melodyNote(name), start + at * seconds, length * seconds * 0.94);
  }

  const chords = readBar(barsOf(song, 'chords')[index]);
  const chordAt = (at: number) => {
    const { name } = chords.findLast((c) => c.at <= at + 1e-6)!;
    const [, root, kind] = name.match(/^([A-G]#?)(.*)$/)!;
    return { root, notes: CHORDS[kind] };
  };
  const soft: Voice = { wave: pulse(context, 0.5), gain: 0.085, fade: 0.3 };
  for (const { at, length, name } of readBar(song.arpeggio)) {
    const { root, notes } = chordAt(at);
    sound(context, output, soft, above(ARPEGGIO_LOWEST, root) + notes[Number(name)], start + at * seconds, length * seconds * 0.9);
  }
  const low: Voice = { gain: 0.5, fade: 0.8 };
  for (const { at, length, name } of readBar(song.bass)) {
    sound(context, output, low, above(BASS_LOWEST, chordAt(at).root) + BASS_STEPS[name], start + at * seconds, length * seconds * 0.92);
  }
  for (const { at, name } of readBar(song.drums)) drum(context, output, name, start + at * seconds);
}

function start(): void {
  const context = connect();
  if (context.state !== 'running') void context.resume().catch(() => {});
  const output = context.createGain();
  output.gain.value = 0;
  output.gain.setTargetAtTime(VOLUME, context.currentTime, 0.25);
  output.connect(context.destination);
  // The melody comes back softly, like the echo old games made with their second voice.
  const melody = context.createGain();
  const echo = context.createDelay(1);
  const echoVolume = context.createGain();
  echoVolume.gain.value = 0.22;
  melody.connect(output);
  melody.connect(echo).connect(echoVolume).connect(output);

  let next = context.currentTime + 0.1;
  const plan = () => {
    // After the computer slept, or a very long pause of the page.
    if (next < context.currentTime) next = context.currentTime + 0.1;
    while (next < context.currentTime + AHEAD_S) {
      const song = TUNES[tune];
      const seconds = (song.beats * 60) / song.tempo;
      echo.delayTime.setValueAtTime(45 / song.tempo, next);
      planBar(context, output, melody, song, bar, next, seconds);
      if (bar === 0) {
        const index = tune;
        setTimeout(() => { if (stage === mine) show(index); }, (next - context.currentTime) * 1000);
      }
      next += seconds;
      bar++;
      if (bar === barsOf(song, 'chords').length) {
        bar = 0;
        tune = (tune + 1) % TUNES.length;
        // A breath between two tunes.
        next += 1.2;
      }
    }
  };
  const mine = stage = { output, timer: window.setInterval(plan, CHECK_MS) };
  show(tune);
  plan();
}

function stop(): void {
  const { output, timer } = stage!;
  stage = null;
  clearInterval(timer);
  output.gain.cancelScheduledValues(0);
  output.gain.setTargetAtTime(0, output.context.currentTime, 0.12);
  setTimeout(() => output.disconnect(), 1000);
}

export function nextTune(): void {
  tune = (heard + 1) % TUNES.length;
  bar = 0;
  show(tune);
  if (!stage) return;
  stop();
  start();
}

let wanted = false;
let restUntil = 0;

function update(): void {
  // Browsers block sound until the visitor has clicked or typed something.
  const audible = wanted && !isMuted() && !document.hidden && navigator.userActivation?.hasBeenActive !== false;
  try {
    if (audible && !stage) start();
    else if (!audible && stage) stop();
  } catch {
    // Without audio support the menus are simply silent.
  }
}

function wake(): void {
  if (!wanted) return;
  try {
    // Safari only allows this during the click itself.
    void connect().resume().catch(() => {});
  } catch {
    return;
  }
  if (!stage) setTimeout(update, FIRST_CLICK_MS);
}

/** Plays music as long as it is on and nobody is playing a game. */
export function useMenuMusic(on: boolean, playing: boolean): void {
  useEffect(() => {
    if (!on) return;
    const events = ['click', 'keydown'] as const;
    events.forEach((name) => document.addEventListener(name, wake, { capture: true }));
    document.addEventListener('visibilitychange', update);
    const forget = onSoundChange(update);
    return () => {
      events.forEach((name) => document.removeEventListener(name, wake, { capture: true }));
      document.removeEventListener('visibilitychange', update);
      forget();
    };
  }, [on]);

  useEffect(() => {
    if (playing) return () => { restUntil = performance.now() + REST_MS; };
    if (!on) return;
    const timer = setTimeout(() => { wanted = true; update(); }, Math.max(0, restUntil - performance.now()));
    return () => {
      clearTimeout(timer);
      wanted = false;
      update();
    };
  }, [on, playing]);
}
