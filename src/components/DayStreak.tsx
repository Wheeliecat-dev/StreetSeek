import { dayStreaks } from '../lib/achievements';
import { t } from '../lib/language';
import type { GameRecord } from '../types/game';
import { Flame } from './HomeArt';

const DAY = 86_400_000;
const NAMES = [t('Monday'), t('Tuesday'), t('Wednesday'), t('Thursday'), t('Friday'), t('Saturday'), t('Sunday')];

/** Days in a row with a finished game. Days are counted in UTC, like the badges. */
export function DayStreak({ games }: { games: GameRecord[] }) {
  const today = Math.floor(Date.now() / DAY);
  // Day 0, 1 January 1970, was a Thursday.
  const monday = today - ((today + 3) % 7);
  const played = new Set(games.filter((g) => g.finished).map((g) => Math.floor(Date.parse(g.at) / DAY)));
  const { current } = dayStreaks(games);
  return (
    <section className={current ? 'days lit' : 'days'} aria-label={t('Days in a row')}>
      <Flame />
      <h2>{t('{n} {n|day|days} in a row', { n: current })}</h2>
      <p>{played.has(today) ? t('Come back tomorrow to keep it lit.') : current ? t('Finish a game today to keep it lit.') : t('Finish a game to light it.')}</p>
      <ol>
        {NAMES.map((name, i) => {
          const day = monday + i;
          const state = [played.has(day) && 'played', day === today && 'today'].filter(Boolean).join(' ');
          return (
            <li key={name} className={state || undefined} aria-label={played.has(day) ? t('{day}, played', { day: name }) : name}>
              <span>{name[0]}</span>
              <b>{new Date(day * DAY).getUTCDate()}</b>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
