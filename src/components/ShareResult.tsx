import { useState } from 'react';
import { t } from '../lib/language';
import { tally } from '../lib/tally';

/** Opens the share sheet on phones and copies to the clipboard elsewhere. */
export function ShareResult({ text, url }: { text: string; url: string }) {
  const [state, setState] = useState<'idle' | 'copied' | 'failed'>('idle');
  const message = `${text}\n${url}`;

  const share = async () => {
    tally('click', 'share');
    if ('share' in navigator && matchMedia('(pointer: coarse)').matches) {
      try {
        return await navigator.share({ text: message });
      } catch (e) {
        // Closing the share sheet is a choice, not a failure.
        if ((e as Error).name === 'AbortError') return;
      }
    }
    await navigator.clipboard.writeText(message).then(() => setState('copied'), () => setState('failed'));
  };

  return (
    <div className="share">
      <button className="btn" onClick={() => void share()}>{t('Challenge a friend')}</button>
      <p className="dim" role="status">
        {state === 'copied' ? t('Copied. Paste it in a chat.')
          : state === 'failed' ? t('Copying is blocked here. Copy this text yourself:')
            : t('Share your result with a link to the same places.')}
      </p>
      {state === 'failed' && <textarea readOnly rows={5} aria-label={t('Your result')} value={message} onFocus={(e) => e.target.select()} />}
    </div>
  );
}
