import { useCallback, useEffect, useRef, useState } from 'react';
import { t } from '../lib/language';
import { videoOf } from '../lib/scramble';
import { useSoundOn } from '../lib/sound';
import { ENDED, loadYouTube, PAUSED, PLAYING, type YouTubePlayer } from '../lib/youtube';
import type { GameLocation } from '../types/game';
import { VideoLoader, type VideoStage } from './VideoLoader';

interface Props {
  placeId: string;
  /** Decides the moment the video starts at. */
  seed: string;
  /** Keeps the sound off for now. */
  silent?: boolean;
  /** Loads behind something else. The video is only reported ready once this ends. */
  waiting?: boolean;
  onReady: () => void;
  onUnavailable: (reason: Error) => void;
}

/** YouTube shows the title, and so the answer, for the first seconds of playing. */
const TITLE_MS = 5000;
const START_TIMEOUT = 20_000;
/**
 * Pausing or rewinding shows the title again, so a waiting video plays on. Slowly,
 * which saves data and keeps the daily challenge close to the same moment for everybody.
 */
const WAITING_RATE = 0.25;

/** A number from 0 to 1 that is always the same for the same text. */
function chance(seed: string): number {
  let hash = 2166136261;
  for (const c of seed) hash = Math.imul(hash ^ c.charCodeAt(0), 16777619);
  return (hash >>> 0) / 2 ** 32;
}

/** Names the maker and links to the video. Only for after the guess. */
export function VideoCredit({ place }: { place: GameLocation }) {
  return <a href={`https://www.youtube.com/watch?v=${videoOf(place.id).youtubeId}`} target="_blank" rel="noreferrer">{place.videoBy}</a>;
}

function nameless(frame: HTMLIFrameElement) {
  if (frame.title !== t('Walking video')) frame.title = t('Walking video');
}

/** A walk through a city, from a random moment between the intro and the credits. */
export function VideoViewer({ placeId, seed, silent = false, waiting = false, onReady, onUnavailable }: Props) {
  const container = useRef<HTMLDivElement>(null);
  const player = useRef<YouTubePlayer>(null);
  const [covered, setCovered] = useState(true);
  const [step, setStep] = useState<{ stage: VideoStage }>({ stage: 'connecting' });
  const soundOn = useSoundOn();
  /** The browser refused to play with sound. */
  const blocked = useRef(false);
  /** Whether onReady or onUnavailable has been called. */
  const reported = useRef(false);
  const latest = useRef({ onReady, onUnavailable, waiting });

  useEffect(() => {
    latest.current = { onReady, onUnavailable, waiting };
  });

  const fail = useCallback((reason: Error) => {
    if (reported.current) return;
    reported.current = true;
    latest.current.onUnavailable(reason);
  }, []);

  useEffect(() => {
    let gone = false;
    let hidden = true;
    let reveal = 0;
    const { youtubeId, seconds } = videoOf(placeId);
    const start = Math.round(seconds * (0.2 + chance(seed) * 0.5));
    const titles = new MutationObserver(([{ target }]) => nameless(target as HTMLIFrameElement));
    const holder = document.createElement('div');
    container.current!.append(holder);

    const show = () => {
      hidden = false;
      setCovered(false);
    };

    loadYouTube().then((api) => {
      if (gone) return;
      const created = new api.Player(holder, {
        host: 'https://www.youtube-nocookie.com',
        playerVars: {
          autoplay: 1, mute: 1, controls: 0, disablekb: 1, fs: 0, iv_load_policy: 3, playsinline: 1, rel: 0,
        },
        events: {
          onReady: () => {
            if (gone) return;
            player.current = created;
            // YouTube names the video on the frame, so take that off every time.
            nameless(created.getIframe());
            titles.observe(created.getIframe(), { attributeFilter: ['title'] });
            // Asked for here and not above, to keep the address of the video out of the page.
            created.loadVideoById({ videoId: youtubeId, startSeconds: start });
            setStep({ stage: 'fetching' });
          },
          // Subtitles often name the place.
          onApiChange: () => created.unloadModule('captions'),
          onError: () => gone || fail(new Error(t('This video is no longer available'))),
          onStateChange: ({ data }) => {
            if (gone) return;
            if (data === PLAYING && latest.current.waiting) created.setPlaybackRate(WAITING_RATE);
            if (data === PLAYING && hidden) {
              clearTimeout(reveal);
              reveal = window.setTimeout(show, TITLE_MS);
              setStep({ stage: 'playing' });
            } else if (data === PAUSED) {
              // A stopped video shows its title too.
              clearTimeout(reveal);
              hidden = true;
              setCovered(true);
              setStep({ stage: 'fetching' });
              // Browsers may stop a video that starts to make sound. Muted, it may go on.
              blocked.current = true;
              created.mute();
              created.playVideo();
            } else if (data === ENDED) {
              hidden = true;
              setCovered(true);
              setStep({ stage: 'fetching' });
              created.seekTo(start, true);
              created.playVideo();
            }
          },
        },
      });
    }).catch((reason: Error) => gone || fail(reason));

    return () => {
      gone = true;
      clearTimeout(reveal);
      titles.disconnect();
      player.current?.destroy();
      player.current = null;
      holder.remove();
    };
  }, [placeId, seed, fail]);

  useEffect(() => {
    if (waiting) return;
    player.current?.setPlaybackRate(1);
    const patience = setTimeout(() => fail(new Error(t('The video did not start'))), START_TIMEOUT);
    return () => clearTimeout(patience);
  }, [waiting, fail]);
  useEffect(() => {
    if (covered || waiting || reported.current) return;
    reported.current = true;
    latest.current.onReady();
  }, [covered, waiting]);

  useEffect(() => {
    blocked.current = false;
  }, [soundOn]);
  // Silent behind the cover. `blocked` keeps a refused sound off until the player asks again.
  useEffect(() => {
    if (soundOn && !silent && !waiting && !covered && !blocked.current && navigator.userActivation?.hasBeenActive !== false) player.current?.unMute();
    else player.current?.mute();
  }, [soundOn, silent, waiting, covered]);

  return (
    <div className={`panorama video ${waiting ? 'waiting' : ''}`} inert={waiting} role="application" aria-label={t('Walking video')}>
      <div className="video-frame" ref={container} />
      {covered && <div className="video-cover"><VideoLoader step={step} playingMs={TITLE_MS} /></div>}
      <p className="credit">{t('YouTube video, credited after your guess')}</p>
    </div>
  );
}
