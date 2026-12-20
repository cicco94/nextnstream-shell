// Native Federation (v4) config of the HOST ("shell").
// The shell exposes nothing: it consumes the remotes listed in the registry
// (https://github.com/cicco94/nextnstream-registry) and shares Angular/rxjs with them.
import { withNativeFederation, shareAll } from '@angular-architects/native-federation/config';

export default withNativeFederation({
  name: 'shell',

  // Every dependency is shared, the design library @cicco94/nextnstream-ui included: inside the shell,
  // compatible versions are downloaded once; with strictVersion, one that doesn't fit the shared version
  // (e.g. a micro-frontend still on an older major) gets its own copy instead of a wrong one.
  shared: {
    ...shareAll(
      { singleton: true, strictVersion: true, requiredVersion: 'auto' },
      {
        overrides: {
          // keep @angular/core and its secondary entry points (e.g. @angular/core/rxjs-interop) together
          '@angular/core': {
            singleton: true,
            strictVersion: true,
            requiredVersion: 'auto',
            includeSecondaries: { keepAll: true },
          },
        },
      },
    ),
  },

  skip: ['rxjs/ajax', 'rxjs/fetch', 'rxjs/testing', 'rxjs/webSocket'],
  // In v4, only the packages really imported by the code are shared (ignoreUnusedDeps is on by default).
});
