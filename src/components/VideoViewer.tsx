import { useEffect, useRef, useState } from 'react';
import { videoOf } from '../lib/scramble';
import { useSoundOn } from '../lib/sound';
import { ENDED, loadYouTube, PAUSED, PLAYING, type YouTubePlayer } from '../lib/youtube';
import type { GameLocation } from '../types/game';

interface Props {
  placeId: string;
  /** Decides the moment the video starts at. */
  seed: string;
  /** Keeps the sound off for now. */
  silent?: boolean;
  onReady: () => void;
  onUnavailable: (reason: Error) => void;
}

/** YouTube shows the title, and so the answer, for the first seconds of playing. */
const TITLE_MS = 5000;
const START_TIMEOUT = 20_000;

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
  if (frame.title !== 'Walking video') frame.title = 'Walking video';
}

/** A walk through a city, from a random moment between the intro and the credits. */
export function VideoViewer({ placeId, seed, silent = false, onReady, onUnavailable }: Props) {
  const container = useRef<HTMLDivElement>(null);
  const player = useRef<YouTubePlayer>(null);
  const [covered, setCovered] = useState(true);
  const soundOn = useSoundOn();
  /** The browser refused to play with sound. */
  const blocked = useRef(false);
  const callbacks = useRef({ onReady, onUnavailable });

  useEffect(() => {
    callbacks.current = { onReady, onUnavailable };
  });

  useEffect(() => {
    let gone = false;
    let started = false;
    let hidden = true;
    let reveal = 0;
    const { youtubeId, seconds } = videoOf(placeId);
    const start = Math.round(seconds * (0.2 + chance(seed) * 0.5));
    const titles = new MutationObserver(([{ target }]) => nameless(target as HTMLIFrameElement));
    const holder = document.createElement('div');
    container.current!.append(holder);

    const fail = (reason: Error) => {
      if (gone || started) return;
      gone = true;
      callbacks.current.onUnavailable(reason);
    };
    const patience = setTimeout(() => fail(new Error('The video did not start')), START_TIMEOUT);

    const show = () => {
      hidden = false;
      setCovered(false);
      if (!started) {
        started = true;
        clearTimeout(patience);
        callbacks.current.onReady();
      }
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
          },
          // Subtitles often name the place.
          onApiChange: () => created.unloadModule('captions'),
          onError: () => fail(new Error('This video is no longer available')),
          onStateChange: ({ data }) => {
            if (gone) return;
            if (data === PLAYING && hidden) {
              clearTimeout(reveal);
              reveal = window.setTimeout(show, TITLE_MS);
            } else if (data === PAUSED) {
              // A stopped video shows its title too.
              clearTimeout(reveal);
              hidden = true;
              setCovered(true);
              // Browsers may stop a video that starts to make sound. Muted, it may go on.
              blocked.current = true;
              created.mute();
              created.playVideo();
            } else if (data === ENDED) {
              hidden = true;
              setCovered(true);
              created.seekTo(start, true);
              created.playVideo();
            }
          },
        },
      });
    }).catch(fail);

    return () => {
      gone = true;
      clearTimeout(patience);
      clearTimeout(reveal);
      titles.disconnect();
      player.current?.destroy();
      player.current = null;
      holder.remove();
    };
  }, [placeId, seed]);

  useEffect(() => {
    blocked.current = false;
  }, [soundOn]);
  // Silent behind the cover. `blocked` keeps a refused sound off until the player asks again.
  useEffect(() => {
    if (soundOn && !silent && !covered && !blocked.current && navigator.userActivation?.hasBeenActive !== false) player.current?.unMute();
    else player.current?.mute();
  }, [soundOn, silent, covered]);

  return (
    <div className="panorama video" role="application" aria-label="Walking video">
      <div className="video-frame" ref={container} />
      {covered && <div className="video-cover"><div className="loader" role="status"><i /><span>Loading video</span></div></div>}
      <p className="credit">YouTube video, credited after your guess</p>
    </div>
  );
}
