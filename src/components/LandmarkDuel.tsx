import { useEffect, useState } from 'react';
import type { DuelRound } from '../lib/duel';
import type { Answer } from '../lib/landmarks';
import { t } from '../lib/language';
import type { Country } from '../types/game';
import { Sides, useTimeUp, type QuestionProps } from './DuelQuiz';
import { LandmarkAnswers, LandmarkForm, LandmarkModel, landmarkOf } from './LandmarkRound';

/** A landmark in a duel. The browser reads the names, and the server gives the points. */
export function LandmarkQuestion({ quiz, round, countries, left, open, onAnswer, onReady, onUnavailable }: QuestionProps) {
  const landmark = landmarkOf(round.locationId);
  const [found, setFound] = useState<Answer[]>([]);
  const [lost, setLost] = useState(false);
  const send = (all: Answer[]) => onAnswer('duel_landmark', { p_found: all });
  // What was found still counts when time is up.
  useTimeUp(left, () => send(found));
  useEffect(() => {
    // A tab that has been open since before this landmark was added does not know it.
    if (landmark) onReady();
    else onUnavailable();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  if (!landmark) return null;
  const end = (all: Answer[], out: boolean) => {
    setLost(out);
    send(all);
  };
  return (
    <Sides title={quiz.title} look={<LandmarkModel landmark={landmark} />}>
      <LandmarkAnswers landmark={landmark} found={found} shown={false} countries={countries} />
      {lost && <p className="form-error" role="status">{t('Three mistakes. This round is over.')}</p>}
      <LandmarkForm landmark={landmark} countries={countries} found={found} disabled={!open} onFound={setFound} onEnd={end} />
    </Sides>
  );
}

/** The landmark of a finished round, with what you found. */
export function LandmarkAnswer({ round, countries }: { round: DuelRound; countries: Map<string, Country> }) {
  const landmark = landmarkOf(round.locationId);
  if (!landmark) return null;
  return (
    <div className="landmark-shown">
      <LandmarkModel landmark={landmark} />
      <LandmarkAnswers landmark={landmark} found={round.mine?.found ?? []} shown points={false} countries={countries} />
    </div>
  );
}

/** Every landmark of a match that is over. */
export function LandmarkGallery({ rounds }: { rounds: DuelRound[] }) {
  return (
    <div className="map duel-shapes landmark-gallery">
      {rounds.map((r) => {
        const landmark = landmarkOf(r.locationId);
        return landmark && <figure key={r.n}><LandmarkModel landmark={landmark} /><figcaption>{t(landmark.name)}</figcaption></figure>;
      })}
    </div>
  );
}
