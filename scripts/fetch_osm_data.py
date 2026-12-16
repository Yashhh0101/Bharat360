"""Extract an independent, attributed ODbL collection from Geofabrik or a limited Agra XML sample."""
import argparse
import hashlib
import json
import math
import os
from pathlib import Path
import re
import time
import unicodedata
from urllib.parse import urlencode
from urllib.request import Request, urlopen

import osmium
from shapely.geometry import Polygon

from assign_districts import locator
from lgd_catalog import DATA, TODAY, sha256, write_json

SOURCE = "https://download.geofabrik.de/asia/india/india-latest.osm.pbf"
API = "https://overpass-api.de/api/interpreter"
QUERY = '[out:xml][timeout:24];(nw(27.155,78.010,27.190,78.063)[tourism];nw(27.155,78.010,27.190,78.063)[historic];nw(27.155,78.010,27.190,78.063)[amenity~"^(cafe|restaurant)$"];);(._;>;);out body;'
TAGS = {
    "tourism":{"attraction":"tourist attractions","museum":"museums","gallery":"tourist attractions",
               "viewpoint":"photography","zoo":"wildlife","theme_park":"tourist attractions",
               "picnic_site":"tourist attractions"},
    "historic":{"monument":"monuments","castle":"historical places","fort":"forts",
                "ruins":"historical places","archaeological_site":"historical places",
                "memorial":"monuments","palace":"palaces"},
    "leisure":{"park":"parks","garden":"gardens","nature_reserve":"wildlife"},
    "amenity":{"cafe":"cafés","restaurant":"restaurants","place_of_worship":"religious places"},
    "natural":{"beach":"beaches","peak":"mountains","water":"lakes","wood":"green places"},
    "waterway":{"waterfall":"waterfalls"},"boundary":{"national_park":"wildlife"},
    "man_made":{"tower":"tourist attractions"}
}
AGENT = {"User-Agent":"Bharat360/1.0 (Agra ODbL sample)"}


def download(cache, sample, cap):
    cache.mkdir(parents=True,exist_ok=True)
    if sample:
        path = cache / "agra.osm"
        if not path.exists():
            request = Request(API+"?"+urlencode(dict(data=QUERY)),headers=AGENT)
            with urlopen(request,timeout=60) as r:
                body = r.read(8_000_001)
            if len(body)>8_000_000 or b"</osm>" not in body or b"<remark" in body:
                raise ValueError("Incomplete or rejected Overpass query")
            path.write_bytes(body)
        return path, dict(provider=API,query=QUERY)
    with urlopen(Request(SOURCE,headers=AGENT,method="HEAD"),timeout=45) as r:
        size,url = int(r.headers["Content-Length"]),r.geturl()
    if not re.fullmatch(r"https://download\.geofabrik\.de/asia/india/india-(?:latest|\d{6})\.osm\.pbf",url):
        raise ValueError("Check new Geofabrik layout")
    if size > cap * 1_000_000:
        raise ValueError("Geofabrik extract exceeds --limit-mb")
    path = cache / url.rsplit("/",1)[-1]
    with urlopen(Request(url+".md5",headers=AGENT),timeout=45) as r:
        digest = r.read(512).decode().split()[0]
    def valid(p):
        if not p.exists() or p.stat().st_size != size:
            return False
        with p.open("rb") as fp:
            return hashlib.file_digest(fp,"md5").hexdigest()==digest
    part = path.with_suffix(".pbf.partial")
    for n in range(4):
        if valid(path):
            break
        try:
            offset = part.stat().st_size if part.exists() and part.stat().st_size<size else 0
            headers = dict(AGENT, Range=f"bytes={offset}-") if offset else AGENT
            with urlopen(Request(url,headers=headers),timeout=120) as r:
                with part.open("ab" if r.status==206 and offset else "wb") as fp:
                    while block := r.read(1_000_000):
                        if fp.tell()+len(block)>size:
                            raise ValueError("Unexpected length")
                        fp.write(block)
                        if fp.tell()%50_000_000<1_000_000:
                            print(f"{fp.tell()/1e6:.0f} / {size/1e6:.0f} MB",flush=True)
            if not valid(part):
                raise OSError("Incomplete download or checksum mismatch")
            part.replace(path)
            break
        except OSError as exc:
            with (cache/"download.log").open("a",encoding="utf-8") as log:
                print(TODAY,n+1,exc,file=log)
            if n==3:
                raise
            time.sleep(2**n)
    return path,dict(provider="Geofabrik",url=url,md5=digest)


