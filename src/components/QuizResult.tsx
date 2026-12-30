import { useState, type ReactNode } from 'react';
import { focusAtTop } from '../lib/focus';
import { t } from '../lib/language';
import { loadBest, saveBest, type MiniGame } from '../lib/storage';
import { tally } from '../lib/tally';
import { Confetti } from './Flair';
import { Page } from './Page';
import '../quiz.css';

/** Keeps the personal best of a mini-game and counts its games. `fewest` is for games where less is better. */
export function useBest(game: MiniGame, fewest = false) {
  const [best, setBest] = useState(() => loadBest(game));
  const [record, setRecord] = useState(false);
  return {
    best,
    record,
    start: () => {
      setRecord(false);
      tally('start', game);
    },
    finish: (score: number) => {
      tally('finish', game);
      const better = score > 0 && (!best || (fewest ? score < best : score > best));
      setRecord(better);
      if (!better) return;
      setBest(score);
      saveBest(game, score);
    },
  };
}

interface Props {
  title: string;
  score: ReactNode;
  /** What the score means, such as "of 25 neighbours named". */
  text: string;
  best: string;
  record: boolean;
  onAgain: () => void;
  /** List items, one per question. */
  children: ReactNode;
}

/** The end of a mini-game. */
export function QuizResult({ title, score, text, best, record, onAgain, children }: Props) {
  return (
    <Page title={title}>
      {record && <Confetti />}
      <section className="score-card challenge">
        <p className="score">{score}</p>
        <p>{text}</p>
        <p className="mode-name">{record ? <mark>{t('New personal best')}</mark> : best}</p>
      </section>
      <button className="btn primary" ref={focusAtTop} onClick={onAgain}>{t('Play again')}</button>
      <h2>{t('Your answers')}</h2>
      <ol className="breakdown challenge">{children}</ol>
    </Page>
  );
}
