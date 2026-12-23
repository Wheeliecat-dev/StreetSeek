import { useState } from 'react';
import type { Account } from '../lib/account';
import {
  CLOTHES_COLOURS, HAIR_COLOURS, PARTS, randomCharacter, readCharacter, SKINS, writeCharacter, type Character, type Part,
} from '../lib/character';
import type { Profile } from '../lib/player';
import type { Country } from '../types/game';
import { CharacterArt } from './CharacterArt';
import { CountrySelect } from './CountrySelect';

const TABS: { name: string; parts: Part[] }[] = [
  { name: 'Skin', parts: ['skin'] },
  { name: 'Hair', parts: ['hair', 'hairColour'] },
  { name: 'Face', parts: ['face'] },
  { name: 'Clothes', parts: ['clothes', 'clothesColour'] },
  { name: 'Hat', parts: ['hat'] },
  { name: 'Glasses', parts: ['glasses'] },
];
const LABELS: Record<Part, string> = {
  skin: 'Skin', hair: 'Hair', hairColour: 'Hair colour', face: 'Face',
  clothes: 'Clothes', clothesColour: 'Clothes colour', hat: 'Hat', glasses: 'Glasses',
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
    <section className="card creator" aria-label="Your character">
      <div className="creator-stage">
        {/* A new key replays the little jump on every change. */}
        <div key={writeCharacter(character)}><CharacterArt character={character} label="Your character" /></div>
        <button type="button" className="btn" onClick={() => setCharacter(randomCharacter())}>Surprise me</button>
      </div>
      <div className="creator-options">
        <div className="creator-tabs" role="group" aria-label="Part to change">
          {TABS.map((t) => <button type="button" key={t.name} aria-pressed={t === tab} onClick={() => setTab(t)}>{t.name}</button>)}
        </div>
        {tab.parts.map((part) => (
          <fieldset key={part} className={SWATCHES[part] ? 'colours' : 'looks'}>
            <legend>{LABELS[part]}</legend>
            {PARTS[part].map((name, i) => (
              <label key={name} title={name} style={SWATCHES[part] && { background: SWATCHES[part][i] }}>
                <input type="radio" name={part} aria-label={name} checked={character[part] === i} onChange={() => setCharacter({ ...character, [part]: i })} />
                {!SWATCHES[part] && <CharacterArt character={{ ...character, ...(part === 'hair' && { hat: 0 }), [part]: i }} head={part !== 'clothes'} />}
              </label>
            ))}
          </fieldset>
        ))}
      </div>
      <div className="creator-foot">
        <CountrySelect label="Home country, where your character stands on the globe" countries={countries} value={country} onChange={setCountry} />
        {problem && <p className="form-error" role="alert">{problem}</p>}
        <div className="row">
          <button type="button" className="btn primary" disabled={busy} onClick={() => void save()}>Save character</button>
          <button type="button" className="btn quiet" onClick={onClose}>Cancel</button>
        </div>
      </div>
    </section>
  );
}