def extract(path,lookup,stats):
    pairs = [(key,value) for key in TAGS for value in TAGS[key]]
    stream = (osmium.FileProcessor(str(path),osmium.osm.NODE|osmium.osm.WAY)
              .with_locations("sparse_file_array")
              .with_filter(osmium.filter.KeyFilter("name","name:en"))
              .with_filter(osmium.filter.TagFilter(*pairs)))
    seen = {}
    for obj in stream:
        stats["candidates"] += 1
        tags = dict(obj.tags)
        name = " ".join((tags.get("name:en") or tags.get("name","")).split())
        norm = "".join(c for c in unicodedata.normalize("NFC",name.casefold()) if c.isalnum())
        if len(norm)<3 or len(name)>180 or tags.get("access") in ("private","no"):
            continue
        if re.search(r"\b(?:INR|RS)\s*\d|\d\s*(?:INR|RS)\b|no view of",name,re.I):
            continue
        categories = set()
        for key,values in TAGS.items():
            value = tags.get(key)
            if value not in values:
                continue
            if value=="water" and tags.get("water")!="lake":
                continue
            if value=="tower" and tags.get("tower:type")!="observation":
                continue
            categories.add(values[value])
        if not categories:
            continue
        if obj.is_node():
            kind = "node"
            if not obj.location.valid():
                continue
            lon,lat = obj.location.lon,obj.location.lat
        else:
            kind = "way"
            if not obj.is_closed() or len(obj.nodes)<4 or any(not n.location.valid() for n in obj.nodes):
                continue
            polygon = Polygon([(n.lon,n.lat) for n in obj.nodes])
            if not polygon.is_valid or polygon.is_empty:
                continue
            point = polygon.representative_point()
            lon,lat = point.x,point.y
        sid,did = lookup(lon,lat)
        if not did:
            stats["unmatched"]+=1
            continue
        points = seen.setdefault((did,norm),[])
        if any(math.hypot((x-lon)*math.cos(math.radians(lat)),y-lat)*111320<80 for x,y in points):
            stats["nearDuplicates"]+=1
            continue
        points.append((lon,lat))
        stats["records"]+=1
        if stats["records"]%10000==0:
            print(stats["records"],"places",flush=True)
        yield dict(id=f"osm-{kind}-{obj.id}",name=name,stateId=sid,districtId=did,
                   lon=round(lon,7),lat=round(lat,7),source=f"https://www.openstreetmap.org/{kind}/{obj.id}",
                   verified=TODAY,categories=sorted(categories),description=None,image=None,
                   licence="ODbL-1.0",attribution="© OpenStreetMap contributors")


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    which=parser.add_mutually_exclusive_group()
    which.add_argument("--sample-agra",action="store_true")
    which.add_argument("--input",type=Path,help="Existing .osm or .osm.pbf extract")
    parser.add_argument("--cache",type=Path,default=DATA/"raw"/"osm")
    parser.add_argument("--output",type=Path,default=DATA/"optional"/"osm")
    parser.add_argument("--limit-mb",type=int,default=2400)
    args=parser.parse_args()
    if args.input:
        path,meta=args.input,dict(provider="Local OSM extract",file=args.input.name)
    else:
        path,meta=download(args.cache,args.sample_agra,args.limit_mb)
    args.output.mkdir(parents=True,exist_ok=True)
    out=args.output/"places.json"
    stats=dict(candidates=0,records=0,unmatched=0,nearDuplicates=0)
    temp=out.with_suffix(".tmp")
    with temp.open("w",encoding="utf-8") as fp:
        fp.write("[")
        for i,record in enumerate(extract(path,locator(),stats)):
            if i:
                fp.write(",\n")
            json.dump(record,fp,ensure_ascii=False,separators=(",",":"))
        fp.write("]\n")
    if not stats["records"]:
        raise ValueError("Empty extract, previous export retained")
    temp.replace(out)
    write_json(args.output/"manifest.json",dict(source=meta,processed=TODAY,
        sourceSHA256=sha256(path),resultSHA256=sha256(out),counts=stats,
        attribution="© OpenStreetMap contributors",licence="https://opendatacommons.org/licenses/odbl/1-0/",
        districtSource="LGD and NIC Bharatmaps via bharatlas",copyright="https://www.openstreetmap.org/copyright"))
    print(stats)


if __name__=="__main__":
    main()
