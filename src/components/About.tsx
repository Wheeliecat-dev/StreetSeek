import { LISTED, type Landing } from '../lib/landing';
import { t, translated } from '../lib/language';

/** What the game on this page is, and the way to the others. */
export function About({ landing }: { landing: Landing }) {
  const others = LISTED.filter((l) => l !== landing);
  const link = (l: Landing) => <li key={l.path}><a href={`${import.meta.env.BASE_URL}${l.path}`}>{t(l.name)}</a></li>;
  return (
    <section className="about">
      {!landing.guide && !landing.unlisted && translated(landing.text[0]) && (
        <>
          <h2>{t(landing.heading)}</h2>
          {landing.text.map((text) => <p key={text}>{t(text)}</p>)}
        </>
      )}
      {landing.faq && translated(landing.faq[0][0]) && (
        <>
          <h2>{t('Common questions')}</h2>
          {landing.faq.map(([question, answer]) => <div key={question}><h3>{t(question)}</h3><p>{t(answer)}</p></div>)}
        </>
      )}
      <h2>{landing.guide ? t('All geography games') : t('More geography games')}</h2>
      <ul>
        <li><a href={import.meta.env.BASE_URL}>{t('Guess the street')}</a></li>
        {others.map(link)}
      </ul>
    </section>
  );
}
