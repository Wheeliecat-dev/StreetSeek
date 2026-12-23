import type { League } from '../lib/league';

/** The emblem of a league. Decorative: the name is always written next to it. */
export function LeagueShield({ league }: { league: League }) {
  return (
    <svg className="league-shield" viewBox="0 0 64 72" aria-hidden="true">
      <path d="M32 3 60 12v24c0 17-12 27-28 33C16 63 4 53 4 36V12Z" fill={league.colour} />
      <path d="M32 3v66C16 63 4 53 4 36V12Z" fill="#fff" fillOpacity=".25" />
      <path d="M32 17a13 13 0 0 1 13 13c0 9-8 14-13 23-5-9-13-14-13-23a13 13 0 0 1 13-13Z" fill="#180b34" />
      <circle cx="32" cy="30" r="5" fill={league.colour} />
    </svg>
  );
}
