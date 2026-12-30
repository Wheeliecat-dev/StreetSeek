import { useEffect, useRef } from 'react';
import { leave, stay, useQuestion } from '../lib/backGuard';
import { t } from '../lib/language';

/** Asks before the Back button ends a game. */
export function LeaveDialog() {
  const question = useQuestion();
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => { if (question) dialog.current?.showModal(); }, [question]);
  if (!question) return null;
  return (
    // Keys must not reach the game. Escape, or Back once more on Android, closes the question.
    <dialog ref={dialog} className="leave-dialog" aria-labelledby="leave-title" onKeyDown={(e) => e.stopPropagation()} onCancel={(e) => { e.preventDefault(); stay(); }}>
      <h2 id="leave-title">{t('Leave this game?')}</h2>
      <p>{question.text ?? t('If you leave, this game is over.')}</p>
      <div className="row">
        <button className="btn primary" autoFocus onClick={stay}>{t('Keep playing')}</button>
        <button className="btn" onClick={leave}>{t('Leave')}</button>
      </div>
    </dialog>
  );
}
