import type { SupabaseClient } from '@supabase/supabase-js';
import { t } from './language';

/**
 * Signing in with Google, straight from this site. Google names the site it
 * returns to, so players see this address and not the one of the Supabase
 * project. Google returns a signed ID token, which Supabase checks.
 */
const CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID;
const KEY = 'streetseek.google';

export const googleEnabled = Boolean(CLIENT_ID);

const home = () => window.location.origin + import.meta.env.BASE_URL;

/** Leaves for Google's login page. */
export async function askGoogle(): Promise<void> {
  const state = crypto.randomUUID();
  // Google puts the hash in the token and only this tab knows the nonce, so a stolen token is useless.
  const nonce = crypto.randomUUID() + crypto.randomUUID();
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(nonce));
  const hashed = [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('');
  sessionStorage.setItem(KEY, JSON.stringify({ state, nonce }));
  window.location.assign(`https://accounts.google.com/o/oauth2/v2/auth?${new URLSearchParams({
    client_id: CLIENT_ID!, redirect_uri: home(), response_type: 'id_token',
    scope: 'openid email profile', prompt: 'select_account', state, nonce: hashed,
  })}`);
}

/** Google's answer comes after the hash. Taken out at once, because the hash is also the route. */
const answer = (() => {
  const params = new URLSearchParams(window.location.hash.slice(1));
  if (!params.has('state') || !(params.has('id_token') || params.has('error'))) return null;
  window.history.replaceState(null, '', `${window.location.pathname}#/account`);
  return params;
})();

let problem = '';
/** Why the last attempt failed, for the sign-in form. */
export const googleProblem = () => problem;

async function finish(client: SupabaseClient): Promise<void> {
  if (!answer) return;
  const asked = JSON.parse(sessionStorage.getItem(KEY) ?? 'null') as { state: string; nonce: string } | null;
  sessionStorage.removeItem(KEY);
  // The player chose Cancel.
  if (answer.get('error') === 'access_denied') return;
  const token = answer.get('id_token');
  if (!token || asked?.state !== answer.get('state')) {
    problem = t('Signing in with Google did not work. Please try again.');
    return;
  }
  const { error } = await client.auth.signInWithIdToken({ provider: 'google', token, nonce: asked.nonce });
  if (error) problem = t('Signing in with Google did not work: {message}', { message: error.message });
  else window.location.hash = '#/';
}

let finished: Promise<void> | undefined;
/** Turns Google's answer, if there is one, into a session. Safe to call twice. */
export const finishGoogle = (client: SupabaseClient) => (finished ??= finish(client).catch(() => {
  problem = t('Signing in with Google did not work. Please try again.');
}));
