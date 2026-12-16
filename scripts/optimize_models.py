"""Reorder and index GLBs and resize embedded PBR textures. npm ci first."""
from fetch_3d_models import CATALOG, RAW, PUBLIC, ROOT, register, inspect_glb
import json, subprocess, hashlib, argparse

def optimize(item, edge):
    key=item["id"]
    src=RAW/(key+".glb")
    if not src.exists():
        raise FileNotFoundError("Run fetch_3d_models.py before optimizing "+key)
    if hashlib.sha256(src.read_bytes()).hexdigest()!=item["sha256"]:
        raise ValueError("Source checksum mismatch")
    dst=PUBLIC/src.name
    tmp=dst.with_suffix(".partial")
    subprocess.run(["node","scripts/pack-model.mjs",src,tmp,str(edge)],check=True,cwd=ROOT)
    raw = tmp.read_bytes()
    if inspect_glb(raw)!=item["triangles"]:
        raise ValueError("Face count changed")
    tmp.replace(dst)
    return {**item, "source":item["url"], "sourceSha256":item["sha256"],"kind":"illustrative",
            "method":"Mint Modeler, AI-generated", "path":"/models/"+src.name,
            "bytes":len(raw),"sha256":hashlib.sha256(raw).hexdigest()}

if __name__ == "__main__":
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument("ids",nargs="*")
    p.add_argument("--edge",choices=(512,1024,2048),default=1024,type=int)
    args=p.parse_args()
    PUBLIC.mkdir(exist_ok=True,parents=True)
    selected=[i for i in json.loads(CATALOG.read_text()) if not args.ids or i["id"] in args.ids]
    if set(args.ids) - {i["id"] for i in selected}:
        p.error("Unknown model")
    for i,item in enumerate(selected):
        print(f'{i+1}/{len(selected)} {item["id"]}',flush=True)
        register([optimize(item,args.edge)])
