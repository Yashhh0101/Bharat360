"""Pull the reviewed CC0 subset of https://github.com/mintdotgg/free-3d-models."""
import argparse, hashlib, json, os, re, struct, sys, time, urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
CATALOG = Path(__file__).with_name("mint_catalog.json")
RAW = ROOT / ".local" / "models"
MANIFEST = ROOT / "MODEL_MANIFEST.json"
PUBLIC = ROOT / "public" / "models"

def inspect_glb(raw: bytes):
    if struct.unpack_from("<4sII", raw) != (b"glTF", 2, len(raw)):
        raise ValueError("Invalid GLB header")
    length, kind = struct.unpack_from("<I4s", raw, 12)
    if kind != b"JSON":
        raise ValueError("No JSON chunk")
    doc = json.loads(raw[20:20+length])
    if not doc.get("meshes") or any("uri" in x for x in doc["buffers"] + doc.get("images", [])):
        raise ValueError("Expected a self-contained model")
    size, kind = struct.unpack_from("<I4s", raw, 20+length)
    if kind != b"BIN\0" or size + 28 + length != len(raw):
        raise ValueError("Invalid binary chunk")
    for view in doc["bufferViews"]:
        if view.get("byteOffset",0) + view["byteLength"] > size:
            raise ValueError("Out of bounds buffer view")
    return sum(doc["accessors"][p["indices"]]["count"] // 3 for mesh in doc["meshes"] for p in mesh["primitives"])

def fetch(item):
    if item["licence"] != "CC0-1.0" or item["creator"] != "Mint" or not re.fullmatch(
        r"https://cdn\.mint\.gg/owned-artifacts/[0-9a-f]{64}", item["glbUrl"]):
        raise ValueError("Unreviewed source")
    key = item["id"]
    if not re.fullmatch(r"[a-z0-9-]+", key):
        raise ValueError("Invalid id")
    out = RAW / (key + ".glb")
    size = item["glbBytes"]
    partial = out.with_suffix(".part")
    for trial in range(3):
        try:
            if not out.exists():
                start = partial.stat().st_size if partial.exists() else 0
                if start < size:
                    req = urllib.request.Request(item["glbUrl"], headers={
                        "User-Agent":"Bharat360/1.0 data asset builder",
                        "Range":f"bytes={start}-"})
                    with urllib.request.urlopen(req, timeout=55) as resp:
                        mode = "ab" if resp.status == 206 else "wb"
                        with partial.open(mode) as f:
                            while data := resp.read(65536):
                                if f.tell()+len(data)>size:
                                    raise ValueError("Over-length response")
                                f.write(data)
            path = out if out.exists() else partial
            if path.stat().st_size != size:
                raise OSError("Incomplete download")
            raw = path.read_bytes()
            if inspect_glb(raw)!=item["triangles"]:
                raise ValueError("Triangle count differs")
            if item.get("sha256") and hashlib.sha256(raw).hexdigest()!=item["sha256"]:
                raise ValueError("Checksum mismatch")
            if path != out:
                path.replace(out)
                time.sleep(0.8)
            return
        except OSError:
            if trial==2:
                raise
            time.sleep(2 ** (trial+1))

def register(rows):
    entries = {r["id"]:r for r in json.loads(MANIFEST.read_text())} if MANIFEST.exists() else {}
    for row in rows:
        entries[row["id"]]=row
    tmp = MANIFEST.with_suffix(".tmp")
    tmp.write_text(json.dumps([entries[k] for k in sorted(entries)], indent=2)+"\n")
    tmp.replace(MANIFEST)

if __name__=="__main__":
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("ids",nargs="*")
    parser.add_argument("--max-mb",type=float,default=float(os.getenv("MODEL_MAX_MB","80")))
    args=parser.parse_args()
    rows = [x for x in json.loads(CATALOG.read_text()) if not args.ids or x["id"] in args.ids]
    if {x["id"] for x in rows} < set(args.ids):
        parser.error("Unknown model id")
    RAW.mkdir(exist_ok=True,parents=True)
    if sum(r["glbBytes"] for r in rows)>args.max_mb * 1_000_000:
        parser.error("Requested files exceed model storage limit")
    errors=[]
    for idx,item in enumerate(rows):
        print(f'{idx+1}/{len(rows)} {item["id"]}', flush=True)
        try:
            fetch(item)
        except Exception as err:
            errors.append(dict(id=item["id"],error=str(err)))
            print(err, file=sys.stderr)
    (RAW/"errors.json").write_text(json.dumps(errors,indent=2))
    sys.exit(int(bool(errors)))
