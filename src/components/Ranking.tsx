import { formatDistance } from '../lib/format';
import type { Profile } from '../lib/player';
import { flagUrl } from '../lib/quizzes';
import { levelOf } from '../lib/xp';
import type { Country, Settings } from '../types/game';
import { Podium } from './Podium';
import '../boards.css';

export interface Entry {
  rank: number;
  username: string;
  country: string | null;
  avatarColor: string;
  xp: number;
  value: number;
}

export interface Board {
  entries: Entry[];
  me: Entry | null;
  total: number;
  minimum: number;
}

interface Props {
  board: Board;
  /** Heading of the value column. */
  value: string;
  distance?: boolean;
  /** Puts the best three on a podium above the table. */
  podium?: boolean;
  profile: Profile | null;
  countries: Map<string, Country>;
  units: Settings['units'];
}

/** Who is where on a leaderboard, with the player's own place. */
export function Ranking({ board, value, distance, podium, profile, countries, units }: Props) {
  const { entries, me, total } = board;
  const listed = me && entries.some((e) => e.username === me.username);
  const show = (n: number) => (distance ? formatDistance(n, units) : Math.round(n).toLocaleString('en'));
  const rows = podium ? entries.slice(3) : entries;
  /** The nearest player with a better place, when that player is on the page. */
  const ahead = podium && listed ? entries.filter((e) => e.rank < me.rank).at(-1) : undefined;
  const gap = ahead && me ? show(Math.abs(ahead.value - me.value)) : '';

  const row = (e: Entry) => (
    <tr key={e.username} className={e.username === me?.username ? 'is-me' : undefined}>
      <td>{e.rank <= 3 ? <b className={`medal medal-${e.rank}`}>{e.rank}</b> : e.rank.toLocaleString('en')}</td>
      <th scope="row">
        <a href={`#/u/${e.username}`}>
          <i className="dot" style={{ background: e.avatarColor }} aria-hidden="true" />{e.username}
        </a>
      </th>
      <td className="board-extra">{e.country && countries.has(e.country) && (
        <><img className="stat-flag" src={flagUrl(e.country)} alt="" loading="lazy" onError={(ev) => { ev.currentTarget.style.display = 'none'; }} />{countries.get(e.country)!.name}</>
      )}</td>
      <td className="board-extra">{levelOf(e.xp).level}</td>
      <td><b>{show(e.value)}</b></td>
    </tr>
  );

  return (
    <>
      {podium && <Podium entries={entries.slice(0, 3)} me={profile?.username} character={profile?.character} show={show} countries={countries} />}
      <p className={podium ? 'board-status' : 'board-place'}>
        {!profile ? <><a href="#/account">Sign in</a> to compete. Games you play as a guest are not ranked.</>
          : profile.visibility === 'private' ? <>Your profile is private, so you are not ranked. <a href="#/account">Change this</a></>
            : me ? `You are number ${me.rank.toLocaleString('en')} of ${total.toLocaleString('en')}.${ahead ? ` ${gap === '0' ? 'Just' : gap} behind ${ahead.username}.` : me.rank === 1 ? ' Nobody is ahead of you.' : ''}`
              : 'You are not on this leaderboard yet. Games moved from a guest history are not ranked.'}
      </p>
      {!podium && entries.length === 0 && <p>Nobody is here yet. The first place is free.</p>}
      {(rows.length > 0 || (me && !listed)) && (
        <div className="card table-scroll">
          <table className="board">
            <thead>
              <tr>
                <th scope="col">Rank</th><th scope="col">Player</th>
                <th scope="col" className="board-extra">Country</th><th scope="col" className="board-extra">Level</th>
                <th scope="col">{value}</th>
              </tr>
            </thead>
            <tbody>{rows.map(row)}</tbody>
            {me && !listed && <tbody className="board-own">{row(me)}</tbody>}
          </table>
        </div>
      )}
    </>
  );
}
