/** The imagery service is overloaded or out of reach. Asking for another place would not help. */
export class ImageryBusyError extends Error {}

/** Panoramax asks for 30 seconds of rest when it gets too many requests. */
const WAITS = [3, 10, 20];

/** All requests hold off until this moment, so that one refusal quiets the others too. */
let quietUntil = 0;

const waitForQuiet = async (signal?: AbortSignal) => {
  while (Date.now() < quietUntil) {
    await new Promise((resolve) => setTimeout(resolve, Math.min(250, quietUntil - Date.now())));
    signal?.throwIfAborted();
  }
};

/** GET JSON, waiting longer and longer when the service asks us to slow down. */
export async function getJson<T>(url: string, signal?: AbortSignal): Promise<T> {
  for (const seconds of [...WAITS, null]) {
    await waitForQuiet(signal);
    // Panoramax sends its refusals without CORS headers, so browsers report them as a failed
    // fetch and hide the status and Retry-After.
    const res = await fetch(url, { signal }).catch((error: Error) => {
      signal?.throwIfAborted();
      if (error instanceof TypeError) return null;
      throw error;
    });
    if (res?.ok) return res.json() as Promise<T>;
    if (res && res.status !== 429 && res.status !== 503) throw new Error(`Imagery service answered HTTP ${res.status}`);
    if (seconds === null) break;
    const asked = Math.min(30, Number(res?.headers.get('Retry-After')) || 0);
    quietUntil = Math.max(quietUntil, Date.now() + Math.max(seconds, asked) * 1000);
  }
  throw new ImageryBusyError('The imagery service does not answer');
}
