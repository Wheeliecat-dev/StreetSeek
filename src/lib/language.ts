import { cloneElement, createElement, Fragment, type ReactElement, type ReactNode } from 'react';
import { localPage, pathIn } from './localPages';

/**
 * The language of the game. English text in the code is also the key of its translations, which are in
 * src/languages. Text without a translation shows in English. scripts/check-languages.mjs lists what is missing.
 */
export const LANGUAGES = { en: 'English', uk: 'Українська', de: 'Deutsch', es: 'Español', fr: 'Français', nl: 'Nederlands' };
export type Language = keyof typeof LANGUAGES;

const KEY = 'streetseek.language';
const isLanguage = (code: string | null | undefined): code is Language => Boolean(code && Object.hasOwn(LANGUAGES, code));

/** The page under one of the addresses of localPages.ts, such as /nl/vlaggenquiz. */
const addressed = () => localPage(location.pathname.slice(import.meta.env.BASE_URL.length));

/** The language in the address, or what the player chose, or else the first language of the device that the game speaks. */
function pickLanguage(): Language {
  // The scripts load parts of the game outside a browser.
  if (typeof document === 'undefined') return 'en';
  const asked = addressed()?.language;
  try {
    const saved = localStorage.getItem(KEY);
    if (isLanguage(asked)) {
      // Other pages have no language in their address, and should not switch back.
      if (!saved) localStorage.setItem(KEY, asked);
      return asked;
    }
    if (isLanguage(saved)) return saved;
  } catch {
    // Storage may be blocked. The address and the device still tell which language fits.
    if (isLanguage(asked)) return asked;
  }
  return navigator.languages.map((l) => l.toLowerCase().split('-')[0]).find(isLanguage) ?? 'en';
}

const files = import.meta.glob<string>('../languages/??.json', { query: '?url', import: 'default', eager: true });

async function load(language: Language): Promise<Record<string, string>> {
  const file = files[`../languages/${language}.json`];
  if (!file) return {};
  try {
    const res = await fetch(file, { signal: AbortSignal.timeout(10_000) });
    return res.ok ? await res.json() : {};
  } catch {
    return {};
  }
}

export const LANGUAGE = pickLanguage();
// Everything that imports this waits here, so text can be translated anywhere, also outside components.
const texts = await load(LANGUAGE);
if (typeof document !== 'undefined') document.documentElement.lang = LANGUAGE;

/** Starts the game again in another language, because its texts are looked up only once. */
export function changeLanguage(language: Language): void {
  try {
    localStorage.setItem(KEY, language);
  } catch {
    return;
  }
  // The language in an address goes before the choice.
  const page = addressed();
  if (page) location.href = import.meta.env.BASE_URL + pathIn(language, page.path);
  else location.reload();
}

export type Values = Record<string, string | number | false | null | undefined>;

const plurals = new Intl.PluralRules(LANGUAGE);
const FORMS = (['one', 'few', 'many', 'other'] as const).filter((form) =>
  plurals.resolvedOptions().pluralCategories.includes(form) && (form !== 'many' || LANGUAGE === 'uk') && (form !== 'other' || LANGUAGE !== 'uk'));

/** The form that goes with a number, out of forms in the order one, few, many or one, other. */
function plural(value: number, forms: string[]): string {
  const at = (FORMS as string[]).indexOf(plurals.select(value));
  return forms[at] ?? forms[forms.length - 1];
}

/**
 * Translates a text. "{name}" is replaced by a value, and "{name|street|streets}" by the form that goes
 * with the number, without the number itself.
 */
export function t(text: string, values?: Values): string {
  return fill(texts[text] || text, values, !texts[text]);
}

/** The address of a page of landing.ts, in the player's language when it has one. */
export const pageUrl = (path: string): string => import.meta.env.BASE_URL + pathIn(LANGUAGE, path);

/** Whether a text can be read in the player's language. Long background texts are left out otherwise. */
export const translated = (text: string): boolean => LANGUAGE === 'en' || Boolean(texts[text]);

/** Without a translation, `english` says that the forms in the text are English ones. */
function fill(text: string, values: Values | undefined, english: boolean): string {
  if (!values) return text;
  return text.replace(/\{(\w+)((?:\|[^|{}]*)*)\}/g, (all, name: string, forms: string) => {
    if (!(name in values)) return all;
    const value = values[name];
    if (forms) {
      const list = forms.slice(1).split('|');
      return english ? list[value === 1 ? 0 : 1] : plural(Number(value), list);
    }
    return typeof value === 'number' ? value.toLocaleString(LANGUAGE) : value || '';
  });
}

/** A list in words, such as "A, B and C". */
export const listed = (words: string[]): string =>
  new Intl.ListFormat(LANGUAGE === 'en' ? 'en-GB' : LANGUAGE, { type: 'conjunction' }).format(words);

/** "2nd" in English. Other languages build their sentences around the plain number. */
export const ordinal = (n: number): string => (LANGUAGE === 'en' ? `${n}${['', 'st', 'nd', 'rd'][n] ?? 'th'}` : String(n));

/** For a word in the middle of a sentence. German nouns keep their capital. */
export const lower = (word: string): string => (LANGUAGE === 'de' ? word : word.toLocaleLowerCase(LANGUAGE));

/** Like t, for text with elements in it: "<0>word</0>" is put inside the first element, and "<1/>" is the second. */
export function rich(text: string, values: Values, ...elements: ReactElement[]): ReactNode {
  // Values are filled in per piece, so that a name with angle brackets stays plain text.
  const pieces = (part: string): ReactNode[] => {
    const nodes: ReactNode[] = [];
    let end = 0;
    for (const m of part.matchAll(/<(\d+)(?:\/>|>(.*?)<\/\1>)/gs)) {
      nodes.push(fill(part.slice(end, m.index), values, !texts[text]));
      const element = elements[Number(m[1])] as ReactElement<{ children?: ReactNode }>;
      nodes.push(m[2] === undefined ? cloneElement(element, { key: m.index }) : cloneElement(element, { key: m.index }, ...pieces(m[2])));
      end = m.index + m[0].length;
    }
    return [...nodes, fill(part.slice(end), values, !texts[text])];
  };
  return createElement(Fragment, null, ...pieces(texts[text] || text));
}
