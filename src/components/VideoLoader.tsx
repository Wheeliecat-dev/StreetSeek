import { useEffect, useRef, useState } from 'react';
import { t } from '../lib/language';

/** What the video is doing: reaching YouTube, fetching the picture, or playing while YouTube still shows the title. */
export type VideoStage = 'connecting' | 'fetching' | 'playing';

interface Props {
  /** A new object starts its part of the ring again, also for the same stage. */
  step: { stage: VideoStage };
  /** How long the video plays behind the cover. */
  playingMs: number;
}

/**
 * How far the ring fills in each stage, in percent. YouTube does not tell how far it is,
 * so the first two slow down towards their end. Only the last one takes a known time.
 */
const FILL: Record<VideoStage, number> = { connecting: 25, fetching: 55, playing: 100 };
const APPROACH_MS = 8000;

/** The texts of each stage, with the moment each one appears. */
function texts(stage: VideoStage, playingMs: number): [number, string][] {
  if (stage === 'playing') return [[0, t('Putting on walking shoes')], [playingMs * 0.55, t('Almost there')]];
  return [
    [0, stage === 'connecting' ? t('Looking for a street') : t('Travelling to the city')],
    [APPROACH_MS, t('Taking a bit longer than usual')],
  ];
}

/** The logo, with a ring around it that fills up while a video loads. */
export function VideoLoader({ step, playingMs }: Props) {
  const ring = useRef<SVGCircleElement>(null);
  const [text, setText] = useState('Looking for a street');

  useEffect(() => {
    const { stage } = step;
    const circle = ring.current!;
    // From where the ring is now, so that it never jumps or runs back.
    circle.animate(
      [{ strokeDashoffset: getComputedStyle(circle).strokeDashoffset }, { strokeDashoffset: 100 - FILL[stage] }],
      stage === 'playing'
        ? { duration: playingMs, fill: 'forwards' }
        : { duration: APPROACH_MS, easing: 'cubic-bezier(.1, .7, .3, 1)', fill: 'forwards' },
    );
    const timers = texts(stage, playingMs).map(([ms, line]) => setTimeout(setText, ms, line));
    return () => timers.forEach(clearTimeout);
  }, [step, playingMs]);

  return (
    <div className="loader video-loader" role="status">
      <svg viewBox="0 0 120 120" aria-hidden="true">
        <circle className="video-loader-track" cx="60" cy="60" r="54" />
        <circle className="video-loader-fill" ref={ring} cx="60" cy="60" r="54" pathLength="100" />
        <svg x="28" y="28" width="64" height="64" viewBox="0 0 64 64">
          <circle className="logo-ring" cx="32" cy="32" r="27" />
          <circle className="logo-dot" cx="39.5" cy="37" r="8.5" />
        </svg>
      </svg>
      <span>{text}</span>
    </div>
  );
}
