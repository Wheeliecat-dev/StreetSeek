import { STATES } from './quizzes';

/**
 * Who borders whom. Every pair is listed once, under the country whose code comes first.
 * Taken from the shapes in countries.json, plus seven borders those miss and minus Namibia
 * and Zimbabwe, which only almost touch. Western Sahara (EH) is apart, as on the map.
 */
const BORDERS = (
  'AD ES FR|AE OM SA|AF CN IR PK TJ TM UZ|AL GR ME MK XK|AM AZ GE IR TR|AO CD CG NA ZM|AR BO BR CL PY UY|AT CH CZ DE HU IT LI SI SK|'
  + 'AZ GE IR RU TR|BA HR ME RS|BD IN MM|BE DE FR LU NL|BF BJ CI GH ML NE TG|BG GR MK RO RS TR|BI CD RW TZ|BJ NE NG TG|BN MY|'
  + 'BO BR CL PE PY|BR CO GY PE PY SR UY VE|BT CN IN|BW NA ZA ZM ZW|BY LT LV PL RU UA|BZ GT MX|CA US|CD CF CG RW SS TZ UG ZM|'
  + 'CF CG CM SD SS TD|CG CM GA|CH DE FR IT LI|CI GH GN LR ML|CL PE|CM GA GQ NG TD|CN IN KG KP KZ LA MM MN NP PK RU TJ VN|'
  + 'CO EC PA PE VE|CR NI PA|CZ DE PL SK|DE DK FR LU NL PL|DJ ER ET SO|DO HT|DZ EH LY MA ML MR NE TN|EC PE|EE LV RU|EG IL LY PS SD|'
  + 'EH MA MR|ER ET SD|ES FR PT|ET KE SD SO SS|FI NO RU SE|FR IT LU MC|GA GQ|GB IE|GE RU TR|GH TG|GM SN|GN GW LR ML SL SN|GR MK TR|'
  + 'GT HN MX SV|GW SN|GY SR VE|HN NI SV|HR HU ME RS SI|HU RO RS SI SK UA|ID MY PG TL|IL JO LB PS SY|IN MM NP PK|IQ IR JO KW SA SY TR|'
  + 'IR PK TM TR|IT SI SM VA|JO PS SA SY|KE SO SS TZ UG|KG KZ TJ UZ|KH LA TH VN|KP KR RU|KW SA|KZ RU TM UZ|LA MM TH VN|LB SY|LR SL|'
  + 'LS ZA|LT LV PL RU|LV RU|LY NE SD TD TN|MD RO UA|ME RS XK|MK RS XK|ML MR NE SN|MM TH|MN RU|MR SN|MW MZ TZ ZM|MX US|MY TH|'
  + 'MZ SZ TZ ZA ZM ZW|NA ZA ZM|NE NG TD|NG TD|NO RU SE|OM SA YE|PL RU SK UA|QA SA|RO RS UA|RS XK|RU UA|RW TZ UG|SA YE|SD SS TD|SK UA|'
  + 'SS UG|SY TR|SZ ZA|TJ UZ|TM UZ|TZ UG ZM|ZA ZW|ZM ZW'
);

/** Borders of faraway parts of a country: French Guiana, and Ceuta and Melilla. */
const OVERSEAS = 'BR FR|ES MA|FR SR';

function read(list: string): Map<string, Set<string>> {
  const found = new Map<string, Set<string>>();
  const add = (a: string, b: string) => {
    if (!found.has(a)) found.set(a, new Set());
    found.get(a)!.add(b);
  };
  for (const line of list.split('|')) {
    const [a, ...others] = line.split(' ');
    for (const b of others) {
      add(a, b);
      add(b, a);
    }
  }
  return found;
}

const mainland = read(BORDERS);
const everywhere = read(`${BORDERS}|${OVERSEAS}`);
const NONE: ReadonlySet<string> = new Set();

/** The neighbours of a country, without those of its overseas parts. */
export const neighboursOf = (code: string): ReadonlySet<string> => mainland.get(code) ?? NONE;

/** Whether two countries only meet at an overseas part of one of them. */
export const meetOverseas = (a: string, b: string): boolean =>
  !neighboursOf(a).has(b) && Boolean(everywhere.get(a)?.has(b));

export const hasBorders = (code: string): boolean => everywhere.has(code);

/** How many borders away every country is that can be reached over land. */
function stepsFrom(start: string, borders: Map<string, Set<string>>, through?: ReadonlySet<string>): Map<string, number> {
  const steps = new Map([[start, 0]]);
  for (const code of steps.keys()) {
    for (const next of borders.get(code) ?? []) {
      if (!steps.has(next) && (!through || through.has(next))) steps.set(next, steps.get(code)! + 1);
    }
  }
  return steps;
}

/** Whether the named countries link the start to the finish. */
export const isLinked = (from: string, to: string, named: Iterable<string>): boolean =>
  stepsFrom(from, everywhere, new Set([...named, to])).has(to);

export interface Route {
  from: string;
  to: string;
  /** The fewest countries that can lie between them. */
  between: number;
  /** One of the shortest ways, without the start and the finish. */
  example: string[];
  /** Every country on any of the shortest ways. */
  shortest: Set<string>;
}

export function routeBetween(from: string, to: string): Route | null {
  const there = stepsFrom(from, everywhere);
  const back = stepsFrom(to, everywhere);
  const steps = there.get(to);
  if (!steps) return null;
  const shortest = new Set([...there.keys()].filter((c) => c !== from && c !== to && there.get(c)! + (back.get(c) ?? Infinity) === steps));
  const example: string[] = [];
  for (let at = from; example.length < steps - 1;) {
    at = [...everywhere.get(at)!].find((c) => back.get(c) === steps - there.get(at)! - 1)!;
    example.push(at);
  }
  return { from, to, between: steps - 1, example, shortest };
}

const pick = <T,>(list: T[]): T => list[Math.floor(Math.random() * list.length)];

/** Two countries with a few others between them. Overseas parts never offer a shortcut. */
export function drawRoute(between: number, avoid: ReadonlySet<string>): Route {
  const starts = [...mainland.keys()].filter((c) => STATES.has(c) && !avoid.has(c));
  for (;;) {
    const from = pick(starts);
    const ends = [...stepsFrom(from, mainland)].filter(([c, steps]) => steps === between + 1 && STATES.has(c) && !avoid.has(c));
    const route = ends.length ? routeBetween(from, pick(ends)[0]) : null;
    if (route?.between === between) return route;
  }
}
