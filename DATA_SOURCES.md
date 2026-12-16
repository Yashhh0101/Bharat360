# Source inventory

The [machine-readable release manifest](SOURCE_MANIFEST.json) records dataset versions, checksums, tourism links and the sources of individual landmark facts. The [geography](docs/geography.md), [places](docs/places.md), [photos](docs/photographs.md), [OpenStreetMap](docs/osm.md) and [models](docs/models.md) notes include refresh commands, provenance and limitations.

| Collection | Imported material | Source and version |
|---|---|---|
| Administrative records | 36 state and territory records, 790 districts | [Ministry of Panchayati Raj, LGD](https://lgdirectory.gov.in/) via [8 December mirror](https://github.com/ramSeraph/opendata/releases/tag/lgd-latest). Dashboard total checked December 16, 2026. OGD direct CSV retrieval returned 403. |
| Administrative geometry | One India outline, 36 regional and 784 district features | [NIC Bharatmaps, LGD via bharatlas](https://bharatlas.com/releases/bharatlas-lgd_districts-2026.12/), 6 December 2026. Full geometry used for assignment and simplified files shipped. |
| Landmark collection | 127 selected places with sourced coordinates | [Wikidata](https://www.wikidata.org/), checked against the live API December 16. Historical and practical facts use the sources in each record. |
| Other named POIs | 12,042 selected records | [Overture Places](https://docs.overturemaps.org/guides/places/) release 2026-11-18.0 via [India Geodata](https://yashveeeeeeer.github.io/india-geodata/places/). |
| Photography | 118 distinct destination photos | [Wikimedia Commons](https://commons.wikimedia.org/) with per-file metadata in [IMAGE_MANIFEST.json](IMAGE_MANIFEST.json). |
| 3D files | 18 landmark illustrations, four map reconstructions and eight category scenes | [Mint](https://github.com/mintdotgg/free-3d-models), [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), original generation scripts. See [MODEL_MANIFEST.json](MODEL_MANIFEST.json). |
| Optional separate OSM dataset | 131 Agra records | [OpenStreetMap](https://www.openstreetmap.org/copyright), bounded [Overpass query](data/optional/osm/manifest.json). The nationwide Geofabrik download was stopped due to transfer speed. |
| State tourism directory | 36 state and union territory URLs | [Checked links](data/tourism.json), December 16, 2026. |

The place index covers 741 districts. It includes tourist sites and visitor services, including dining, shopping and nightlife. It is a filtered selection with incomplete coverage. [District-level figures](data/reports/district-coverage.csv) identify gaps. Review [data terms](DATA_LICENCES.md) before distributing extracts.
