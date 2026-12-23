import type { Country } from '../types/game';

interface Props {
  label: string;
  countries: Map<string, Country>;
  value: string;
  onChange: (code: string) => void;
}

export function CountrySelect({ label, countries, value, onChange }: Props) {
  return (
    <label className="field">
      <span>{label}</span>
      <select value={value} onChange={(e) => onChange(e.target.value)}>
        <option value="">Not set</option>
        {[...countries.values()]
          .sort((a, b) => a.name.localeCompare(b.name))
          .map((c) => <option key={c.code} value={c.code}>{c.name}</option>)}
      </select>
    </label>
  );
}
