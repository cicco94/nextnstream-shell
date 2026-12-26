import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { SITE_URL, fallbackHtml, pageHtml, sitemapXml } from './seo-pages.mjs';

const read = (file) => readFile(new URL(file, import.meta.url), 'utf8');
const index = await read('../src/index.html');
const pages = JSON.parse(await read('../src/app/seo-pages.json'));

test('every page has its own title, description, canonical and heading', () => {
  for (const page of pages) {
    const html = pageHtml(index, page, pages);
    assert.equal(html.match(/rel="canonical"/g).length, 1);
    assert.ok(html.includes(`<link rel="canonical" href="${SITE_URL}${page.path}">`), page.path);
    assert.ok(html.includes(`<title>${page.title.replaceAll('&', '&amp;')}</title>`), page.path);
    assert.ok(html.includes(`<h1>${page.heading ?? 'NextNStream'}</h1>`), page.path);
    assert.ok(html.includes('<nns-root>'), page.path);
  }
  for (const key of ['path', 'title', 'description']) {
    assert.equal(new Set(pages.map((page) => page[key])).size, pages.length, `duplicate ${key}`);
  }
});

test('texts are escaped', () => {
  const page = { path: '/x', title: 'A "b" & <c>', description: '$& $1', heading: 'x', summary: ['<script>'] };
  const html = pageHtml(index, page, pages);
  assert.ok(html.includes('<title>A &quot;b&quot; &amp; &lt;c&gt;</title>'));
  assert.ok(html.includes('content="$&amp; $1"'));
  assert.ok(html.includes('<p>&lt;script&gt;</p>'));
});

test('the page for unknown URLs does not claim to be the home', () => {
  const html = fallbackHtml(index);
  assert.ok(!html.includes('rel="canonical"'));
  assert.ok(!html.includes('og:url'));
  assert.ok(html.includes('<nns-root>'));
});

test('stops if index.html loses a tag', () => {
  assert.throws(() => pageHtml(index.replace('rel="canonical"', ''), pages[0], pages), /canonical/);
});

test('the sitemap lists every page', () => {
  const xml = sitemapXml(pages);
  for (const { path } of pages) assert.ok(xml.includes(`<loc>${SITE_URL}${path}</loc>`));
});
