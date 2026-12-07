import { initFederation } from '@angular-architects/native-federation';
import { loadRegistry, registryUrl, toManifest } from './app/registry';

// 1. Ask the registry which micro-frontends exist and where they live
//    (https://nextnstream-registry.web.app/registry.json, or public/registry.local.json on localhost).
// 2. Register them, and the shell itself, in Native Federation.
// 3. Only then start Angular (bootstrap.ts), handing it the loader (nf) and the list (menu + routes).
loadRegistry(registryUrl(location.hostname))
  .then(async (microFrontends) => {
    const nf = await initFederation(toManifest(microFrontends), {
      hostRemoteEntry: { url: './remoteEntry.json' },
    });
    const { bootstrap } = await import('./bootstrap');
    await bootstrap(nf, microFrontends);
  })
  .catch((err) => console.error(err));
