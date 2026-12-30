import { IN_ANDROID_APP } from '../lib/androidApp';
import { rich, t } from '../lib/language';
import { tally } from '../lib/tally';

/** The donation pages. Without any there is no line. */
const PAGES = [
  { name: 'Ko-fi', url: import.meta.env.VITE_KOFI_URL },
  { name: 'PayPal', url: import.meta.env.VITE_PAYPAL_URL },
].filter((page) => page.url);

export function Donate() {
  if (!PAGES.length || IN_ANDROID_APP) return null;
  return (
    <p className="donate dim">
      {rich('Enjoying the game? Buy me a coffee with <0/>', {}, <>{PAGES.map(({ name, url }, i) => (
        <span key={name}>{i > 0 && t(' or ')}<a href={url} target="_blank" rel="noreferrer" onClick={() => tally('click', name.toLowerCase())}>{name}</a></span>
      ))}</>)}
    </p>
  );
}
