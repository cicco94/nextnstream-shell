import { Route, Routes } from '@angular/router';
import { NativeFederationResult } from '@angular-architects/native-federation';
import { HomeComponent } from './pages/home/home.component';
import { RemoteUnavailableComponent } from './pages/remote-unavailable/remote-unavailable.component';
import { PrivacyComponent } from './pages/privacy/privacy.component';
import { MicroFrontend } from './registry';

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
    title: mfe.title,
    // `data.description` = meta description of the page for Google and link previews (see seo.service.ts)
    data: mfe.description ? { description: mfe.description } : {},
    loadChildren: remoteRoutes(nf, mfe),
  };
}

/**
 * Routes are created before Angular's injector exists, so they receive the Native Federation runtime (nf)
 * and the micro-frontends read from the registry as parameters.
 * To add a micro-frontend you don't touch this file: add it to the registry (nextnstream-registry).
 */
export const routes = (nf: NativeFederationResult, microFrontends: MicroFrontend[] = []): Routes => [
  { path: '', component: HomeComponent, title: 'NextNStream · Angular micro-frontends, Spring Boot & Google Cloud' },
  ...microFrontends.map((mfe) => microFrontendRoute(nf, mfe)),
  {
    path: 'privacy',
    component: PrivacyComponent,
    title: 'Privacy · NextNStream',
    data: { description: 'Privacy policy of NextNStream: advertising cookies (Google AdSense), data you send, hosting and payments.' },
  },
  { path: '**', redirectTo: '' },
];
