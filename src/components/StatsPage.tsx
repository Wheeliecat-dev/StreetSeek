import { useCallback, useMemo, useState } from 'react';
import { formatDistance } from '../lib/format';
import { modeInfo, ROUNDS_PER_GAME, totalScore } from '../lib/gameEngine';
import type { Player } from '../lib/player';
import { MAX_ROUND_SCORE } from '../lib/scoring';
import {
  byArea, inPeriod, MIN_SAMPLE, mostMissed, nameOfCountry, PERIODS, strongestAndWeakest, summarize, type AreaStats,
} from '../lib/statistics';
import type { Country, Settings } from '../types/game';
import { CoverageMap, LEGEND, RAMP, type Shade } from './CoverageMap';
import { Page } from './Page';
import { ScoreTrend } from './ScoreTrend';
import { SignInNote } from './SignInNote';

interface Props {
  player: Player;
  countries: Map<string, Country>;
  units: Settings['units'];
  /** Guests can wipe the history in this browser. */
  onErase?: () => void;
}

const NONE = 'None yet';
const whole = (n: number | null) => (n === null ? NONE : Math.round(n).toLocaleString('en'));
const seconds = (ms: number | null) => (ms === null ? NONE : `${(ms / 1000).toFixed(1)} s`);
const percent = (n: number | null) => (n === null ? NONE : `${Math.round(n * 100)}%`);
const duration = (ms: number) => {
  const minutes = Math.round(ms / 60_000);
  return minutes < 60 ? `${minutes} min` : `${Math.floor(minutes / 60)} h ${minutes % 60} min`;
};

