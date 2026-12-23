const ADDRESS = 'contact@streetseek.app';

/** The address is spelled out, because the link does nothing without a mail program. */
export function Report() {
  return (
    <p className="report dim">
      Report a problem: <a href={`mailto:${ADDRESS}?subject=${encodeURIComponent('Problem with StreetSeek')}`}>{ADDRESS}</a>
    </p>
  );
}
