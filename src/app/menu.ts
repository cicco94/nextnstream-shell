import { MicroFrontend } from './registry';

export interface MenuItem {
  label: string;
  icon: string;
  link: string;
}

export const HOME_ITEM: MenuItem = { label: 'Home', icon: '🏠', link: '/' };

/** Left menu: Home, then the micro-frontends in the order of the registry. */
export function buildMenu(microFrontends: MicroFrontend[]): MenuItem[] {
  return [HOME_ITEM, ...microFrontends.map((mfe) => ({ label: mfe.label, icon: mfe.icon, link: `/${mfe.path}` }))];
}
