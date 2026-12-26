// Runs after `ng build` (see "build" in package.json). From the built index.html (the home page) it writes:
//   - one HTML file per page of src/app/seo-pages.json (contacts.html → /contacts), each with its own title,
//     description, canonical URL, link-preview tags and static summary, already in the HTML Google downloads;
//   - app.html, served for every other URL: no canonical, because a wrong one hides the page from Google;
//   - sitemap.xml.
// No dependencies on purpose. It stops the build if index.html no longer has the tags to replace.
import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

export const SITE_URL = 'https://nextnstream.web.app';

const escapeHtml = (text) =>
  text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');

const CANONICAL = /<link rel="canonical" href="[^"]*">/g;
const OG_URL = /<meta property="og:url" content="[^"]*">/g;
const SUMMARY = /<main [\s\S]*?<\/main>/g;

function replaceOnce(html, pattern, replacement) {
  const found = html.match(pattern)?.length ?? 0;
  if (found !== 1) throw new Error(`index.html: expected exactly one ${pattern}, found ${found}`);
  return html.replace(pattern, () => replacement);
}

/** The HTML of one page, made from the HTML of the home. */
export function pageHtml(indexHtml, page, pages) {
  const title = escapeHtml(page.title);
  const description = escapeHtml(page.description);
  const url = SITE_URL + page.path;
  let html = indexHtml;
  html = replaceOnce(html, /<title>[^<]*<\/title>/g, `<title>${title}</title>`);
  html = replaceOnce(html, CANONICAL, `<link rel="canonical" href="${url}">`);
  html = replaceOnce(html, OG_URL, `<meta property="og:url" content="${url}">`);
  for (const [attribute, name, content] of [
    ['name', 'description', description],
    ['property', 'og:title', title],
    ['property', 'og:description', description],
    ['name', 'twitter:title', title],
    ['name', 'twitter:description', description],
  ]) {
    html = replaceOnce(html, new RegExp(`<meta ${attribute}="${name}" content="[^"]*">`, 'g'), `<meta ${attribute}="${name}" content="${content}">`);
  }
  if (page.path === '/') return html; // the home keeps the summary written in index.html

  const links = pages
    .filter((other) => other.path !== page.path)
    .map((other) => `<li><a href="${other.path}">${escapeHtml(other.heading ?? 'NextNStream')}</a></li>`);
  return replaceOnce(
    html,
    SUMMARY,
    [
      '<main style="max-width: 760px; margin: 48px auto; padding: 0 16px; font-family: system-ui, sans-serif; color: #1f2937">',
      `<h1>${escapeHtml(page.heading)}</h1>`,
      ...page.summary.map((text) => `<p>${escapeHtml(text)}</p>`),
      `<ul>${links.join('')}</ul>`,
      '<noscript><p>This site needs JavaScript to run the interactive applications.</p></noscript>',
      '</main>',
    ].join('\n      '),
  );
}

/** The HTML for the URLs that are not in seo-pages.json: SeoService completes it in the browser. */
export function fallbackHtml(indexHtml) {
  return [CANONICAL, OG_URL, SUMMARY].reduce((html, pattern) => replaceOnce(html, pattern, ''), indexHtml);
}

export function sitemapXml(pages) {
  const urls = pages.map(({ path, lastmod }) => `  <url>\n    <loc>${SITE_URL}${path}</loc>\n    <lastmod>${lastmod}</lastmod>\n  </url>\n`);
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('')}</urlset>\n`;
}

async function main() {
  const dist = new URL('../dist/shell/browser/', import.meta.url);
  const pages = JSON.parse(await readFile(new URL('../src/app/seo-pages.json', import.meta.url), 'utf8'));
  const indexHtml = await readFile(new URL('index.html', dist), 'utf8');
  for (const page of pages) {
    const file = page.path === '/' ? 'index.html' : `${page.path.slice(1)}.html`;
    await writeFile(new URL(file, dist), pageHtml(indexHtml, page, pages));
  }
  await writeFile(new URL('app.html', dist), fallbackHtml(indexHtml));
  await writeFile(new URL('sitemap.xml', dist), sitemapXml(pages));
  console.log(`SEO: ${pages.length} pages, app.html and sitemap.xml written`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) await main();
