"""Verify every published image and GLB against its reviewed manifest and rights labels."""
import hashlib,re
from validate_data import ROOT,read,require
def validate():
    places={p['id']:p for p in read('data/places.json')}
    assets=set()
    for item in read('IMAGE_MANIFEST.json'):
        key=item['destinationId']
        require(item['attribution'] and item['creator'] and item['source'].startswith('https://commons.wikimedia.org/'),key)
        require(item['licenceUrl'].startswith('https://creativecommons.org/licenses/') and re.fullmatch(r'CC BY(-SA)? (2\.0|2\.5|3\.0|4\.0)',item['licence']),key)
        require(item['path']==places[key]['image'],key)
        for spec in item['variants'].values():
            f=ROOT/'public'/spec['path'].lstrip('/')
            require(f.stat().st_size==spec['bytes']>0 and spec['width']*spec['height']>0,str(f))
            assets.add(f)
    for item in read('MODEL_MANIFEST.json'):
        f=ROOT/'public'/item['path'].lstrip('/')
        require(item['licence'] in ('ODbL-1.0','CC0-1.0','Project original') and item['creator'] and item['source'],item['id'])
        require(f.read_bytes()[:4]==b'glTF' and hashlib.sha256(f.read_bytes()).hexdigest()==item['sha256'],str(f))
        assets.add(f)
    for folder in ['models','images']:
        for f in (ROOT/'public'/folder).iterdir():
            if f.is_file():require(f in assets,'Untracked '+str(f))
    for p in places.values():
        if p.get('overtureId'):require(set(p['licence'].split('|'))<={'CC0-1.0','Apache-2.0','CDLA-Permissive-2.0'},p['id'])
    require((ROOT/'public/licences/places.txt').stat().st_size>500,'Missing licence notices')
    print(len(assets),'image variants and GLBs matched. Rights labels and attribution present.')
if __name__=='__main__':validate()
