import { useEffect, useState } from 'react';
import { readCharacter } from '../lib/character';
import type { Duel, DuelPlayer, Outcome } from '../lib/duel';
import { rich, t } from '../lib/language';
import { leagueOf } from '../lib/league';
import { play } from '../lib/sound';
import { rpc } from '../lib/supabase';
import { levelOf } from '../lib/xp';
import { ArenaSky, RecentForm } from './Arena';
import { CharacterArt } from './CharacterArt';
import { CountUp } from './Flair';
import { LeagueShield } from './LeagueShield';

interface Side { character: string | null; recent: Outcome[] }
interface Sides { me: Side; opponent: Side }

/** When the two halves meet, and how long they take to open again. Both match arena.css. */
const IMPACT_MS = 420;
const LEAVE_MS = 700;

/**
 * Presents both players of a ranked match while the first street loads underneath.
 * Counts down in the middle, then opens like a pair of doors.
 */
export function Versus({ duel, countdown }: { duel: Duel; countdown: number | null }) {
  // Without the details the screen still shows names and leagues.
  const [sides, setSides] = useState<Partial<Sides> | null>(null);
  const started = countdown === 0;
  // Somebody who returns to a street that is being played has seen this already.
  const [gone, setGone] = useState(started);

  useEffect(() => {
    let current = true;
    rpc<Sides>('duel_versus', { p_duel: duel.id }).then((s) => current && setSides(s), () => current && setSides({}));
    return () => { current = false; };
  }, [duel.id]);
  const ready = sides !== null;
  useEffect(() => {
    if (!ready || gone) return;
    const timer = setTimeout(() => play('versus'), IMPACT_MS);
    return () => clearTimeout(timer);
  }, [ready, gone]);
  useEffect(() => {
    if (!started) return;
    const timer = setTimeout(() => setGone(true), LEAVE_MS);
    return () => clearTimeout(timer);
  }, [started]);

  if (gone) return null;
  return (
    <section className={`versus${started ? ' leaving' : ''}`} aria-label={t('Match found')}>
      {!started && <ArenaSky />}
      {sides && (
        <>
          <Half player={duel.me} side={sides.me} />
          <Half player={duel.others[0]} side={sides.opponent} rival />
          <div className="versus-middle" aria-hidden="true">
            <i /><i />
            <b key={countdown}>{countdown === null ? 'VS' : countdown || t('Go')}</b>
          </div>
        </>
      )}
      <p className="versus-status" role="status">{countdown === null ? t('Loading the first street') : t('Get ready')}</p>
    </section>
  );
}

function Half({ player, side, rival = false }: { player: DuelPlayer | null; side?: Side; rival?: boolean }) {
  const rating = player?.rating ?? 0;
  const league = leagueOf(rating);
  return (
    <div className={`versus-half ${rival ? 'rival' : 'own'}`}>
      <div className="versus-lines" aria-hidden="true" />
      <div className="versus-player">
        <div className="versus-character"><CharacterArt character={readCharacter(side?.character)} /></div>
        <div className="versus-card">
          <h2>{player?.username ?? t('Deleted player')}</h2>
          {player && <p className="versus-level">{t('Level {level}', { level: levelOf(player.xp).level })}</p>}
          <p className="versus-rank">
            <LeagueShield league={league} />
            <span><b>{t(league.name)}</b><span>{rich('<0/> rank points', {}, <CountUp to={rating} ms={1300} />)}</span></span>
          </p>
          {side && <p className="versus-form"><span>{t('Last 5')}</span><RecentForm results={side.recent} /></p>}
        </div>
      </div>
    </div>
  );
}
