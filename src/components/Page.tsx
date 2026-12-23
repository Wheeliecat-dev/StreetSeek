import { accountsEnabled } from '../lib/supabase';
import { AccountMenu } from './AccountMenu';
import { TramRide } from './Flair';
import { Logo } from './Logo';

/** Frame shared by every screen that is not the menu or a game. */
export function Page({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <main className="page">
      <header className="page-header">
        <a href="#/" aria-label="StreetSeek, back to menu"><Logo /></a>
        <nav aria-label="Pages">
          <a href="#/">Play</a>{accountsEnabled && <a href="#/daily">Daily</a>}<a href="#/outlines">Outlines</a><a href="#/stats">Statistics</a><a href="#/badges">Badges</a>
          {accountsEnabled && <><a href="#/duel">Duel</a><a href="#/ranked">Ranked</a><a href="#/leaderboards">Leaderboards</a></>}
        </nav>
        <AccountMenu />
      </header>
      <TramRide />
      <h1>{title}</h1>
      {children}
      <footer className="page-footer"><a href="/privacy.html">Privacy</a></footer>
    </main>
  );
}
