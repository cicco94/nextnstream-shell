# nextnstream-shell

The **shell** of [NextNStream](https://nextnstream.web.app): the layout (topbar, left menu, bottom bar), the
home page, the privacy page and the ads. Everything else is a **micro-frontend** that lives in its own
repository and is loaded **at runtime**, with Angular 22 and
[Native Federation v4](https://www.npmjs.com/package/@angular-architects/native-federation).

Like microservices in the backend, every part is built, tested and deployed **on its own**:

| Repository | Role | Live | Local dev |
|---|---|---|---|
| **nextnstream-shell** (this one) | **Host**: layout, home, privacy, ads | https://nextnstream.web.app | http://localhost:4200 |
| [nextnstream-registry](https://github.com/cicco94/nextnstream-registry) | **Registry**: which micro-frontends exist, where they live, how they appear in the menu | https://nextnstream-registry.web.app/registry.json | — |
| [nextnstream-mfe-score-manager](https://github.com/cicco94/nextnstream-mfe-score-manager) | **Remote** Score Manager: the Score Manager product: leaderboard and score submission, calling the Spring Boot backend on Cloud Run | https://nextnstream.web.app/score-manager | http://localhost:4201 |
| [nextnstream-mfe-observability](https://github.com/cicco94/nextnstream-mfe-observability) | **Remote** Observability: public monitoring pages (live Grafana dashboards) of every NextNStream product | https://nextnstream.web.app/observability | http://localhost:4203 |
| [nextnstream-mfe-contacts](https://github.com/cicco94/nextnstream-mfe-contacts) | **Remote** Contacts: the author's contacts (mobile, email, LinkedIn, GitHub) and "Buy me a coffee" (PayPal, Revolut, IBAN) | https://nextnstream.web.app/contacts | http://localhost:4202 |

The backend is [score-manager](https://github.com/cicco94/score-manager) (Java 27 + Spring Boot 4.2 on
Google Cloud Run): [Swagger UI](https://score-manager-791045478622.europe-west1.run.app/swagger-ui.html).

## How it works

```
browser ──1──▶ nextnstream.web.app                       shell (this repo, Firebase Hosting)
        ──2──▶ nextnstream-registry.web.app/registry.json which micro-frontends, where, menu entries
        ──3──▶ initFederation(name → remoteEntry) → Angular starts, menu + routes built from the registry
        ──4──▶ the user opens /contacts:
               nextnstream-mfe-contacts.web.app/remoteEntry.json + chunks → rendered inside the layout
```

- **The shell doesn't know the micro-frontends at build time.** `src/main.ts` reads the registry
  (`src/app/registry.ts`), gives Native Federation the list *name → remoteEntry URL*, then builds the menu
  (`menu.ts`) and one route per micro-frontend (`app.routes.ts`).
- **Adding, moving or removing a micro-frontend never requires rebuilding the shell**: change the registry.
- **Releasing a micro-frontend** = deploying its repository. The URL doesn't change, the shell loads the
  new version at the next page load.
- **Angular is loaded once**: the shell and every micro-frontend share Angular, rxjs and the other libraries
  as singletons. That's why **all repositories must stay on the same Angular version**
  (see [Updating dependencies](#updating-dependencies)).
- **Failures stay local**: if a micro-frontend is offline, its page shows "not available" and the rest
  works; if the registry is unreachable (max 5 s wait), the shell starts with home and privacy only.

![NextNStream data flow: frontend → cloud backend → database](docs/images/nextnstream-flow.png)

NextNStream is made of two halves: **Next**, the frontends (this shell and the micro-frontends), **built with
Generative AI**; **Stream**, the cloud backend, built by hand with Java and Spring Boot on Google Cloud Run
(validation, rate limiting, logs and metrics, database).

**Warm-up hack.** Cloud Run and the database go to sleep when nobody uses them. The shell calls the backend's
`GET /status` as soon as the app starts (`provideAppInitializer` in `src/app/app.config.ts`, `warm-up.ts`),
fire-and-forget: it never delays the page.

## Requirements

- Node.js 24 LTS (or ^22.22.3). On Windows, if PowerShell blocks npm:
  `Set-ExecutionPolicy -Scope CurrentUser -ExecutionPolicy RemoteSigned`
- Access to GitHub Packages for the shared design library `@cicco94/nextnstream-ui`, once per computer:
  see [Installing from GitHub Packages](https://github.com/cicco94/nextnstream-ui#installing-from-github-packages)
- Firebase CLI, only to deploy: `npm install -g firebase-tools` then `firebase login`

## First time

```bash
npm install
```

## Shared design

Colours, fonts, cards, labels, buttons and grids come from the shared library
[`@cicco94/nextnstream-ui`](https://github.com/cicco94/nextnstream-ui) (a normal npm dependency, with its own version):

- `angular.json` loads `node_modules/@cicco94/nextnstream-ui/styles/base.css` (design tokens + base page styles)
- components use `<nns-card>`, `[nnsEyebrow]`, `[nnsButton]`, `<nns-grid>`, and `var(--nns-...)` in their CSS
- Native Federation shares the library: inside the shell it is downloaded once for all the micro-frontends

To move to a new version: `npm install @cicco94/nextnstream-ui@latest`, then test, PR and deploy as usual.

## Daily work

```bash
npm start        # http://localhost:4200
npm test         # unit tests (Vitest + jsdom)
npm run build    # production build in dist/shell/browser
```

### Which micro-frontends the local shell uses: `public/registry.local.json`

On `localhost` the shell reads `public/registry.local.json` instead of the live registry. By default it
points to the **local dev servers** of the micro-frontends, so start the ones you need with `npm start`
in their repositories (a micro-frontend that isn't running shows "not available", the rest works).

To use the **deployed** version of a micro-frontend instead (so you don't have to run it), change only
its entry, for example:

```json
{ "name": "contacts", "remoteEntry": "https://nextnstream-mfe-contacts.web.app/remoteEntry.json", ... }
```

Ports: score-manager 4201, contacts 4202, observability 4203, cv 4204.

### Run the whole platform locally

All the repositories side by side in the same folder (e.g. `C:\Users\cicco\Projects`), each with its
`npm install` done. From that folder, in PowerShell, this opens one window per project (the micro-frontends
first, the shell last) and starts its dev server:

```powershell
cd C:\Users\cicco\Projects
foreach ($r in 'nextnstream-mfe-score-manager','nextnstream-mfe-contacts','nextnstream-mfe-observability','nextnstream-mfe-cv','nextnstream-shell') {
  Start-Process powershell -ArgumentList '-NoExit', '-Command', "cd '$PWD\$r'; npm start"
}
```

Open http://localhost:4200 once every window shows `Local: http://localhost:…`. If a page is missing from the
menu, its micro-frontend wasn't ready yet when the shell started: reload. To stop, Ctrl+C or close the windows.

| Project | URL |
|---|---|
| shell | http://localhost:4200 |
| score-manager | http://localhost:4201 |
| contacts | http://localhost:4202 |
| observability | http://localhost:4203 |
| cv | http://localhost:4204 |

### Try a version of the design library that isn't published yet

To test changes to [`nextnstream-ui`](https://github.com/cicco94/nextnstream-ui) in every project before
publishing them, pack the library there (`npm install`, `npm run build`, `npm pack .\dist\ui`: it creates
`cicco94-nextnstream-ui-<version>.tgz`), then install that file in every project (change the version in the
file name if needed):

```powershell
cd C:\Users\cicco\Projects
foreach ($r in 'nextnstream-shell','nextnstream-mfe-score-manager','nextnstream-mfe-contacts','nextnstream-mfe-observability','nextnstream-mfe-cv') {
  Push-Location $r; npm install --no-save ..\nextnstream-ui\cicco94-nextnstream-ui-1.0.0.tgz; Pop-Location
}
```

`--no-save` leaves `package.json` and `package-lock.json` untouched, so nothing of this ends up in a commit;
the next `npm install` / `npm ci` goes back to the published version. Then start everything as above.

## Deploy (Firebase Hosting)

The build is static files, served by the Firebase Hosting site **`nextnstream`** (project
`score-manager-516407`): no Docker, no nginx, no Cloud Run, no cold start.

From PowerShell:

```powershell
.\deploy.ps1              # tests, build, checks, deploy, then checks the live site
.\deploy.ps1 -SkipTests   # same, without the unit tests
```

`deploy.ps1` deploys **your local code** (committed or not) and stops at the first problem:

1. checks that Node, npm, the Firebase CLI and curl are installed, and creates the site if it doesn't exist;
2. `npm ci` if `node_modules` is missing, `npm test`, `npm run build`;
3. checks the build: `index.html`, `app.html`, `remoteEntry.json`, `robots.txt`, `sitemap.xml`, `og-image.jpg`, `ads.txt`, `favicon.svg`;
4. checks that the **live registry** answers: if it doesn't, it stops, because the shell would start
   without micro-frontends (deploy `nextnstream-registry` first);
5. `firebase deploy --only hosting`;
6. checks the live site: it serves the build just made; `/`, `/privacy` and the path of every micro-frontend
   of the registry answer with the app; `robots.txt`, `sitemap.xml`, `og-image.jpg` and `ads.txt` answer 200;
   every page of `seo-pages.json` has its own canonical URL.

Without PowerShell: `npm run deploy` (= `npm run build` + `firebase deploy --only hosting`, without the checks).

`firebase.json`: `/contacts` is answered with `contacts.html` (`cleanUrls`), every path that isn't a file with
`app.html` (Angular routing),
`index.html` and the JSON files are never cached, the hashed bundles are cached forever.

### Deploy everything at once: `deploy-all.ps1`

With all the NextNStream repositories cloned **next to each other** (e.g. `C:\Users\cicco\Projects\`),
this runs the `deploy.ps1` of each one in the safe order: **micro-frontends → registry → shell**
(a micro-frontend goes online before the registry points to it, the registry before the shell reads it).

```powershell
.\deploy-all.ps1                         # everything
.\deploy-all.ps1 -SkipTests              # everything, without the unit tests
.\deploy-all.ps1 -Only contacts, shell   # only some projects, still in the safe order
```

- It checks that every folder exists **before** deploying anything.
- The first failure stops everything: the projects before it are online, the ones after it are untouched,
  and it prints the `-Only ...` command to resume from the failed one.
- At the end it prints a table with the result and the time of each project.
- To add a micro-frontend, add a line to `$Projects` at the top of the script, **before** `registry`.

### First release: switch from the old Cloud Run frontend

Until now `nextnstream.web.app` forwarded every request to the Cloud Run service `nextnstream-frontend`
(nginx with all the apps inside, from the old `nextnstream-frontend` monorepo). The order to switch with
no downtime:

The quickest way is `.\deploy-all.ps1` (above), which does steps 1-3 in this order. Step by step:

1. **Deploy the micro-frontends**: `.\deploy.ps1` in each `nextnstream-mfe-*` repository (it creates the
   Firebase site the first time; it will warn that the registry doesn't list them yet, that's expected) and check `https://nextnstream-mfe-<name>.web.app/remoteEntry.json`.
2. **Deploy the registry**: `.\deploy.ps1` in `nextnstream-registry` (it checks that every `remoteEntry.json` answers).
3. **Deploy this shell**: `.\deploy.ps1`. Firebase replaces the Cloud Run rewrite with the static files.
4. Check https://nextnstream.web.app, `/score-manager`, `/observability`, `/contacts`, `/ads.txt`.
5. When everything is fine, the old frontend can go:
   `gcloud run services delete nextnstream-frontend --region europe-west1`
   (and archive the `nextnstream-frontend` repository on GitHub). To roll back before that:
   Firebase console → Hosting → `nextnstream` → release history → *Rollback*.

The backend's CORS configuration doesn't change: the pages still call it from `https://nextnstream.web.app`.

## Adding a new micro-frontend

1. Copy one of the `nextnstream-mfe-*` repositories (the smallest is `nextnstream-mfe-observability`),
   rename `name` in `federation.config.mjs`, the project in `angular.json`, the site in `firebase.json`,
   pick a free port.
2. Deploy it to its own Firebase Hosting site.
3. Add its entry to `public/registry.json` in `nextnstream-registry`, pull request, deploy.
4. Add the new page to `src/app/seo-pages.json` here (SEO: title, description, summary, sitemap) and deploy
   the shell when convenient: the page itself already works without it.

Rules every micro-frontend must follow:

- expose its routes (`exposes: { './routes': ... }`) and export a `Routes` array with the name written in
  the registry (`exportName`);
- use the **same Angular major/minor** as the shell (shared singletons);
- don't provide `HttpClient` or the router in its routes: the shell provides them (`app.config.ts`);
  the remote's own `app.config.ts` is used only in standalone mode;
- style with component styles: the remote's global `styles.css` is not loaded inside the shell;
- serve its files with `Access-Control-Allow-Origin: *` (the `firebase.json` of the existing ones does it).

### Search engines (SEO)

The site is built to be found on Google at **https://nextnstream.web.app**:

| What | Where | Why |
|---|---|---|
| Title, meta description, canonical URL | home: `src/index.html`; every page: `src/app/seo-pages.json` | What Google shows in the results; the canonical tells it which address is the real one |
| Open Graph / Twitter tags + preview image (1200×630) | `index.html`, `public/og-image.jpg` | Preview with image and text when the link is shared on LinkedIn, WhatsApp, Slack, X... |
| Structured data (JSON-LD) | `index.html` | Describes the website, the author (with LinkedIn and GitHub) and Score Manager |
| Static summary inside `<nns-root>` | `index.html` | Readable without JavaScript (search engines, previews); Angular replaces it when it starts |
| One HTML file per page | `scripts/seo-pages.mjs`, run by `npm run build`, from `src/app/seo-pages.json` | Google reads the right title, description, canonical and summary without running JavaScript; `seo.service.ts` updates them when navigating |
| `noindex` on URLs that don't exist | `not-found` route in `app.routes.ts` | Firebase answers 200 to every URL: this keeps the wrong ones out of Google |
| `robots.txt` and `sitemap.xml` | `public/robots.txt`; the sitemap is generated from `seo-pages.json` | Tell search engines what to index; **add every new page to `seo-pages.json`** and update its `lastmod` when it changes |
| `X-Robots-Tag: noindex` on the micro-frontend sites | `firebase.json` of each `nextnstream-mfe-*` and of the registry | **Don't remove it**: only the pages inside the shell are indexed, not the technical copies |
| Favicon | `public/favicon.svg` | Icon in the browser tab and in Google's results |


**Once after deploying** (not code):

1. [Google Search Console](https://search.google.com/search-console): add the property `https://nextnstream.web.app/`
   (URL prefix), verify it with the *HTML tag* method (put the `<meta name="google-site-verification" ...>` tag in
   `index.html` and deploy), then submit `sitemap.xml` and use *URL inspection → Request indexing* on the home page.
2. Optional: the same on [Bing Webmaster Tools](https://www.bing.com/webmasters) (it can import from Search Console).
3. Check the link preview with the [LinkedIn Post Inspector](https://www.linkedin.com/post-inspector/).
4. Link the site from LinkedIn (Featured), the GitHub profile README and your CV: links from other sites are what
   make a new site rank.

---


### Advertising (Google AdSense)

One discreet ad is shown **at the bottom of every page, just above the bottom bar** (`ads/ad-slot.component.ts`,
placed after `<router-outlet>` in `app.component.html`):

- it **scrolls with the page**: never fixed, floating or covering content (AdSense also forbids ads in floating boxes)
- fixed size per screen width, so the page never jumps: **320×50** on phones, **468×60** on tablets, **728×90** on PCs
- labelled "Advertisement"; one ad per page load (AdSense forbids refreshing ads)
- **inactive until configured**: while `ADSENSE` in `ads/adsense.config.ts` is empty, nothing is shown and
  Google's script is never loaded

The bottom bar links to a **Privacy** page (`/privacy`), which AdSense requires: it explains the advertising cookies,
the data sent to Score Manager, hosting logs and payments. Review it before going live (it's not legal advice).

**How to switch the ads on** (once):

1. Sign up at [adsense.google.com](https://adsense.google.com) and add the site `https://nextnstream.web.app`.
   If AdSense doesn't accept a `web.app` address, connect your own domain first (Firebase console → Hosting → Add custom domain).
2. ✅ Site verification (publisher ID `ca-pub-1395357315920851`) is already in place: the AdSense script and the
   `google-adsense-account` meta tag in `src/index.html`, and `public/ads.txt`.
   After deploying, check https://nextnstream.web.app/ads.txt and click *Verify* in AdSense.
3. Wait for Google's review (days to weeks). Small sites with little text are sometimes rejected: more content helps.
4. **Consent banner (required in the EU):** AdSense → *Privacy & messaging* → *European regulations* → create and
   publish the message. It's Google's own certified consent tool: no code needed, the AdSense script shows it.
5. Create a display ad unit (AdSense → *Ads* → *By ad unit* → *Display ads*), put its ID in `slot` in
   `ads/adsense.config.ts` (`client` is already set) and deploy.
   **Keep _Auto ads_ off** (AdSense → *Ads* → *By site*): otherwise Google adds its own ads anywhere on the page,
   including full-screen and sticky ones, and the site is no longer "minimally invasive".
6. **Payments:** AdSense pays in Italy by **SEPA bank transfer** (not PayPal: PayPal Hyperwallet is US-only).
   Add the Revolut IBAN under *Payments → Payments info*, with the account holder name exactly as on the account;
   in Italy Google verifies the account with a small test deposit. Earnings are paid monthly once they reach
   the payment threshold shown in AdSense.


### Responsive layout (phones)

The site looks the same on a phone as on a PC, adapted to the screen (breakpoint **768 px**, set in
`app.component.ts` and the `@media` rules):

- the left menu starts **closed (icon rail)**, on phones as on a PC; on a phone ☰ opens it **over** the page
  with a dark backdrop, and it closes after choosing a page or tapping outside it
- all the grids use `minmax(min(100%, …), 1fr)`, so cards never overflow narrow screens; titles scale with `clamp()`
- the data-flow diagram switches to a **vertical** version under 600 px, readable without zooming
- the topbar hides the user name under 480 px
- the layout height uses `100dvh`, the real visible height on mobile browsers

To try it on a PC: Chrome DevTools (F12) → device toolbar (Ctrl+Shift+M) → pick a phone.


## Troubleshooting

| Problem | Fix |
|---|---|
| The menu shows only Home | The registry couldn't be read: see the console (F12). Locally check `public/registry.local.json` is valid JSON; online open https://nextnstream-registry.web.app/registry.json |
| *"X is not available"* on a page (locally) | Its dev server isn't running: `npm start` in its repository, or point its entry in `public/registry.local.json` to the deployed URL |
| *"X is not available"* on a page (online) | That micro-frontend's `remoteEntry.json` can't be loaded (offline, not deployed, wrong URL in the registry, or the dev server isn't running when `registry.local.json` points to localhost) |
| Console: *"… does not export …"* | `exportName` in the registry doesn't match the name exported by the remote's routes file |
| `NG0203`, *"No provider for HttpClient"*, Angular loaded twice | A micro-frontend was built with another Angular version: align `package.json` in all repositories (Native Federation DevTools shows who provides what) |
| *"blocked by CORS policy"* on `remoteEntry.json` | The micro-frontend's hosting doesn't send `Access-Control-Allow-Origin: *` (check its `firebase.json`) |
| *"blocked by CORS policy"* on `…run.app/scores` | The page's origin is not in the backend's `score-manager.cors.allowed-origins` (only the shell's origins are, not the `nextnstream-mfe-*.web.app` standalone sites) |
| `EBADENGINE` / *Unsupported engine* | Install the latest Node 24 LTS |
| Strange build errors after switching Node version | Delete `node_modules`, `.angular` and `node_modules/.cache/native-federation`, then `npm install` |

## How it works (if you know classic Angular)

| Classic Angular | Here |
|---|---|
| `main.ts` calls `bootstrapApplication` | `main.ts` reads the registry, calls `initFederation()`, then `bootstrap(nf, microFrontends)` in `bootstrap.ts` (the classic code) |
| Lazy route: `loadChildren: () => import('./x.routes')` | `loadChildren: () => nf.loadRemoteModule('contacts', './routes')`: the code comes from another site over HTTP |
| Routes and menu are constants | built from the registry: `routes(nf, microFrontends)` and `buildMenu(microFrontends)` |
| `ng build` / `ng serve` with `@angular/build` | Same builders, wrapped by the Native Federation builder (`angular.json`: `build` → `esbuild`, `serve` → `serve-original`) |
| — | `federation.config.mjs`: which libraries are **shared** with the micro-frontends |
| — | the registry: name → URL of each micro-frontend + menu entry (replaces `federation.manifest.json`) |

## Updating dependencies

```powershell
npm outdated     # see what's old
npm update       # safe: stays within the allowed versions (e.g. 22.3.x)
```

The project uses **Angular 22.3** with **Native Federation v4** (`@angular-architects/native-federation` 22.3.x
+ `@softarc/native-federation-orchestrator`). The adapter follows Angular's version numbers
(22.3.x ↔ Angular 22.3.x): always update them **together**, with `ng update`, for example:

```powershell
npx ng update @angular/core@22 @angular/cli@22 @angular-architects/native-federation@22
```

Never bump only Angular with `npm install ...@latest`: the federation adapter would no longer match.

---


The same versions must be used in **every** NextNStream repository (shell and micro-frontends): update them
together, test the shell with the updated micro-frontends locally (`registry.local.json`), then deploy the
micro-frontends first and the shell last.

## Debugging in Chrome

Two Chrome extensions make this project much easier to debug. Both add a tab to Chrome DevTools
(**F12**) and both are read-only: they show what is happening, they don't change your app.

| Extension | Answers the question | Works with |
|---|---|---|
| **Angular DevTools** | *What's inside my Angular app?* Components, inputs, outputs, signals, injectors, performance | `npm start` (development builds) |
| **Native Federation DevTools** | *How were my micro-frontends put together?* Shared libraries, versions, who provides each file | Native Federation **v4** apps (this project, since Angular 22) |

### Angular DevTools

The official extension from the Angular team.

**Install:** [Chrome Web Store → Angular DevTools](https://chromewebstore.google.com/detail/angular-devtools/ienfalfjdbdpebioblfackkekamfmbnh)

**Use:**

1. `npm start`, open http://localhost:4200
2. **F12** → tab **Angular**
3. **Components**: the tree of components on the page. Click one to see its inputs, outputs and
   signals, and edit values live.
4. **Profiler**: record while you click around to see which components are updated, and how long it takes.
5. **Injector Tree**: which services are provided where. Useful to check that `HttpClient`
   comes from the shell.

**What to look at in this project:**

- Open http://localhost:4200/score-manager: the tree shows the shell layout (`nns-root`, `nns-topbar`,
  `nns-sidebar`, ...) **and** the score-manager components (`sm-score-manager`, `sm-leaderboard`,
  `sm-submit-score`) together. That's the proof that the shell and the micro-frontends share the same Angular instance.
- Select `sm-leaderboard` and watch the `scores`, `loading` and `error` signals change while you search.
- Select `nns-root` and toggle `sidebarCollapsed` to collapse the left menu without clicking.

**Notes:**

- It only works on **development** builds (`npm start`). On a production build it says that
  Angular is running in production mode.
- If the **Angular** tab doesn't appear: reload the page with DevTools already open, and check the
  extension is enabled in `chrome://extensions`.

### Native Federation DevTools

A DevTools panel made by the Native Federation team. At startup, Native Federation compares the shared
libraries declared by the shell and by every remote, decides which files the browser really downloads,
and writes the result into an **import map**. This extension shows that decision.

**Install:** search **Native Federation DevTools** in the Chrome Web Store.

**Requirement:** it only detects apps that use the **v4 orchestrator** (`@softarc/native-federation-orchestrator`).
This project uses it since the upgrade to Angular 22. v3 apps (Angular 21 and older) are not detected.

**Use:**

1. `npm start`, open http://localhost:4200 and go to **Score Manager**, so that the remote is loaded
2. **F12** → open the Native Federation panel

**What it shows:**

- Which shared libraries (`@angular/core`, `rxjs`, ...) were **shared**, **scoped** or **skipped**,
  and with which version
- Which app (shell or score-manager) **provides** each file in the import map, and the chunks behind it

**When it's useful:**

- **Version mismatches**: if one day score-manager is built with a different Angular version than
  the shell, you see here who got which version. Typical symptoms: Angular loaded twice, or an
  injection error like `NG0203` / "No provider for HttpClient" only inside the remote.
- **Size**: check that Angular is downloaded once, from one app, and not once per micro-frontend.
- **Adding a new library** to `package.json`: check it's shared as you expect (see `shared` and
  `skip` in `federation.config.mjs`).

### Built into Chrome (no install)

- **Network** tab:
  - filter `remoteEntry`: is each micro-frontend's `remoteEntry.json` loaded from the URL in the registry? (status 200); filter `registry` to see which registry was read
  - filter `scores`: calls to the backend, with status (`200`, `400`, `429`) and response
  - right-click a `scores` request → **Override content** to fake a backend response
    (e.g. an 11-row leaderboard) without touching the backend
- **Console**: federation errors (remote not reachable, version conflicts) are logged here
- **Lighthouse**: performance and accessibility report (use it on the production build)

## Continuous integration

`.github/workflows/tests.yml` runs `npm ci`, `npm test` and `npm run build` on every push and pull request.

## Project structure

```
nextnstream-shell/
├── federation.config.mjs        Native Federation: shared libraries (the shell exposes nothing)
├── deploy.ps1                   test + build + deploy + live checks (PowerShell)
├── deploy-all.ps1               deploys every NextNStream repository, in the safe order
├── firebase.json / .firebaserc  Firebase Hosting site nextnstream (static, SPA rewrite, cache headers)
├── scripts/seo-pages.mjs        after the build: one HTML file per page, app.html, sitemap.xml
├── public/                      copied as they are: favicon, og-image.jpg, robots.txt, ads.txt,
│                                registry.local.json (used on localhost only)
└── src/
    ├── main.ts                  registry → initFederation → bootstrap
    ├── bootstrap.ts             bootstrapApplication(AppComponent, appConfig(nf, microFrontends))
    ├── index.html               title, SEO tags, JSON-LD, AdSense script, static summary
    └── app/
        ├── registry.ts          reads the registry (timeout, validation, fallback to no micro-frontends)
        ├── micro-frontends.ts   MICRO_FRONTENDS injection token
        ├── app.routes.ts        home, one route per micro-frontend, privacy
        ├── menu.ts              Home + the micro-frontends
        ├── app.config.ts        providers shared with the micro-frontends (HttpClient, router), warm-up, SEO
        ├── app.component.*      layout: topbar, left menu, content, ad slot, bottom bar
        ├── layout/              topbar, sidebar, footer
        ├── pages/               home (with the product showcase and the flow diagram), privacy, not-found, remote-unavailable
        ├── ads/                 AdSense slot
        ├── seo-pages.json       title, description and summary of every page (SEO)
        ├── seo.service.ts       description, canonical and link-preview tags per page
        └── warm-up.ts           GET /status at startup
```
