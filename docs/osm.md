# Optional OpenStreetMap collection

[© OpenStreetMap contributors](https://www.openstreetmap.org/copyright). The [Agra collection](../data/optional/osm/places.json) is available under the [Open Database License 1.0](https://opendatacommons.org/licenses/odbl/1-0/). District codes use the [LGD and NIC Bharatmaps data](geography.md). The [manifest](../data/optional/osm/manifest.json) records the query, collection date and checksums.

A bounded [Overpass](https://dev.overpass-api.de/overpass-doc/en/preface/commons.html) request on 16 December 2026 returned 107,513 bytes of OSM XML for a section of Agra. PyOsmium filtered 142 named candidates. The importer retained 131 records after five near-duplicate exclusions and six other exclusions. These records can overlap with the main catalog. They remain separate and do not contribute to site statistics. Tags and names are community data. The processing date records extraction and location checks, with no independent confirmation of current business status, fees or access.

## Refresh

Install Python 3.12 dependencies and run from the project root. Use the boundary cache described in [geography.md](geography.md) to reproduce full-resolution spatial joins.

```sh
python -m pip install "osmium>=4.4,<5" "shapely>=2.1,<3"
python scripts/fetch_osm_data.py --sample-agra
```

The sample runs one limited query and caches it in `data/raw/osm`. To request a fresh snapshot use a new `--cache` directory. Never use the public API as an application backend or tile the country with repeated queries.

## Nationwide import

```sh
python scripts/fetch_osm_data.py --output data/optional/osm-india
```

This follows [Geofabrik’s India extract](https://download.geofabrik.de/asia/india/index.html) to its dated version. The download supports HTTP range restart and verifies the publisher’s MD5 over HTTPS before extraction. The result manifest also includes SHA-256 hashes. The December 15 extract measured 1,723,878,705 bytes. A slow transfer was stopped after approximately 10 MB. Only the targeted Agra run was completed here. Allow additional disk space for PyOsmium’s temporary sparse node-location index. `--limit-mb` sets a 2,400 MB default cap on the compressed download. Pass `--input path/to/india.osm.pbf` to process a previously acquired OSM file. Without `--output`, the script writes to `data/optional/osm` and replaces the sample on success.

The script streams named nodes and closed ways, takes an interior point for valid polygons, excludes private sites, limits water records to lakes and towers to observation towers, and uses a point-in-polygon join. Within a district it suppresses the same normalized name within 80 metres. It excludes relation-only features, unclosed ways and ambiguous joins. Review additional duplicates, naming, cultural sensitivity and OSM licence compatibility before merging layers.

Retain visible attribution and links to the copyright page and licence wherever this data is published. Preserve ODbL share-alike and provide the required machine-readable derivative database or changes when publicly using a derivative database. Keep the OSM data separate from incompatible datasets. The [OSMF attribution guidance](https://osmfoundation.org/wiki/Licence/Attribution_Guidelines) describes placement for maps and other presentations.
