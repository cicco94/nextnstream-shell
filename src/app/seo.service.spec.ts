import { Component, provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { seoPage } from './seo-pages';
import { DEFAULT_DESCRIPTION, SeoService, SITE_URL } from './seo.service';

@Component({ template: '' })
class PageComponent {}

describe('SeoService', () => {
  let router: Router;

  const meta = (selector: string) => document.head.querySelector(`meta[${selector}]`)?.getAttribute('content');
  const canonical = () => document.head.querySelector('link[rel="canonical"]')?.getAttribute('href');

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideZonelessChangeDetection(),
        provideRouter([
          { path: '', component: PageComponent, title: 'Home' },
          {
            path: 'score-manager',
            title: 'Score Manager · NextNStream',
            children: [{ path: '', component: PageComponent }],
          },
          { path: 'offline', component: PageComponent, data: { keepSeoTags: true } },
          { path: '**', component: PageComponent, title: 'Page not found', data: { noindex: true } },
        ]),
      ],
    });
    router = TestBed.inject(Router);
    TestBed.inject(SeoService).start();
  });

  it('uses the default description and the home canonical on the home page', async () => {
    await router.navigateByUrl('/');

    expect(meta('name="description"')).toBe(DEFAULT_DESCRIPTION);
    expect(canonical()).toBe(`${SITE_URL}/`);
  });

  it("uses the page's own title, description and URL", async () => {
    await router.navigateByUrl('/score-manager?gameId=1');

    expect(meta('name="description"')).toBe(seoPage('/score-manager')!.description);
    expect(meta('property="og:title"')).toBe('Score Manager · NextNStream');
    expect(meta('property="og:url"')).toBe(`${SITE_URL}/score-manager`);
    expect(canonical()).toBe(`${SITE_URL}/score-manager`);
  });

  it('keeps unknown URLs out of Google, and only them', async () => {
    await router.navigateByUrl('/nothing-here');
    expect(meta('name="robots"')).toBe('noindex');
    expect(canonical()).toBeUndefined();

    await router.navigateByUrl('/score-manager');
    expect(meta('name="robots"')).toBeUndefined();
    expect(canonical()).toBe(`${SITE_URL}/score-manager`);
  });

  it('leaves the tags alone when the registry could not be read', async () => {
    await router.navigateByUrl('/score-manager');
    await router.navigateByUrl('/offline');

    expect(canonical()).toBe(`${SITE_URL}/score-manager`);
    expect(meta('name="robots"')).toBeUndefined();
  });
});
