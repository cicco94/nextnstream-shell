// This is what main.ts contains in a "classic" Angular app,
// plus the federation result (nf) and the micro-frontends read from the registry.
import { bootstrapApplication } from '@angular/platform-browser';
import { NativeFederationResult } from '@angular-architects/native-federation';
import { appConfig } from './app/app.config';
import { AppComponent } from './app/app.component';
import { MicroFrontend } from './app/registry';

export const bootstrap = (nf: NativeFederationResult, microFrontends: MicroFrontend[]) =>
  bootstrapApplication(AppComponent, appConfig(nf, microFrontends)).catch((err) => console.error(err));
