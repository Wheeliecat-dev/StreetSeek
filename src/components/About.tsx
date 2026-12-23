import { LANDINGS, type Landing } from '../lib/landing';

/** What the game on this page is, and the way to the others. */
export function About({ landing }: { landing: Landing }) {
  return (
    <section className="about">
      <h2>{landing.heading}</h2>
      {landing.text.map((t) => <p key={t}>{t}</p>)}
      <h2>More geography games</h2>
      <ul>
        {LANDINGS.filter((l) => l !== landing).map((l) => (
          <li key={l.path}><a href={`${import.meta.env.BASE_URL}${l.path}`}>{l.name}</a></li>
        ))}
        <li><a href={import.meta.env.BASE_URL}>Guess the street</a></li>
      </ul>
    </section>
  );
}
