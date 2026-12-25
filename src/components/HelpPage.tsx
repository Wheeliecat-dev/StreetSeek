import { useEffect, useState, type ReactNode } from 'react';
import { readCharacter } from '../lib/character';
import { formatDistance } from '../lib/format';
import { ROUNDS_PER_GAME, STREAK_DISTANCE_KM } from '../lib/gameEngine';
import { LEAGUES } from '../lib/league';
import { flagUrl } from '../lib/quizzes';
import { MAX_ROUND_SCORE, rating, scoreFor } from '../lib/scoring';
import { play } from '../lib/sound';
import { accountsEnabled } from '../lib/supabase';
import type { Settings } from '../types/game';
import { CharacterArt } from './CharacterArt';
import {
  AnywayScene, Arrow, LandScene, LinesScene, LockScene, LookScene, MarkScene, MiniCompass, PickScene, PointsMap, SignsScene, SunScene, TrafficScene,
} from './HelpArt';
import { CalendarIcon, FlagIcon, Flame, GlobeIcon, PixelIcon, VideoIcon } from './HomeArt';
import { LeagueShield } from './LeagueShield';
import { Page } from './Page';
import { QuizCards } from './QuizzesPage';
import '../help.css';

const points = (km: number) => scoreFor(km).toLocaleString('en');

const EXAMPLES_KM = [50, 250, 1000, 2000, 5000];
const FARTHEST_KM = 5000;
/** The slider gives short distances more room, because that is where the points are. */
const toKm = (place: number) => FARTHEST_KM * place ** 3;
const toPlace = (km: number) => Math.cbrt(km / FARTHEST_KM);

const GUIDE = readCharacter('bdbbcfda');
const ASKER = readCharacter('efaedcaa');
const RIVAL = readCharacter('acfafeba');

const LETTERS: [string, string[]][] = [['ł', ['PL']], ['ő ű', ['HU']], ['ğ', ['TR']], ['ã õ', ['PT', 'BR']], ['ø', ['DK', 'NO']]];
const LEFT_DRIVERS = ['GB', 'IE', 'JP', 'TH', 'IN', 'AU', 'NZ', 'ZA', 'KE'];

/** The flags repeat what the text says, so they have no description of their own. */
const Flags = ({ codes }: { codes: string[] }) => <>{codes.map((code) => <img key={code} src={flagUrl(code)} alt="" />)}</>;

const TIPS: [string, string, ReactNode][] = [
  ['Read everything', 'Shop signs, road signs and adverts show the language. Web addresses can end in a country code, such as .pl or .br.', <SignsScene />],
  ['Know the letters', 'ł is Polish, ő and ű are Hungarian, ğ is Turkish, ã and õ point to Portuguese, and ø to Danish or Norwegian.', (
    <div className="help-letters" aria-hidden="true">{LETTERS.map(([letter, codes]) => <span key={letter}><b>{letter}</b><i><Flags codes={codes} /></i></span>)}</div>
  )],
  ['Watch the traffic', 'People drive on the left in Britain, Ireland, Japan, Thailand, India, Australia, New Zealand and much of southern and eastern Africa.', (
    <><TrafficScene /><div className="help-flags"><Flags codes={LEFT_DRIVERS} /></div></>
  )],
  ['Check the road lines', 'Yellow lines down the middle are common in the Americas. In most of Europe they are white.', <LinesScene />],
  ['Find the sun', 'Around midday it stands in the south if you are in Europe or North America, and in the north if you are in Australia or southern Africa. The compass shows which way you look.', <SunScene />],
  ['Look at the land', 'Plants, soil and roofs narrow it down when there is nothing to read.', <LandScene />],
  ['Guess anyway', 'A mark in the right part of the world still earns points. No mark earns nothing.', <AnywayScene score={points(2000)} />],
];

/** The rules of each mini-game, by the route of its page. */
const QUIZ_RULES: Record<string, string> = {
  flags: 'Type the name of the country that this flag belongs to. Ten flags per game.',
  outlines: 'You see nothing but the shape of a country. Type its name. Ten countries per game.',
  anthems: 'Listen to the first half minute of an anthem and type the name of the country. Ten anthems per game.',
  route: 'Name the countries between two others, until you can travel over land. Three routes of ten points, minus one for every country more than needed.',
  warmer: 'Name any country to start. Its colour shows how close you are to the hidden one, and an arrow shows the way. The fewer guesses, the better.',
  whoami: 'Name the country from its clues. The first clue is worth four points, and every further clue or wrong answer costs one. Ten countries per game.',
  same: 'Look around in two streets. Are they in the same country or not? One mistake ends the game.',
  capitals: `Pin the capital on a map without names. The closer your pin, the more points, up to ${MAX_ROUND_SCORE.toLocaleString('en')}. Five capitals per game.`,
  neighbours: 'Name every country that borders this one. You get 20 seconds, plus eight for each neighbour. Five countries per game.',
  satellite: 'You see a place from above. Drag and zoom to look for clues, then put your pin on the map. Five places per game.',
};

