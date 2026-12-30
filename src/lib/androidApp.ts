/**
 * Whether this is the Android app from Google Play. The app shows this same site in Chrome and
 * opens every address with ?app=android (see android/README.md).
 *
 * Google Play does not allow links to other ways to pay inside an app, so those hide here. Things
 * to buy in the app have to go through Google Play itself.
 */
const KEY = 'streetseek.app';

function detect(): boolean {
  // The scripts load parts of the game outside a browser.
  if (typeof document === 'undefined') return false;
  const url = new URL(location.href);
  const asked = url.searchParams.get('app') === 'android' || document.referrer.startsWith('android-app://app.streetseek');
  if (url.searchParams.has('app')) {
    // Otherwise it would end up in links that players copy.
    url.searchParams.delete('app');
    history.replaceState(history.state, '', url);
  }
  try {
    // Signing in with Google leaves the site and comes back without it.
    if (asked) sessionStorage.setItem(KEY, 'android');
    return asked || sessionStorage.getItem(KEY) === 'android';
  } catch {
    return asked;
  }
}

export const IN_ANDROID_APP = detect();
