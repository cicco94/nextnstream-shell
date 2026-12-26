import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

/** Shown for URLs that don't exist. The route has `noindex`, so Google does not index them (see seo.service.ts). */
@Component({
  selector: 'nns-not-found',
  imports: [RouterLink],
  template: `
    <h1>Page not found</h1>
    <p>There is nothing at this address. <a routerLink="/">Go to the home page</a>.</p>
  `,
  styles: `
    h1 { margin-top: 0; }
    a { color: var(--nns-primary); }
  `,
})
export class NotFoundComponent {}
