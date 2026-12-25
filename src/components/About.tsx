import { LISTED, type Landing } from '../lib/landing';

/** What the game on this page is, and the way to the others. */
export function About({ landing }: { landing: Landing }) {
  const others = LISTED.filter((l) => l !== landing);
  const link = (l: Landing) => <li key={l.path}><a href={`${import.meta.env.BASE_URL}${l.path}`}>{l.name}</a></li>;
  return (
    <section className="about">
      {!landing.guide && !landing.unlisted && (
        <>
          <h2>{landing.heading}</h2>
          {landing.text.map((t) => <p key={t}>{t}</p>)}
        </>
      )}
      {landing.faq && (
        <>
          <h2>Common questions</h2>
          {landing.faq.map(([question, answer]) => <div key={question}><h3>{question}</h3><p>{answer}</p></div>)}
        </>
      )}
      <h2>{landing.guide ? 'All geography games' : 'More geography games'}</h2>
      <ul>
        <li><a href={import.meta.env.BASE_URL}>Guess the street</a></li>
        {others.map(link)}
      </ul>
    </section>
  );
}
