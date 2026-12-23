import { accountsEnabled, rpc } from './supabase';

/** Test runs and copies of the site stay out of the numbers. */
const counting = accountsEnabled && window.location.hostname === 'streetseek.app' && !navigator.webdriver;

/**
 * Adds one to an anonymous total for the owner, see site_stats.sql. Nothing is kept
 * in the browser, and the game goes on when it fails.
 */
export function tally(event: 'view' | 'source' | 'start' | 'finish' | 'click', detail: string): void {
  if (counting) rpc('tally', { p_event: event, p_detail: detail }).catch(() => {});
}

/** The site that led here, or "direct". Null when this is not a new visit. */
function source(): string | null {
  const [entry] = performance.getEntriesByType('navigation') as PerformanceNavigationTiming[];
  if (entry && entry.type !== 'navigate') return null;
  if (!document.referrer) return 'direct';
  const host = new URL(document.referrer).hostname.replace(/^www\./, '');
  // Coming back from signing in, or from another page of the game.
  return host === window.location.hostname || host === 'accounts.google.com' ? null : host;
}

export function tallySource(): void {
  const from = source();
  if (from) tally('source', from);
}
