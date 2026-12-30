import type { Landmark } from '../landmarks/models.mjs';
import type { Country } from '../types/game';
import { meansOneOf } from './countryNames';
import { t } from './language';

export type Answer = 'name' | 'city' | 'country';
export const ANSWER_NAMES: Record<Answer, string> = { name: t('Landmark'), city: t('City'), country: t('Country') };

/** The last of these ends the round. */
export const MISTAKES = 3;

/** The hardest answer is worth the most. A landmark outside a city shares its points over two answers. */
const WORTH: Record<Answer, number> = { name: 2500, city: 1500, country: 1000 };
const WORTH_OUTSIDE: Record<Answer, number> = { name: 3000, city: 0, country: 2000 };
export const worthOf = (landmark: Landmark, answer: Answer): number => (landmark.city ? WORTH : WORTH_OUTSIDE)[answer];
export const answersOf = (landmark: Landmark): Answer[] => (landmark.city ? ['name', 'city', 'country'] : ['name', 'country']);
export const landmarkScore = (landmark: Landmark, found: Answer[]): number => found.reduce((sum, a) => sum + worthOf(landmark, a), 0);

/**
 * Which answers a text holds, in any order: "Paris", or "eifel tower, paris france" all at once.
 * The longest names go first and use up their words, so "Sydney Opera House" is not also the city.
 */
export function readAnswers(typed: string, landmark: Landmark, readCountry: (typed: string) => Country[]): Answer[] {
  const words = typed.split(/[\s,;/]+/).filter(Boolean).slice(0, 14);
  const accepts: Record<Answer, (text: string) => boolean> = {
    name: (text) => meansOneOf(text, [landmark.name, t(landmark.name), ...landmark.names]),
    city: (text) => Boolean(landmark.city) && meansOneOf(text, [landmark.city!, t(landmark.city!), ...landmark.cities ?? []]),
    country: (text) => {
      const [country, ...others] = readCountry(text);
      return Boolean(country) && !others.length && landmark.codes.includes(country.code);
    },
  };
  const found: Answer[] = [];
  const used = new Set<number>();
  for (let length = words.length; length > 0; length--) {
    for (let from = 0; from + length <= words.length; from++) {
      const span = Array.from({ length }, (_, i) => from + i);
      if (span.some((i) => used.has(i))) continue;
      const text = span.map((i) => words[i]).join(' ');
      const answer = answersOf(landmark).find((a) => !found.includes(a) && accepts[a](text));
      if (!answer) continue;
      found.push(answer);
      for (const i of span) used.add(i);
    }
  }
  return found;
}
