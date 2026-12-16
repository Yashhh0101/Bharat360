"""Generate auditable coverage and source inventories from on-disk files."""
from collections import Counter
from datetime import date
from validate_data import ROOT,read,validate
from validate_licences import validate as licences
import json,hashlib,csv

def save(path,data):
    file=ROOT/path
    file.parent.mkdir(parents=True,exist_ok=True)
    file.write_text(json.dumps(data,ensure_ascii=False,indent=2),encoding='utf8')
def report():
    validate()
    licences()
    areas=read('data/states.json')
    states={s['id']:s['name'] for s in areas}
    districts=read('data/districts.json')
    places=read('data/places.json')
    models=read('MODEL_MANIFEST.json')
    photos=read('IMAGE_MANIFEST.json')
    maps={k:read(f'public/maps/{k}.geojson')['features'] for k in ['states','districts','india']}
    covered={str(f['properties']['id']) for f in maps['districts']}
    cats=Counter(v for p in places for v in p['categories'])
    counts=Counter(p['districtId'] for p in places)
    regions=Counter(p['stateId'] for p in places)
    scenes=list((ROOT/'public/scenes').glob('*.webp'))
    totals={key:sum(p.stat().st_size for p in (ROOT/'public'/key).rglob('*') if p.is_file()) for key in ['models','scenes','images','maps']}
    per_district=[dict(state=states[d['stateId']],stateId=d['stateId'],district=d['name'],districtId=d['id'],hasBoundary=d['id'] in covered,places=counts[d['id']]) for d in districts]
    for name,rows in [('district',per_district),('state',[dict(state=name,stateId=code,places=regions[code]) for code,name in states.items()])]:
        with (ROOT/f'data/reports/{name}-coverage.csv').open('w',newline='',encoding='utf-8-sig') as f:
            writer=csv.DictWriter(f,fieldnames=list(rows[0]))
            writer.writeheader()
            writer.writerows(rows)
    info=dict(checked=str(date.today()),states=sum(s['type']=='state' for s in areas),territories=sum(s['type']=='ut' for s in areas),
       districts=len(districts),boundaries={k:len(v) for k,v in maps.items()},destinations=len(places),curated=sum('overtureId' not in p for p in places),districtsRepresented=len(counts),noRecords=[d['districtId'] for d in per_district if not d['places']],noPolygon=sorted(set(d['id'] for d in districts)-covered),
       categories=len(cats),categoryCounts=cats,photos=len(photos),variants=sum(len(p['variants']) for p in photos),models=len(models),authentic=sum(m['kind']=='authentic' for m in models),geographic=sum(m['kind']=='geographic' for m in models),procedural=sum(m['id'].startswith('theme-') for m in models),illustratedLandmarks=sum(m['licence']=='CC0-1.0' for m in models),cinematicFiles=len(scenes),fileBytes=totals,totalAssetBytes=sum(totals.values()),optionalOSM=read('data/optional/osm/manifest.json')['counts']['records'],
       missing=dict(noPhoto=sum(not p['image'] for p in places),noHours=sum(not p.get('hours') for p in places),noFees=sum(not p.get('fees') for p in places)),rightsCheck='Manifest, file and attribution checks passed. See DATA_LICENCES.md.',apiKeys='None required. GUIDE_KEY optional.',limitations=['See district-coverage.csv for missing records and polygons','OGD direct CSV returned 403. Used LGD mirror.','Large Geofabrik download incomplete. Separate bounded OSM extract delivered.','Fab licence unconfirmed. No verified 3D scans.','Business status and access require confirmation with the operator.'])
    save('data/reports/coverage.json',info)
    files=['data/states.json','data/districts.json','data/places.json','IMAGE_MANIFEST.json','MODEL_MANIFEST.json','public/maps/districts.geojson','public/maps/states.geojson']
    save('SOURCE_MANIFEST.json',dict(geography=read('data/manifests/geography.json'),overture=read('data/overture-sources.json'),osm=read('data/optional/osm/manifest.json'),officialPortals=read('data/tourism.json'),featuredSources=sorted(set(url for p in places if not p.get('overtureId') for url in (p.get('sources') or [p['source']]))),sha256={file:hashlib.sha256((ROOT/file).read_bytes()).hexdigest() for file in files},sceneAssets=[dict(file=f.name,bytes=f.stat().st_size,method='Original AI illustration, WebP encoded with Sharp') for f in scenes]))
    print({k:v for k,v in info.items() if isinstance(v,int)})
if __name__=='__main__':report()
