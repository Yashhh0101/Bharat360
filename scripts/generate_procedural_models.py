"""Build the four OSM site reconstructions and original category dioramas offline."""
from pathlib import Path
from fetch_3d_models import ROOT, PUBLIC, register, inspect_glb
import argparse, hashlib, json, subprocess

DATA = ROOT / "data" / "model-footprints.json"
SITES = {
    # lat, lon, radius of context in m
    "india-gate": (28.612932175,77.2294907,175),
    "lotus-temple": (28.553364386,77.2586242,162),
    "amber-fort": (26.9855,75.8513,262),
    "taj-mahal-site": (27.175,78.04206,255)
}
THEMES = ["beach","mountain","lake","garden","cafe","forest","heritage","waterfall"]

def extract(path):
    """Retain only geography needed for the four models from an Overpass 'out geom' JSON."""
    doc=json.loads(path.read_text(encoding="utf-8"))
    keys={"building","building:part","height","building:levels","roof:direction","roof:shape","roof:height","landuse","leisure","natural","water","highway","barrier","amenity"}
    ways=[]
    for row in doc["elements"]:
        tags={k:v for k,v in row.get("tags",{}).items() if k in keys}
        if not tags or row["type"]!="way":
            continue
        pts=[[p["lon"],p["lat"]] for p in row["geometry"]]
        if any(abs(x-lon)<.004 and abs(y-lat)<.004 for x,y in pts for lat,lon,_ in SITES.values()):
            ways.append(dict(id=row["id"],tags=tags,points=pts))
    if not ways:
        raise ValueError("No site geometry in input")
    DATA.write_text(json.dumps(dict(sites=SITES,ways=ways,version=doc["osm3s"]["timestamp_osm_base"],
        creator="OpenStreetMap contributors",source="https://www.openstreetmap.org/copyright",
        licence="ODbL-1.0",terms="https://opendatacommons.org/licenses/odbl/1-0/"),separators=(",",":")))

if __name__ == "__main__":
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--overpass",type=Path,help="Rebuild the extract from Overpass JSON")
    args=parser.parse_args()
    if args.overpass:
        extract(args.overpass)
    data=json.loads(DATA.read_text())
    PUBLIC.mkdir(exist_ok=True,parents=True)
    subprocess.run(["node","scripts/build-scenes.mjs",*THEMES],cwd=ROOT,check=True)
    records=[]
    for name in [*SITES,*["theme-"+t for t in THEMES]]:
        path=PUBLIC/(name+".glb")
        raw=path.read_bytes()
        site = name in SITES
        creator=data["creator"] if site else "Bharat360"
        records.append(dict(id=name,name=name.replace("-"," ").title(),path="/models/"+path.name,
            kind="geographic" if site else "illustrative",creator=creator,
            source=data["source"] if site else "scripts/build-scenes.mjs",
            licence=data["licence"] if site else "Project original",
            verified=data["version"][:10],method="OpenStreetMap site plan with estimated geometry" if site else "Procedural diorama",
            bytes=len(raw),sha256=hashlib.sha256(raw).hexdigest(),triangles=inspect_glb(raw)))
    register(records)
