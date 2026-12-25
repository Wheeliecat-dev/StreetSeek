import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import react from '@vitejs/plugin-react';
import { defineConfig, type Plugin } from 'vite';
import { HOME, LANDINGS, LISTED, QUIZ_LANDINGS, type Landing } from './src/lib/landing.ts';

const SITE = 'https://streetseek.app/';
const escape = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');

/** Puts the words of one page into index.html. */
function fill(html: string, page: Landing): string {
  const url = SITE + page.path;
  const organization = { '@id': `${SITE}#organization` };
  const website = { '@id': `${SITE}#website` };
  const game = {
    '@type': ['VideoGame', 'WebApplication'], name: page === HOME ? HOME.name : `${page.name} on ${HOME.name}`,
    url, description: page.description, image: `${SITE}preview.png`, genre: 'Geography', inLanguage: 'en',
    applicationCategory: 'GameApplication', operatingSystem: 'Any', gamePlatform: 'Web browser',
    offers: { '@type': 'Offer', price: 0, priceCurrency: 'EUR' },
    publisher: organization, isPartOf: website,
  };
  const guide = {
    '@type': 'WebPage', name: page.title, url, description: page.description, inLanguage: 'en',
    publisher: organization, isPartOf: website,
  };
  const collection = {
    ...guide, '@type': 'CollectionPage',
    mainEntity: {
      '@type': 'ItemList',
      itemListElement: QUIZ_LANDINGS.map((l, i) => ({ '@type': 'ListItem', position: i + 1, name: l.name, url: SITE + l.path })),
    },
  };
  const hub = page.quiz ? LANDINGS.filter((l) => l.hub) : [];
  const facts = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        ...organization, '@type': 'Organization', name: HOME.name, url: SITE, logo: `${SITE}favicon.svg`,
        email: 'contact@streetseek.app',
      },
      { ...website, '@type': 'WebSite', name: HOME.name, url: SITE, inLanguage: 'en', publisher: organization },
      page.hub ? collection : page.guide ? guide : game,
      ...(page === HOME ? [] : [{
        '@type': 'BreadcrumbList',
        itemListElement: [HOME, ...hub, page].map((p, i) => ({ '@type': 'ListItem', position: i + 1, name: p.name, item: SITE + p.path })),
      }]),
      ...(page.faq ? [{
        '@type': 'FAQPage', url,
        mainEntity: page.faq.map(([name, text]) => ({ '@type': 'Question', name, acceptedAnswer: { '@type': 'Answer', text } })),
      }] : []),
    ],
  };
  const head = `<title>${escape(page.title)}</title>
    <meta name="description" content="${escape(page.description)}" />
    <link rel="canonical" href="${url}" />
    <meta property="og:title" content="${escape(page.title)}" />
    <meta property="og:description" content="${escape(page.description)}" />
    <meta property="og:url" content="${url}" />
    <script type="application/ld+json">${JSON.stringify(facts).replace(/</g, '\\u003c')}</script>`;
  const links = [HOME, ...LISTED].filter((l) => l !== page)
    .map((l) => `<a href="/${l.path}">${escape(l === HOME ? 'Guess the street' : l.name)}</a>`).join('\n        ');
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
  return html.replace('<!--head-->', () => head).replace('<!--intro-->', () => intro);
}

/** Makes a file for every page in landing.ts, and the sitemap. */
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
      return serving ? fill(html, LANDINGS.find((l) => l.path === path) ?? HOME) : html;
    },
    writeBundle() {
      const html = readFileSync(join(out, 'index.html'), 'utf8');
      for (const page of [HOME, ...LANDINGS]) {
        mkdirSync(join(out, page.path), { recursive: true });
        writeFileSync(join(out, page.path, 'index.html'), fill(html, page));
      }
      const urls = [HOME, ...LISTED].map((l) => l.path).concat('privacy.html');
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
});
