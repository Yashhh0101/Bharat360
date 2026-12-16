"""Verified, bounded downloads for the official LGD tables and NIC map mirrors."""
from __future__ import annotations

from datetime import datetime
import json
import logging
import os
from pathlib import Path
import re
from tempfile import TemporaryDirectory
import time
from urllib.request import Request, urlopen

from lgd_catalog import CACHE, MIRROR, OFFICIAL, TODAY, POLICY, parse_table, read_json, sha256

INDEX = "https://api.github.com/repos/ramSeraph/opendata/releases/tags/lgd-latest"
ATLAS = "https://bharatlas.com/releases/"
MAX_BYTES = int(os.environ.get("BHARAT_GEO_LIMIT_MB", "300")) * 1_000_000
LAST_REQUEST = 0.0


def download(url, target, expected=None, size=None, offline=False):
    """Immutable payloads are cached by SHA-256. Mutable indexes are always refreshed."""
    global LAST_REQUEST
    if not url.startswith("https://"):
        raise ValueError("Only HTTPS is accepted")
    if expected and target.exists() and sha256(target) == expected:
        return target
    if offline:
        if expected or not target.exists():
            raise ValueError(f"Missing/corrupt cached file {target.name}")
        return target
    CACHE.mkdir(exist_ok=True, parents=True)
    limit = min(MAX_BYTES, size or 8_000_000)
    if size and size > limit:
        raise ValueError("Geography download exceeds BHARAT_GEO_LIMIT_MB")
    tmp = target.with_name(target.name+".partial")
    for attempt in range(4):
        try:
            offset = tmp.stat().st_size if tmp.exists() and expected else 0
            if offset >= limit:
                offset = 0
            headers = {"User-Agent": "Bharat360/1.0 (LGD map import)"}
            if offset:
                headers["Range"] = f"bytes={offset}-"
            time.sleep(max(0, LAST_REQUEST + 1.0 - time.monotonic()))
            LAST_REQUEST = time.monotonic()
            with urlopen(Request(url, headers=headers), timeout=150) as resp:
                if resp.status != 206:
                    offset = 0
                elif not resp.headers.get("Content-Range","").startswith(f"bytes {offset}-"):
                    raise ValueError("Inconsistent range response")
                if int(resp.headers.get("Content-Length", 0)) + offset > limit:
                    raise ValueError(f"Download exceeds {limit} bytes")
                with tmp.open("ab" if offset else "wb") as stream:
                    while block := resp.read(512 * 1024):
                        if stream.tell() + len(block) > limit:
                            raise ValueError("Oversized download")
                        stream.write(block)
                        if stream.tell() % 10_485_760 < len(block):
                            print(f"{target.name} {stream.tell()/1e6:.1f} MB", flush=True)
            if size and tmp.stat().st_size != size:
                raise OSError("Incomplete download")
            if expected and sha256(tmp) != expected:
                tmp.unlink()
                raise OSError("SHA-256 mismatch")
            tmp.replace(target)
            return target
        except OSError as exc:
            message = f"{datetime.now().isoformat()} {target.name} attempt {attempt+1}: {exc}"
            logging.warning(message)
            with (CACHE / "lgd-errors.log").open("a", encoding="utf-8") as fp:
                fp.write(message+"\n")
            if attempt == 3:
                raise
            time.sleep(2**attempt)


def dashboard(offline=False):
    html = download(OFFICIAL, CACHE / "lgd.html", offline=offline).read_text(encoding="utf-8")
    text = " ".join(re.sub("<[^>]+>", " ", html).split())
    count = re.search(r"No\. of Districts ([0-9,]+)", text, re.I)
    updated = re.search(r"Data last updated on (.{11}, ..:.. [AP]M)", text)
    if not count:
        raise ValueError("Verify district count against current LGD dashboard layout")
    return {"url":OFFICIAL, "districts":int(count[1].replace(",","")),
            "updated":updated[1] if updated else None}


def release_index(offline=False):
    return read_json(download(INDEX, CACHE / "latest.json", offline=offline))["assets"]


def retrieve_table(kind, releases, offline=False):
    import py7zr
    candidates = [d for d in releases if re.fullmatch(kind+r'\.[0-9]{2}[A-Za-z]{3}[0-9]{4}\.csv\.7z',d["name"])]
    latest = max(candidates, key=lambda d: d["updated_at"])
    name = latest["name"]
    digest = latest["digest"]
    if not re.fullmatch("sha256:[a-f0-9]{64}",digest):
        raise ValueError("Missing checksum for mirror download")
    archive = download(MIRROR + name, CACHE / name, digest[7:], latest["size"], offline)
    with TemporaryDirectory(dir=CACHE) as temp:
        with py7zr.SevenZipFile(archive) as z:
            info = z.list()
            if (len(info)!=1 or info[0].filename != archive.stem
                    or not info[0].is_file or info[0].uncompressed > 4_000_000):
                raise ValueError("Unexpected files in LGD archive")
            z.extract(path=temp, targets=[archive.stem])
        path = Path(temp) / archive.stem
        rows = parse_table(kind,path)
        meta = dict(dataset=kind, version=name.split(".")[1], author="Ministry of Panchayati Raj",
                    source=OFFICIAL, mirror=MIRROR+name, archiveDigest=digest,
                    csvSHA256=sha256(path), licence="LGD copyright policy", terms=POLICY,
                    retrieved=TODAY, records=len(rows))
    print(f"{len(rows)} {kind} from {name}")
    return rows, meta


def atlas(offline=False):
    index = read_json(download(ATLAS+"index.json", CACHE / "index.json", offline=offline))
    code = index["latest"]["lgd_districts"]
    if not re.fullmatch(r"bharatlas-lgd_districts-\d{4}\.\d{2}",code):
        raise ValueError("Check the updated bharatlas release identifier")
    uri = ATLAS + code + "/manifest.json"
    manifest = read_json(download(uri, CACHE / "manifest.json", offline=offline))
    payload = next(f for f in manifest["files"] if f["name"] == "lgd_districts.geojson")
    if (manifest["code"] != code or manifest["licence"] != "LGD terms"
            or payload["licence"] != manifest["licence"]
            or not re.fullmatch("[0-9a-f]{64}",payload["sha256"])):
        raise ValueError("Review changed map licence or file metadata before updating")
    download(ATLAS + code + "/" + payload["name"], CACHE / "shape.geojson",
             payload["sha256"], payload["bytes"], offline)
    return dict(dataset="boundaries", source=manifest["attribution"]["sources"][0],
                version=code, mirror=uri, file=payload, licence=manifest["licence"],
                terms=POLICY, citation=manifest["citation"], retrieved=TODAY)

