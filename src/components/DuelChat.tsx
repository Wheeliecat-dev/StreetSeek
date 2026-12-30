import { useEffect, useRef } from 'react';
import type { Duel } from '../lib/duel';
import { t } from '../lib/language';
import { COLORS, RIVALS } from '../lib/leaflet';
import { useAction } from '../lib/useAction';

export interface ChatProps {
  duel: Duel;
  /** Kept outside, so that the next round does not erase half a message. */
  draft: string;
  onDraft: (text: string) => void;
  onSay: (text: string) => Promise<void>;
}

/** Messages between rounds and after the match. Shows nothing while the server keeps the chat closed. */
export function DuelChat({ duel, draft, onDraft, onSay }: ChatProps) {
  const { chat, others } = duel;
  const { busy, run, note } = useAction();
  const log = useRef<HTMLUListElement>(null);
  const newest = chat?.at(-1)?.id;
  useEffect(() => { log.current?.scrollTo({ top: log.current.scrollHeight }); }, [newest]);

  const here = others.filter((p) => p && !p.left);
  if (!chat || !here.length) return null;
  const send = (e: React.FormEvent) => {
    e.preventDefault();
    const text = draft.trim();
    if (!text || busy) return;
    void run(async () => {
      await onSay(text);
      onDraft('');
    });
  };
  const label = here.length === 1 ? t('Say something to {name}', { name: here[0]!.username }) : t('Say something to everybody');
  return (
    <section className="duel-chat" aria-label={t('Chat')}>
      {chat.length > 0 && (
        <ul ref={log} role="log" tabIndex={0} aria-label={t('Messages')}>
          {chat.map((m) => (
            <li key={m.id}>
              <b style={{ color: m.mine ? COLORS.guess : RIVALS[others.findIndex((p) => p?.username === m.by)] }}>{m.mine ? t('You') : m.by}</b> {m.text}
            </li>
          ))}
        </ul>
      )}
      <form onSubmit={send}>
        <input type="text" value={draft} maxLength={200} readOnly={busy} autoComplete="off" enterKeyHint="send" placeholder={label} aria-label={label} onChange={(e) => onDraft(e.target.value)} />
        <button className="btn" disabled={busy || !draft.trim()}>{t('Send')}</button>
      </form>
      {note}
    </section>
  );
}
