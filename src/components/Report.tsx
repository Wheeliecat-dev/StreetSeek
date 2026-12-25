import { rich } from '../lib/language';

const ADDRESS = 'contact@streetseek.app';

/** The address is spelled out, because the link does nothing without a mail program. */
export function Report() {
  return (
    <p className="report dim">
      {rich('Report a problem: <0>{address}</0>', { address: ADDRESS }, <a href={`mailto:${ADDRESS}?subject=${encodeURIComponent('Problem with StreetSeek')}`} />)}
    </p>
  );
}
