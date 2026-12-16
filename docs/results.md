# Release verification

Testing took place on December 16, 2026, in Windows with Node 24.11.1 and installed Chrome. Results are local lab measurements. They do not predict performance on a deployed CDN, cellular connection or physical phone.

| Check | Observed result |
|---|---|
| Production build | Next.js 16.5.2 with webpack compiled in 9.1 seconds, completed TypeScript in 8.6 seconds and finished generation and build tracing. Those are stage times. |
| TypeScript | Passed. |
| ESLint | Zero errors. Five warnings about full document navigation in account, explorer, hero and planner code. |
| Unit tests | 13 passed. Includes all 11 specified local times, India time and stop sequencing. |
| Database | Imported all 36 regions, 790 districts and 12,169 active POIs. Queried PostgreSQL 19 and PostGIS 3.7. A clean second database was prepared separately from browser test accounts. |
| REST integration | `node tests/api.mjs` passed counts, region scope, search, Friday closure filtering, international admission budget, guide, itinerary length, unique stop checks, rejected invalid input and anonymous access checks. |
| Browser suite | Five tests passed in 2.1 minutes after optimization. Included missing-image recovery, WebGL fallback, keyboard movie controls, lighting previews, manual reset and mocked transitions. The browser flow went through Uttar Pradesh, Agra, Monuments, the Taj viewer, account registration, sign-in, saved places, guide, planner, trip download, sitemap and metadata checks. |
| Responsive views | 360 × 800, 390 × 844, 768 × 1024, 1024 × 768, 1440 × 900 and 1920 × 1080. No horizontal document overflow at those widths. |
| Motion | Browser measurements found a decreasing horizontal coordinate on the middle cloud layer after 1.7 seconds, with an identical foreground rectangle. Loop continuity follows from the repeated mirrored strip pairs. A full 280-second cycle was not recorded. |
| Accessibility | [axe results](../data/reports/accessibility.json) had no violations in the homepage scan against selected WCAG 2.0 and 2.1 A/AA rules. This was not an audit of every page or a screen-reader certification. |
| Asset checks | 118 photographs with 472 image files and 30 GLBs passed the local manifest checks. Khronos validator reported 0 errors and 18 warnings. |

## Performance

[Lighthouse 13.8.0](../data/reports/lighthouse.json) ran with its simulated desktop profile against the local production server. The first run scored 68 for performance. The foreground dropped from 559,884 to 348,908 bytes. The final build grades the visible sky inside one container, uses explicit image dimensions and reduces cloud work on low-frame-rate devices. The repeat score was **74 performance, 100 accessibility, 100 best practices and 100 SEO**. Scores vary with host load and the two runs cannot establish the effect of each change independently.

| Desktop Lighthouse metric | Initial | Final |
|---|---:|---:|
| First contentful paint | 0.2 s | 0.2 s |
| Largest contentful paint | 1.1 s | 0.9 s |
| Total blocking time | 930 ms | 580 ms |
| Cumulative layout shift | 0 | 0 |
| Speed index | 1.5 s | 1.6 s |

Startup blocking time remains the main performance issue. Lighthouse also identified unused JavaScript, image delivery and caching work. [Three separate local Playwright navigations](../data/reports/performance.json) had time-to-first-byte values of 72, 242 and 75 ms and load events at 633, 482 and 1,466 ms. The first transferred about 877 KB of subresources. The other two reused browser cache. Two paint entries were unavailable from the performance API. The independent Lighthouse measurements above use a different profile.

Docker, standalone PostgreSQL, a paid LLM and a live public deployment were outside the tested configuration. The sources and coverage reports record the collection limits.
