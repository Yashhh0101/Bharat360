"""Refresh administrative records, authoritative boundaries, manifests and coverage reports."""
from __future__ import annotations
import argparse
import os
from pathlib import Path
import subprocess

from lgd_catalog import (CACHE, DATA, MAPS, ROOT, TODAY, add_points, publish, read_json,
                         sha256, write_json, write_table)
from lgd_download import atlas, dashboard, release_index, retrieve_table


def simplify():
    # Split the stages so the second percentage applies to the first stage's output.
    script = Path(os.environ.get("MAPSHAPER_BIN", ROOT / "node_modules/mapshaper/bin/mapshaper")).resolve()
    if not script.is_file():
        raise FileNotFoundError("Set MAPSHAPER_BIN to the mapshaper JS entry point. See docs/geography.md")
    cmd = ["node","--max-old-space-size=2200",str(script)]
    subprocess.run(cmd + [
        "shape.geojson","-filter","SHAPE_Area > 0","-clean","-simplify","5%","keep-shapes",
        "-o","districts.slim.geojson","precision=0.00001","force"
    ], cwd=CACHE, check=True)
    subprocess.run(cmd + [
        "districts.slim.geojson","-dissolve","state_lgd","-explode","-simplify","17%","keep-shapes",
        "-dissolve","state_lgd","-clean","-o","states.slim.geojson","precision=0.0001","force",
        "-dissolve","-o","india.slim.geojson","precision=0.0001","force"
    ], cwd=CACHE, check=True)


def main(kind=None):
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--offline", action="store_true", help="Replay the verified download cache")
    args = cli.parse_args()
    dashboard_record = dashboard(args.offline)
    links = release_index(args.offline)
    if kind:
        rows, meta = retrieve_table(kind, links, args.offline)
        if kind == "districts":
            parents = {s["id"] for s in read_json(DATA / "states.json")}
            if len(rows) != dashboard_record["districts"] or parents != {d["stateId"] for d in rows}:
                raise ValueError("Review LGD totals and parent state codes")
        existing = MAPS / f"{kind}.geojson"
        if existing.exists():
            add_points(rows, read_json(existing))
        write_table(kind,rows)
        write_json(DATA/"manifests"/f"lgd-{kind}.json",meta)
        return
    states, st_meta = retrieve_table("states", links, args.offline)
    districts, dist_meta = retrieve_table("districts", links, args.offline)
    map_meta = atlas(args.offline)
    simplify()
    publish(states, districts, dashboard_record["districts"])
    outputs = [DATA / f"{name}.{fmt}" for name in ("states","districts") for fmt in ("csv","json")]
    outputs.extend(MAPS / f"{name}.geojson" for name in ("india","districts","states"))
    manifest = dict(verified=TODAY, checkedAgainst=dashboard_record, sources=[st_meta,dist_meta,map_meta],
                    products=[dict(file=p.relative_to(ROOT).as_posix(),sha256=sha256(p),size=p.stat().st_size)
                              for p in outputs])
    write_json(DATA/"manifests"/"geography.json",manifest)


if __name__ == "__main__":
    main()
