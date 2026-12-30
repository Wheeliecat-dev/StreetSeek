import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import react from '@vitejs/plugin-react';
import { defineConfig, type Plugin } from 'vite';
import { HOME, LANDINGS, LISTED, QUIZ_LANDINGS, type Landing } from './src/lib/landing.ts';
import { LOCAL_PAGES, localPage, pathIn } from './src/lib/localPages.ts';

const SITE = 'https://streetseek.app/';
const escape = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');

/** The languages that a page has an address in. */
const languagesOf = (page: Landing) => ['en', ...Object.keys(LOCAL_PAGES).filter((l) => page.path in LOCAL_PAGES[l])];

/** A page in another language, with the same address as in English. Stops the build when a text is missing. */
function translate(page: Landing, language: string): Landing {
  if (language === 'en') return page;
  const texts: Record<string, string> = JSON.parse(readFileSync(new URL(`./src/languages/${language}.json`, import.meta.url), 'utf8'));
  const t = (text: string) => {
    if (texts[text]) return texts[text];
    if (text === HOME.name) return text;
    throw new Error(`src/languages/${language}.json misses a text of /${page.path}: ${text}`);
  };
  return {
    ...page, name: t(page.name), title: t(page.title), description: t(page.description), heading: t(page.heading),
    text: page.text.map(t), faq: page.faq?.map(([question, answer]) => [t(question), t(answer)]),
  };
}

/** Puts the words of one page into index.html. */
function fill(html: string, original: Landing, language = 'en'): string {
  const page = translate(original, language);
  const url = SITE + pathIn(language, page.path);
  const organization = { '@id': `${SITE}#organization` };
  const website = { '@id': `${SITE}#website` };
  const game = {
    '@type': ['VideoGame', 'WebApplication'], name: original === HOME ? HOME.name : language === 'en' ? `${page.name} on ${HOME.name}` : `${page.name} | ${HOME.name}`,
    url, description: page.description, image: `${SITE}preview.png`, genre: 'Geography', inLanguage: language,
    applicationCategory: 'GameApplication', operatingSystem: 'Any', gamePlatform: 'Web browser',
    offers: { '@type': 'Offer', price: 0, priceCurrency: 'EUR' },
    publisher: organization, isPartOf: website,
  };
  const guide = {
    '@type': 'WebPage', name: page.title, url, description: page.description, inLanguage: language,
    publisher: organization, isPartOf: website,
  };
  const collection = {
    ...guide, '@type': 'CollectionPage',
    mainEntity: {
      '@type': 'ItemList',
      itemListElement: QUIZ_LANDINGS.filter((l) => languagesOf(l).includes(language))
        .map((l, i) => ({ '@type': 'ListItem', position: i + 1, name: translate(l, language).name, url: SITE + pathIn(language, l.path) })),
    },
  };
  const hub = page.quiz ? LANDINGS.filter((l) => l.hub).map((l) => translate(l, language)) : [];
  const facts = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        ...organization, '@type': 'Organization', name: HOME.name, url: SITE, logo: `${SITE}favicon.svg`,
        email: 'contact@streetseek.app',
      },
      { ...website, '@type': 'WebSite', name: HOME.name, url: SITE, inLanguage: 'en', publisher: organization },
      page.hub ? collection : page.guide ? guide : game,
      ...(original === HOME ? [] : [{
        '@type': 'BreadcrumbList',
        itemListElement: [HOME, ...hub, page].map((p, i) => ({ '@type': 'ListItem', position: i + 1, name: p.name, item: SITE + pathIn(language, p.path) })),
      }]),
      ...(page.faq ? [{
        '@type': 'FAQPage', url,
        mainEntity: page.faq.map(([name, text]) => ({ '@type': 'Question', name, acceptedAnswer: { '@type': 'Answer', text } })),
      }] : []),
    ],
  };
  const head = `<title>${escape(page.title)}</title>
    <meta name="description" content="${escape(page.description)}" />
    <link rel="canonical" href="${url}" />${alternates(original).map(([l, href]) => `
    <link rel="alternate" hreflang="${l}" href="${href}" />`).join('')}
    <meta property="og:title" content="${escape(page.title)}" />
    <meta property="og:description" content="${escape(page.description)}" />
    <meta property="og:url" content="${url}" />
    <script type="application/ld+json">${JSON.stringify(facts).replace(/</g, '\\u003c')}</script>`;
  const links = [HOME, ...LISTED].filter((l) => l !== original && languagesOf(l).includes(language))
    .map((l) => `<a href="/${pathIn(language, l.path)}">${escape(l !== HOME ? translate(l, language).name : language === 'en' ? 'Guess the street' : HOME.name)}</a>`).join('\n        ');
  const intro = `<h1>${escape(page.heading)}</h1>
      ${page.text.map((t) => `<p>${escape(t)}</p>`).join('\n      ')}
      ${(page.faq ?? []).map(([q, a]) => `<h2>${escape(q)}</h2>\n      <p>${escape(a)}</p>`).join('\n      ')}
      <nav aria-label="Games">
        ${links}
      </nav>`;
  for (const mark of ['<!--head-->', '<!--intro-->']) {
    if (!html.includes(mark)) throw new Error(`index.html has no ${mark}`);
  }
  const robots = '<meta name="robots" content="max-image-preview:large" />';
  if (page.unlisted) html = html.replace(robots, '<meta name="robots" content="noindex" />');
  return html.replace('<html lang="en">', `<html lang="${language}">`).replace('<!--head-->', () => head).replace('<!--intro-->', () => intro);
}

/** The same page in every language, for search engines. Empty for a page that is only in English. */
function alternates(page: Landing): [language: string, url: string][] {
  const languages = languagesOf(page);
  if (languages.length < 2) return [];
  return [...languages.map((l): [string, string] => [l, SITE + pathIn(l, page.path)]), ['x-default', SITE + page.path]];
}

/** Makes a file for every page in landing.ts, in every language it has an address in, and the sitemap. */
function landingPages(): Plugin {
  let out = '';
  let serving = false;
  return {
    name: 'landing-pages',
    configResolved(config) {
      out = join(config.root, config.build.outDir);
      serving = config.command === 'serve';
    },
    transformIndexHtml(html, { originalUrl = '/' }) {
      const path = originalUrl.replace(/[?#].*/, '').replace(/^\/|\/$/g, '');
      const local = localPage(path);
      return serving ? fill(html, LANDINGS.find((l) => l.path === (local?.path ?? path)) ?? HOME, local?.language) : html;
    },
    writeBundle() {
      const html = readFileSync(join(out, 'index.html'), 'utf8');
      for (const page of [HOME, ...LANDINGS]) {
        for (const language of languagesOf(page)) {
          const path = pathIn(language, page.path);
          mkdirSync(join(out, path), { recursive: true });
          writeFileSync(join(out, path, 'index.html'), fill(html, page, language));
        }
      }
      const urls = [HOME, ...LISTED].flatMap((l) => languagesOf(l).map((language) => pathIn(language, l.path))).concat('privacy.html');
      writeFileSync(join(out, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map((path) => `  <url><loc>${SITE}${path}</loc></url>`).join('\n')}
</urlset>
`);
    },
  };
}

export default defineConfig({
  plugins: [react(), landingPages()],
  build: {
    rolldownOptions: {
      output: {
        // One file, so the styles keep the order of main.tsx however the pages are split.
        codeSplitting: { groups: [{ name: 'styles', test: /(src[\\/](?!pixel)[\w-]+|leaflet|overpass[\\/]index)\.css$/ }] },
      },
    },
  },
});
