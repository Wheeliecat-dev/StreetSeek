/** The part of YouTube's IFrame Player API that the game uses. */
export interface YouTubePlayer {
  loadVideoById(video: { videoId: string; startSeconds: number }): void;
  playVideo(): void;
  setPlaybackRate(rate: number): void;
  mute(): void;
  unMute(): void;
  seekTo(seconds: number, allowSeekAhead: boolean): void;
  getIframe(): HTMLIFrameElement;
  unloadModule(name: string): void;
  destroy(): void;
}

interface PlayerOptions {
  host: string;
  playerVars: Record<string, string | number>;
  events: {
    onReady: (e: { target: YouTubePlayer }) => void;
    onStateChange: (e: { data: number }) => void;
    onApiChange: () => void;
    onError: (e: { data: number }) => void;
  };
}

interface YouTubeApi {
  Player: new (element: HTMLElement, options: PlayerOptions) => YouTubePlayer;
}

declare global {
  interface Window {
    YT?: YouTubeApi;
    onYouTubeIframeAPIReady?: () => void;
  }
}

export const ENDED = 0;
export const PLAYING = 1;
export const PAUSED = 2;

let api: Promise<YouTubeApi> | null = null;

/** Contacts YouTube only once somebody plays a video. */
export function loadYouTube(): Promise<YouTubeApi> {
  api ??= new Promise<YouTubeApi>((resolve, reject) => {
    window.onYouTubeIframeAPIReady = () => resolve(window.YT!);
    const script = document.createElement('script');
    script.src = 'https://www.youtube.com/iframe_api';
    script.onerror = () => {
      api = null;
      script.remove();
      reject(new Error('YouTube cannot be reached'));
    };
    document.head.append(script);
  });
  return api;
}
