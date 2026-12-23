import { Logo } from './Logo';

/** Frame shared by every screen that is not the menu or a game. */
export function Page({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <main className="page">
      <header className="page-header">
        <a href="#/" aria-label="StreetSeek, back to menu"><Logo /></a>
        <nav aria-label="Pages">
          <a href="#/">Play</a><a href="#/stats">Statistics</a><a href="#/badges">Badges</a>
        </nav>
      </header>
      <h1>{title}</h1>
      {children}
    </main>
  );
}