const FAQ: [string, ReactNode][] = [
  ['Is StreetSeek free?', 'Yes. There are no ads, lives or paid features.'],
  ...(accountsEnabled ? [
    ['Do I need an account?', <>No. You need one for duels, ranked, friends and a place on the leaderboards. <a href="#/account">Signing in</a> also saves your results outside this browser, and you can move your earlier games to your account.</>],
  ] as [string, ReactNode][] : []),
  ['What happens when time runs out?', 'Your mark on the map counts, even if you did not lock it in. Without a mark you score zero, and a streak ends. In a duel, a country name you typed counts too.'],
  ['How exact should my mark be in a video walk?', 'The right city is enough for almost all points. The distance is measured to the middle of the area where the video was filmed, not to the exact street.'],
  ['Do hints cost points?', 'No. Use as many as you like in Outlines, Flags and Anthems. Who am I? is the exception: every further clue costs a point.'],
  ['Do the mini-games count for my statistics?', 'Only the satellite game does. Of the others, just your best score is kept, in this browser.'],
  ...(accountsEnabled ? [
    ['When does the next daily challenge start?', 'At midnight UTC. Your days in a row are counted in UTC too.'],
    ['Why am I not on a leaderboard?', 'Only games you play while signed in count, and your profile must be public. Averages need 25 streets, or 10 for today. Duels and the daily challenge do not count for the leaderboards, except for the ranking on the daily page.'],
  ] as [string, ReactNode][] : []),
  ['Why do some streets look different or less sharp?', 'The pictures come from different sources. Many are made by volunteers with their own cameras.'],
  ['What if a street or video does not load?', 'The game looks for another place by itself. If that fails too, it asks you to try again.'],
];

/** Try it out: how far away is worth how much. */
function PointsSlider({ units }: { units: Settings['units'] }) {
  const [place, setPlace] = useState(() => toPlace(250));
  const km = toKm(place);
  const score = scoreFor(km);
  const settle = () => play(km < 1 ? 'good' : 'pin');
  return (
    <section className="card help-points" style={{ '--place': place } as React.CSSProperties}>
      <div className="help-points-text">
        <h3>Points</h3>
        <p>The closer your mark, the more points. The most you can get is {MAX_ROUND_SCORE.toLocaleString('en')} per place. Drag the mark to try it.</p>
      </div>
      <p className="help-score"><b>{score.toLocaleString('en')}</b><span>{formatDistance(km, units)} away. {rating(score, MAX_ROUND_SCORE)}.</span></p>
      <div className="help-track">
        <PointsMap />
        <div className="help-rail">
          <i className="help-gap" /><i className="help-answer" /><i className="help-guess" />
          <input
            type="range" min="0" max="1" step="0.005" value={place} aria-label="Distance from the right answer"
            aria-valuetext={`${formatDistance(km, units)}, ${score.toLocaleString('en')} points`}
            onChange={(e) => setPlace(Number(e.target.value))} onPointerUp={settle}
          />
        </div>
      </div>
      <div className="help-ticks">
        {EXAMPLES_KM.map((at) => (
          <button key={at} data-sound="pin" style={{ left: `${toPlace(at) * 100}%` }} onClick={() => setPlace(toPlace(at))}>
            <b>{points(at)}</b><span>{formatDistance(at, units)}</span>
          </button>
        ))}
      </div>
    </section>
  );
}

const KEYS: Record<string, [ReactNode, string]> = {
  ArrowLeft: [<Arrow turn={-90} />, 'left arrow'], ArrowRight: [<Arrow turn={90} />, 'right arrow'], ArrowUp: [<Arrow turn={0} />, 'up arrow'], ArrowDown: [<Arrow turn={180} />, 'down arrow'], '+': ['+', 'plus'], '-': ['-', 'minus'],
};

/** The keys light up when the visitor presses the real ones. */
function Controls() {
  const [down, setDown] = useState<string | null>(null);
  useEffect(() => {
    const press = (e: KeyboardEvent) => setDown(e.key === '=' ? '+' : e.key);
    const release = () => setDown(null);
    addEventListener('keydown', press);
    addEventListener('keyup', release);
    addEventListener('blur', release);
    return () => {
      removeEventListener('keydown', press);
      removeEventListener('keyup', release);
      removeEventListener('blur', release);
    };
  }, []);
  const keys = (...names: string[]) => (
    <span className="help-keys">{names.map((name) => <kbd key={name} className={down === name ? 'down' : undefined} role="img" aria-label={KEYS[name][1]}>{KEYS[name][0]}</kbd>)}</span>
  );
  return (
    <section className="card help-controls">
      <h3>Controls on a street</h3>
      <dl>
        <div><dt>Look around</dt><dd>{keys('ArrowLeft', 'ArrowRight')}Drag, or use the arrow keys</dd></div>
        <div><dt>Walk</dt><dd>{keys('ArrowUp', 'ArrowDown')}Click where you want to go, or use the arrow keys</dd></div>
        <div><dt>Zoom</dt><dd>{keys('+', '-')}Scroll, pinch, or press a key</dd></div>
        <div><dt>Face north</dt><dd><span className="help-keys"><MiniCompass /></span>Click the compass</dd></div>
        <div><dt>Map on a phone</dt><dd><span className="help-keys"><span className="help-open" aria-hidden="true">Open map</span></span>Tap Open map</dd></div>
      </dl>
    </section>
  );
}

