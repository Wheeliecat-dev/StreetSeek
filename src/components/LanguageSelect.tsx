import { changeLanguage, LANGUAGE, LANGUAGES, t, type Language } from '../lib/language';

/** Every language is listed under its own name, so people find theirs whatever the page is in now. */
export function LanguageSelect() {
  return (
    <select className="language" aria-label={t('Language')} value={LANGUAGE} onChange={(e) => changeLanguage(e.target.value as Language)}>
      {Object.entries(LANGUAGES).map(([code, name]) => <option key={code} value={code} lang={code}>{name}</option>)}
    </select>
  );
}
