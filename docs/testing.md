# Verification guide

Run from the project folder on Node 24. Start a production instance with the same database used for the import. Use a disposable instance when running browser tests, which register local accounts at reserved example.invalid addresses. To isolate a test database, set `PGLITE_DIR` to a separate empty path for both the import and server commands. Stop all processes using the same database before running another import.

```powershell
npm test
npx tsc --noEmit
npm run lint
python scripts/sync_data.py --validate-only
npm run build
npm start
```

In another shell run `npm run e2e`. Playwright uses installed Google Chrome by default. Set `PW_CHANNEL=chromium` after `npx playwright install chromium` for a managed Chromium binary. Set `TEST_URL` to change the server or `SHOTS` for a persistent screenshot directory. The tests use a simulated clock, a blocked foreground request, disabled WebGL, SwiftShader, keyboard controls, reduced motion, real auth and route responses, and an axe scan. They measure navigation timing in the local browser.

The time tests cover midnight, the last minute before each change and the exact 05:00, 15:00 and 19:00 boundaries. Clock mode uses the visitor’s timezone and refreshes on focus, visibility and page restoration. India mode adds 330 minutes to UTC. Preview selections persist locally. The development simulator is at `/?simulate=1`.

Compare the evening screenshot with the supplied reference. The original is excluded from the web application. The dome, frame, title and information panel are positioned separately. The desktop scene places the path along the centreline. The mobile layout keeps the architecture above the headline and moves the panel and statistics below the primary frame. Compare the motion pair for cloud displacement. Each of three layers contains two matching pairs of alternately mirrored sky strips. Translating each by 50 percent of its width returns to an identical pair at the loop boundary. Only the clouds translate. Their durations are 280, 180 and 128 seconds.

For a separate Lighthouse pass, run `npx lighthouse http://127.0.0.1:3000 --preset=desktop --chrome-flags="--headless=new" --output=json --output-path=./lighthouse.json`. Results vary with browser, network and machine load. Check [the report](../REPORT.md) for the measured run.
