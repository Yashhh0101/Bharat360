"""Fail fast on broken administrative joins, paths, identifiers and source metadata."""
from pathlib import Path
import json,re,math
ROOT=Path(__file__).resolve().parents[1]
def read(path): return json.loads((ROOT/path).read_text(encoding="utf-8"))
def require(ok,msg):
    if not ok: raise ValueError(msg)
def rows(key):
    seq=read(f'data/{key}.json')
    index={r['id']:r for r in seq}
    require(len(seq)==len(index) and index, f'Missing/duplicate {key}')
    for r in seq:
        require(r['name'] and r.get('source','').startswith('https://') and r['verified'],str(r['id']))
    return index
def validate():
    states,districts,places=map(rows,('states','districts','places'))
    require(len(states)==36 and sum(s['type']=='state' for s in states.values())==28,'State coverage changed')
    require(len(districts)==read('data/manifests/geography.json')['checkedAgainst']['districts'],'LGD count mismatch')
    require(len(set((d['stateId'],d['slug']) for d in districts.values()))==len(districts),'Ambiguous district path')
    require(all(d['stateId'] in states for d in districts.values()),'Missing parent')
    require(set(read('data/tourism.json'))==set(states),'Tourism directory incomplete')
    for level,table in [('states',states),('districts',districts)]:
        features=read('public/maps/'+level+'.geojson')['features']
        require(all(str(f['properties']['id']) in table and f['geometry']['coordinates'] for f in features),'Invalid boundary parent')
    banned=set(read('data/review-exclusions.json'))
    for key,p in places.items():
        require(re.fullmatch('[a-z0-9-]+',key) and p['categories'],key)
        require(6<=p['lat']<=38 and 68<=p['lon']<=98,key)
        require(districts[p['districtId']]['stateId']==p['stateId'],key)
        require(p.get('overtureId') not in banned,key)
        if p['image']:require((ROOT/'public'/p['image'].lstrip('/')).is_file(),key)
    for key in ('taj-mahal','hawa-mahal','golden-temple','gateway-of-india'):
        require(places[key]['image'] and places[key]['description'],key)
    print('Validated',len(states),'regions,',len(districts),'districts and',len(places),'destinations')
if __name__=='__main__':validate()
