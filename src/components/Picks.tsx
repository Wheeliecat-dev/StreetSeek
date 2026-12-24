import '../stats.css';

/** A row of buttons of which one is chosen. */
export function Picks<T extends string | number>({ label, options, value, onPick }: {
  label: string; options: readonly (readonly [T, string])[]; value: T; onPick: (value: T) => void;
}) {
  return (
    <div className="picks" role="group" aria-label={label}>
      {options.map(([key, name]) => <button key={key} aria-pressed={key === value} onClick={() => onPick(key)}>{name}</button>)}
    </div>
  );
}
