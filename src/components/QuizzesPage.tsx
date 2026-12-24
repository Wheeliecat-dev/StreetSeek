import type { ReactNode } from 'react';
import { QUIZ_LANDINGS } from '../lib/landing';
import { picturesAvailable } from '../lib/pictures';
import { AnthemIcon, CapitalIcon, FlagIcon, GlobeIcon, NeighboursIcon, RouteIcon, SameIcon, SatelliteIcon, ThermometerIcon, WhoIcon } from './HomeArt';
import { Page } from './Page';
import '../help.css';
import '../quiz.css';

const ICONS: Record<string, ReactNode> = {
  flags: <FlagIcon />, anthems: <AnthemIcon />, satellite: <SatelliteIcon />, route: <RouteIcon />, warmer: <ThermometerIcon />,
  whoami: <WhoIcon />, same: <SameIcon />, capitals: <CapitalIcon />, neighbours: <NeighboursIcon />,
};

/** All mini-games on one page. */
export function QuizzesPage() {
  return (
    <Page title="Geography quizzes">
      <p className="lede">Flags, capitals, borders and more. Pick one and play right away.</p>
      <ul className="help-modes quiz-list">
        {QUIZ_LANDINGS.filter((l) => l.route !== 'satellite' || picturesAvailable).map((l) => (
          <li key={l.path}>
            <span className="help-icon" aria-hidden="true">{ICONS[l.route] ?? <GlobeIcon />}</span>
            <div><h2><a href={`${import.meta.env.BASE_URL}${l.path}`}>{l.name}</a></h2><p>{l.description}</p></div>
          </li>
        ))}
      </ul>
    </Page>
  );
}
