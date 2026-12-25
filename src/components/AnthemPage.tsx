import { useEffect, useMemo, useRef, useState } from 'react';
import { rich, t } from '../lib/language';
import { anthemUrl, loadRecordings, sameTune, states, type Recording } from '../lib/quizzes';
import { useSoundOn } from '../lib/sound';
import type { Country } from '../types/game';
import { NameQuiz } from './NameQuiz';
import { Page } from './Page';

const VOLUME = 0.7;

/** Plays half a minute of an anthem. Mounted fresh for every country. */
function Player({ code, shown }: { code: string; shown: boolean }) {
  const audio = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const [share, setShare] = useState(0);
  const [failed, setFailed] = useState(false);
  const soundOn = useSoundOn();
  /** Only the choice at the start matters: the button always plays. */
  const auto = useRef(soundOn);

  // Browsers refuse this until the visitor has clicked something. The button is there for that.
  const start = () => void audio.current?.play().catch(() => {});
  useEffect(() => {
    audio.current!.volume = VOLUME;
    if (auto.current) start();
  }, []);
  // Makes room for the sound of the result.
  useEffect(() => {
    if (shown) audio.current?.pause();
  }, [shown]);

  const toggle = () => {
    if (playing) return audio.current?.pause();
    if (failed) {
      setFailed(false);
      audio.current?.load();
    }
    start();
  };

  return (
    <div className="quiz-shape anthem">
      <audio
        ref={audio} src={anthemUrl(code)} preload="auto"
        onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} onEnded={() => setPlaying(false)}
        onTimeUpdate={(e) => setShare(e.currentTarget.currentTime / (e.currentTarget.duration || Infinity))}
        onError={() => { setFailed(true); setPlaying(false); }}
      />
      <button type="button" className={playing ? 'anthem-play playing' : 'anthem-play'} data-sound="none" aria-label={playing ? t('Pause the anthem') : t('Play the anthem')} onClick={toggle}>
        <svg viewBox="0 0 80 80" aria-hidden="true">
          <circle className="anthem-track" cx="40" cy="40" r="36" />
          <circle className="anthem-share" cx="40" cy="40" r="36" pathLength="1" strokeDasharray={`${share} 1`} />
          <path d={playing ? 'M29 26h8v28h-8ZM43 26h8v28h-8Z' : 'M32 24v32l26-16Z'} />
        </svg>
      </button>
      {failed && <p role="alert">{t('This recording did not load. Press play to try again.')}</p>}
    </div>
  );
}

/** Ten national anthems to name. */
export function AnthemPage({ countries }: { countries: Map<string, Country> }) {
  const [recordings, setRecordings] = useState<Record<string, Recording> | null>(null);
  const [problem, setProblem] = useState('');
  useEffect(() => {
    loadRecordings().then(setRecordings, (e: Error) => setProblem(e.message));
  }, []);
  const pool = useMemo(() => states(countries.values()).filter((c) => recordings?.[c.code]), [countries, recordings]);

  if (!recordings) {
    return (
      <Page title={t('Whose anthem is this?')}>
        {problem ? <p role="alert">{t('{problem}. Reload the page to try again.', { problem })}</p> : <p role="status">{t('Loading')}</p>}
      </Page>
    );
  }
  return (
    <NameQuiz
      quiz="anthems" thing={t('Anthem')} title={t('Whose anthem is this?')} countries={countries} pool={pool} accepts={sameTune}
      about={({ code }) => {
        const { by, license, url } = recordings[code];
        return <p className="dim">{rich('Recording: <0>{by}</0>, {license}, shortened', { by, license }, <a href={url} target="_blank" rel="noreferrer" />)}</p>;
      }}
      note={t('You hear the first half minute. Where countries share a melody, each of them counts.')}
    >
      {(country, shown) => <Player key={country.code} code={country.code} shown={shown} />}
    </NameQuiz>
  );
}
