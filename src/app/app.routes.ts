import { Route, Routes } from '@angular/router';
import { NativeFederationResult } from '@angular-architects/native-federation';
import { HomeComponent } from './pages/home/home.component';
import { RemoteUnavailableComponent } from './pages/remote-unavailable/remote-unavailable.component';
import { PrivacyComponent } from './pages/privacy/privacy.component';
import { NotFoundComponent } from './pages/not-found/not-found.component';
import { MicroFrontend } from './registry';
import { seoPage } from './seo-pages';

/**
 * Lazy-loads the routes exposed by a micro-frontend. Like a classic lazy route
 * (loadChildren: () => import('...')), but the code is downloaded at runtime from another site.
 * If the micro-frontend can't be loaded, a "not available" page is shown inside the layout.
 */
function remoteRoutes(nf: NativeFederationResult, mfe: MicroFrontend): () => Promise<Routes> {
  return () =>
    nf
      .loadRemoteModule<Record<string, Routes>>(mfe.name, mfe.exposedModule)
      .then((module) => {
        const routes = module[mfe.exportName];
        if (!Array.isArray(routes)) {
          throw new Error(`${mfe.exposedModule} of ${mfe.name} does not export "${mfe.exportName}"`);
        }
        return routes;
      })
      .catch((err) => {
        console.error(`${mfe.name} could not be loaded`, err);
        return [{ path: '**', component: RemoteUnavailableComponent, data: { remote: mfe.label } }];
      });
}

/** The route of one micro-frontend, built from its registry entry. */
export function microFrontendRoute(nf: NativeFederationResult, mfe: MicroFrontend): Route {
  return {
    path: mfe.path,
    // The registry title is only the fallback for a micro-frontend that is not in seo-pages.json yet
    title: seoPage(`/${mfe.path}`)?.title ?? mfe.title,
    loadChildren: remoteRoutes(nf, mfe),
  };
}

/**
 * Any other URL. Without micro-frontends the registry could not be read, so the URL may well exist: say that it
 * is not available now, and leave the SEO tags alone (a noindex would remove a real page from Google).
 */
function unknownUrlRoute(microFrontends: MicroFrontend[]): Route {
  return microFrontends.length === 0
    ? { path: '**', component: RemoteUnavailableComponent, data: { remote: 'This page', keepSeoTags: true } }
    : { path: '**', component: NotFoundComponent, title: 'Page not found · NextNStream', data: { noindex: true } };
}

/**
 * Routes are created before Angular's injector exists, so they receive the Native Federation runtime (nf)
 * and the micro-frontends read from the registry as parameters.
 * To add a micro-frontend you don't touch this file: add it to the registry (nextnstream-registry).
 */
export const routes = (nf: NativeFederationResult, microFrontends: MicroFrontend[] = []): Routes => [
  { path: '', component: HomeComponent, title: seoPage('/')?.title },
  ...microFrontends.map((mfe) => microFrontendRoute(nf, mfe)),
  { path: 'privacy', component: PrivacyComponent, title: seoPage('/privacy')?.title },
  unknownUrlRoute(microFrontends),
];
