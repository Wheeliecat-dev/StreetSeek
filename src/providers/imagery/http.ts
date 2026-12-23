/** GET JSON, waiting and retrying once when the service asks us to slow down. */
export async function getJson<T>(url: string, signal?: AbortSignal): Promise<T> {
  let res = await fetch(url, { signal });
  if (res.status === 429 || res.status === 503) {
    const seconds = Math.min(10, Number(res.headers.get('Retry-After')) || 2);
    await new Promise((resolve) => setTimeout(resolve, seconds * 1000));
    signal?.throwIfAborted();
    res = await fetch(url, { signal });
  }
  if (!res.ok) throw new Error(`Imagery service answered HTTP ${res.status}`);
  return res.json() as Promise<T>;
}
