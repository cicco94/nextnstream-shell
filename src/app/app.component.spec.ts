import { TestBed } from '@angular/core/testing';
import { provideZonelessChangeDetection } from '@angular/core';
import { provideRouter } from '@angular/router';
import { AppComponent } from './app.component';
import { MICRO_FRONTENDS } from './micro-frontends';
import { MicroFrontend } from './registry';

const mfe = (name: string, label: string): MicroFrontend => ({
  name,
  path: name,
  label,
  icon: '•',
  title: label,
  remoteEntry: `https://${name}.example/remoteEntry.json`,
  exposedModule: './routes',
  exportName: 'ROUTES',
});
const MICRO_FRONTENDS_FROM_REGISTRY = [mfe('score-manager', 'Score Manager'), mfe('observability', 'Observability'), mfe('contacts', 'Contacts')];

describe('AppComponent (layout)', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AppComponent],
      providers: [
        provideZonelessChangeDetection(),
        provideRouter([]),
        { provide: MICRO_FRONTENDS, useValue: MICRO_FRONTENDS_FROM_REGISTRY },
      ],
    }).compileComponents();
  });

  it('renders topbar, sidebar, content and footer', async () => {
    const fixture = TestBed.createComponent(AppComponent);
    await fixture.whenStable();
    const el: HTMLElement = fixture.nativeElement;

    expect(el.querySelector('nns-topbar')?.textContent).toContain('NextNStream');
    expect(el.querySelectorAll('nns-sidebar a').length).toBe(4); // Home + the 3 micro-frontends of the registry
    expect(el.querySelector('main router-outlet')).toBeTruthy();
    expect(el.querySelector('nns-footer')).toBeTruthy();
  });

  it('starts with the menu closed and opens it with the burger button', async () => {
    const fixture = TestBed.createComponent(AppComponent);
    await fixture.whenStable();
    const el: HTMLElement = fixture.nativeElement;

    expect(fixture.componentInstance.sidebarCollapsed()).toBe(true);
    expect(el.querySelector('.layout')?.classList).toContain('collapsed');
    expect(el.querySelector('nns-sidebar .label')).toBeNull();

    (el.querySelector('.burger') as HTMLButtonElement).click();
    await fixture.whenStable();

    expect(fixture.componentInstance.sidebarCollapsed()).toBe(false);
    expect(el.querySelector('.layout')?.classList).not.toContain('collapsed');
    expect(el.querySelectorAll('nns-sidebar .label').length).toBe(4);
  });

  it('builds the menu from the registry, in order', async () => {
    const fixture = TestBed.createComponent(AppComponent);
    await fixture.whenStable();
    const links = [...(fixture.nativeElement as HTMLElement).querySelectorAll('nns-sidebar a')].map((a) => a.getAttribute('href'));

    expect(links).toEqual(['/', '/score-manager', '/observability', '/contacts']);
  });
});
