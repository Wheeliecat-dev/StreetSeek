import { useCallback, useMemo, useState } from 'react';
import { formatDistance } from '../lib/format';
import { modeInfo, ROUNDS_PER_GAME, totalScore } from '../lib/gameEngine';
import { LANGUAGE, rich, t } from '../lib/language';
import type { Player } from '../lib/player';
import { MAX_ROUND_SCORE } from '../lib/scoring';
import {
  byArea, inPeriod, MIN_SAMPLE, mostMissed, nameOfCountry, PERIODS, strongestAndWeakest, summarize, type AreaStats,
} from '../lib/statistics';
import type { Country, Settings } from '../types/game';
import { flagUrl } from '../lib/quizzes';
import { readCharacter } from '../lib/character';
import { Picture } from './Badge';
import { CharacterArt } from './CharacterArt';
import { CoverageMap, LEGEND, RAMP, step, type Shade } from './CoverageMap';
import { CountUp } from './Flair';
import { Page } from './Page';
import { Picks } from './Picks';
import { ScoreTrend } from './ScoreTrend';
import { SignInNote } from './SignInNote';
import '../stats.css';

interface Props {
  player: Player;
  countries: Map<string, Country>;
  units: Settings['units'];
  /** Guests can wipe the history in this browser. */
  onErase?: () => void;
}

