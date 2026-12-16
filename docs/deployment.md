# Architecture and deployment

## Application

Next.js App Router serves React and TypeScript pages, dynamic metadata and REST route handlers. The server queries PostgreSQL with bound parameters. The first database migration is [001.sql](../database/001.sql). The [importer](../scripts/import.ts) applies it and loads the catalogue and simplified PostGIS geometries inside a transaction. Point-in-polygon assignment uses the full NIC file during data preparation. PostGIS supplies spatial distance sorting on the server. The client receives bounded results, never the nationwide POI dataset. The map and GLB viewer use dynamically imported Three.js. Static media can be cached by a same-origin CDN with invalidation on release. The XML lists send a one-hour cache directive.

## Compose

Install Docker with Compose. Copy `.env.example` to `.env` and set `POSTGRES_PASSWORD` to a unique, long URL-safe value. Set `SITE_URL` to the public HTTPS origin without a trailing slash before building. Start with `docker compose up --build -d`. Check `docker compose logs app` and `http://localhost:3000/api/stats`. The database has a named volume and no exposed port. Use `docker compose down` to stop. The app runs the idempotent migration and catalogue importer at startup. Keep one importer at a time.

For a managed service, create a dedicated database with PostGIS and set `DATABASE_URL` in the process environment for both the import and web processes. The CLI uses the process environment. Next loads its own env files. Run `npm ci`, `npm run import`, `npm run build` and `npm start`. Configure TLS, backups, a connection limit and least privilege. For a public deployment split import privileges from runtime privileges and restrict update access to account and contact tables. Run migrations separately from scaled workers. Back up before schema updates with `pg_dump -Fc` and test recovery in a separate database with `pg_restore`.

Terminate HTTPS at a trusted reverse proxy. Preserve the Host header, set a 64 KiB body cap and enforce IP rate limits there. Set `TRUST_PROXY=1` only when the proxy overwrites X-Forwarded-For. In-process limits are shared by local clients by default and reset on restart. Use central limits for multiple workers. Configure operational monitoring and retention, test the public origin, rotate secrets and review third-party rights before launch. The included setup has no transactional email, password reset or email ownership verification. Contact submissions are stored in `contact_messages` for administrator review. No external message is sent.

## API

| Endpoint | Behaviour |
|---|---|
| GET /api/stats, /api/states, /api/districts?state=9 | Live counts and LGD directory |
| GET /api/places?q=Taj or POST /api/search | Search and filter with state, district, q, categories, offset, optional near [lat, lon], budget, date and traveller |
| POST /api/lookup | Resolve up to 100 place identifiers |
| POST /api/guide | Resolve a natural-language question in q against real records |
| POST /api/plan | Generate 1–14 days and up to three ordered stops per day |
| POST /api/register, /api/login, /api/logout and GET /api/me | Session and private account state |
| POST /api/favourite, /api/save, /api/delete-trip | User-scoped favourites and server-resolved trip stops |
| POST /api/contact | Store a contact request locally |

Send JSON with Content-Type application/json. Keep [upstream attribution and licence notices](../public/licences/places.txt) with data extracts. Session tokens are random, hashed in storage and delivered in HTTP-only SameSite cookies. Passwords use salted scrypt. Use HTTPS for secure cookies. The app does not expose the database URL or provider token to the browser.

## Planning and third parties

The guide matches names, districts and interests directly. An optional OpenAI-compatible chat completions endpoint can map unmatched requests to allowed categories. Create a key with the chosen provider, configure `GUIDE_KEY`, `GUIDE_MODEL` and `GUIDE_BASE` on the server, and disclose the provider to visitors. Only validated labels affect results. The local rules work without a key. No LLM-generated prices, opening hours or place names appear.

The planner orders stops by approximate proximity and available slots. Budget filters use known per-person base admission where available. Unknowns stay unpriced. A daily allowance is user-entered. Recheck seasonal closures, access, travel times and distances before travel. Route links request real directions in Google Maps. Map embeds use OpenStreetMap. No public geocoder or demonstration router is used in bulk. These external views require a network connection. No API credentials are required for the default mode.

Metadata, crawlable links, standard sitemaps, JSON-LD, English and Hindi home alternates, and noindex rules are built in. Check canonical origins after deployment. The Hindi option translates the main home controls and greeting. Other catalogue content is in English.
