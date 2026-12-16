"""Run offline consistency and spatial QA on the files distributed with Bharat360."""
from __future__ import annotations

import csv
from urllib.parse import urlsplit

from shapely import coverage_is_valid, from_geojson, is_valid

from assign_districts import locator
from lgd_catalog import DATA, ROOT, MAPS, read_json, sha256
import json


def check(condition, reason):
    if not condition:
        raise ValueError(reason)


def main():
    info = read_json(DATA / "manifests" / "geography.json")
    for item in info["products"]:
        path = ROOT / item["file"]
        check(sha256(path) == item["sha256"], "Unexpected file hash for "+item["file"])
    states = read_json(DATA / "states.json")
    districts = read_json(DATA / "districts.json")
    portals = read_json(DATA / "tourism.json")
    ids = {s["id"] for s in states}
    check(len(ids) == len(states) == 36 and sum(s["type"]=="state" for s in states)==28,
          "State or union territory count")
    check(set(portals) == ids and all(urlsplit(link).scheme == "https" and urlsplit(link).hostname
                                      for link in portals.values()), "Tourism directory")
    check({d["stateId"] for d in districts} == ids, "Missing state or unknown parent")
    check(len(districts) == info["checkedAgainst"]["districts"], "District count")
    for label, rows in (("states",states), ("districts",districts)):
        with (DATA / f"{label}.csv").open(encoding="utf-8", newline="") as fp:
            table = list(csv.DictReader(fp))
        check(len(table)==len(rows), "CSV count")
        for a,b in zip(rows, table):
            check({k:"" if v is None else str(v) for k,v in a.items()}==b,"CSV/JSON disagreement")
        check(len({r["id"] for r in rows})==len(rows), "Duplicate LGD code")
        check(len({(r.get("stateId"), r["slug"]) for r in rows})==len(rows), "Duplicate route slug")
        features = read_json(MAPS / f"{label}.geojson")["features"]
        check({f["properties"]["id"] for f in features} == {r["id"] for r in rows if r["lon"] is not None},
              "Boundary vs point mismatch")
        shapes = from_geojson([json.dumps(f["geometry"]) for f in features])
        check(is_valid(shapes).all(), "Invalid map polygon")
        print(f"{len(rows)} {label}, {len(shapes)} valid geometries, shared edges aligned: "
              f"{coverage_is_valid(shapes)}")
    locate = locator(MAPS / "districts.geojson")
    for d in districts:
        if d["lon"] is not None:
            check(locate(d["lon"],d["lat"]) == (d["stateId"],d["id"]), f"Point mismatch {d['id']}")
    for lon,lat,expected in [(78.042,27.1751,("9","118")), (77.2295,28.6129,("7","79")),
                             (0.0,0.0,(None,None)),(None,None,(None,None))]:
        check(locate(lon,lat) == expected, f"Spatial check {expected}")
    print("Checks passed, including every representative district point and the two monument checks.")


if __name__ == "__main__":
    main()
