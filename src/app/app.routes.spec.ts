import { Routes } from '@angular/router';
import { NativeFederationResult } from '@angular-architects/native-federation';
import { routes } from './app.routes';
import { MicroFrontend } from './registry';
import { RemoteUnavailableComponent } from './pages/remote-unavailable/remote-unavailable.component';

/** A fake Native Federation runtime: no remote needs to be online. */
function fakeFederation(loadRemoteModule: (...args: unknown[]) => Promise<unknown>) {
  return { loadRemoteModule } as unknown as NativeFederationResult;
}

const contacts: MicroFrontend = {
  name: 'contacts',
  path: 'contacts',
  label: 'Contacts',
  icon: '✉️',
  title: 'Contacts · NextNStream',
  description: 'Contact the author.',
  remoteEntry: 'https://nextnstream-mfe-contacts.web.app/remoteEntry.json',
  exposedModule: './routes',
  exportName: 'CONTACTS_ROUTES',
};

async function loadContacts(load: (...args: unknown[]) => Promise<unknown>): Promise<Routes> {
  const route = routes(fakeFederation(load), [contacts]).find((r) => r.path === 'contacts')!;
  return (await route.loadChildren!()) as Routes;
}

describe('shell routes', () => {
  it('has home, privacy and a catch-all even without micro-frontends', () => {
    expect(routes(fakeFederation(vi.fn())).map((r) => r.path)).toEqual(['', 'privacy', '**']);
  });

  it('adds one route per micro-frontend of the registry, with title and description', () => {
    const route = routes(fakeFederation(vi.fn()), [contacts]).find((r) => r.path === 'contacts')!;

    expect(route.title).toBe('Contacts · NextNStream');
    expect(route.data).toEqual({ description: 'Contact the author.' });
  });

  it('loads the routes exposed by the micro-frontend', async () => {
    const remoteRoutes: Routes = [{ path: '', children: [] }];
    const load = vi.fn().mockResolvedValue({ CONTACTS_ROUTES: remoteRoutes });

    const result = await loadContacts(load);

    expect(load).toHaveBeenCalledWith('contacts', './routes');
    expect(result).toBe(remoteRoutes);
  });

  it('shows the "not available" page when the micro-frontend cannot be loaded', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);

    const result = await loadContacts(vi.fn().mockRejectedValue(new Error('remote down')));

    expect(result[0].component).toBe(RemoteUnavailableComponent);
    expect(result[0].data).toEqual({ remote: 'Contacts' });
  });

  it('shows the "not available" page when the export name in the registry is wrong', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);

    const result = await loadContacts(vi.fn().mockResolvedValue({ OTHER_ROUTES: [] }));

    expect(result[0].component).toBe(RemoteUnavailableComponent);
  });
});
