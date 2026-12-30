export interface LatLng {
  lat: number;
  lng: number;
}

export type Difficulty = 'easy' | 'medium' | 'hard';

/** One entry of public/data/locations.json, or a video place. */
export interface GameLocation {
  id: string;
  latitude: number;
  longitude: number;
  country: string;
  place: string | null;
  heading: number;
  difficulty: Difficulty;
  /** Who made the video. Only for video places, whose id videoOf() can read. */
  videoBy?: string | null;
}

export interface Country {
  code: string;
  /** In the player's language. */
  name: string;
  /** The game's English name, which players may type in any language. */
  english: string;
  continent: string;
  /** United Nations subregion, such as Western Europe. */
  region: string;
  geometry: GeoJSON.Polygon | GeoJSON.MultiPolygon;
}

export interface GameData {
  provider: string;
  locations: GameLocation[];
  countries: Map<string, Country>;
}

export type ModeId =
  | 'world' | 'europe' | 'africa' | 'asia' | 'north-america' | 'oceania' | 'south-america' | 'country' | 'no-move' | 'nmpz'
  | 'streak' | 'streak-europe' | 'streak-continent' | 'streak-distance' | 'video' | 'satellite';

export interface GameConfig {
  mode: ModeId;
  /** Only for the country mode. */
  country?: string;
}

export interface Guess extends LatLng {
  country: string | null;
}

export interface Round {
  /** Set by the server for signed-in games. */
  serverId?: string;
  locationId: string;
  heading: number;
  /** Signed-in games only learn the location after the guess. */
  location: GameLocation | null;
  /** null once finished means the timer ran out without a pin. */
  guess: Guess | null;
  finished: boolean;
  distanceKm: number | null;
  /** null in streaks where the pin marks a country or continent, not a spot. */
  score: number | null;
  countryCorrect: boolean;
  /** Whether this round keeps a streak alive. */
  correct: boolean;
  /** Time from seeing the panorama to guessing. */
  ms: number;
}

/** A stored round, the raw material for statistics and achievements. */
export interface RoundRecord {
  country: string;
  guessCountry: string | null;
  km: number | null;
  score: number | null;
  correct: boolean;
  ms: number;
}

export interface GameRecord {
  id: string;
  mode: ModeId;
  country?: string | null;
  /** ISO date the game started. */
  at: string;
  finished: boolean;
  rounds: RoundRecord[];
}

export interface Game {
  id: string;
  config: GameConfig;
  rounds: Round[];
  finished: boolean;
  startedAt: string;
  /** The score to beat, in a game opened from somebody's link. */
  toBeat?: number;
  /** The day of the daily challenge this game is, such as "2026-12-23". */
  daily?: string;
}

export interface Settings {
  /** Seconds per round; 0 disables the timer. */
  timer: number;
  units: 'km' | 'mi';
  /** Tunes in the menus. */
  music: boolean;
  /** Country code of the guest's home, for one of the badges. */
  home: string;
}
