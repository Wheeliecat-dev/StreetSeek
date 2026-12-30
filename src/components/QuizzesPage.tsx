import type { ReactNode } from 'react';
import { QUIZ_LANDINGS, type Landing } from '../lib/landing';
import { pageUrl, t } from '../lib/language';
import { picturesAvailable } from '../lib/pictures';
import { AnthemIcon, CapitalIcon, FlagIcon, GlobeIcon, LandmarkIcon, NeighboursIcon, RouteIcon, SameIcon, SatelliteIcon, ThermometerIcon, WhoIcon } from './HomeArt';
import { Page } from './Page';
import '../help.css';
import '../quiz.css';

const ICONS: Record<string, ReactNode> = {
  flags: <FlagIcon />, anthems: <AnthemIcon />, satellite: <SatelliteIcon />, route: <RouteIcon />, warmer: <ThermometerIcon />,
  whoami: <WhoIcon />, same: <SameIcon />, capitals: <CapitalIcon />, neighbours: <NeighboursIcon />, landmarks: <LandmarkIcon />,
};

/** A card for every mini-game. The links go to the pages that search engines can find, not to screens behind a hash. */
export function QuizCards({ heading: Heading, about }: { heading: 'h2' | 'h3'; about: (quiz: Landing) => string }) {
  return (
    <ul className="help-modes quiz-list">
      {QUIZ_LANDINGS.filter((l) => l.route !== 'satellite' || picturesAvailable).map((l) => (
        <li key={l.path}>
          <span className="help-icon" aria-hidden="true">{ICONS[l.route] ?? <GlobeIcon />}</span>
          <div><Heading><a href={pageUrl(l.path)}>{t(l.name)}</a></Heading><p>{about(l)}</p></div>
        </li>
      ))}
    </ul>
  );
}

/** All mini-games on one page. */
export function QuizzesPage() {
  return (
    <Page title={t('Geography quizzes')}>
      <p className="lede">{t('Flags, capitals, borders and more. Pick one and play right away.')}</p>
      <QuizCards heading="h2" about={(quiz) => t(quiz.description)} />
    </Page>
  );
}
