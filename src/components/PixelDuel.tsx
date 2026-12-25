import { useContext, useEffect, useState } from 'react';
import type { DuelRound } from '../lib/duel';
import { readCharacter } from '../lib/character';
import { rich, t } from '../lib/language';
import { COLORS, RIVALS } from '../lib/leaflet';
import { cluesIn, saveGuessed, saveWalk, type Award } from '../lib/pixelDuel';
import { GARMENTS, wearing } from '../lib/wardrobe';
import { CITIES } from '../pixel/cities';
import { loadWorld, type MapCity } from '../pixel/map.mjs';
import type { Country } from '../types/game';
import { WhoContext } from './AccountMenu';
import { CharacterArt } from './CharacterArt';
import { CityResultMap, type CityPair } from './PixelMaps';
import { PixelStreet } from './PixelStreet';

interface StreetProps {
  duelId: string;
  n: number;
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

/** A pixel city in a duel. The server judges the guess. This browser remembers the clues, for the collection. */
export function PixelDuelStreet({ duelId, n, cityId, countries, paused, open, left, onAnswer, onReady, onUnavailable, onQuit }: StreetProps) {
  const city = CITIES.find((c) => c.id === cityId);
  const [guess, setGuess] = useState<MapCity | null>(null);
  const [known] = useState(() => cluesIn(duelId, n, cityId));
  const submit = () => {
    if (!guess) return;
    saveGuessed(duelId, n);
    onAnswer({ p_latitude: guess.at[0], p_longitude: guess.at[1] });
  };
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
        city={city} countries={countries} paused={paused} known={known} guessing={open ? { guess, onChange: setGuess, onSubmit: submit } : undefined}
        onOpen={({ CLUES }) => {
          saveWalk(duelId, n, cityId, known, CLUES.length);
          onReady();
        }}
        onFound={(seen, { CLUES }) => saveWalk(duelId, n, cityId, seen, CLUES.length)}
        onFail={onUnavailable} onQuit={onQuit}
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

/** The stamp and the detective bonus of one round, or the bonus of a whole match. */
export function PixelDuelBonus({ awards }: { awards: Award[] }) {
  const sum = (of: (a: Award) => number) => awards.reduce((total, a) => total + of(a), 0);
  const stamps = awards.filter((a) => a.stamp).length;
  return (
    <>
      {stamps > 0 && <p>{stamps === 1 ? t('New stamp for your collection.') : t('{stamps} new {stamps|stamp|stamps} for your collection.', { stamps })}</p>}
      <p className="pixel-bonus">{rich('<0>+{bonus}</0> detective bonus, for {found} of {clues} clues', { bonus: sum((a) => a.bonus), found: sum((a) => a.found), clues: sum((a) => a.of) }, <b />)}</p>
    </>
  );
}

/** The clothes that a guess earned. */
export function PixelDuelGarments({ names }: { names: string[] }) {
  const model = readCharacter(useContext(WhoContext)?.player.profile?.character);
  return (
    <section className="new-garments">
      <h3>{t('New for your wardrobe')}</h3>
      <ul>
        {GARMENTS.filter((g) => names.includes(g.name)).map((g) => (
          <li key={g.name}><CharacterArt character={wearing(model, g)} head={g.part === 'hat'} /><b>{t(g.name)}</b></li>
        ))}
      </ul>
    </section>
  );
}
