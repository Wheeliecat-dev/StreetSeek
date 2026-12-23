/**
 * Keeps video addresses and answers unreadable at a glance in the page, its
 * requests and its files. This is not security: the browser has to know which
 * video to play, so somebody determined can always find out.
 *
 * The database stores scrambled ids, so changing this means seeding it again.
 */
const KEY = [0x5b, 0xc2, 0x17, 0x9e, 0x3d, 0xf4, 0x68, 0xa1, 0x0c, 0xd9, 0x72, 0xb7, 0x26];

const mask = (bytes: Uint8Array) => bytes.map((b, i) => b ^ KEY[i % KEY.length] ^ ((i * 31) & 0xff));

export function scramble(text: string): string {
  const binary = Array.from(mask(new TextEncoder().encode(text)), (b) => String.fromCharCode(b)).join('');
  return btoa(binary).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '');
}

export function unscramble(text: string): string {
  const binary = atob(text.replaceAll('-', '+').replaceAll('_', '/'));
  return new TextDecoder().decode(mask(Uint8Array.from(binary, (c) => c.charCodeAt(0))));
}

/** The id of a video place holds the YouTube id and the length in seconds. */
export const videoPlaceId = (youtubeId: string, seconds: number): string => scramble(`${youtubeId} ${seconds}`);

export function videoOf(placeId: string): { youtubeId: string; seconds: number } {
  const [youtubeId, seconds] = unscramble(placeId).split(' ');
  return { youtubeId, seconds: Number(seconds) };
}
