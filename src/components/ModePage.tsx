import { useMemo, useState } from 'react';
import { modeInfo, playableCountries } from '../lib/gameEngine';
import type { Landing } from '../lib/landing';
import { LANGUAGE, t } from '../lib/language';
import type { GameConfig, GameData, ModeId } from '../types/game';
import { Page } from './Page';

interface Props {
  landing: Landing;
  modes: ModeId[];
  data: GameData;
  /** The country to offer until the player picks one. */
  suggested?: string;
  busy: boolean;
  onPlay: (config: GameConfig) => void;
}

/** Opens one game mode, for people who come from a search engine. */
export function ModePage({ landing, modes, data, suggested, busy, onPlay }: Props) {
  const [mode, setMode] = useState(modes[0]);
  const [country, setCountry] = useState(suggested);
  const countries = useMemo(
    () => playableCountries(data.locations)
      .map((code) => ({ code, name: data.countries.get(code)?.name ?? code }))
      .sort((a, b) => a.name.localeCompare(b.name, LANGUAGE)),
    [data],
  );
  const asksCountry = mode === 'country';
  return (
    <Page title={t(landing.name)}>
      <p className="lede">{t(landing.description)}</p>
      {(modes.length > 1 || asksCountry) && (
        <div className="filters mode-choice">
          {modes.length > 1 && (
            <label className="field"><span>{t('Game mode')}</span>
              <select value={mode} onChange={(e) => setMode(e.target.value as ModeId)}>
                {modes.map((id) => <option key={id} value={id}>{modeInfo(id).name}: {modeInfo(id).description}</option>)}
              </select>
            </label>
          )}
          {asksCountry && (
            <label className="field"><span>{t('Country')}</span>
              <select value={country} onChange={(e) => setCountry(e.target.value)}>
                {countries.map((c) => <option key={c.code} value={c.code}>{c.name}</option>)}
              </select>
            </label>
          )}
        </div>
      )}
      <button className="btn primary challenge-play" disabled={busy} onClick={() => onPlay(asksCountry ? { mode, country } : { mode })}>{t('Play')}</button>
    </Page>
  );
}
