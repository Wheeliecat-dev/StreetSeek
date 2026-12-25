import { useEffect, useState } from 'react';
import type { ServerProfile } from '../lib/account';
import { readCharacter } from '../lib/character';
import { inkOn } from '../lib/format';
import { t } from '../lib/language';
import { flagUrl } from '../lib/quizzes';
import { rpc } from '../lib/supabase';
import { levelOf } from '../lib/xp';
import type { Country } from '../types/game';
import { CharacterArt } from './CharacterArt';
import type { Entry } from './Ranking';

/** Characters already fetched, so switching between leaderboards asks for each player once. */
const looks = new Map<string, Promise<string | null>>();
const lookOf = (username: string) => {
  let look = looks.get(username);
  if (!look) {
    look = rpc<{ profile: ServerProfile } | null>('get_profile', { p_username: username }).then((p) => p?.profile.character ?? null);
    look.catch(() => looks.delete(username));
    looks.set(username, look);
  }
  return look;
};

function Figure({ entry, own }: { entry: Entry; own?: string | null }) {
  const [look, setLook] = useState<string | null | undefined>(own);
  useEffect(() => {
    if (own !== undefined) return setLook(own);
    let current = true;
    lookOf(entry.username).then((l) => current && setLook(l), () => current && setLook(null));
    return () => { current = false; };
  }, [entry.username, own]);

  if (look === undefined) return null;
  if (look) return <CharacterArt character={readCharacter(look)} />;
  return <span className="podium-ball" style={{ background: entry.avatarColor, color: inkOn(entry.avatarColor) }}>{entry.username[0].toUpperCase()}</span>;
}

interface Props {
  /** The best three, or null while they load. */
  entries: Entry[] | null;
  me?: string;
  /** The player's own character, which may be newer than the stored one. */
  character?: string | null;
  show: (value: number) => string;
  countries: Map<string, Country>;
}

/** The best three on a stage. A place nobody holds yet is up for grabs. */
export function Podium({ entries, me, character, show, countries }: Props) {
  return (
    <ol className={`podium${entries ? '' : ' waiting'}`} aria-hidden={!entries}>
      {[0, 1, 2].map((i) => {
        const e = entries?.[i];
        const place = Math.min(e?.rank ?? i + 1, 3);
        return (
          <li key={e?.username ?? i} className={`podium-spot spot-${i + 1} place-${place}${e ? '' : ' free'}${e && e.username === me ? ' is-me' : ''}`}>
            {e ? (
              <a href={`#/u/${e.username}`}>
                <span className="podium-figure" aria-hidden="true">
                  {place === 1 && <svg className="podium-crown" viewBox="0 0 40 26"><path d="M4 23 1 6l10 7L20 1l9 12 10-7-3 17Z" /><circle cx="20" cy="17" r="3" /></svg>}
                  <Figure entry={e} own={e.username === me ? character : undefined} />
                </span>
                <span className="podium-block">
                  <span className="podium-rank">{e.rank}</span>
                  <b className="podium-name">{e.username}</b>
                  <b className="podium-value">{show(e.value)}</b>
                  <span className="podium-from">
                    {e.country && countries.has(e.country) && <img className="stat-flag" src={flagUrl(e.country)} alt={countries.get(e.country)!.name} onError={(ev) => { ev.currentTarget.style.display = 'none'; }} />}
                    {t('Level {level}', { level: levelOf(e.xp).level })}
                  </span>
                </span>
              </a>
            ) : <span className="podium-block"><span className="podium-rank">{i + 1}</span>{entries && t('Free place')}</span>}
          </li>
        );
      })}
    </ol>
  );
}
