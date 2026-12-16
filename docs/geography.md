# Administrative data

The shipped [coverage report](../data/reports/administrative-coverage-report.json) counts 28 states, eight union territories, 790 districts, 36 state/UT polygons and 784 coded district polygons. The Ministry of Panchayati Raj [LGD dashboard](https://lgdirectory.gov.in/) displayed 790 districts at noon on 16 December 2026. The [OGD catalogue](https://data.gov.in/catalog/local-government-directory-lgd) listed the datasets, but direct CSV requests returned HTTP 403. Administrative codes, parent codes and English names came from the latest available [LGD mirror](https://github.com/ramSeraph/opendata/releases/tag/lgd-latest) on 8 December 2026. The live total agrees with the snapshot. A matching total cannot confirm subsequent renames.

[LGD map, NIC Bharatmaps via bharatlas, 6 December 2026](https://bharatlas.com/releases/bharatlas-lgd_districts-2026.12/) provided the district geometry. Credit these sources prominently under the [LGD copyright policy](https://lgdirectory.gov.in/copyRightPolicy.do). It permits accurate, non-misleading reproduction with acknowledgment, excluding separately copyrighted third-party content. The [release manifest](https://bharatlas.com/releases/bharatlas-lgd_districts-2026.12/manifest.json) records LGD terms for the map. The local [geography manifest](../data/manifests/geography.json) records checksums, credits, versions and source URLs.

The original 792 features included two outline areas with no district code and six Ladakh codes without polygons. The outline areas remain in the larger maps only. Changthang, Drass, Nubra, Sankoo, Sham and Zanskar remain selectable, with unknown coordinates. Their territory still occurs inside the older mapped districts. Review Ladakh assignments before using them as current administrative facts. The maps use simplified WGS84 coordinates for exploration. Coordinates are representative interior points of the largest polygon, independent of administrative headquarters. Place joins use the full source where available and never substitute the nearest district for ambiguous or off-map points.

## Rebuilding

Run in the project directory with Python 3.12 and Node. Install the extra build tools in a separate directory so the website dependencies stay unchanged. The following commands use PowerShell.

```powershell
python -m pip install "shapely>=2.1,<3" "py7zr>=1.1.4,<2"
npm install --prefix .local/geo-tools --ignore-scripts mapshaper@0.6.113
$env:MAPSHAPER_BIN = (Resolve-Path .local/geo-tools/node_modules/mapshaper/bin/mapshaper).Path
python scripts/fetch_boundaries.py
python scripts/check_geography.py
```

On POSIX set `export MAPSHAPER_BIN="$PWD/.local/geo-tools/node_modules/mapshaper/bin/mapshaper"` instead of the PowerShell assignment. The map build combines both table imports and fails on inconsistent parent codes, duplicate slugs or disagreement with the dashboard count. For a table-only update run `python scripts/fetch_states.py` then `python scripts/fetch_districts.py`. Rebuild boundaries after administrative changes. All three accept `--offline` after a successful online fetch. Keep a copy of the [manifest](../data/manifests/geography.json) to identify the original snapshots. New downloads follow the latest releases and can change counts.

`BHARAT_GEO_CACHE` overrides the default cache in `data/raw/lgd`. `BHARAT_GEO_LIMIT_MB` sets the per-file cap, 300 MB by default. The December map source is 127,724,347 bytes. Full-resolution point joins use the verified cached shape.geojson. Without it they use the 5 MB simplified district file, which can differ near boundaries. To join a JSON array of objects with numeric lon and lat fields run `python scripts/assign_districts.py input.json assigned.json`. Rebuild downstream places after changing boundaries and run `npm run import` to update PostGIS.

The shipped map passed the offline checks for all 820 regional geometries, including shared edges, every district representative point, the Taj Mahal and India Gate. [Tourism links](../data/tourism.json) use LGD keys. Each returned HTTPS 200 in Python or Windows curl on 16 December 2026. Discovery included the [Indian embassy tourism directory](https://indianembassyqatar.gov.in/eoidhpages?id=OA%2C%2C&subid=NDA%2C), [government of Punjab](https://punjab.gov.in/government/departments/department-of-tourism-and-cultural-affairs/) and [Meghalaya government](https://meghalaya.gov.in/tourism-department-0). The links convey no redistribution rights over the linked content.
