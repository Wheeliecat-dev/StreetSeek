import { t } from '../lib/language';
import { play, setSoundOn, useSoundOn } from '../lib/sound';

export const SpeakerIcon = ({ on }: { on: boolean }) => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path className="line" d={`M4 9.5v5h3.5l4.5 4v-13l-4.5 4Z${on ? 'M15.5 9a4 4 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11' : 'M16 9.5l5 5M21 9.5l-5 5'}`} />
  </svg>
);

/** The sounds during a game. The home screen has the MusicPlayer instead. */
export function SoundButton() {
  const on = useSoundOn();
  const toggle = () => {
    setSoundOn(!on);
    if (!on) play('click');
  };
  return (
    <button type="button" className="round-btn" data-sound="none" aria-pressed={on} aria-label={t('Sound')} title={on ? t('Turn sound off') : t('Turn sound on')} onClick={toggle}>
      <SpeakerIcon on={on} />
    </button>
  );
}
