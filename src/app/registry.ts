// No Angular imports here on purpose: main.ts uses this file BEFORE initFederation(), when the shared
// libraries (Angular, rxjs) are not available yet.

/**
 * One micro-frontend, as described in the registry: https://github.com/cicco94/nextnstream-registry
 * (public/registry.json there, with its JSON Schema).
 */
export interface MicroFrontend {
  /** Native Federation name (`name` in the remote's federation.config.mjs) */
  name: string;
  /** URL path inside the shell: 'contacts' → /contacts */
  path: string;
  /** Menu entry */
  label: string;
  icon: string;
  /** Browser tab title */
  title: string;
  /** Meta description for Google and link previews */
  description?: string;
  /** Where the remote lives: https://…/remoteEntry.json */
  remoteEntry: string;
  /** Key in `exposes` of the remote, e.g. './routes' */
  exposedModule: string;
  /** Exported Routes array in that module, e.g. 'CONTACTS_ROUTES' */
  exportName: string;
}

/** The live registry, a static file on Firebase Hosting (CDN): no server, no cold start. */
export const REGISTRY_URL = 'https://nextnstream-registry.web.app/registry.json';

/**
 * Used when the shell runs on localhost (npm start). Edit public/registry.local.json to point a
 * micro-frontend to its local dev server, e.g. http://localhost:4202/remoteEntry.json.
 */
export const LOCAL_REGISTRY_URL = 'registry.local.json';

/** The page waits at most this long for the registry, then starts without micro-frontends. */
export const REGISTRY_TIMEOUT_MS = 5_000;

const REQUIRED_FIELDS = ['name', 'path', 'label', 'icon', 'title', 'remoteEntry', 'exposedModule', 'exportName'] as const;

export function registryUrl(hostname: string): string {
  return hostname === 'localhost' || hostname === '127.0.0.1' ? LOCAL_REGISTRY_URL : REGISTRY_URL;
}

/**
 * Downloads the registry. It never fails: if the registry can't be read (offline, timeout, invalid file),
 * it returns an empty list, so the shell still starts (home, privacy, layout) without the micro-frontends.
 * Invalid entries are skipped one by one.
 */
export async function loadRegistry(
  url: string,
  fetchFn: typeof fetch = (input, init) => fetch(input, init),
  timeoutMs: number = REGISTRY_TIMEOUT_MS,
): Promise<MicroFrontend[]> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetchFn(url, { cache: 'no-cache', signal: controller.signal });
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }
    const body = (await response.json()) as { microFrontends?: unknown };
    if (!Array.isArray(body.microFrontends)) {
      throw new Error('"microFrontends" is missing');
    }
    return body.microFrontends.filter(isMicroFrontend);
  } catch (err) {
    console.error(`[registry] ${url} could not be loaded: starting without micro-frontends`, err);
    return [];
  } finally {
    clearTimeout(timer);
  }
}

function isMicroFrontend(value: unknown): value is MicroFrontend {
  const entry = value as Record<string, unknown> | null;
  const valid = typeof entry === 'object' && entry !== null && REQUIRED_FIELDS.every((key) => typeof entry[key] === 'string');
  if (!valid) {
    console.warn('[registry] invalid entry skipped', value);
  }
  return valid;
}

/** The manifest Native Federation expects: name → remoteEntry URL. */
export function toManifest(microFrontends: MicroFrontend[]): Record<string, string> {
  return Object.fromEntries(microFrontends.map((mfe) => [mfe.name, mfe.remoteEntry]));
}
