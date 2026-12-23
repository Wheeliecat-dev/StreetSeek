/** The ring is the guess, the dot is the real street. */
export function Logo() {
  return (
    <span className="logo">
      <svg viewBox="0 0 64 64" aria-hidden="true">
        <circle className="logo-ring" cx="32" cy="32" r="27" />
        <circle className="logo-dot" cx="39.5" cy="37" r="8.5" />
      </svg>
      StreetSeek
    </span>
  );
}
