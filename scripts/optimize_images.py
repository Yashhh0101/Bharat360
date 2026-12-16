"""Resize and encode verified photos with Sharp, then publish the image manifest."""
from place_io import ROOT, DATA, CACHE, read, save, sha
import subprocess, json

def optimize():
    photos=read(DATA/'photo-sources.json')
    for p in photos:
        if sha(CACHE/(p['destinationId']+'.jpg')) != p['sha256']:
            raise ValueError('Refresh original with fetch_destination_images.py')
    subprocess.run(['node','scripts/photographs.mjs',str(CACHE.resolve())],cwd=ROOT,check=True)
    save(ROOT/'IMAGE_MANIFEST.json',read(CACHE/'published-images.json'),True)
if __name__=='__main__': optimize()
