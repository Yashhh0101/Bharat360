# Bharat360

Explore India Beyond Reality.

The [release report](REPORT.md) lists tested features, counts and limits. The included catalogue, maps, photographs and models run without paid services. The home scene follows the browser clock. Choose the sunset icon to see the version closest to the reference.

## Run locally

Use Node 24 and npm. In a fresh copy of this directory run the following commands in order. No Python or database installation is required for the supplied release.

```powershell
npm ci
npm run import
npm run build
npm start
```

Open [Bharat360](http://localhost:3000). Stop with Ctrl+C. For subsequent visits use `npm start`. To edit code, stop the production server and run `npm run dev`. Development exposes a clock simulator only at `/?simulate=1`. Set your operating system timezone or use the Local / IST control for time tests.

**Use one local process at a time.** The local default is PostgreSQL compiled to WebAssembly with the experimental PGlite PostGIS extension. Data persists in `.bharat-db`. Stop the web process before importing or copying its database. This is intended for single-process use. Deploy with a separate PostgreSQL/PostGIS server for concurrent workers. A fresh import retains existing users and trips, upserts matching records and hides retired destinations. Make a backup before updates.

## Where to look

- [Architecture and deployment](docs/deployment.md) covers server configuration, API routes, sessions, backups and service limits.
- [Testing](docs/testing.md) covers unit tests, Playwright, accessibility, performance and the visual reference.
- [Source inventory](DATA_SOURCES.md), [data terms](DATA_LICENCES.md) and [asset acknowledgments](ASSET_ATTRIBUTIONS.md) track provenance.
- [District coverage](data/reports/district-coverage.csv) and [state coverage](data/reports/state-coverage.csv) list every administrative area, including those with no matching places.
- [Collection tools](scripts) refresh and check imports. Run `python scripts/sync_data.py --validate-only` with Python 3.12 to check the supplied files and rebuild reports. Use `python scripts/sync_data.py` to validate and import the included data. The `--refresh` switch downloads the reviewed upstream archives and rebuilds the spatial joins. Install the extra tools in the [geography guide](docs/geography.md) first. The optional OSM database uses its own [import process](docs/osm.md).
- [Model notes](docs/models.md) explain both Taj Mahal views, the illustrative labels and asset regeneration.

## Try a journey

Choose **Explore More**, enter a first name or continue as a guest, then choose Uttar Pradesh and Agra. Select Monuments and show matches. Open the Taj Mahal and switch between the illustration and the mapped site. Add it to the planner, generate a weekend, adjust the stops and export the plan. Creating a local account enables saved places and persistent trips. No account is needed to browse, plan or export.

Made by Yash

