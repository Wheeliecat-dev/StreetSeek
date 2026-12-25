import { landingFor } from '../lib/landing';
import { t } from '../lib/language';
import { useRoute } from '../lib/route';
import { accountsEnabled } from '../lib/supabase';
import { About } from './About';
import { AccountMenu } from './AccountMenu';
import { TramRide } from './Flair';
import { LanguageSelect } from './LanguageSelect';
import { Logo } from './Logo';
import { Report } from './Report';

/** Frame shared by every screen that is not the menu or a game. */
export function Page({ title, children }: { title: string; children: React.ReactNode }) {
  const landing = landingFor(useRoute());
  return (
    <main className="page">
      <header className="page-header">
        <a href="#/" aria-label={t('StreetSeek, back to menu')}><Logo /></a>
        <nav aria-label={t('Pages')}>
          <a href="#/">{t('Play')}</a>{accountsEnabled && <a href="#/daily">{t('Daily')}</a>}<a href="#/stats">{t('Statistics')}</a><a href="#/badges">{t('Badges')}</a>
          {accountsEnabled && <><a href="#/friends">{t('Friends')}</a><a href="#/duel">{t('Duel')}</a><a href="#/ranked">{t('Ranked')}</a><a href="#/leaderboards">{t('Leaderboards')}</a></>}
          <a href="#/help">{t('How to play')}</a>
        </nav>
        <AccountMenu />
      </header>
      <TramRide />
      <h1>{title}</h1>
      {children}
      {landing && <About landing={landing} />}
      <footer className="page-footer"><a href={`${import.meta.env.BASE_URL}geography-quizzes`}>{t('Geography quizzes')}</a><a href="/privacy.html">{t('Privacy')}</a><Report /><LanguageSelect /></footer>
    </main>
  );
}
