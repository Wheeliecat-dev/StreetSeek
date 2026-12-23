import { formatDistance } from '../lib/format';
import type { Profile } from '../lib/player';
import { levelOf } from '../lib/xp';
import type { Country, Settings } from '../types/game';

interface Entry {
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
  profile: Profile | null;
  countries: Map<string, Country>;
  units: Settings['units'];
}

/** Who is where on a leaderboard, with the player's own place. */
export function Ranking({ board, value, distance, profile, countries, units }: Props) {
  const { entries, me, total } = board;
  const listed = me && entries.some((e) => e.username === me.username);

  const row = (e: Entry) => (
    <tr key={e.username} className={e.username === me?.username ? 'is-me' : undefined}>
      <td>{e.rank <= 3 ? <b className={`medal medal-${e.rank}`}>{e.rank}</b> : e.rank.toLocaleString('en')}</td>
      <th scope="row">
        <a href={`#/u/${e.username}`}>
          <i className="dot" style={{ background: e.avatarColor }} aria-hidden="true" />{e.username}
        </a>
      </th>
      <td className="board-extra">{(e.country && countries.get(e.country)?.name) ?? ''}</td>
      <td className="board-extra">{levelOf(e.xp).level}</td>
      <td><b>{distance ? formatDistance(e.value, units) : Math.round(e.value).toLocaleString('en')}</b></td>
    </tr>
  );

  return (
    <>
      <p className="board-place">
        {!profile ? <><a href="#/account">Sign in</a> to compete. Games you play as a guest are not ranked.</>
          : profile.visibility === 'private' ? <>Your profile is private, so you are not ranked. <a href="#/account">Change this</a></>
            : me ? `You are number ${me.rank.toLocaleString('en')} of ${total.toLocaleString('en')}.`
              : 'You are not on this leaderboard yet. Games moved from a guest history are not ranked.'}
      </p>
      {entries.length === 0 ? <p>Nobody is here yet. The first place is free.</p> : (
        <div className="card table-scroll">
          <table className="board">
            <thead>
              <tr>
                <th scope="col">Rank</th><th scope="col">Player</th>
                <th scope="col" className="board-extra">Country</th><th scope="col" className="board-extra">Level</th>
                <th scope="col">{value}</th>
              </tr>
            </thead>
            <tbody>{entries.map(row)}</tbody>
            {me && !listed && <tbody className="board-own">{row(me)}</tbody>}
          </table>
        </div>
      )}
    </>
  );
}
