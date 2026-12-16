"""Build the LGD catalog and reconcile the map against current administrative codes."""
from __future__ import annotations

import csv
from datetime import date
import hashlib
import io
import json
import os
from pathlib import Path
import re

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / "data"
MAPS = ROOT / "public" / "maps"
CACHE = Path(os.environ.get("BHARAT_GEO_CACHE", DATA / "raw" / "lgd")).resolve()
MIRROR = "https://github.com/ramSeraph/opendata/releases/download/lgd-latest/"
OFFICIAL = "https://lgdirectory.gov.in/"
GODL = "https://data.gov.in/Godl"
POLICY = OFFICIAL + "copyRightPolicy.do"
TODAY = date.today().isoformat()


def read_json(path):
    return json.loads(path.read_text(encoding="utf-8"))


def write_file(path, content):
    path.parent.mkdir(parents=True, exist_ok=True)
    temp = path.with_name(path.name + ".tmp")
    temp.write_bytes(content.encode("utf-8"))
    temp.replace(path)


def write_json(path, content, compact=False):
    fmt = dict(separators=(",", ":")) if compact else dict(indent=2)
    write_file(path, json.dumps(content, ensure_ascii=False, **fmt) + "\n")


def sha256(path):
    with path.open("rb") as fp:
        return hashlib.file_digest(fp, "sha256").hexdigest()


def parse_table(kind, path):
    rows, seen, slugs = [], set(), set()
    source = OFFICIAL
    with path.open(encoding="utf-8-sig", newline="") as fp:
        for feature in csv.DictReader(fp):
            clean = {re.sub("[^a-z]", "", k.lower()): v.strip() for k, v in feature.items()}
            state = str(int(clean["statecode"]))
            if kind == "states":
                ident, name = state, clean["statenameinenglish"]
                attrs = {"type": {"S":"state","U":"ut"}[clean["stateorut"]]}
            else:
                ident = str(int(clean["districtcode"]))
                name = clean["districtnameinenglish"]
                attrs = {"stateId": state}
            name = " ".join(name.replace(" And ", " and ").split())
            slug = re.sub("[^a-z0-9]+", "-", name.lower()).strip("-")
            key = (attrs.get("stateId"), slug)
            if not slug or int(ident) < 1 or ident in seen or key in slugs:
                raise ValueError(f"Empty, invalid or duplicate {kind} row {ident} {name}")
            rows.append(dict(id=ident, name=name, **attrs, slug=slug, lat=None, lon=None,
                             source=source, verified=TODAY))
            seen.add(ident)
            slugs.add(key)
    if kind == "states" and (len(rows) != 36 or sum(d["type"]=="ut" for d in rows) != 8):
        raise ValueError("State / UT coverage changed. Review the official directory.")
    if not rows:
        raise ValueError(f"No {kind} found")
    return sorted(rows, key=lambda r: r["name"].casefold())


def add_points(records, geo):
    from shapely import from_geojson
    index = {r["id"]: r for r in records}
    for f in geo["features"]:
        p = f["properties"]
        row = index.get(p["id"])
        if not row or p.get("stateId") != row.get("stateId"):
            raise ValueError(f"Outdated or inconsistent map feature {p}")
        polygon = from_geojson(json.dumps(f["geometry"]))
        if polygon.is_empty or not polygon.is_valid or polygon.geom_type not in ("Polygon", "MultiPolygon"):
            raise ValueError(f"Invalid geometry for {p}")
        largest = max(polygon.geoms, key=lambda x:x.area) if polygon.geom_type == "MultiPolygon" else polygon
        point = largest.representative_point()
        row.update(lat=round(point.y,6), lon=round(point.x,6))


def write_table(kind, records):
    fp = io.StringIO(newline="")
    writer = csv.DictWriter(fp, fieldnames=list(records[0]))
    writer.writeheader()
    writer.writerows(records)
    write_file(DATA / f"{kind}.csv", fp.getvalue())
    write_json(DATA / f"{kind}.json", records)


def reconcile_map(kind, rows):
    index = {x["id"]: x for x in rows}
    geo = read_json(CACHE / f"{kind}.slim.geojson")
    seen, output, extras, renamed = set(), [], [], []
    for f in geo["features"]:
        p = f["properties"]
        st = str(p["state_lgd"])
        code = str(p["dist_lgd"]) if kind == "districts" else st
        if code == "0" and kind == "districts":
            extras.append(p["dtname"])
            continue
        row = index.get(code)
        if not row or row.get("stateId",code) != st or code in seen:
            raise ValueError(f"Unmatched/duplicate map record {p}")
        attrs = dict(id=code, name=row["name"])
        if kind == "districts":
            attrs.update(stateId=st)
            if p["dtname"].casefold() != row["name"].casefold():
                renamed.append(dict(id=code, mapName=p["dtname"], directoryName=row["name"]))
        seen.add(code)
        f.update(id=code, properties=attrs)
        output.append(f)
    result = dict(type="FeatureCollection", features=output)
    add_points(rows, result)
    return result, extras, renamed


def publish(states, districts, declared):
    if len(districts) != declared:
        raise ValueError("The official district count differs from the table. Refresh the LGD snapshots.")
    if {r["stateId"] for r in districts} != {s["id"] for s in states}:
        raise ValueError("State codes and district parents disagree")
    smap, _, _ = reconcile_map("states", states)
    dmap, extras, names = reconcile_map("districts", districts)
    if len(smap["features"]) != len(states):
        raise ValueError("At least one state lacks geometry")
    from shapely import from_geojson
    national = read_json(CACHE / "india.slim.geojson")["geometries"]
    if len(national) != 1 or not from_geojson(json.dumps(national[0])).is_valid:
        raise ValueError("Invalid national boundary")
    whole = dict(type="FeatureCollection", features=[
        dict(type="Feature", properties=dict(name="India"), geometry=national[0])
    ])
    summary = []
    for r in states:
        children = [d for d in districts if d["stateId"] == r["id"]]
        summary.append(dict(stateId=r["id"], name=r["name"], districts=len(children),
                            polygons=sum(x["lon"] is not None for x in children)))
    info = dict(verified=TODAY, officialDirectory=OFFICIAL, officialDistrictCount=declared,
                states=sum(r["type"] == "state" for r in states),
                unionTerritories=sum(r["type"] == "ut" for r in states),
                districts=len(districts), statePolygons=len(smap["features"]),
                districtPolygons=len(dmap["features"]), nationalPolygons=1,
                withoutGeometry=[d["name"] for d in districts if d["lat"] is None],
                stateOutlineOnly=extras, byState=summary, mapNamesNormalizedToDirectory=names)
    for k, table, geo in [("states",states,smap), ("districts",districts,dmap)]:
        write_table(k, table)
        write_json(MAPS / f"{k}.geojson", geo, compact=True)
    write_json(MAPS / "india.geojson", whole, compact=True)
    write_json(DATA / "reports" / "administrative-coverage-report.json", info)
    print(f"{len(states)} states and UTs, {len(districts)} LGD districts, "
          f"{len(dmap['features'])} district geometries and {len(extras)} uncoded outline areas")

