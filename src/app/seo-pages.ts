import pages from './seo-pages.json';

/**
 * One public page of the site, as described in seo-pages.json: the only place with titles, descriptions
 * and sitemap entries. Used here at runtime and by scripts/seo-pages.mjs, which writes one HTML file per
 * page (and sitemap.xml) after the build.
 */
export interface SeoPage {
  /** URL path, e.g. '/contacts' */
  path: string;
  title: string;
  description: string;
}

export function seoPage(path: string): SeoPage | undefined {
  return pages.find((page) => page.path === path);
}
