import { DOCUMENT, Injectable, inject } from '@angular/core';
import { Meta } from '@angular/platform-browser';
import { ActivatedRouteSnapshot, NavigationEnd, Router } from '@angular/router';
import { seoPage } from './seo-pages';

/** Public address of the site: used for the canonical URL and the link previews. */
export const SITE_URL = 'https://nextnstream.web.app';

export const DEFAULT_DESCRIPTION =
  'NextNStream: Angular micro-frontends made with Generative AI, powered by real-time data from ' +
  'Java Spring Boot services on Google Cloud Run.';

/**
 * Keeps the SEO tags in sync with the current page: meta description, canonical URL and the
 * Open Graph / Twitter tags used by link previews. The page title is already set by the router
 * (`title` in app.routes.ts); the description comes from seo-pages.json. On the first page the tags are
 * already right in the HTML (scripts/seo-pages.mjs): this service matters when navigating.
 *
 * Route data: `noindex` keeps the page out of Google, `keepSeoTags` leaves the tags as they are.
 */
@Injectable({ providedIn: 'root' })
export class SeoService {
  private readonly router = inject(Router);
  private readonly meta = inject(Meta);
  private readonly document = inject(DOCUMENT);

  start(): void {
    this.router.events.subscribe((event) => {
      if (event instanceof NavigationEnd) {
        this.update();
      }
    });
  }

  private update(): void {
    // Walk down to the deepest active route: it has the most specific title and data
    let route: ActivatedRouteSnapshot = this.router.routerState.snapshot.root;
    let title = this.document.title;
    while (route.firstChild) {
      route = route.firstChild;
      title = route.title ?? title;
    }

    if (route.data['keepSeoTags']) {
      return;
    }

    const path = this.router.url.split(/[?#]/)[0];
    const description = seoPage(path)?.description ?? DEFAULT_DESCRIPTION;
    const url = SITE_URL + path;

    this.meta.updateTag({ name: 'description', content: description });
    this.meta.updateTag({ property: 'og:title', content: title });
    this.meta.updateTag({ property: 'og:description', content: description });
    this.meta.updateTag({ property: 'og:url', content: url });
    this.meta.updateTag({ name: 'twitter:title', content: title });
    this.meta.updateTag({ name: 'twitter:description', content: description });
    if (route.data['noindex']) {
      this.meta.updateTag({ name: 'robots', content: 'noindex' });
      this.canonicalLink()?.remove();
    } else {
      this.meta.removeTag('name="robots"');
      this.setCanonical(url);
    }
  }

  private canonicalLink(): HTMLLinkElement | null {
    return this.document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  }

  private setCanonical(url: string): void {
    let link = this.canonicalLink();
    if (!link) {
      link = this.document.createElement('link');
      link.rel = 'canonical';
      this.document.head.appendChild(link);
    }
    link.href = url;
  }
}
