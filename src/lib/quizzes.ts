import type { Country } from '../types/game';

export const QUESTIONS_PER_GAME = 10;

/** The members of the United Nations, and Kosovo, Palestine, Taiwan and Vatican City. */
export const STATES = new Set((
  'AD AE AF AG AL AM AO AR AT AU AZ BA BB BD BE BF BG BH BI BJ BN BO BR BS BT BW BY BZ CA CD CF CG CH CI CL CM CN CO CR CU CV CY CZ '
  + 'DE DJ DK DM DO DZ EC EE EG ER ES ET FI FJ FM FR GA GB GD GE GH GM GN GQ GR GT GW GY HN HR HT HU ID IE IL IN IQ IR IS IT JM JO JP '
  + 'KE KG KH KI KM KN KP KR KW KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MG MH MK ML MM MN MR MT MU MV MW MX MY MZ NA NE NG NI NL NO NP NR NZ '
  + 'OM PA PE PG PH PK PL PS PT PW PY QA RO RS RU RW SA SB SC SD SE SG SI SK SL SM SN SO SR SS ST SV SY SZ TD TG TH TJ TL TM TN TO TR TT TV TW TZ '
  + 'UA UG US UY UZ VA VC VE VN VU WS XK YE ZA ZM ZW'
).split(' '));

/** Flags nobody can tell apart without a ruler or a colour chart. */
const SAME_FLAG = ['ID MC', 'RO TD'];
/** Countries that share a melody. */
const SAME_TUNE = ['GB LI', 'EE FI', 'CY GR', 'TZ ZA ZM'];

const matcher = (groups: string[]) => (guess: Country, answer: Country): boolean =>
  guess.code === answer.code || groups.some((g) => g.includes(guess.code) && g.includes(answer.code));
export const sameFlag = matcher(SAME_FLAG);
export const sameTune = matcher(SAME_TUNE);

export const flagUrl = (code: string): string => `${import.meta.env.BASE_URL}flags/${code}.webp`;
export const anthemUrl = (code: string): string => `${import.meta.env.BASE_URL}anthems/${code}.mp3`;

/** Where a recording comes from, as shown after the guess. */
export interface Recording {
  by: string;
  license: string;
  url: string;
}

let recordings: Promise<Record<string, Recording>> | undefined;

/** The anthems there is a free recording of, by country code. */
export function loadRecordings(): Promise<Record<string, Recording>> {
  recordings ??= fetch(`${import.meta.env.BASE_URL}data/anthems.json`).then((res) => {
    if (!res.ok) throw new Error(`Could not load the anthems (HTTP ${res.status})`);
    return res.json() as Promise<Record<string, Recording>>;
  }).catch((e: unknown) => {
    recordings = undefined;
    throw e;
  });
  return recordings;
}

export const states = (countries: Iterable<Country>): Country[] => [...countries].filter((c) => STATES.has(c.code));

/** Picks the questions of one game, without repeats. */
export function draw<T>(pool: T[], count = QUESTIONS_PER_GAME): T[] {
  const left = [...pool];
  return Array.from({ length: Math.min(count, left.length) }, () =>
    left.splice(Math.floor(Math.random() * left.length), 1)[0]);
}