const NONE = t('None yet');
const whole = (n: number | null) => (n === null ? NONE : Math.round(n).toLocaleString(LANGUAGE));
const tenths = (n: number) => n.toLocaleString(LANGUAGE, { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const seconds = (ms: number | null) => (ms === null ? NONE : t('{s} s', { s: tenths(ms / 1000) }));
const percent = (n: number | null) => (n === null ? NONE : `${Math.round(n * 100)}%`);
const duration = (ms: number) => {
  const minutes = Math.round(ms / 60_000);
  return minutes < 60 ? t('{minutes} min', { minutes }) : t('{minutes} h {minutes2} min', { minutes: Math.floor(minutes / 60), minutes2: minutes % 60 });
};

const DAY = 86_400_000;
const EARTH_KM = 40_075;
const FULL_GAME = ROUNDS_PER_GAME * MAX_ROUND_SCORE;
const SHADES: [Shade, string][] = [['average', t('Average score')], ['accuracy', t('Right country')], ['rounds', t('Streets played')]];
const FIRST_ROWS = 10;

/** A row of buttons of which one is on. */
function Card({ title, picture, wide, children }: { title: string; picture: string; wide?: boolean; children: React.ReactNode }) {
  return (
    <section className={`card stat-card${wide ? ' wide' : ''}`}>
      <h2><Picture id={picture} />{title}</h2>
      {children}
    </section>
  );
}

const Figures = ({ rows }: { rows: [string, string][] }) => (
  <dl className="figures">
    {rows.map(([label, value]) => <div key={label}><dt>{label}</dt><dd className={value === NONE ? 'none' : undefined}>{value}</dd></div>)}
  </dl>
);

/** Labelled bars on one shared scale. */
const Bars = ({ rows, max }: { rows: [label: React.ReactNode, amount: number | null, text: string][]; max: number }) => (
  <ul className="bars">
    {rows.map(([label, amount, text], i) => (
      <li key={i}><span>{label}</span><b>{text}</b><div className="xp-bar"><i style={{ width: `${Math.min(100, ((amount ?? 0) / max) * 100)}%` }} /></div></li>
    ))}
  </ul>
);

const Flag = ({ code }: { code: string }) => <img className="stat-flag" src={flagUrl(code)} alt="" loading="lazy" onError={(e) => { e.currentTarget.style.visibility = 'hidden'; }} />;

/** A stopwatch of one minute, filled up to the average guess. */
function Dial({ ms }: { ms: number }) {
  const seconds = Math.min(59.9, ms / 1000);
  const angle = (seconds / 60) * 2 * Math.PI;
  const [x, y] = [Math.sin(angle), -Math.cos(angle)];
  return (
    <svg className="dial" viewBox="-60 -74 120 136" role="img" aria-label={t('Average guess {value} seconds', { value: tenths(ms / 1000) })}>
      <path className="dial-button" d="M0-56V-68M-9-70H9M41-43 47-49" />
      <circle className="dial-case" r="56" /><circle className="dial-face" r="47" />
      <path className="dial-time" d={`M0 0V-47A47 47 0 ${seconds > 30 ? 1 : 0} 1 ${x * 47} ${y * 47}Z`} />
      {Array.from({ length: 12 }, (_, i) => <path key={i} className="dial-mark" d={i % 3 ? 'M0-43V-39' : 'M0-43V-35'} transform={`rotate(${i * 30})`} />)}
      <g className="dial-hand" style={{ rotate: `${seconds * 6}deg` }}><path d="M0 8V-36" /><circle r="5" /></g>
    </svg>
  );
}

/** Closest and average guess on a road from the street itself to the other side of the world. */
function Road({ closest, average, km }: { closest: number; average: number; km: (n: number) => string }) {
  // Every step along the road is ten times as far, from 10 m to 20,000 km.
  const place = (n: number) => `${Math.max(0, Math.min(1, (Math.log10(Math.max(n, 0.01)) + 2) / (Math.log10(20_000) + 2))) * 100}%`;
  return (
    <div className="road">
      <div className="road-line">
        <i className="road-goal" />
        <span className="road-stop" style={{ left: place(closest) }}><i /></span>
        <span className="road-stop far" style={{ left: place(average) }}><i /></span>
      </div>
      <dl className="figures">
        <div><dt>{rich('<0/>Closest guess', {}, <i className="road-dot" />)}</dt><dd>{km(closest)}</dd></div>
        <div><dt>{rich('<0/>Average distance', {}, <i className="road-dot far" />)}</dt><dd>{km(average)}</dd></div>
      </dl>
    </div>
  );
}

/** The last seven days, lit when a game was finished. Days change at midnight UTC, as streaks do. */
function Week({ games }: { games: Player['games'] }) {
  const today = Math.floor(Date.now() / DAY);
  const played = new Set(games.filter((g) => g.finished).map((g) => Math.floor(Date.parse(g.at) / DAY)));
  return (
    <ul className="week" aria-label={t('The last seven days')}>
      {Array.from({ length: 7 }, (_, i) => today - 6 + i).map((day) => {
        const date = new Date(day * DAY);
        const name = date.toLocaleDateString(LANGUAGE, { weekday: 'long', timeZone: 'UTC' });
        const on = played.has(day);
        return <li key={day} className={on ? 'on' : undefined} title={`${name}: ${on ? t('played') : t('not played')}`} aria-label={`${name}: ${on ? t('played') : t('not played')}`}>{name[0]}</li>;
      })}
    </ul>
  );
}

export function StatsPage({ player, countries, units, onErase }: Props) {
  const [days, setDays] = useState(0);
  const [shade, setShade] = useState<Shade>('average');
  const [confirming, setConfirming] = useState(false);

  const games = useMemo(() => inPeriod(player.games, days), [player.games, days]);
  const s = useMemo(() => summarize(games), [games]);
  const areas = useMemo(() => byArea(games, (c) => c), [games]);
  const regions = useMemo(() => byArea(games, (c) => countries.get(c)?.region), [games, countries]);
  const missed = useMemo(() => mostMissed(games).slice(0, 5), [games]);
  const trend = useMemo(() => games
    .filter((g) => g.finished && !modeInfo(g.mode).streak)
    .map((g) => ({ label: new Date(g.at).toLocaleDateString(LANGUAGE), value: totalScore(g) })), [games]);

  const km = useCallback((n: number | null) => (n === null ? NONE : formatDistance(n, units)), [units]);
  const describe = useCallback((a: AreaStats) => {
    const streets = t('{n} {n|street|streets}', { n: a.rounds });
    const right = t('{share} right', { share: percent(a.accuracy) });
    return [streets, a.average !== null && t('{average} average', { average: whole(a.average) }), right].filter(Boolean).join(', ');
  }, []);
  const laps = s.totalKm / EARTH_KM;
  const name = (code: string) => nameOfCountry(countries, code);
  const extremes = strongestAndWeakest(regions);
  const best = strongestAndWeakest(areas);

  return (
    <Page title={t('Statistics')}>
      {player.games.length > 0 && (
        <SignInNote action={t('Sign in to save your results')}>{t('These numbers are only kept in this browser.')}</SignInNote>
      )}
      {player.games.length > 0 && (
        <Picks label={t('Period')} options={PERIODS.map((p) => [p.days, p.name])} value={days} onPick={setDays} />
      )}

      {s.rounds === 0 ? (
        <div className="stats-empty">
          <CharacterArt character={readCharacter(player.profile?.character)} />
          <div>
            <p>{player.games.length ? t('You did not play in this period. Pick a longer one.') : t('Play a street and your numbers appear here.')}</p>
            <a className="btn primary" href="#/">{t('Play')}</a>
          </div>
        </div>
      ) : (
        <>
        <ul className="postcards">
          <li>
            <Picture id="perfectionist" />
            <h2>{t('Best game')}</h2>
            <b>{s.bestGame === null ? NONE : <CountUp to={s.bestGame} />}</b>
            <p>{s.bestGame === null ? t('Finish a game of five streets') : t('of {max} points', { max: FULL_GAME })}</p>
          </li>
          <li>
            <Picture id="around-the-world" />
            <h2>{t('Total distance')}</h2>
            <b>{km(s.totalKm)}</b>
            <p>{laps < 1 ? t('Your misses go {laps}% of the way around the Earth', { laps: Math.round(laps * 100) }) : t('Your misses go {value} times around the Earth', { value: Number(laps.toFixed(1)) })}</p>
          </li>
          <li>
            <Picture id="world-traveller" />
            <h2>{t('Streets')}</h2>
            <b><CountUp to={s.rounds} /></b>
            <p>{t('in {areas} {areas|country|countries}, {totalMs} of play', { areas: areas.length, totalMs: duration(s.totalMs) })}</p>
          </li>
          <li>
            <Picture id="on-fire" />
            <h2>{t('Days in a row')}</h2>
            <b><CountUp to={s.days.current} /></b>
            <Week games={player.games} />
          </li>
        </ul>
        <div className="stats-grid">
          {trend.length > 0 && (
            <Card title={t('Score per game')} picture="country-master" wide>
              <ScoreTrend points={trend} max={FULL_GAME} format={(v) => Math.round(v).toLocaleString(LANGUAGE)} />
            </Card>
          )}

          <Card title={t('Around the world')} picture="around-the-world" wide>
            <Picks label={t('Colour countries by')} options={SHADES} value={shade} onPick={setShade} />
            <CoverageMap areas={areas} shade={shade} countries={countries} describe={describe} />
            <ul className="legend">
              {LEGEND[shade].map((label, i) => <li key={label}><i style={{ background: RAMP[i] }} />{label}</li>)}
            </ul>
          </Card>

          <Card title={t('Strong and weak areas')} picture="europe-specialist" wide>
            {extremes || best ? (
              <ul className="extremes">
                {extremes && <Extreme strong title={t('Strongest region')} area={extremes.strongest} name={t(extremes.strongest.key)} />}
                {extremes && <Extreme title={t('Weakest region')} area={extremes.weakest} name={t(extremes.weakest.key)} />}
                {best && <Extreme strong title={t('Strongest country')} area={best.strongest} name={name(best.strongest.key)} flag />}
                {best && <Extreme title={t('Weakest country')} area={best.weakest} name={name(best.weakest.key)} flag />}
              </ul>
            ) : (
              <p className="dim">{t('This needs {minSample} scored streets in at least two regions, so one lucky guess does not decide it.', { minSample: MIN_SAMPLE })}</p>
            )}
          </Card>

          <Card title={t('Scores')} picture="bullseye">
            <h3>{t('Games')}</h3>
            <Bars max={FULL_GAME} rows={[
              [t('Best'), s.bestGame, whole(s.bestGame)], [t('Average'), s.averageGame, whole(s.averageGame)],
              [t('Median'), s.medianGame, whole(s.medianGame)], [t('Lowest'), s.worstGame, whole(s.worstGame)],
            ]} />
            <h3>{t('Streets')}</h3>
            <Bars max={MAX_ROUND_SCORE} rows={[[t('Best'), s.bestRound, whole(s.bestRound)], [t('Average'), s.averageRound, whole(s.averageRound)]]} />
            <Figures rows={[[t('Perfect streets'), String(s.perfectRounds)], [t('Right country'), percent(s.countryAccuracy)]]} />
          </Card>
          <Card title={t('Speed')} picture="speed-demon">
            <div className="speed">
              {s.averageMs !== null && <Dial ms={s.averageMs} />}
              <Figures rows={[[t('Average guess'), seconds(s.averageMs)], [t('Fastest guess'), seconds(s.fastest)]]} />
            </div>
            <Bars max={s.rounds} rows={[
              [t('Under 5 seconds'), s.under5, t('{value} of {goal}', { value: s.under5, goal: s.rounds })], [t('Under 10 seconds'), s.under10, t('{value} of {goal}', { value: s.under10, goal: s.rounds })],
              [t('Under 30 seconds'), s.under30, t('{value} of {goal}', { value: s.under30, goal: s.rounds })],
            ]} />
            <Figures rows={[
              [t('Fastest right country'), seconds(s.fastestCorrect)], [t('Fastest above 4,000'), seconds(s.fastestGood)],
              [t('Points per second'), whole(s.pointsPerSecond)],
            ]} />
          </Card>
          {s.closestKm !== null && s.averageKm !== null && (
            <Card title={t('Distance')} picture="close-enough"><Road closest={s.closestKm} average={s.averageKm} km={km} /></Card>
          )}
          <Card title={t('Games')} picture="high-roller">
            <Bars max={s.games} rows={[[t('Finished'), s.completed, String(s.completed)], [t('Left early'), s.abandoned, String(s.abandoned)]]} />
          </Card>
          <Card title={t('Streaks')} picture="on-fire">
            <Figures rows={[
              [t('Best streak'), String(s.bestStreak ?? 0)], [t('Average streak'), s.averageStreak === null ? NONE : tenths(s.averageStreak)],
              [t('Right in streaks'), String(s.streakHits)], [t('Most days in a row'), String(s.days.best)],
            ]} />
          </Card>
          {missed.length > 0 && (
            <Card title={t('Most missed')} picture="lost-tourist">
              <Bars max={missed[0].missed} rows={missed.map((m) => [<><Flag code={m.country} />{name(m.country)}</>, m.missed, t('{n} missed', { n: m.missed })])} />
            </Card>
          )}

          <AreaTable title={t('Regions')} label={t('Region')} picture="continental-drift" areas={regions} name={(k) => t(k)} km={km} />
          <AreaTable title={t('Countries')} label={t('Country')} picture="european-explorer" areas={areas} name={name} km={km} flags />
        </div>
        </>
      )}

      {onErase && (
        <button
          className="btn quiet"
          onBlur={() => setConfirming(false)}
          onClick={() => { if (confirming) onErase(); setConfirming(!confirming); }}
        >
          {confirming ? t('Click again to erase all games and badges') : t('Erase my history')}
        </button>
      )}
    </Page>
  );
}

function Extreme({ title, area, name, strong, flag }: { title: string; area: AreaStats; name: string; strong?: boolean; flag?: boolean }) {
  return (
    <li className={strong ? 'strong' : undefined}>
      <svg viewBox="-12 -12 24 24" aria-hidden="true"><path d={strong ? 'M0 7V-7M-6-1 0-7 6-1' : 'M0-7V7M-6 1 0 7 6 1'} /></svg>
      <div><p className="dim">{title}</p><b>{flag && <Flag code={area.key} />}{name}</b><p className="dim">{t('{average} average', { average: whole(area.average) })}</p></div>
    </li>
  );
}

function AreaTable({ title, label, picture, areas, name, km, flags }: {
  title: string; label: string; picture: string; areas: AreaStats[]; name: (key: string) => string; km: (n: number | null) => string; flags?: boolean;
}) {
  const [all, setAll] = useState(false);
  return (
    <Card title={title} picture={picture} wide>
      <div className="table-scroll">
        <table className="area-table">
          <thead>
            <tr><th>{label}</th><th>{t('Streets')}</th><th>{t('Average')}</th><th>{t('Best')}</th><th>{t('Lowest')}</th><th>{t('Distance')}</th><th>{t('Time')}</th><th>{t('Right')}</th></tr>
          </thead>
          <tbody>
            {(all ? areas : areas.slice(0, FIRST_ROWS)).map((a) => (
              <tr key={a.key}>
                <th scope="row">{flags && <Flag code={a.key} />}{name(a.key)}</th><td>{a.rounds}</td>
                <td>{a.average !== null && <>{whole(a.average)}<i className="meter"><i style={{ width: `${(a.average / MAX_ROUND_SCORE) * 100}%`, background: RAMP[step(a, 'average') ?? 0] }} /></i></>}</td>
                <td>{a.best === null ? '' : whole(a.best)}</td>
                <td>{a.worst === null ? '' : whole(a.worst)}</td><td>{a.km === null ? '' : km(a.km)}</td>
                <td>{seconds(a.ms)}</td><td>{percent(a.accuracy)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {areas.length > FIRST_ROWS && <button className="btn table-more" onClick={() => setAll(!all)}>{all ? t('Show fewer') : t('Show all {areas}', { areas: areas.length })}</button>}
    </Card>
  );
}
