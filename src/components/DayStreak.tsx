import { dayStreaks } from '../lib/achievements';
import type { GameRecord } from '../types/game';
import { Flame } from './HomeArt';

const DAY = 86_400_000;
const NAMES = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

/** Days in a row with a finished game. Days are counted in UTC, like the badges. */
export function DayStreak({ games }: { games: GameRecord[] }) {
  const today = Math.floor(Date.now() / DAY);
  // Day 0, 1 January 1970, was a Thursday.
  const monday = today - ((today + 3) % 7);
  const played = new Set(games.filter((g) => g.finished).map((g) => Math.floor(Date.parse(g.at) / DAY)));
  const { current } = dayStreaks(games);
  return (
    <section className={current ? 'days lit' : 'days'} aria-label="Days in a row">
      <Flame />
      <h2>{current === 1 ? '1 day' : `${current} days`} in a row</h2>
      <p>{played.has(today) ? 'Come back tomorrow to keep it lit.' : current ? 'Finish a game today to keep it lit.' : 'Finish a game to light it.'}</p>
      <ol>
        {NAMES.map((name, i) => {
          const day = monday + i;
          const state = [played.has(day) && 'played', day === today && 'today'].filter(Boolean).join(' ');
          return (
            <li key={name} className={state || undefined} aria-label={`${name}${played.has(day) ? ', played' : ''}`}>
              <span>{name[0]}</span>
              <b>{new Date(day * DAY).getUTCDate()}</b>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
