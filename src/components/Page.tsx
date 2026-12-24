import { landingFor } from '../lib/landing';
import { useRoute } from '../lib/route';
import { accountsEnabled } from '../lib/supabase';
import { About } from './About';
import { AccountMenu } from './AccountMenu';
import { TramRide } from './Flair';
import { Logo } from './Logo';
import { Report } from './Report';

/** Frame shared by every screen that is not the menu or a game. */
export function Page({ title, children }: { title: string; children: React.ReactNode }) {
  const landing = landingFor(useRoute());
  return (
    <main className="page">
      <header className="page-header">
        <a href="#/" aria-label="StreetSeek, back to menu"><Logo /></a>
        <nav aria-label="Pages">
          <a href="#/">Play</a>{accountsEnabled && <a href="#/daily">Daily</a>}<a href="#/stats">Statistics</a><a href="#/badges">Badges</a>
          {accountsEnabled && <><a href="#/friends">Friends</a><a href="#/duel">Duel</a><a href="#/ranked">Ranked</a><a href="#/leaderboards">Leaderboards</a></>}
          <a href="#/help">How to play</a>
        </nav>
        <AccountMenu />
      </header>
      <TramRide />
      <h1>{title}</h1>
      {children}
      {landing && <About landing={landing} />}
      <footer className="page-footer"><a href={`${import.meta.env.BASE_URL}geography-quizzes`}>Geography quizzes</a><a href="/privacy.html">Privacy</a><Report /></footer>
    </main>
  );
}
