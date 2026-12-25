import { t } from '../lib/language';
import { nextTune, useTuneName } from '../lib/music';
import { play, setMuted, setSoundOn, useGameSounds, useMuted } from '../lib/sound';
import { SpeakerIcon } from './SoundButton';

const SLASH = 'M4 4l16 16';

/** Everything that can be heard, on the home screen: the tunes, the sounds of the game, and a mute for both. */
export function MusicPlayer({ on, onChange }: { on: boolean; onChange: (on: boolean) => void }) {
  const name = useTuneName();
  const sounds = useGameSounds();
  const muted = useMuted();

  /** Lets the player hear that it is on. */
  const click = (audible: boolean) => { if (audible) play('click'); };
  return (
    <div className="music-player" role="group" aria-label={t('Music and sounds')}>
      <span className={on && !muted ? 'playing' : undefined} title={on ? name : undefined}>{muted ? t('Muted') : on ? name : t('Music off')}</span>
      <button type="button" className="round-btn" disabled={!on || muted} aria-label={t('Next tune')} title={t('Next tune')} onClick={nextTune}>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path className="line" d="M6 6v12l9-6ZM18.5 6v12" /></svg>
      </button>
      <button type="button" className="round-btn" data-off={on ? undefined : ''} aria-pressed={on} aria-label={t('Music')} title={on ? t('Turn music off') : t('Turn music on')} onClick={() => onChange(!on)}>
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path className="line" d={`M9 17.5V6l10-2v11.5M9 17.5a2.5 2.5 0 1 1-5 0a2.5 2.5 0 0 1 5 0M19 15.5a2.5 2.5 0 1 1-5 0a2.5 2.5 0 0 1 5 0${on ? '' : SLASH}`} />
        </svg>
      </button>
      <button
        type="button" className="round-btn" data-sound="none" data-off={sounds ? undefined : ''} aria-pressed={sounds}
        aria-label={t('Game sounds')} title={sounds ? t('Turn game sounds off') : t('Turn game sounds on')}
        onClick={() => { setSoundOn(!sounds); click(!sounds); }}
      >
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path className="line" d={`M7 7h10a5 5 0 0 1 5 5v2a3.5 3.5 0 0 1-6.4 2H8.4a3.5 3.5 0 0 1-6.4-2v-2a5 5 0 0 1 5-5ZM8 10v3M6.5 11.5h3M16 11.5h.01${sounds ? '' : SLASH}`} />
        </svg>
      </button>
      <button
        type="button" className="round-btn" data-sound="none" data-off={muted ? '' : undefined} aria-pressed={muted}
        aria-label={t('Mute')} title={muted ? t('Unmute') : t('Mute everything')}
        onClick={() => { setMuted(!muted); click(muted); }}
      >
        <SpeakerIcon on={!muted} />
      </button>
    </div>
  );
}
