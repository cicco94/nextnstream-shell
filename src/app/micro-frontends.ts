import { InjectionToken } from '@angular/core';
import { MicroFrontend } from './registry';

/** The micro-frontends read from the registry at startup (see main.ts), injectable anywhere in the shell. */
export const MICRO_FRONTENDS = new InjectionToken<MicroFrontend[]>('MICRO_FRONTENDS', { factory: () => [] });