function Figures({ title, rows }: { title: string; rows: [string, string][] }) {
  return (
    <section className="card">
      <h2>{title}</h2>
      <dl className="figures">
        {rows.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
      </dl>
    </section>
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
    .map((g) => ({ label: new Date(g.at).toLocaleDateString(), value: totalScore(g) })), [games]);

  const km = useCallback((n: number | null) => (n === null ? NONE : formatDistance(n, units)), [units]);
  const describe = useCallback((a: AreaStats) => {
    const streets = `${a.rounds} ${a.rounds === 1 ? 'street' : 'streets'}`;
    return `${streets}, ${a.average === null ? '' : `${whole(a.average)} average, `}${percent(a.accuracy)} right`;
  }, []);
  const name = (code: string) => nameOfCountry(countries, code);
  const extremes = strongestAndWeakest(regions);
  const best = strongestAndWeakest(areas);

  return (
    <Page title="Statistics">
      {player.games.length > 0 && (
        <SignInNote action="Sign in to save your results">These numbers are only kept in this browser.</SignInNote>
      )}
      <div className="filters">
        <label className="field"><span>Period</span>
          <select value={days} onChange={(e) => setDays(Number(e.target.value))}>
            {PERIODS.map((p) => <option key={p.days} value={p.days}>{p.name}</option>)}
          </select>
        </label>
      </div>

      {s.rounds === 0 ? (
        <p>{player.games.length ? 'You did not play in this period. Pick a longer one.' : 'Play a street and your numbers appear here.'}</p>
      ) : (
        <div className="stats-grid">
          {trend.length > 0 && (
            <section className="card wide">
              <h2>Score per game</h2>
              <ScoreTrend points={trend} max={ROUNDS_PER_GAME * MAX_ROUND_SCORE} format={(v) => Math.round(v).toLocaleString('en')} />
            </section>
          )}

          <section className="card wide">
            <h2>Around the world</h2>
            <label className="field"><span>Colour countries by</span>
              <select value={shade} onChange={(e) => setShade(e.target.value as Shade)}>
                <option value="average">Average score</option>
                <option value="accuracy">Right country</option>
                <option value="rounds">Streets played</option>
              </select>
            </label>
            <CoverageMap areas={areas} shade={shade} countries={countries} describe={describe} />
            <ul className="legend">
              {LEGEND[shade].map((label, i) => <li key={label}><i style={{ background: RAMP[i] }} />{label}</li>)}
            </ul>
          </section>

          <section className="card wide">
            <h2>Strong and weak areas</h2>
            {extremes || best ? (
              <dl className="figures four">
                {extremes && <div><dt>Strongest region</dt><dd>{extremes.strongest.key}</dd><p className="dim">{whole(extremes.strongest.average)} average</p></div>}
                {extremes && <div><dt>Weakest region</dt><dd>{extremes.weakest.key}</dd><p className="dim">{whole(extremes.weakest.average)} average</p></div>}
                {best && <div><dt>Strongest country</dt><dd>{name(best.strongest.key)}</dd><p className="dim">{whole(best.strongest.average)} average</p></div>}
                {best && <div><dt>Weakest country</dt><dd>{name(best.weakest.key)}</dd><p className="dim">{whole(best.weakest.average)} average</p></div>}
              </dl>
            ) : (
              <p className="dim">This needs {MIN_SAMPLE} scored streets in at least two regions, so one lucky guess does not decide it.</p>
            )}
          </section>

          <Figures title="Scores" rows={[
            ['Average game', whole(s.averageGame)], ['Median game', whole(s.medianGame)],
            ['Best game', whole(s.bestGame)], ['Lowest game', whole(s.worstGame)],
            ['Average street', whole(s.averageRound)], ['Best street', whole(s.bestRound)],
            ['Perfect streets', String(s.perfectRounds)], ['Right country', percent(s.countryAccuracy)],
          ]} />
          <Figures title="Speed" rows={[
            ['Average guess', seconds(s.averageMs)], ['Fastest guess', seconds(s.fastest)],
            ['Fastest right country', seconds(s.fastestCorrect)], ['Fastest above 4,000', seconds(s.fastestGood)],
            ['Under 5 seconds', String(s.under5)], ['Under 10 seconds', String(s.under10)],
            ['Under 30 seconds', String(s.under30)], ['Points per second', whole(s.pointsPerSecond)],
          ]} />
          <Figures title="Distance" rows={[
            ['Average distance', km(s.averageKm)], ['Closest guess', km(s.closestKm)], ['Total distance', km(s.totalKm)],
          ]} />
          <Figures title="Play" rows={[
            ['Games finished', String(s.completed)], ['Games left early', String(s.abandoned)],
            ['Streets', String(s.rounds)], ['Time played', duration(s.totalMs)],
          ]} />
          <Figures title="Streaks" rows={[
            ['Best streak', String(s.bestStreak ?? 0)], ['Average streak', s.averageStreak === null ? NONE : s.averageStreak.toFixed(1)],
            ['Right in streaks', String(s.streakHits)], ['Days in a row', `${s.days.current} (best ${s.days.best})`],
          ]} />
          {missed.length > 0 && (
            <section className="card">
              <h2>Most missed</h2>
              <ul className="breakdown">
                {missed.map((m) => <li key={m.country}><span>{name(m.country)}</span><b>{m.missed} missed</b></li>)}
              </ul>
            </section>
          )}

          <AreaTable title="Regions" label="Region" areas={regions} name={(k) => k} km={km} />
          <AreaTable title="Countries" label="Country" areas={areas} name={name} km={km} />
        </div>
      )}

      {onErase && player.games.length > 0 && (
        <button
          className="btn quiet"
          onBlur={() => setConfirming(false)}
          onClick={() => { if (confirming) onErase(); setConfirming(!confirming); }}
        >
          {confirming ? 'Click again to erase all games and badges' : 'Erase my history'}
        </button>
      )}
    </Page>
  );
}

function AreaTable({ title, label, areas, name, km }: {
  title: string; label: string; areas: AreaStats[]; name: (key: string) => string; km: (n: number | null) => string;
}) {
  return (
    <section className="card wide">
      <h2>{title}</h2>
      <div className="table-scroll">
        <table>
          <thead>
            <tr><th>{label}</th><th>Streets</th><th>Average</th><th>Best</th><th>Lowest</th><th>Distance</th><th>Time</th><th>Right</th></tr>
          </thead>
          <tbody>
            {areas.map((a) => (
              <tr key={a.key}>
                <th scope="row">{name(a.key)}</th><td>{a.rounds}</td>
                <td>{a.average === null ? '' : whole(a.average)}</td><td>{a.best === null ? '' : whole(a.best)}</td>
                <td>{a.worst === null ? '' : whole(a.worst)}</td><td>{a.km === null ? '' : km(a.km)}</td>
                <td>{seconds(a.ms)}</td><td>{percent(a.accuracy)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
