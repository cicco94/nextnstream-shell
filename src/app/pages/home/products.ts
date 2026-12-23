/** Content of the home page. Add a new entry to PRODUCTS when a new product (micro-frontend) is added. */

export interface TechGroup {
  /** "next" = frontend made with Generative AI, "stream" = hand-crafted backend, "cloud" = cloud & data */
  kind: 'next' | 'stream' | 'cloud';
  title: string;
  items: string[];
}

export interface Product {
  name: string;
  icon: string;
  tagline: string;
  description: string;
  features: string[];
  /** Who it is useful for, and why (optional) */
  benefits?: { who: string; why: string }[];
  /** Title above the steps of `flow` (default: "How the data flows") */
  flowTitle?: string;
  /** Path of the data, from the browser to the database */
  flow: string[];
  stack: TechGroup[];
  link: string;
  apiDocs?: string;
  /** Source code of the micro-frontend on GitHub */
  sourceCode?: string;
}

export const SCORE_MANAGER: Product = {
  name: 'Score Manager',
  icon: '🏆',
  tagline: 'Real-time leaderboards for games, served from the cloud',
  description:
    'Players submit their scores and Score Manager ranks them instantly: every game gets its live top 10, ' +
    'plus your personal best when you are not in it. Every single score is stored, so the data keeps growing ' +
    'with the players.',
  features: [
    'Live top 10 per game, plus your personal best',
    'Instant score submission: every result is stored, never overwritten',
    'Built-in rate limiting: 1 request per second per caller',
    'Public REST API documented with OpenAPI / Swagger',
    'AI chat: ask the leaderboards in plain language (score-agent, Spring AI + Claude)',
    'Daily email with the top 10 of each game, sent by an n8n workflow',
  ],
  flow: ['Angular micro-frontend', 'Spring Boot on Google Cloud Run (logs & metrics)', 'Cloud database'],
  stack: [
    {
      kind: 'next',
      title: 'Next · frontend, made with Generative AI',
      items: ['Angular 22', 'TypeScript 6', 'Native Federation v4', 'Signals', 'Vitest'],
    },
    {
      kind: 'stream',
      title: 'Stream · backend, hand-crafted',
      items: [
        'Java 27',
        'Spring Boot 4.2',
        'Spring Data',
        'Spring AOP',
        'Bean Validation',
        'MapStruct',
        'Lombok',
        'springdoc OpenAPI',
        'JUnit 5',
        'Testcontainers',
      ],
    },
    {
      kind: 'cloud',
      title: 'Cloud & data',
      items: ['Google Cloud Run', 'Cloud Logging & Monitoring', 'Scalable cloud database', 'Docker', 'GitHub Actions CI'],
    },
  ],
  link: '/score-manager',
  apiDocs: 'https://score-manager-791045478622.europe-west1.run.app/swagger-ui.html',
};

export const CV: Product = {
  name: 'Live CV',
  icon: '📄',
  tagline: 'A CV that is always up to date, edited in the browser and downloaded as a PDF',
  description:
    'My curriculum as a web page: the content lives in typed TypeScript arrays, so adding a job or a degree ' +
    'means adding one item. Age and PDF file name are computed the moment you open it, and in edit mode ' +
    'every text, row, flag and icon can be changed on the fly before downloading a clean PDF. ' +
    'It is a standalone Angular micro-frontend, plugged into this shell at runtime with Native Federation.',
  features: [
    'Dynamic data: age and file name (Name_CV_year_month) computed on the spot',
    'Edit mode: change any text, add, remove and reorder experiences, education, languages and hobbies',
    'SVG flags for 30+ countries and emoji icons picked from a menu',
    'One-click PDF export: A4 pages, no browser headers, no server involved',
    'Responsive layout, from phones to the printed page',
  ],
  benefits: [
    {
      who: 'For me',
      why:
        'One source of truth for my CV: I tailor it to each application in a few clicks, ' +
        'and it never goes stale, because the dates update themselves.',
    },
    {
      who: 'For any user',
      why:
        'Start from my template: open edit mode, replace texts, photo, flags and rows with your own, ' +
        'and download your CV as a PDF. No sign-up, no install, nothing leaves your browser.',
    },
    {
      who: 'For recruiters',
      why: 'Always the latest version, one link away, readable on any device and downloadable as a PDF.',
    },
    {
      who: 'For developers',
      why:
        'The code is open: fork it, put your own data in cv.ts and you have your own live CV. ' +
        'It is also a compact, real example of an Angular micro-frontend, from signals to tests.',
    },
  ],
  flowTitle: 'How a PDF is made',
  flow: [
    'Angular micro-frontend: rendered with signals, edited in place',
    'Browser print engine: an A4 PDF, generated on your device',
  ],
  stack: [
    {
      kind: 'next',
      title: 'Next · frontend, made with Generative AI',
      items: ['Angular 22', 'TypeScript 6', 'Native Federation v4', 'Signals', 'Zoneless', 'Vitest'],
    },
    {
      kind: 'cloud',
      title: 'Cloud',
      items: ['Firebase Hosting', 'Independent deploy, own repository', 'GitHub Actions CI'],
    },
  ],
  link: '/cv',
  sourceCode: 'https://github.com/cicco94/nextnstream-mfe-cv',
};

export const PRODUCTS: Product[] = [SCORE_MANAGER, CV];
