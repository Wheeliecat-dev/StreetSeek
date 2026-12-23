/** The donation page. Without one there is no link. */
const DONATE_URL = import.meta.env.VITE_DONATE_URL;

export function Donate() {
  if (!DONATE_URL) return null;
  return (
    <p className="donate dim">
      Enjoying StreetSeek? <a href={DONATE_URL} target="_blank" rel="noreferrer">Buy me a coffee</a>
    </p>
  );
}
