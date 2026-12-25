import { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import { countryAt, wrapLng } from '../lib/geo';
import { t } from '../lib/language';
import { COLORS, createMap, marker } from '../lib/leaflet';
import { play } from '../lib/sound';
import type { Country, Guess } from '../types/game';

interface Props {
  countries: Map<string, Country>;
  /** In some streaks the mark picks a whole country or continent, so the map highlights it. */
  pick?: 'country' | 'continent';
  guess: Guess | null;
  onChange: (guess: Guess) => void;
  onSubmit: () => void;
}

/** Mounted fresh for every round, so no guess can carry over. */
export function GuessMap({ countries, pick, guess, onChange, onSubmit }: Props) {
  const container = useRef<HTMLDivElement>(null);
  const map = useRef<L.Map>(null);
  const onChangeRef = useRef(onChange);

  useEffect(() => {
    onChangeRef.current = onChange;
  });

  useEffect(() => {
    const created = createMap(container.current!);
    map.current = created.map;
    let mark: L.Marker | null = null;
    const place = (at: L.LatLng) => {
      play('pin');
      const point = { lat: at.lat, lng: wrapLng(at.lng) };
      onChangeRef.current({ ...point, country: countryAt(point, countries.values()) });
    };
    created.map.on('click', ({ latlng }) => {
      if (!mark) {
        mark = marker(latlng, 'guess', { draggable: true, autoPan: true }).addTo(created.map);
        mark.on('dragend', () => place(mark!.getLatLng()));
      }
      mark.setLatLng(latlng);
      place(latlng);
    });
    return () => {
      map.current = null;
      created.destroy();
    };
  }, [countries]);

  const picked = pick && guess?.country ? countries.get(guess.country) : undefined;
  useEffect(() => {
    if (!picked || !map.current) return;
    const areas = pick === 'continent'
      ? [...countries.values()].filter((c) => c.continent === picked.continent)
      : [picked];
    const layer = L.featureGroup(areas.map((c) => L.geoJSON(c.geometry, {
      interactive: false,
      style: { color: COLORS.guess, weight: 2, fillColor: COLORS.guess, fillOpacity: 0.4 },
    }))).addTo(map.current);
    return () => void layer.remove();
  }, [picked, pick, countries]);

  const ready = pick ? Boolean(picked) : Boolean(guess);
  const label = picked
    ? t('Lock in {word}', { word: pick === 'continent' ? t(picked.continent) : picked.name })
    : ready ? t('Lock in guess') : pick ? (pick === 'continent' ? t('Pick a continent') : t('Pick a country')) : t('Mark the map');

  return <GuessFrame container={container} ready={ready} label={label} onSubmit={onSubmit} />;
}

interface FrameProps {
  /** Where the map goes. */
  container: React.Ref<HTMLDivElement>;
  ready: boolean;
  label: string;
  onSubmit: () => void;
}

/** The corner of the screen with a map that opens, and the button under it. */
export function GuessFrame({ container, ready, label, onSubmit }: FrameProps) {
  const [open, setOpen] = useState(false);
  const closeTimer = useRef(0);

  // Only a mouse opens the map by hovering. Touch uses the button.
  const hover = (next: boolean) => (e: React.PointerEvent) => {
    if (e.pointerType !== 'mouse') return;
    clearTimeout(closeTimer.current);
    if (next) setOpen(true);
    else if (!e.buttons) closeTimer.current = window.setTimeout(() => setOpen(false), 450);
  };
  useEffect(() => () => clearTimeout(closeTimer.current), []);

  return (
    <section
      className={`guess-map ${open ? 'open' : ''}`}
      aria-label={t('Guessing map')}
      onPointerEnter={hover(true)}
      onPointerLeave={hover(false)}
    >
      <div ref={container} className="map" />
      <div className="guess-actions">
        <button className="btn map-toggle" onClick={() => setOpen(!open)} aria-expanded={open}>
          {open ? t('Hide map') : t('Open map')}
        </button>
        <button className="btn light" data-sound="lock" disabled={!ready} onClick={onSubmit}>{label}</button>
      </div>
    </section>
  );
}
