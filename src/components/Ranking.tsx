import { formatDistance } from '../lib/format';
import { LANGUAGE, rich, t } from '../lib/language';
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
  const show = (n: number) => (distance ? formatDistance(n, units) : Math.round(n).toLocaleString(LANGUAGE));
  const rows = podium ? entries.slice(3) : entries;
  /** The nearest player with a better place, when that player is on the page. */
  const ahead = podium && listed ? entries.filter((e) => e.rank < me.rank).at(-1) : undefined;
  const gap = ahead && me ? show(Math.abs(ahead.value - me.value)) : '';

  const row = (e: Entry) => (
    <tr key={e.username} className={e.username === me?.username ? 'is-me' : undefined}>
      <td>{e.rank <= 3 ? <b className={`medal medal-${e.rank}`}>{e.rank}</b> : e.rank.toLocaleString(LANGUAGE)}</td>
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
        {!profile ? <>{rich('<0>Sign in</0> to compete. Games you play as a guest are not ranked.', {}, <a href="#/account" />)}</>
          : profile.visibility === 'private' ? <>{rich('Your profile is private, so you are not ranked. <0>Change this</0>', {}, <a href="#/account" />)}</>
            : me ? t('You are number {rank} of {total}.', { rank: me.rank, total })
                + (ahead ? (gap === '0' ? t(' Just behind {name}.', { name: ahead.username }) : t(' {gap} behind {name}.', { gap, name: ahead.username })) : me.rank === 1 ? t(' Nobody is ahead of you.') : '')
              : t('You are not on this leaderboard yet. Games moved from a guest history are not ranked.')}
      </p>
      {!podium && entries.length === 0 && <p>{t('Nobody is here yet. The first place is free.')}</p>}
      {(rows.length > 0 || (me && !listed)) && (
        <div className="card table-scroll">
          <table className="board">
            <thead>
              <tr>
                <th scope="col">{t('Rank')}</th><th scope="col">{t('Player')}</th>
                <th scope="col" className="board-extra">{t('Country')}</th><th scope="col" className="board-extra">{t('Level')}</th>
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
