# Bharat360 release report

**16 December 2026** · Local production build · [Setup instructions](README.md)

The working project is in `C:\Users\HP\Documents\Codex\2026-12-16\new-chat\outputs\Bharat360`. From that directory use `npm start` with the supplied local build, or run the four commands below from a fresh source archive.

```powershell
npm ci
npm run import
npm run build
npm start
```

Visit [http://localhost:3000](http://localhost:3000). No credential is needed for the default configuration. Set `DATABASE_URL` for a separate PostgreSQL/PostGIS instance. An optional server-side `GUIDE_KEY` enables model-assisted interpretation of category requests. The public deployment origin must be configured as `SITE_URL` at build and runtime.

## What runs

| Area | Implementation |
|---|---|
| Home | Server-rendered navigation and title, framed hero, guest and account greeting, movie, opt-in synthesized audio, manual destination slides, time control, live catalogue totals and footer credit. |
| Lighting | The browser selects morning from 05:00 to 14:59, evening from 15:00 to 18:59 and night otherwise. One fixed Taj foreground, independent mirrored cloud strips moving right to left, lighting filters, moving haze, stars and moon. Three-second transitions. Manual settings persist, with an optional India clock. Slower devices drop a cloud layer. Reduced motion disables drift. |
| Discovery | Clickable 3D map with SVG and searchable list alternatives. State, territory and district routes, interest matching, search, details, real photos where present, embedded maps, directions, nearby attractions and cafés. |
| Destination views | Three.js GLB controls for zoom, orbit, pan, reset, top view, surroundings, fullscreen, quality and lighting. Individual site models for 21 landmarks. Other locations use labeled thematic scenes. |
| Planning | Bharat Guide queries the database. The planner groups geographically close candidates into daily slots. Users can adjust, save, copy, share and export plans. An account supports saved places and itineraries. |
| Backend | Next.js server components and API handlers, schema migration, live PostgreSQL with PostGIS, source identifiers, validation, authentication, session expiry and rate limits. |
| SEO | Dynamic metadata, canonical links, social cards, home alternates, XML sitemap index with page and place lists, breadcrumbs and structured data. Missing-description destination pages are excluded from indexing. |
| Deployment | Node and Docker configuration, environment example, pinned dependency lockfile, collection and verification scripts. |

## Coverage after review

| Measure | Result |
|---|---:|
| States and union territories | 28 and 8 |
| LGD districts | 790 |
| National, regional and district boundary features | 1, 36 and 784 |
| Places in the active database | 12,169 |
| Curated landmarks with Wikidata coordinates | 127 |
| Additional filtered Overture records | 12,042 |
| Dining, café, retail and nightlife records included in the total | 3,873 |
| Districts with at least one entry | 741 |
| Districts with no published entries | 49 |
| Stored categories and browsable interest choices | 25 and 29 |
| Distinct licensed photographs and optimized variants | 118 and 472 |
| Verified survey or scan models | 0 |
| Mapped reconstructions with estimated geometry | 4 |
| AI-generated landmark illustrations | 18 |
| Original category dioramas | 8 |
| Cinematic assets | 2 originals in 2 sizes each |
| Optimized photographs, GLBs, scenes and maps | 73,418,956 bytes |
| Separate Agra OSM sample, excluded from app totals | 131 |

See the [state table](data/reports/state-coverage.csv), [district table](data/reports/district-coverage.csv), [coverage summary](data/reports/coverage.json), [filter results](data/reports/places-import.json) and [sources](DATA_SOURCES.md). The counts come from validation and the PostgreSQL import. The data and licence scripts matched 472 image variants and 30 models. Khronos glTF validation found zero errors and 18 runtime tangent-generation warnings.

## Scope and limitations

- The LGD directory snapshot is dated 8 December 2026. The total matched the live LGD dashboard on December 16. The current published map lacks separate polygons for Changthang, Drass, Nubra, Sankoo, Sham and Zanskar. No missing polygon was invented. Some retained boundaries predate the district split.
- The active catalogue is a geographically matched, deduplicated sample of real source records. Completeness and current business status cannot be guaranteed. The main filter excludes many local-script names and caps some categories per district. The 1.72 GB Geofabrik transfer was stopped after about 10 MB at low throughput. [OSM instructions](docs/osm.md) support a full separate import.
- Photographs cover 118 destinations across 35 regions. Chhattisgarh has no bundled destination photo. Opening hours are available on two records and admission information on seven. Unverified fees, facilities and access are left unavailable. There is no comprehensive accessibility inventory. Editorial interest suggestions are based on recorded categories.
- The Taj home scene is an artistic illustration. Other featured slides use licensed stills with artistic grading. The movie is an animated sequence of credited photographs. No verified scan or photogrammetric replica was obtained. The Fab listing lacked confirmed redistribution terms. See [model details](docs/models.md).
- The local rules and optional catalogue classification are the scope of Bharat Guide. No paid model was used or tested. Scheduling uses proximity and approximate slots. Check closure dates, actual route times, accessibility and ticket totals with operators. Costs include only known base admission and the traveller’s own allowance. Online directions and location embeds depend on third-party map services.
- The Hindi selector covers the homepage’s main controls and greeting. Most destination content is English. Contact submissions are recorded locally for the operator. There is no live email delivery, address verification or password recovery.
- The run used embedded PostgreSQL 19.0 with PostGIS 3.7 via PGlite 0.6.3. Docker and standalone managed PostgreSQL were not run. No public deployment or production load test was performed. See [deployment guidance](docs/deployment.md) before launch.

## Verification

The [test guide](docs/testing.md) describes the reproducible checks. The separate Verification folder holds the supplied reference for review and full-resolution captures of the running site. It is excluded from the application and source ZIP. The reference is never loaded by the website.

The evening design retains the central garden axis and dome, left title and watch action, translucent lower-right place panel, right-hand progress rail and thin frame. Differences include the Bharat360 wordmark, time and sound controls, user account, four database statistics and the absence of a foreground person. At narrow widths the headline moves below the building and the place panel follows the hero.

Measured build and browser results are in [the verification record](docs/results.md).
