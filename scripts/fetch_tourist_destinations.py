"""Join prepared candidates to district geometry and publish Bharat360's vetted place index."""
import re, argparse, unicodedata
from collections import Counter
from pathlib import Path
from place_io import ROOT, DATA, CACHE, TODAY, read, save
from deduplicate_destinations import dedup
from assign_districts import locator

LIMITS={'cafés':5,'restaurants':4,'religious places':6,'parks':9,'mountains':4,'nightlife':2,
        'shopping':2,'lakes':5,'family places':5,'beaches':8}
INTEREST_ORDER=['forts','monuments','museums','historical places','waterfalls','palaces','gardens',
                'wildlife','beaches','lakes','mountains','parks','family places','religious places',
                'shopping','nightlife','cafés','restaurants']
def rank(item):
    return (INTEREST_ORDER.index(item['categories'][0]) if item['categories'][0] in INTEREST_ORDER else 14,
            -item['confidence'],item['overtureId'])

def slug(name):
    ascii_name=unicodedata.normalize('NFKD',name).encode('ascii','ignore').decode()
    return re.sub('[^a-z0-9]+','-',ascii_name.lower()).strip('-')[:65].rstrip('-')

def assemble(optional):
    lookup=locator()
    districts={d['id']:d['stateId'] for d in read(DATA/'districts.json')}
    photos={e['destinationId']:'/images/'+e['destinationId']+'.webp' for e in read(DATA/'photo-sources.json')}
    seeds=read(DATA/'featured-places.json')
    records=[]
    for p in seeds:
        sid,did=lookup(p['lon'],p['lat'])
        if p.get('locationEvidence'):
            sid,did=p['stateId'],p['districtId']
        if not sid or not did or districts.get(did)!=sid:
            raise ValueError('Check featured coordinates and geometry for '+p['id'])
        p.update(stateId=sid,districtId=did,image=photos.get(p['id']))
        if p['image'] and not (ROOT/'public'/p['image'][1:]).is_file():
            raise FileNotFoundError('Run the image pipeline for '+p['image'])
        records.append(p)
    published=read(DATA/'overture-sources.json')
    candidates=read(CACHE/'overture.json')
    counts=Counter()
    excluded=set(read(DATA/'review-exclusions.json'))
    for p in sorted(candidates,key=rank):
        if p['overtureId'] in excluded:
            counts['excludedInReview']+=1
            continue
        sid,did=lookup(p['lon'],p['lat'])
        if not did or sid!=str(int(p['stateId'])):
            counts['ambiguousOrStateMismatch']+=1
            continue
        p['stateId']=sid
        p.pop('kind')
        oid=p['overtureId']
        p.update(id=slug(p['name'])+'-'+oid[:10].replace('-',''),districtId=did,
                 source=published['source'],verified=TODAY,image=None,description=None)
        records.append(p)
    for file in optional:records.extend(read(file))
    cap=Counter()
    final=[]
    for p in dedup(records):
        if p.get('overtureId'):
            key=p['districtId'],p['categories'][0]
            if cap[key]>=LIMITS.get(key[1],16):
                counts['omittedByDistrictCaps']+=1
                continue
            cap[key]+=1
        final.append(p)
    if not set(photos)<={p['id'] for p in final}:raise ValueError('An image lost its destination')
    if len({p['id'] for p in final})!=len(final):raise ValueError('Duplicate slug')
    counts.update(candidates=len(candidates),curated=len(seeds),published=len(final),
                  districts=len({p['districtId'] for p in final}),statesAndUTs=len({p['stateId'] for p in final}))
    counts['omittedByDeduplication']=len(records)-counts['omittedByDistrictCaps']-len(final)
    print(counts)
    save(DATA/'places.json',final)
    save(DATA/'reports/places-import.json',dict(counts=counts,release=published['release'],
        categories=Counter(c for p in final for c in p['categories']),checked=TODAY),True)

if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--include',type=Path,action='append',default=[],help='Additional reviewed place array')
    args=parser.parse_args()
    if not (CACHE/'overture.json').exists():
        from fetch_overture_places import extract
        extract()
    assemble(args.include)


