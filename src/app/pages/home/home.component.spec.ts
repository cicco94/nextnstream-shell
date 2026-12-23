import { TestBed } from '@angular/core/testing';
import { provideZonelessChangeDetection } from '@angular/core';
import { provideRouter } from '@angular/router';
import { HomeComponent } from './home.component';

describe('HomeComponent', () => {
  async function render() {
    await TestBed.configureTestingModule({
      imports: [HomeComponent],
      providers: [provideZonelessChangeDetection(), provideRouter([])],
    }).compileComponents();
    const fixture = TestBed.createComponent(HomeComponent);
    await fixture.whenStable();
    return fixture.nativeElement as HTMLElement;
  }

  it('explains the two halves: Next (Generative AI) and Stream (cloud data)', async () => {
    const el = await render();

    expect(el.querySelector('h1')?.textContent).toBe('NextNStream');
    expect(el.querySelector('.pillar.next')?.textContent).toContain('Generative AI');
    expect(el.querySelector('.pillar.stream')?.textContent).toContain('Cloud');
  });

  it('invites to Contacts for the GitHub code and LinkedIn, at the top and at the bottom', async () => {
    const el = await render();
    const links = [...el.querySelectorAll('a.hero-cta:not(.agent-cta), a.cta-button')].map((a) => a.getAttribute('href'));

    expect(links).toEqual(['/contacts', '/contacts']);
    expect(el.querySelector('.contact-cta')?.textContent).toContain('GitHub');
    expect(el.querySelector('.contact-cta')?.textContent).toContain('LinkedIn');
  });

  it('shows the data flow diagram: frontend → cloud backend → database', async () => {
    const el = await render();
    const diagram = el.querySelector('nns-flow-diagram svg')!;

    expect(diagram.textContent).toContain('Frontend');
    expect(diagram.textContent).toContain('Cloud · Backend');
    expect(diagram.textContent).toContain('Logs & metrics');
    expect(diagram.textContent).toContain('Database');
  });

  it('explains the AI agent architecture, as in the score-agent README', async () => {
    const el = await render();
    const agent = el.querySelector('section.agent')!;
    const diagram = agent.querySelector('nns-agent-diagram svg')!;

    for (const part of ['score-agent', 'score-manager', 'GET /scores', 'Ollama', 'Claude Haiku 5.5', 'MongoDB Atlas', 'Grafana Cloud']) {
      expect(diagram.textContent).toContain(part);
    }
    expect(agent.querySelector('a.agent-cta')?.getAttribute('href')).toBe('/score-manager');
  });

  it('explains the n8n workflow that emails the daily top 10', async () => {
    const el = await render();
    const automation = el.querySelector('section.automation')!;

    expect(automation.textContent).toContain('n8n');
    expect(automation.textContent).toContain('09:00');
    expect(automation.querySelector('a.agent-cta')?.getAttribute('href')).toBe('/score-manager');
  });

  it('shows the Score Manager preview with its technology stack and a link to it', async () => {
    const el = await render();
    const showcase = el.querySelectorAll('nns-product-showcase')[0];

    expect(showcase.querySelector('h3')?.textContent).toBe('Score Manager');
    expect(showcase.querySelectorAll('.group').length).toBe(3);
    expect(showcase.textContent).toContain('Spring Boot 4.2');
    expect(showcase.textContent).toContain('Cloud database');
    expect(showcase.querySelector('a.primary')?.getAttribute('href')).toBe('/score-manager');
  });

  it('introduces the live CV: what it is, who it helps, and links to the page and its code', async () => {
    const el = await render();
    const showcase = el.querySelectorAll('nns-product-showcase')[1];

    expect(showcase.querySelector('h3')?.textContent).toBe('Live CV');
    expect(showcase.textContent).toContain('micro-frontend');
    expect([...showcase.querySelectorAll('.benefits strong')].map((s) => s.textContent)).toEqual([
      'For me',
      'For any user',
      'For recruiters',
      'For developers',
    ]);
    expect(showcase.querySelector('a.primary')?.getAttribute('href')).toBe('/cv');
    expect(showcase.querySelector('a[href*="github.com"]')?.getAttribute('href')).toContain('nextnstream-mfe-cv');
  });
});
