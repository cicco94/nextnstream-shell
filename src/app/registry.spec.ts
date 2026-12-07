import { LOCAL_REGISTRY_URL, MicroFrontend, REGISTRY_URL, loadRegistry, registryUrl, toManifest } from './registry';

const contacts: MicroFrontend = {
  name: 'contacts',
  path: 'contacts',
  label: 'Contacts',
  icon: '✉️',
  title: 'Contacts · NextNStream',
  remoteEntry: 'https://nextnstream-mfe-contacts.web.app/remoteEntry.json',
  exposedModule: './routes',
  exportName: 'CONTACTS_ROUTES',
};

function respond(body: unknown, status = 200): typeof fetch {
  return vi.fn().mockResolvedValue(new Response(JSON.stringify(body), { status })) as unknown as typeof fetch;
}

describe('registry', () => {
  beforeEach(() => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
  });

  it('uses the local registry on localhost and the live one everywhere else', () => {
    expect(registryUrl('localhost')).toBe(LOCAL_REGISTRY_URL);
    expect(registryUrl('127.0.0.1')).toBe(LOCAL_REGISTRY_URL);
    expect(registryUrl('nextnstream.web.app')).toBe(REGISTRY_URL);
  });

  it('returns the micro-frontends of the registry, in order', async () => {
    const fetchFn = respond({ $schema: 'x', microFrontends: [contacts] });

    expect(await loadRegistry(REGISTRY_URL, fetchFn)).toEqual([contacts]);
    expect(fetchFn).toHaveBeenCalledWith(REGISTRY_URL, expect.objectContaining({ cache: 'no-cache' }));
  });

  it('skips invalid entries and keeps the others', async () => {
    const broken = { ...contacts, name: 'broken', remoteEntry: undefined };

    const result = await loadRegistry(REGISTRY_URL, respond({ microFrontends: [broken, contacts, null] }));

    expect(result).toEqual([contacts]);
    expect(console.warn).toHaveBeenCalledTimes(2);
  });

  it('starts without micro-frontends when the registry is unreachable or invalid', async () => {
    expect(await loadRegistry(REGISTRY_URL, vi.fn().mockRejectedValue(new Error('offline')))).toEqual([]);
    expect(await loadRegistry(REGISTRY_URL, respond({}, 404))).toEqual([]);
    expect(await loadRegistry(REGISTRY_URL, respond({ something: 'else' }))).toEqual([]);
    expect(console.error).toHaveBeenCalledTimes(3);
  });

  it('gives up after the timeout', async () => {
    // a fetch that only ends when it is aborted
    const hanging = ((_: unknown, init?: RequestInit) =>
      new Promise((_resolve, reject) => init?.signal?.addEventListener('abort', () => reject(new Error('aborted'))))) as typeof fetch;

    expect(await loadRegistry(REGISTRY_URL, hanging, 10)).toEqual([]);
  });

  it('builds the Native Federation manifest (name → remoteEntry)', () => {
    expect(toManifest([contacts])).toEqual({ contacts: 'https://nextnstream-mfe-contacts.web.app/remoteEntry.json' });
  });
});
