import type { ReactNode } from 'react';
import { formatDistance } from '../lib/format';
import { ROUNDS_PER_GAME, STREAK_DISTANCE_KM } from '../lib/gameEngine';
import { MAX_ROUND_SCORE, scoreFor } from '../lib/scoring';
import { accountsEnabled } from '../lib/supabase';
import type { Settings } from '../types/game';
import { Page } from './Page';
import '../help.css';

const EXAMPLES_KM = [50, 250, 1000, 2000, 5000];

const TIPS: [string, string][] = [
  ['Read everything', 'Shop signs, road signs and adverts show the language. Web addresses can end in a country code, such as .pl or .br.'],
  ['Know the letters', 'ł is Polish, ő and ű are Hungarian, ğ is Turkish, ã and õ point to Portuguese, and ø to Danish or Norwegian.'],
  ['Watch the traffic', 'People drive on the left in Britain, Ireland, Japan, Thailand, India, Australia, New Zealand and much of southern and eastern Africa.'],
  ['Check the road lines', 'Yellow lines down the middle are common in the Americas. In most of Europe they are white.'],
  ['Find the sun', 'Around midday it stands in the south if you are in Europe or North America, and in the north if you are in Australia or southern Africa. The compass shows which way you look.'],
  ['Look at the land', 'Plants, soil and roofs narrow it down when there is nothing to read.'],
  ['Guess anyway', 'A mark in the right part of the world still earns points. No mark earns nothing.'],
];

const FAQ: [string, ReactNode][] = [
  ['Is StreetSeek free?', 'Yes. There are no ads, lives or paid features.'],
  ...(accountsEnabled ? [
    ['Do I need an account?', <>No. You need one for duels, ranked, friends and a place on the leaderboards. <a href="#/account">Signing in</a> also saves your results outside this browser, and you can move your earlier games to your account.</>],
  ] as [string, ReactNode][] : []),
  ['What happens when time runs out?', 'Your mark on the map counts, even if you did not lock it in. Without a mark you score zero, and a streak ends.'],
  ['How exact should my mark be in a video walk?', 'The right city is enough for almost all points. The distance is measured to the middle of the area where the video was filmed, not to the exact street.'],
  ['Do hints cost points?', 'No. Use as many as you like in the mini-games.'],
  ...(accountsEnabled ? [
    ['When does the next daily challenge start?', 'At midnight UTC. Your days in a row are counted in UTC too.'],
    ['Why am I not on a leaderboard?', 'Only games you play while signed in count, and your profile must be public. Averages need 25 streets, or 10 for today. Duels and the daily challenge do not count for the leaderboards, except for the ranking on the daily page.'],
  ] as [string, ReactNode][] : []),
  ['Why do some streets look different or less sharp?', 'The pictures come from different sources. Many are made by volunteers with their own cameras.'],
  ['What if a street or video does not load?', 'The game looks for another place by itself. If that fails too, it asks you to try again.'],
];

/** The rules, tips and common questions. */
export function HelpPage({ units }: { units: Settings['units'] }) {
  const far = (km: number) => formatDistance(km, units);
  return (
    <Page title="How to play">
      <p className="lede">You are somewhere in the world. Look around, find clues, and mark on the map where you think you are.</p>
      <nav className="help-links" aria-label="On this page">
        {/* Plain links would change the route, which lives in the hash. */}
        {[['help-rules', 'Rules'], ['help-tips', 'Tips'], ['help-faq', 'FAQ']].map(([id, name]) => (
          <button key={id} className="btn" onClick={() => document.getElementById(id)?.scrollIntoView()}>{name}</button>
        ))}
      </nav>

      <h2 id="help-rules">Rules</h2>
      <div className="stats-grid">
        <section className="card">
          <h3>A game</h3>
          <ol>
            <li>Pick a game mode and press Play.</li>
            <li>Look around for clues.</li>
            <li>Click the map to place your mark. You can still move it.</li>
            <li>Lock in your guess to see the answer.</li>
          </ol>
          <p>Most games have {ROUNDS_PER_GAME} places. You can set a time limit on the home screen.</p>
        </section>
        <section className="card">
          <h3>Points</h3>
          <p>The closer your mark, the more points. The most you can get is {MAX_ROUND_SCORE.toLocaleString('en')} per place.</p>
          <table>
            <thead><tr><th scope="col">Distance</th><th scope="col">Points</th></tr></thead>
            <tbody>
              {EXAMPLES_KM.map((km) => <tr key={km}><th scope="row">{far(km)}</th><td>{scoreFor(km).toLocaleString('en')}</td></tr>)}
            </tbody>
          </table>
        </section>
        <section className="card">
          <h3>Controls on a street</h3>
          <dl>
            <div><dt>Look around</dt><dd>Drag, or use the left and right arrow keys</dd></div>
            <div><dt>Walk</dt><dd>Click where you want to go, or use the up and down arrow keys</dd></div>
            <div><dt>Zoom</dt><dd>Scroll, pinch, or press + and -</dd></div>
            <div><dt>Face north</dt><dd>Click the compass</dd></div>
            <div><dt>Map on a phone</dt><dd>Tap Open map</dd></div>
          </dl>
        </section>
        <section className="card">
          <h3>Game modes</h3>
          <dl>
            <div><dt>Video walks</dt><dd>Watch somebody walk through a city. You cannot steer.</dd></div>
            <div><dt>World, Europe, One country</dt><dd>Real streets. World can also be played without walking, or with a frozen view.</dd></div>
            <div><dt>Streak</dt><dd>Name the country or continent, or land within {far(STREAK_DISTANCE_KM)}, until you miss.</dd></div>
            <div><dt>Mini-games</dt><dd>Name countries by their outline, flag or anthem{accountsEnabled && ', or find places on satellite pictures'}.</dd></div>
            {accountsEnabled && (
              <>
                <div><dt><a href="#/daily">Daily challenge</a></dt><dd>Five video walks, the same for everybody. One attempt a day.</dd></div>
                <div><dt><a href="#/duel">Duel</a></dt><dd>Play a friend on the same places and the same clock.</dd></div>
                <div><dt><a href="#/ranked">Ranked</a></dt><dd>Play a stranger for rank points. Once one of you locks in, the other has 15 seconds.</dd></div>
              </>
            )}
          </dl>
        </section>
      </div>

      <h2 id="help-tips">Tips</h2>
      <ul className="help-tips">
        {TIPS.map(([title, text]) => <li key={title} className="card"><h3>{title}</h3><p>{text}</p></li>)}
      </ul>

      <h2 id="help-faq">Frequently asked questions</h2>
      <div className="help-faq">
        {FAQ.map(([question, answer]) => <details key={question}><summary>{question}</summary><p>{answer}</p></details>)}
      </div>
    </Page>
  );
}
