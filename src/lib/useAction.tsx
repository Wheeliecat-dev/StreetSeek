import { useState } from 'react';

/** Runs a form action and keeps its outcome next to the form. */
export function useAction(problem = '') {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ text: string; bad: boolean } | null>(problem ? { text: problem, bad: true } : null);
  const run = async (action: () => Promise<string | void>) => {
    setBusy(true);
    setMessage(null);
    try {
      const text = await action();
      if (text) setMessage({ text, bad: false });
    } catch (e) {
      setMessage({ text: (e as Error).message, bad: true });
    } finally {
      setBusy(false);
    }
  };
  const note = message && <p className={message.bad ? 'form-error' : 'form-note'} role={message.bad ? 'alert' : 'status'}>{message.text}</p>;
  return { busy, run, note };
}
