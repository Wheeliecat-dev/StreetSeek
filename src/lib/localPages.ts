/**
 * Pages that search engines can also find in other languages, by their English address. "flag-quiz" is at
 * /nl/vlaggenquiz in Dutch, and '' is the home page, at /nl. The build makes the files, and stops when a text
 * of such a page has no translation, see vite.config.ts.
 */
export const LOCAL_PAGES: Record<string, Record<string, string>> = {
  nl: {
    '': '', 'flag-quiz': 'vlaggenquiz', 'country-outline-quiz': 'landen-raden', 'capital-cities-map-quiz': 'hoofdsteden-quiz',
    'geography-quizzes': 'topografie-quiz', 'pixel-cities': 'pixelsteden',
  },
  de: {
    '': '', 'flag-quiz': 'flaggenquiz', 'country-outline-quiz': 'laender-umriss-quiz', 'capital-cities-map-quiz': 'hauptstaedte-quiz',
    'geography-quizzes': 'geografie-quiz', 'pixel-cities': 'pixelstaedte',
  },
  es: {
    '': '', 'flag-quiz': 'juego-de-banderas', 'country-outline-quiz': 'adivina-el-pais-por-su-silueta', 'capital-cities-map-quiz': 'juego-de-capitales',
    'geography-quizzes': 'juegos-de-geografia', 'pixel-cities': 'ciudades-pixel',
  },
  fr: {
    '': '', 'flag-quiz': 'quiz-des-drapeaux', 'country-outline-quiz': 'quiz-contours-de-pays', 'capital-cities-map-quiz': 'quiz-des-capitales',
    'geography-quizzes': 'quiz-de-geographie', 'pixel-cities': 'villes-pixel',
  },
  uk: {
    '': '', 'flag-quiz': 'viktoryna-prapory', 'country-outline-quiz': 'vhadai-krainu-za-obrysom', 'capital-cities-map-quiz': 'viktoryna-stolytsi',
    'geography-quizzes': 'heohrafichni-viktoryny', 'pixel-cities': 'pikselni-mista',
  },
};

/** The address of a page in a language, or its English address when it has no other. */
export function pathIn(language: string, path: string): string {
  const local = LOCAL_PAGES[language]?.[path];
  return local === undefined ? path : [language, local].filter(Boolean).join('/');
}

/** The language and the English address behind an address such as "nl/vlaggenquiz". Null when it is not one of these pages. */
export function localPage(address: string): { language: string; path: string } | null {
  const [language, ...rest] = address.replace(/\/$/, '').split('/');
  if (!Object.hasOwn(LOCAL_PAGES, language)) return null;
  const found = Object.entries(LOCAL_PAGES[language]).find(([, local]) => local === rest.join('/'));
  return found ? { language, path: found[0] } : null;
}
