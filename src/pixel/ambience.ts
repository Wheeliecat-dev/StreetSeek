import { useSyncExternalStore } from 'react';
import { connect, isSoundOn, onSoundChange, outlet, setSoundOn } from '../lib/sound';

/**
 * What you hear in a pixel city. Like the other sounds of the game it is all
 * made here, so there are no recordings to load or license. A place has beds,
 * which go on all the time, and calls, which come every now and then from
 * somewhere around you. They fit the scene, so they are a small clue, and the
 * result names them for whoever plays without sound.
 */
type Audio = BaseAudioContext;
interface Bed { name: string; start: (audio: Audio, out: AudioNode) => AudioScheduledSourceNode[] }
/** every: seconds between two calls, at least and at most. */
interface Call { name: string; every: [number, number]; make: (audio: Audio, out: AudioNode, at: number) => void }

// ---------------------------------------------------------------- building blocks

const noises = new WeakMap<Audio, AudioBuffer>();
/** Six seconds of soft noise, long enough not to hear it repeat. */
function noiseOf(audio: Audio): AudioBuffer {
  let buffer = noises.get(audio);
  if (buffer) return buffer;
  buffer = audio.createBuffer(1, audio.sampleRate * 6, audio.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  noises.set(audio, buffer);
  return buffer;
}

/** Noise in a band around a pitch, that swells and fades. */
function hiss(audio: Audio, out: AudioNode, type: BiquadFilterType, pitch: number, gain: number, swell = 0, seconds = 8): AudioScheduledSourceNode[] {
  const source = audio.createBufferSource();
  source.buffer = noiseOf(audio);
  source.loop = true;
  const filter = audio.createBiquadFilter();
  filter.type = type;
  filter.frequency.value = pitch;
  const level = audio.createGain();
  level.gain.value = gain;
  source.connect(filter).connect(level).connect(out);
  source.start(0, Math.random() * 5);
  if (!swell) return [source];
  const wave = audio.createOscillator();
  wave.frequency.value = 1 / seconds;
  const depth = audio.createGain();
  depth.gain.value = gain * swell;
  wave.connect(depth).connect(level.gain);
  wave.start();
  return [source, wave];
}

interface Note { at: number; pitch: number; to?: number; length: number; gain: number; type?: OscillatorType; soft?: boolean }
/** soft notes swell like a breath. The others are struck, and fade. */
function note(audio: Audio, out: AudioNode, { at, pitch, to = pitch, length, gain, type = 'sine', soft }: Note): OscillatorNode {
  const source = audio.createOscillator();
  source.type = type;
  source.frequency.setValueAtTime(pitch, at);
  if (to !== pitch) source.frequency.exponentialRampToValueAtTime(to, at + length);
  const level = audio.createGain();
  level.gain.setValueAtTime(0.0001, at);
  level.gain.exponentialRampToValueAtTime(gain, at + (soft ? length * 0.3 : 0.004));
  if (soft) level.gain.setValueAtTime(gain, at + length * 0.7);
  level.gain.exponentialRampToValueAtTime(0.0001, at + length);
  source.connect(level).connect(out);
  source.start(at);
  source.stop(at + length + 0.02);
  return source;
}
/** A short burst of noise: a drum, a clack or a splash. */
function burst(audio: Audio, out: AudioNode, at: number, pitch: number, length: number, gain: number, q = 1): void {
  const source = audio.createBufferSource();
  source.buffer = noiseOf(audio);
  const filter = audio.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = pitch;
  filter.Q.value = q;
  const level = audio.createGain();
  level.gain.setValueAtTime(0.0001, at);
  level.gain.exponentialRampToValueAtTime(gain, at + 0.004);
  level.gain.exponentialRampToValueAtTime(0.0001, at + length);
  source.connect(filter).connect(level).connect(out);
  source.start(at, Math.random() * 4, length + 0.02);
}
/** A struck bell: tones that are not quite in tune with each other. */
function strike(audio: Audio, out: AudioNode, at: number, pitch: number, length: number, gain: number): void {
  for (const [ratio, share, last] of [[1, 1, 1], [2.02, 0.6, 0.7], [2.76, 0.4, 0.5], [5.4, 0.2, 0.2]]) {
    note(audio, out, { at, pitch: pitch * ratio, length: length * last, gain: gain * share });
  }
}
/** Lets only the middle through, as if it comes from far away or from a small speaker. */
function muffled(audio: Audio, out: AudioNode, pitch: number): AudioNode {
  const filter = audio.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = pitch;
  filter.connect(out);
  return filter;
}
/** The notes of a tune, one after another: [half tones above the pitch, length]. */
function tune(audio: Audio, out: AudioNode, at: number, pitch: number, steps: [number, number][], sound: Omit<Note, 'at' | 'pitch' | 'length'>): void {
  let start = at;
  for (const [step, length] of steps) {
    note(audio, out, { ...sound, at: start, pitch: pitch * 2 ** (step / 12), length: length * 1.05 });
    start += length;
  }
}
const some = (low: number, high: number) => low + Math.random() * (high - low);
const one = <T,>(list: T[]): T => list[Math.floor(Math.random() * list.length)];

// ---------------------------------------------------------------- the sounds

const BEDS = {
  traffic: { name: 'traffic', start: (a, o) => [...hiss(a, o, 'lowpass', 170, 0.5, 0.4, 11), ...hiss(a, o, 'bandpass', 700, 0.03, 0.6, 7)] },
  street: { name: 'a quiet street', start: (a, o) => hiss(a, o, 'lowpass', 230, 0.18, 0.4, 13) },
  crowd: { name: 'many voices', start: (a, o) => [...hiss(a, o, 'bandpass', 480, 0.12, 0.5, 3.7), ...hiss(a, o, 'bandpass', 1100, 0.045, 0.7, 2.3)] },
  waves: { name: 'waves', start: (a, o) => [...hiss(a, o, 'lowpass', 520, 0.2, 0.85, 7), ...hiss(a, o, 'highpass', 2600, 0.014, 0.9, 7)] },
  water: { name: 'water', start: (a, o) => [...hiss(a, o, 'bandpass', 620, 0.05, 0.6, 2.9), ...hiss(a, o, 'lowpass', 240, 0.13, 0.4, 5)] },
  wind: { name: 'wind', start: (a, o) => [...hiss(a, o, 'bandpass', 340, 0.14, 0.75, 9), ...hiss(a, o, 'bandpass', 760, 0.035, 0.8, 5.3)] },
  hall: { name: 'the echo of a hall', start: (a, o) => [...hiss(a, o, 'bandpass', 320, 0.16, 0.4, 5), ...hiss(a, o, 'lowpass', 110, 0.35, 0.3, 12)] },
} satisfies Record<string, Bed>;

const CALLS = {
  birds: {
    name: 'songbirds', every: [3, 9], make: (a, o, at) => {
      const pitch = some(2600, 3900);
      for (let i = 0, n = Math.ceil(some(2, 6)); i < n; i++) note(a, o, { at: at + i * 0.13, pitch: pitch * some(0.9, 1.15), to: pitch * some(0.8, 1.35), length: 0.1, gain: 0.05 });
    },
  },
  gulls: {
    name: 'gulls', every: [6, 16], make: (a, o, at) => {
      for (let i = 0, n = Math.ceil(some(2, 5)); i < n; i++) note(a, muffled(a, o, 2600), { at: at + i * 0.34, pitch: 1250 - i * 40, to: 780, length: 0.3, gain: 0.07, type: 'sawtooth', soft: true });
    },
  },
  tram: {
    name: 'a tram bell', every: [14, 32], make: (a, o, at) => {
      for (const d of [0, 0.24]) strike(a, o, at + d, 1180, 0.8, 0.12);
      burst(a, o, at + 0.5, 190, 2.6, 0.3, 0.8);
    },
  },
  cable: { name: 'the bell of a cable car', every: [12, 28], make: (a, o, at) => { [0, 0.2, 0.4, 0.75, 0.95].forEach((d) => strike(a, o, at + d, 900, 0.5, 0.12)); } },
  bells: {
    name: 'church bells', every: [28, 60], make: (a, o, at) => {
      const far = muffled(a, o, 1500);
      for (let i = 0; i < 5; i++) strike(a, far, at + i * 1.15, i % 2 ? 294 : 349, 3, 0.09);
    },
  },
  temple: { name: 'a temple bell', every: [22, 48], make: (a, o, at) => strike(a, muffled(a, o, 1300), at, 196, 6, 0.16) },
  // A far voice without words, because the words are not ours to imitate.
  prayer: {
    name: 'a call to prayer, far away', every: [70, 140], make: (a, o, at) => {
      const far = muffled(a, o, 950);
      const line: [number, number][] = [[0, 1.6], [7, 0.5], [8, 0.4], [7, 2.6], [5, 0.5], [4, 0.6], [5, 0.4], [4, 0.5], [1, 0.6], [0, 2.8]];
      let start = at;
      for (const [step, length] of line) {
        const pitch = 196 * 2 ** (step / 12);
        const voice = note(a, far, { at: start, pitch, length: length * 1.12, gain: 0.075, type: 'sawtooth', soft: true });
        const shake = a.createOscillator();
        shake.frequency.value = 5.2;
        const depth = a.createGain();
        depth.gain.value = pitch * 0.012;
        shake.connect(depth).connect(voice.frequency);
        shake.start(start);
        shake.stop(start + length * 1.12 + 0.02);
        start += length;
      }
    },
  },
  horn: {
    name: 'car horns', every: [5, 15], make: (a, o, at) => {
      const pitch = some(330, 470);
      for (let i = 0, n = Math.ceil(some(0, 3)); i < n; i++) for (const p of [pitch, pitch * 1.26]) note(a, muffled(a, o, 1500), { at: at + i * 0.26, pitch: p, length: 0.18, gain: 0.05, type: 'square', soft: true });
    },
  },
  scooter: {
    name: 'scooters', every: [6, 15], make: (a, o, at) => { note(a, muffled(a, o, 700), { at, pitch: some(120, 160), to: some(80, 100), length: 2.8, gain: 0.13, type: 'sawtooth', soft: true }); },
  },
  bike: { name: 'a bicycle bell', every: [8, 20], make: (a, o, at) => { for (let i = 0; i < 6; i++) strike(a, o, at + i * 0.07 + (i > 2 ? 0.18 : 0), 2350, 0.35, 0.035); } },
  boat: {
    name: 'a boat horn', every: [25, 55], make: (a, o, at) => { for (const p of [110, 138.6]) note(a, muffled(a, o, 520), { at, pitch: p, length: 2.4, gain: 0.17, type: 'sawtooth', soft: true }); },
  },
  train: {
    name: 'a train', every: [18, 38], make: (a, o, at) => {
      for (let i = 0; i < 9; i++) for (const d of [0, 0.13]) burst(a, o, at + i * 0.52 + d, 260, 0.11, 0.35 * Math.sin(((i + 1) / 10) * Math.PI), 1.4);
      burst(a, o, at, 120, 4.6, 0.3, 0.7);
    },
  },
  doors: {
    name: 'a train that comes in', every: [22, 44], make: (a, o, at) => {
      note(a, o, { at, pitch: 90, to: 240, length: 3.2, gain: 0.09, type: 'sawtooth', soft: true });
      burst(a, o, at, 500, 3.4, 0.22, 0.6);
      tune(a, o, at + 3.7, 660, [[0, 0.3], [-4, 0.5]], { gain: 0.09, type: 'triangle' });
    },
  },
  drums: {
    name: 'drums', every: [10, 22], make: (a, o, at) => {
      for (let i = 0; i < 24; i++) {
        const low = [0, 3, 6, 8, 11, 14].includes(i % 16);
        note(a, o, { at: at + i * 0.15, pitch: low ? 125 : 310, to: low ? 62 : 230, length: low ? 0.24 : 0.09, gain: low ? 0.2 : 0.06 });
      }
    },
  },
  brass: {
    name: 'a brass band', every: [12, 26], make: (a, o, at) => {
      tune(a, muffled(a, o, 1700), at, 233, one<[number, number][]>([
        [[0, 0.3], [4, 0.3], [7, 0.3], [9, 0.6], [7, 0.3], [4, 0.3], [0, 0.8]], [[7, 0.45], [9, 0.15], [7, 0.3], [4, 0.3], [3, 0.15], [4, 0.45], [0, 0.8]],
      ]), { gain: 0.08, type: 'sawtooth', soft: true });
    },
  },
  accordion: {
    name: 'an accordion', every: [12, 26], make: (a, o, at) => {
      const line = one<[number, number][]>([[[0, 0.5], [3, 0.25], [7, 0.25], [8, 0.75], [7, 0.25], [5, 0.5], [3, 0.5], [2, 1]], [[12, 0.5], [11, 0.25], [8, 0.25], [7, 0.75], [3, 0.25], [2, 0.5], [0, 1]]]);
      for (const off of [1, 1.006]) tune(a, muffled(a, o, 2200), at, 220 * off, line, { gain: 0.04, type: 'sawtooth', soft: true });
    },
  },
  guitar: {
    name: 'a guitar', every: [12, 26], make: (a, o, at) => {
      tune(a, muffled(a, o, 1900), at, 165, one<[number, number][]>([
        [[0, 0.2], [7, 0.2], [12, 0.2], [16, 0.4], [12, 0.2], [7, 0.4], [0, 0.7]], [[5, 0.2], [12, 0.2], [15, 0.2], [17, 0.4], [15, 0.2], [12, 0.4], [7, 0.7]],
      ]), { gain: 0.12, type: 'triangle' });
    },
  },
  pipes: {
    name: 'bagpipes', every: [14, 28], make: (a, o, at) => {
      const far = muffled(a, o, 1900);
      for (const p of [116.5, 233]) note(a, far, { at, pitch: p, length: 6, gain: 0.04, type: 'sawtooth', soft: true });
      tune(a, far, at + 0.7, 466, [[0, 0.6], [2, 0.2], [4, 0.4], [7, 0.6], [4, 0.2], [2, 0.4], [0, 0.4], [-2, 0.4], [0, 1.2]], { gain: 0.04, type: 'sawtooth', soft: true });
    },
  },
  cicadas: {
    name: 'cicadas', every: [5, 11], make: (a, o, at) => { for (let i = 0; i < 44; i++) burst(a, o, at + i * 0.06, 5200, 0.045, 0.1 * Math.sin(((i + 1) / 45) * Math.PI), 6); },
  },
  dishes: { name: 'plates and glasses', every: [5, 13], make: (a, o, at) => { for (let i = 0, n = Math.ceil(some(1, 4)); i < n; i++) strike(a, o, at + i * some(0.09, 0.2), some(1900, 3100), 0.25, 0.03); } },
  splash: { name: 'swimmers', every: [4, 10], make: (a, o, at) => { burst(a, o, at, 900, 0.5, 0.18, 0.6); burst(a, o, at + 0.2, 1900, 0.4, 0.08, 0.6); } },
  skates: { name: 'skates on ice', every: [3, 7], make: (a, o, at) => { for (let i = 0; i < 3; i++) burst(a, o, at + i * 0.55, 3300, 0.42, 0.06, 1.6); } },
  ball: { name: 'a ball', every: [4, 10], make: (a, o, at) => { note(a, o, { at, pitch: 210, to: 85, length: 0.14, gain: 0.25 }); burst(a, o, at, 1100, 0.04, 0.12); } },
  doves: { name: 'cooing doves', every: [6, 14], make: (a, o, at) => { tune(a, o, at, 430, [[0, 0.28], [3, 0.5], [0, 0.35], [0, 0.35]], { gain: 0.07, soft: true }); } },
  arcade: { name: 'game machines', every: [5, 12], make: (a, o, at) => { tune(a, o, at, 523, Array.from({ length: 8 }, (): [number, number] => [one([0, 4, 7, 12, 16]), 0.09]), { gain: 0.03, type: 'square' }); } },
} satisfies Record<string, Call>;

type BedId = keyof typeof BEDS;
type CallId = keyof typeof CALLS;

/** Everything you hear in each city: what goes on all the time, then what calls. It follows the scene, not only the city. */
const PLACES: Record<string, string> = {
  strasbourg: 'water bells birds bike', salzburg: 'street bells doves', palermo: 'crowd scooter bells', bilbao: 'water tram gulls', gdansk: 'water gulls bells boat', plovdiv: 'wind birds cicadas', jaipur: 'traffic horn birds', luangprabang: 'temple birds boat cicadas', panama: 'waves gulls traffic', windhoek: 'crowd birds splash', papeete: 'water guitar crowd', portlouis: 'water crowd birds', maputo: 'birds crowd traffic', chefchaouen: 'crowd prayer birds', sanjose: 'crowd birds horn', brasilia: 'birds wind cicadas', nassau: 'water gulls drums', kingston: 'crowd drums horn', sanjuan: 'waves guitar birds', oaxaca: 'crowd bells brass', nashville: 'guitar crowd traffic', boston: 'birds water crowd', kochi: 'water birds crowd', amritsar: 'crowd birds water', sapporo: 'wind crowd tram', chengdu: 'crowd birds water', harbin: 'wind crowd', siemreap: 'crowd birds', chiangmai: 'crowd birds water', bishkek: 'crowd wind birds', bukhara: 'crowd birds wind', doha: 'water crowd wind', ohrid: 'water birds bells', tromso: 'wind gulls water', york: 'crowd bells birds', geneva: 'water gulls crowd', cork: 'water gulls crowd', rhodes: 'water gulls crowd', zadar: 'water gulls bells', brasov: 'crowd bells birds', turku: 'water gulls crowd', aarhus: 'water gulls tram', kaunas: 'crowd birds bells', poznan: 'crowd bells birds', brno: 'tram crowd bells', graz: 'tram crowd bells', nuremberg: 'crowd bells', leipzig: 'tram crowd bells', hague: 'water gulls tram', ghent: 'water crowd bells', coimbra: 'bells birds crowd', cordoba: 'birds bells crowd', malaga: 'water gulls crowd', matera: 'birds bells wind', genoa: 'gulls water crowd', verona: 'crowd bells birds', turin: 'tram crowd traffic', toulouse: 'crowd bells birds', bordeaux: 'water crowd tram', lyon: 'water crowd birds', suva: 'crowd traffic birds', mindelo: 'water gulls crowd', kigali: 'birds scooter street', luxor: 'birds horn cicadas', fes: 'crowd birds', willemstad: 'water gulls boat', paramaribo: 'water birds traffic', ushuaia: 'wind gulls water', valparaiso: 'gulls wind birds', seattle: 'crowd gulls traffic', washington: 'birds traffic crowd', quebec: 'bells horn crowd', cartagena: 'crowd birds waves', male: 'water scooter gulls', ashgabat: 'splash wind', macau: 'crowd scooter bells', thimphu: 'bells wind birds', xian: 'crowd scooter bells', isfahan: 'splash birds crowd', almaty: 'birds traffic water', lahore: 'traffic horn birds', varanasi: 'water bells temple', yogyakarta: 'scooter crowd birds', penang: 'scooter birds traffic', hoian: 'water crowd cicadas', longyearbyen: 'wind', belfast: 'street gulls traffic', vaduz: 'birds bells bike', andorra: 'crowd water wind', aveiro: 'water gulls boat', sanmarino: 'wind birds bells', monaco: 'waves traffic gulls', torshavn: 'water gulls wind', lviv: 'crowd tram bells', santorini: 'waves wind gulls', mostar: 'water birds temple', dubrovnik: 'waves gulls bells', krumlov: 'water birds bells', wroclaw: 'crowd bells birds', bergen: 'water gulls boat', liverpool: 'water gulls boat', glasgow: 'street doves traffic', lucerne: 'water birds boat', bremen: 'crowd bells tram', dresden: 'water bells birds', utrecht: 'water bike bells', granada: 'birds bells cicadas', valencia: 'birds splash cicadas', milan: 'crowd tram bells', bologna: 'crowd bells bike',
  algiers: 'wind gulls prayer dishes', antigua: 'street bells guitar birds', bruges: 'water bells bike', cologne: 'water train bells', florence: 'crowd bells dishes', funchal: 'wind birds cable', galway: 'crowd pipes gulls', gothenburg: 'water tram gulls', honolulu: 'waves guitar gulls',
  kampala: 'traffic horn birds drums', krakow: 'crowd bells doves accordion', kyoto: 'wind temple birds', muscat: 'water gulls prayer', nice: 'waves gulls cicadas', rovaniemi: 'wind bells', samarkand: 'crowd birds prayer', seville: 'street guitar bells cicadas', sibiu: 'street doves bells', split: 'water gulls bells boat', yangon: 'crowd train temple birds',
  antananarivo: 'crowd horn birds', baku: 'water gulls splash', colombo: 'waves horn birds ball', hamburg: 'water gulls boat bells', marseille: 'water gulls boat cicadas', medellin: 'street birds scooter guitar', montevideo: 'street drums doves', nuuk: 'wind gulls boat', ulaanbaatar: 'wind birds', yerevan: 'crowd splash birds',
  accra: 'crowd horn drums', addis: 'traffic crowd birds', amman: 'street prayer horn', amsterdam: 'water bike bells birds',
  ankara: 'water birds splash', antwerp: 'street tram bike bells', athens: 'wind cicadas doves', auckland: 'wind birds',
  bangkok: 'water dishes scooter temple', barcelona: 'traffic scooter bike', beijing: 'street bike birds', beirut: 'street horn prayer bells',
  belgrade: 'street tram bells', berlin: 'street tram bike', bern: 'water bells', bogota: 'traffic bike', bratislava: 'wind birds tram',
  brussels: 'crowd bells', bucharest: 'traffic horn bells', budapest: 'water splash', buenosaires: 'crowd accordion dishes',
  busan: 'water gulls boat crowd', cairo: 'traffic horn prayer boat', capetown: 'wind prayer gulls', cebu: 'traffic horn guitar',
  chicago: 'water train boat', chisinau: 'street bells birds', copenhagen: 'water bike gulls', cusco: 'wind bells', dakar: 'waves gulls drums prayer',
  delhi: 'traffic horn birds', dhaka: 'water boat horn prayer', dubai: 'water boat prayer', dublin: 'water gulls bells',
  edinburgh: 'wind pipes birds', frankfurt: 'water bike birds', frankivsk: 'crowd bells dishes', guangzhou: 'water birds dishes',
  hanoi: 'street train scooter dishes', havana: 'waves horn guitar', helsinki: 'street tram gulls', hongkong: 'crowd tram',
  istanbul: 'water gulls boat prayer', jakarta: 'traffic horn scooter prayer', johannesburg: 'wind ball birds', karachi: 'traffic horn prayer',
  kathmandu: 'crowd temple doves horn', kolkata: 'traffic horn tram splash', kotor: 'water bells gulls', kualalumpur: 'street prayer birds dishes',
  kyiv: 'street birds doves', lagos: 'crowd horn traffic drums', lapaz: 'wind horn', lima: 'waves birds wind', lisbon: 'street tram gulls',
  ljubljana: 'water dishes bells', london: 'street birds traffic', luxembourg: 'wind birds bells', madrid: 'crowd dishes doves',
  manila: 'traffic train horn', marrakesh: 'crowd drums prayer dishes', melbourne: 'crowd dishes tram', mexicocity: 'crowd dishes accordion',
  miami: 'waves gulls', minsk: 'water birds bike', montreal: 'wind skates', moscow: 'hall doors', mumbai: 'traffic horn birds ball',
  munich: 'crowd brass dishes birds', nairobi: 'traffic horn birds', naples: 'street scooter dishes bells', neworleans: 'crowd brass birds',
  newyork: 'traffic horn', nicosia: 'street doves prayer bells', nis: 'street birds doves', osaka: 'hall arcade dishes', oslo: 'street tram birds',
  paris: 'street dishes scooter', petersburg: 'water boat bells', phnompenh: 'water scooter temple', podgorica: 'water birds cicadas',
  porto: 'street tram gulls bells', prague: 'water tram bells', pristina: 'street doves prayer', pyongyang: 'wind bike', quito: 'wind bells doves',
  reykjavik: 'wind birds bells', riga: 'hall crowd', rio: 'street tram birds drums', riyadh: 'wind prayer doves', rome: 'street scooter bells dishes',
  rotterdam: 'water tram gulls', saigon: 'street scooter dishes', salvador: 'street drums bells', sanfrancisco: 'wind cable gulls',
  santiago: 'water birds traffic', saopaulo: 'crowd bike drums', sarajevo: 'crowd prayer doves bells', seoul: 'street birds temple',
  shanghai: 'street birds bike', shenzhen: 'street scooter dishes', singapore: 'crowd dishes birds', skopje: 'water prayer birds',
  sofia: 'crowd tram bells', stockholm: 'water gulls bells', sydney: 'water boat gulls', taipei: 'crowd scooter dishes', tallinn: 'wind gulls bells',
  tashkent: 'crowd doves', tbilisi: 'street bells birds', thessaloniki: 'water gulls bike', tirana: 'traffic horn', tokyo: 'street birds temple',
  toronto: 'traffic tram', tunis: 'crowd prayer dishes', valletta: 'water bells boat', vancouver: 'water boat bike gulls', vegas: 'traffic cicadas',
  venice: 'water bells gulls', vienna: 'street tram doves', vilnius: 'water birds bells', warsaw: 'street tram doves', wellington: 'wind birds',
  zagreb: 'crowd tram bells', zanzibar: 'waves prayer bike', zurich: 'water tram bells',
};

const partsOf = (city: string) => {
  const ids = (PLACES[city] ?? 'street').split(' ');
  return { beds: ids.filter((id): id is BedId => id in BEDS), calls: ids.filter((id): id is CallId => id in CALLS) };
};
/** What can be heard in a city, in words. */
export function heardIn(city: string): string[] {
  const { beds, calls } = partsOf(city);
  return [...calls.map((id) => CALLS[id].name), ...beds.map((id) => BEDS[id].name)];
}
/** For tests: the ids that PLACES names, and a way to play each into any audio context. */
export const LAB = { PLACES, BEDS: BEDS as Record<string, Bed>, CALLS: CALLS as Record<string, Call> };

// ---------------------------------------------------------------- the switch

const KEY = 'streetseek.street';
let wanted = (() => {
  try {
    return localStorage.getItem(KEY) !== 'off';
  } catch {
    return true;
  }
})();
const listeners = new Set<() => void>();
const isOn = (): boolean => wanted && isSoundOn();
function onChange(listener: () => void): () => void {
  listeners.add(listener);
  const stop = onSoundChange(listener);
  return () => {
    listeners.delete(listener);
    stop();
  };
}
/** Turning it on also turns on the sound of the game, without which nothing can be heard. */
export function setStreetSound(on: boolean): void {
  wanted = on;
  try {
    localStorage.setItem(KEY, on ? 'on' : 'off');
  } catch {
    // Storage may be blocked. The choice then lasts until the page closes.
  }
  if (on && !isSoundOn()) setSoundOn(true);
  listeners.forEach((listener) => listener());
}
export const useStreetSound = (): boolean => useSyncExternalStore(onChange, isOn);

// ---------------------------------------------------------------- playing

const VOLUME = 0.55;
const FADE = 1.2;

export interface Ambience { pause: (on: boolean) => void; stop: () => void }

/** Plays the sounds of a city until stop. It is silent while paused, while the page is hidden and while the switch is off. */
export function openAmbience(city: string): Ambience {
  const { beds, calls } = partsOf(city);
  let paused = false;
  let playing: { level: GainNode; sources: AudioScheduledSourceNode[]; timers: Map<CallId, number> } | null = null;

  function start() {
    const audio = connect();
    if (audio.state !== 'running') void audio.resume().catch(() => {});
    const level = audio.createGain();
    level.gain.setValueAtTime(0, audio.currentTime);
    level.gain.linearRampToValueAtTime(VOLUME, audio.currentTime + FADE);
    level.connect(outlet());
    const timers = new Map<CallId, number>();
    const plan = (id: CallId, first: boolean) => {
      const [least, most] = CALLS[id].every;
      // The first call comes soon, or a short visit would miss it.
      timers.set(id, window.setTimeout(() => {
        const side = audio.createStereoPanner();
        side.pan.value = some(-0.8, 0.8);
        const near = audio.createGain();
        near.gain.value = some(0.5, 1);
        side.connect(near).connect(level);
        CALLS[id].make(audio, side, audio.currentTime + 0.05);
        plan(id, false);
      }, 1000 * (first ? some(1, 2 + least * 0.6) : some(least, most))));
    };
    calls.forEach((id) => plan(id, true));
    playing = { level, timers, sources: beds.flatMap((id) => BEDS[id].start(audio, level)) };
  }
  function end() {
    if (!playing) return;
    const { level, sources, timers } = playing;
    playing = null;
    timers.forEach((timer) => clearTimeout(timer));
    const { currentTime } = level.context;
    level.gain.cancelScheduledValues(currentTime);
    level.gain.setTargetAtTime(0, currentTime, 0.12);
    setTimeout(() => {
      sources.forEach((source) => source.stop());
      level.disconnect();
    }, 700);
  }
  function update() {
    const on = !paused && !document.hidden && isOn();
    try {
      if (on && !playing) start();
      else if (!on) end();
    } catch {
      // Without audio support the street is silent.
    }
  }
  const stopListening = onChange(update);
  document.addEventListener('visibilitychange', update);
  update();
  return {
    pause: (on) => {
      paused = on;
      update();
    },
    stop: () => {
      stopListening();
      document.removeEventListener('visibilitychange', update);
      end();
    },
  };
}
