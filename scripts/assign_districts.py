"""Spatially join a JSON array of places to LGD. Input coordinates are WGS84 lon,lat."""
from __future__ import annotations

import argparse
import json
import math
import os
from pathlib import Path

from shapely import Point, STRtree, from_geojson, prepare


ROOT = Path(__file__).resolve().parents[1]
CACHE = Path(os.environ.get("BHARAT_GEO_CACHE", ROOT / "data" / "raw" / "lgd"))


def _features(path):
    # The full NIC export uses one feature per line, unlike the small web map.
    with path.open(encoding="utf-8") as fp:
        if path.stat().st_size > 40_000_000:
            count = 0
            for line in fp:
                if line.lstrip().startswith(('{ "type": "Feature",', '{"type":"Feature",')):
                    count += 1
                    yield line.rstrip().rstrip(',')
            if count:
                return
            fp.seek(0)
        for feature in json.load(fp)["features"]:
            yield json.dumps(feature, separators=(",", ":"))


def locator(path=None):
    """Return a reusable point-in-polygon query. Never invent a nearest district."""
    path = Path(path) if path else CACHE / "shape.geojson"
    if not path.exists() and path == CACHE / "shape.geojson":
        path = ROOT / "public" / "maps" / "districts.geojson"
    keys, shapes = [], []
    for raw in _features(path):
        attrs = json.loads(raw)['properties']
        district_id = str(attrs.get("dist_lgd", attrs.get("id")))
        state_id = str(attrs.get("state_lgd", attrs.get("stateId")))
        if not district_id.isdigit() or int(district_id) == 0:
            continue
        if not state_id.isdigit():
            raise ValueError("Boundary missing state code")
        if '"geometry": null' in raw or '"geometry":null' in raw:
            continue
        shape = from_geojson(raw)
        if shape is None or shape.is_empty:
            continue
        if not shape.is_valid:
            raise ValueError(f"Invalid geometry for district {district_id}")
        shapes.append(shape)
        keys.append((state_id, district_id))
    if not keys or len(set(keys)) != len(keys):
        raise ValueError("Empty or duplicate district map")
    table = ROOT / "data" / "districts.json"
    if table.exists():
        catalog = {(d["stateId"], d["id"]) for d in json.loads(table.read_text(encoding="utf-8"))}
        if set(keys) - catalog:
            raise ValueError("Map and administrative table disagree. Rebuild both before joining.")
    tree = STRtree(shapes)
    prepare(shapes)

    def lookup(lon, lat):
        if lon is None or lat is None:
            return None, None
        x, y = float(lon), float(lat)
        if not math.isfinite(x) or not math.isfinite(y) or not (-180 <= x <= 180 and -90 <= y <= 90):
            return None, None
        point = Point(x, y)
        hits = [keys[i] for i in tree.query(point) if shapes[i].covers(point)]
        return hits[0] if len(hits) == 1 else (None, None)

    return lookup


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("input", type=Path)
    parser.add_argument("output", type=Path)
    parser.add_argument("--map", type=Path)
    opts = parser.parse_args()
    places = json.loads(opts.input.read_text(encoding="utf-8"))
    lookup = locator(opts.map)
    matched = 0
    for place in places:
        state_id, district_id = lookup(place.get("lon"), place.get("lat"))
        place.update(stateId=state_id, districtId=district_id)
        matched += bool(district_id)
    opts.output.parent.mkdir(parents=True, exist_ok=True)
    temp = opts.output.with_suffix(".json.tmp")
    temp.write_text(json.dumps(places, ensure_ascii=False), encoding="utf-8")
    temp.replace(opts.output)
    print(f"{matched:,} matched, {len(places)-matched:,} ambiguous or outside the map")


if __name__ == "__main__":
    main()
