import { useState } from 'react';
import type { Account } from '../lib/account';
import {
  CLOTHES_COLOURS, HAIR_COLOURS, PARTS, randomCharacter, readCharacter, SKINS, writeCharacter, type Character, type Part,
} from '../lib/character';
import { rich, t } from '../lib/language';
import { loadPixel } from '../lib/pixelProgress';
import type { Profile } from '../lib/player';
import { earnedGarments, garmentOf, howToEarn, placeOf } from '../lib/wardrobe';
import type { Country } from '../types/game';
import { CharacterArt } from './CharacterArt';
import { FIXED_COLOURS } from './Costumes';
import { CountrySelect } from './CountrySelect';

const TABS: { name: string; parts: Part[] }[] = [
  { name: t('Skin'), parts: ['skin'] },
  { name: t('Hair'), parts: ['hair', 'hairColour'] },
  { name: t('Face'), parts: ['face'] },
  { name: t('Clothes'), parts: ['clothes', 'clothesColour'] },
  { name: t('Hat'), parts: ['hat'] },
  { name: t('Glasses'), parts: ['glasses'] },
];
const LABELS: Record<Part, string> = {
  skin: t('Skin'), hair: t('Hair'), hairColour: t('Hair colour'), face: t('Face'),
  clothes: t('Clothes'), clothesColour: t('Clothes colour'), hat: t('Hat'), glasses: t('Glasses'),
};
const SWATCHES: Partial<Record<Part, string[]>> = { skin: SKINS, hairColour: HAIR_COLOURS, clothesColour: CLOTHES_COLOURS };

interface Props {
  profile: Profile;
  account: Account;
  countries: Map<string, Country>;
  onClose: () => void;
}

export function CharacterCreator({ profile, account, countries, onClose }: Props) {
  const [character, setCharacter] = useState<Character>(() => readCharacter(profile.character));
  const [earned] = useState(() => earnedGarments(loadPixel()));
  /** What the player already wears stays allowed: it may have been earned in another browser. */
  const allowed = (part: Part, option: number) => {
    const garment = garmentOf(part, option);
    return !garment || earned.has(garment) || readCharacter(profile.character)[part] === option;
  };
  const [country, setCountry] = useState(profile.country ?? '');
  const [tab, setTab] = useState(TABS[0]);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState('');

  const save = async () => {
    setBusy(true);
    setProblem('');
    try {
      await account.saveProfile({ character: writeCharacter(character), country: country || null });
      onClose();
    } catch (e) {
      setProblem((e as Error).message);
      setBusy(false);
    }
  };

  return (
    <section className="card creator" aria-label={t('Your character')}>
      <div className="creator-stage">
        {/* A new key replays the little jump on every change. */}
        <div key={writeCharacter(character)}><CharacterArt character={character} label={t('Your character')} /></div>
        <button type="button" className="btn" onClick={() => setCharacter(randomCharacter(allowed))}>{t('Surprise me')}</button>
      </div>
      <div className="creator-options">
        <div className="creator-tabs" role="group" aria-label={t('Part to change')}>
          {TABS.map((to) => <button type="button" key={to.name} aria-pressed={to === tab} onClick={() => setTab(to)}>{to.name}</button>)}
        </div>
        {tab.parts.filter((part) => part !== 'clothesColour' || !FIXED_COLOURS.has(PARTS.clothes[character.clothes])).map((part) => (
          <fieldset key={part} className={SWATCHES[part] ? 'colours' : 'looks'}>
            <legend>{LABELS[part]}</legend>
            {/* What can be worn comes first. */}
            {PARTS[part].map((name, i) => ({ name: t(name), i, locked: !allowed(part, i) })).toSorted((a, b) => Number(a.locked) - Number(b.locked)).map(({ name, i, locked }) => {
              const garment = garmentOf(part, i);
              const how = locked && garment ? howToEarn(garment, countries) : '';
              return (
                <label key={name} className={locked ? 'locked' : undefined} title={how ? `${name}: ${how}` : name} style={SWATCHES[part] && { background: SWATCHES[part][i] }}>
                  <input
                    type="radio" name={part} aria-label={how ? t('{name}, locked: {how}', { name, how }) : name}
                    disabled={locked} checked={character[part] === i} onChange={() => setCharacter({ ...character, [part]: i })}
                  />
                  {!SWATCHES[part] && <CharacterArt character={{ ...character, ...(part === 'hair' && { hat: 0 }), [part]: i }} head={part !== 'clothes'} />}
                  {garment && <span className="garment-name"><b>{name}</b>{placeOf(garment, countries)}</span>}
                </label>
              );
            })}
          </fieldset>
        ))}
        {tab.parts.some((part) => part === 'clothes' || part === 'hat') && (
          <p className="dim">{rich('Earn the faded ones by guessing their place right in <0>Pixel Cities</0>.', {}, <a href="#/pixel-cities" />)}</p>
        )}
      </div>
      <div className="creator-foot">
        <CountrySelect label={t('Home country, where your character stands on the globe')} countries={countries} value={country} onChange={setCountry} />
        {problem && <p className="form-error" role="alert">{problem}</p>}
        <div className="row">
          <button type="button" className="btn primary" disabled={busy} onClick={() => void save()}>{t('Save character')}</button>
          <button type="button" className="btn quiet" onClick={onClose}>{t('Cancel')}</button>
        </div>
      </div>
    </section>
  );
}