function goTo(id: string) {
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  document.getElementById(id)?.scrollIntoView({ behavior: calm ? 'auto' : 'smooth' });
}

/** The rules, tips and common questions. */
export function HelpPage({ units }: { units: Settings['units'] }) {
  const steps: [string, ReactNode][] = [
    ['Pick a game mode and press Play.', <PickScene />],
    ['Look around for clues.', <LookScene />],
    ['Click the map to place your mark. You can still move it.', <MarkScene />],
    ['Lock in your guess to see the answer.', <LockScene score={points(250)} />],
  ];
  const modes: [ReactNode, string, ReactNode, string?][] = [
    [<VideoIcon />, 'Video walks', 'Watch somebody walk through a city. You cannot steer.'],
    [<GlobeIcon />, 'World, Europe, One country', 'Real streets. World can also be played without walking, or with a frozen view.'],
    [<PixelIcon />, 'Pixel Cities', 'Walk through a small pixel city, find the clues and pick the city on the map.', '#/pixel-cities'],
    [<Flame />, 'Streak', `Name the country or continent, or land within ${formatDistance(STREAK_DISTANCE_KM, units)}, until you miss.`],
    [<FlagIcon />, 'Mini-games', 'Quizzes about flags, capitals, borders, anthems and more. The rules of each one are below.', '#/quizzes'],
    ...(accountsEnabled ? [
      [<CalendarIcon />, 'Daily challenge', 'Five video walks, the same for everybody. One attempt a day.', '#/daily'],
      [<><CharacterArt character={GUIDE} head /><CharacterArt character={RIVAL} head /></>, 'Duel', 'Play up to four friends on the same streets, pixel cities or quiz questions, and the same clock.', '#/duel'],
      [<LeagueShield league={LEAGUES[4]} />, 'Ranked', 'Play a stranger for rank points. Once one of you locks in, the other has 15 seconds.', '#/ranked'],
    ] as [ReactNode, string, ReactNode, string][] : []),
  ];
  return (
    <Page title="How to play">
      <div className="help-hero">
        <p className="lede">You are somewhere in the world. Look around, find clues, and mark on the map where you think you are.</p>
        <div className="help-corner">
          <div className="help-guide"><CharacterArt character={GUIDE} /></div>
          {/* Plain links would change the route, which lives in the hash. */}
          <nav className="help-signpost" aria-label="On this page">
            {[['help-rules', 'Rules'], ['help-quizzes', 'Mini-games'], ['help-tips', 'Tips'], ['help-faq', 'FAQ']].map(([id, name]) => (
              <button key={id} onClick={() => goTo(id)}>{name}</button>
            ))}
          </nav>
        </div>
      </div>

      <h2 id="help-rules">Rules</h2>
      <ol className="help-steps">
        {steps.map(([text, art]) => <li key={text}>{art}<p>{text}</p></li>)}
      </ol>
      <p className="help-note">Most games have {ROUNDS_PER_GAME} places. You can set a time limit on the home screen.</p>
      <PointsSlider units={units} />
      <Controls />

      <h3 className="help-title">Game modes</h3>
      <ul className="help-modes">
        {modes.map(([icon, name, text, link]) => (
          <li key={name}>
            <span className="help-icon" aria-hidden="true">{icon}</span>
            <div><h4>{link ? <a href={link}>{name}</a> : name}</h4><p>{text}</p></div>
          </li>
        ))}
      </ul>

      <h2 id="help-quizzes">Mini-games</h2>
      <p className="help-note">Where you type a name, small typos and other common names, such as Holland, are understood.</p>
      <QuizCards heading="h3" about={(quiz) => QUIZ_RULES[quiz.route] ?? quiz.description} />
      {accountsEnabled && (
        <p className="help-note">
          All of them except the anthems and Same country? can also be played as <a href={`${import.meta.env.BASE_URL}duels`}>a duel with a friend</a>.
          You both get the same five questions and the same clock, and in most games a quick answer earns more points. The rules are shown before the first round.
        </p>
      )}

      <h2 id="help-tips">Tips</h2>
      <ul className="help-tips">
        {TIPS.map(([title, text, art]) => (
          <li key={title}><div className="help-picture">{art}</div><h3>{title}</h3><p>{text}</p></li>
        ))}
      </ul>

      <h2 id="help-faq">Frequently asked questions</h2>
      <div className="help-faq">
        <div>
          {FAQ.map(([question, answer]) => <details key={question}><summary>{question}</summary><p>{answer}</p></details>)}
        </div>
        <div className="help-asker" aria-hidden="true"><b>?</b><CharacterArt character={ASKER} /></div>
      </div>

      <div className="help-end"><p>Ready to get lost?</p><a className="btn primary" href="#/" data-sound="start">Play</a></div>
    </Page>
  );
}
