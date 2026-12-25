import { useEffect, useState } from 'react';
import type { DuelRound } from '../lib/duel';
import { COLORS, RIVALS } from '../lib/leaflet';
import { CITIES } from '../pixel/cities';
import { loadWorld, type MapCity } from '../pixel/map.mjs';
import type { Country } from '../types/game';
import { CityResultMap, type CityPair } from './PixelMaps';
import { PixelStreet } from './PixelStreet';

interface StreetProps {
  cityId: string;
  countries: Map<string, Country>;
  /** Before the start the street stands still and silent, behind the countdown. */
  paused: boolean;
  /** Whether a guess still counts. */
  open: boolean;
  /** Seconds to go, or null before the start. */
  left: number | null;
  onAnswer: (args: Record<string, unknown>) => void;
  onReady: () => void;
  onUnavailable: () => void;
  onQuit: () => void;
}

/** A pixel city in a duel. The server judges the guess, and nothing goes to the collection. */
export function PixelDuelStreet({ cityId, countries, paused, open, left, onAnswer, onReady, onUnavailable, onQuit }: StreetProps) {
  const city = CITIES.find((c) => c.id === cityId);
  const [guess, setGuess] = useState<MapCity | null>(null);
  const submit = () => { if (guess) onAnswer({ p_latitude: guess.at[0], p_longitude: guess.at[1] }); };
  useEffect(() => {
    // A city that was never locked in still counts when time is up.
    if (open && left === 0) submit();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, left]);
  useEffect(() => {
    // A tab that has been open since before this city was added does not know it.
    if (!city) onUnavailable();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [city]);
  if (!city) return null;
  return (
    <div className="pixel-game pixel-duel">
      <PixelStreet
        city={city} countries={countries} paused={paused} guessing={open ? { guess, onChange: setGuess, onSubmit: submit } : undefined}
        onOpen={onReady} onFail={onUnavailable} onQuit={onQuit}
      />
    </div>
  );
}

/** The guesses of everybody and the right cities, your own on top. */
export function PixelDuelMap({ rounds, countries, besidePanel }: { rounds: DuelRound[]; countries: Map<string, Country>; besidePanel?: boolean }) {
  const [pairs, setPairs] = useState<CityPair[]>([]);
  useEffect(() => {
    let gone = false;
    loadWorld(countries).then(({ cities }) => {
      const at = (lat: number, lng: number) => cities.find((c) => c.at[0] === lat && c.at[1] === lng) ?? null;
      const all = rounds.flatMap((r): CityPair[] => {
        const answer = r.location && at(r.location.latitude, r.location.longitude);
        if (!answer) return [];
        const sides = [...r.rivals.map((x, i) => ({ guess: x.result?.guess, colour: RIVALS[i] })), { guess: r.mine?.guess, colour: COLORS.guess }];
        const made = sides.flatMap(({ guess, colour }) => (guess ? [{ guess: at(guess.lat, guess.lng), answer, colour }] : []));
        return made.length ? made : [{ guess: null, answer }];
      });
      if (!gone) setPairs(all);
    }).catch(() => {
      // Without the map the names and the points are still there.
    });
    return () => { gone = true; };
  }, [rounds, countries]);
  return pairs.length ? <CityResultMap rounds={pairs} countries={countries} besidePanel={besidePanel} /> : <div className="map" />;
}
