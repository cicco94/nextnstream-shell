import { Component, input } from '@angular/core';

/** Shown inside the layout when a micro-frontend is not reachable (offline, not deployed, wrong registry entry). */
@Component({
  selector: 'nns-remote-unavailable',
  template: `
    <div class="box">
      <h2>⚠️ {{ remote() }} is not available</h2>
      <p>The shell could not load this micro-frontend: it may be offline or being updated. Please try again in a moment.</p>
      <p class="dev">Developers: the details are in the browser console (F12). On localhost, check <code>public/registry.local.json</code>.</p>
    </div>
  `,
  styles: `
    .box {
      padding: 20px;
      border-radius: 12px;
      background: #fff7ed;
      border: 1px solid #fed7aa;
    }
    h2 { margin-top: 0; }
    .dev { font-size: 13px; color: #6b7280; }
  `,
})
export class RemoteUnavailableComponent {
  /** Filled from the route's `data` thanks to withComponentInputBinding(). */
  readonly remote = input('this module');
}
