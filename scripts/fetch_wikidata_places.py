"""Refresh Wikidata P625 coordinates for the selected Bharat360 destinations.

Writes a separate candidate catalogue, never auto-publishes changed coordinates.
Uses the MediaWiki Action API in small batches with caching, no API key.
"""
from argparse import ArgumentParser
from pathlib import Path
from urllib.parse import urlencode
import re
from place_io import CACHE, DATA, TODAY, fetch, read, save

API = 'https://www.wikidata.org/w/api.php?'

def batch(ids, refresh):
    import hashlib
    fingerprint = hashlib.sha256('|'.join(ids).encode()).hexdigest()[:16]
    path = CACHE / ('wd-' + fingerprint + '.json')
    params = dict(action='wbgetentities', format='json', props='claims|descriptions|labels',
                  languages='en', ids='|'.join(ids), maxlag=5)
    response = read(fetch(API + urlencode(params), path, refresh=refresh))
    if 'error' in response:
        path.unlink(missing_ok=True)
        raise RuntimeError(f'Wikidata API error: {response["error"].get("code")}')
    items = response.get('entities', {})
    if not all(q in items for q in ids):
        raise ValueError('Missing requested Wikidata entity')
    return items

def extract(entity, prop):
    claims = [c for c in entity.get('claims', {}).get(prop, [])
              if c.get('rank')!='deprecated' and c['mainsnak'].get('snaktype')=='value']
    claims.sort(key=lambda c:c.get('rank')!='preferred')
    return [c['mainsnak']['datavalue']['value'] for c in claims]

def refresh_records(seeds, refresh):
    ids = [p['wikidata'] for p in seeds]
    if len(set(ids)) != len(ids) or not all(re.fullmatch(r'Q[1-9][0-9]*',q) for q in ids):
        raise ValueError('Expected unique Wikidata item identifiers')
    entities = {}
    for n in range(0,len(ids),20):
        entities.update(batch(ids[n:n+20],refresh))
    result, review = [], []
    for item in seeds:
        q = item['wikidata']
        e = entities[q]
        points = [v for v in extract(e,'P625') if v.get('globe','').endswith('/Q2')]
        if not points:
            review.append(dict(id=item['id'],reason='No active Earth coordinate'))
            continue
        x, y = round(points[0]['longitude'],7), round(points[0]['latitude'],7)
        if not (68<=x<=98 and 6<=y<=37):
            review.append(dict(id=item['id'],reason='Coordinate outside collection area'))
            continue
        if (x,y) != (item['lon'],item['lat']):
            review.append(dict(id=item['id'],reason='Changed point, recheck district',
                               previous=[item['lon'],item['lat']],current=[x,y]))
        result.append(dict(item, lon=x, lat=y, coordinateChecked=TODAY,
                           wikidataRevision=e.get('lastrevid'),
                           wikidataLabel=e.get('labels',{}).get('en',{}).get('value'),
                           wikidataDescription=e.get('descriptions',{}).get('en',{}).get('value'),
                           commonsCandidates=extract(e,'P18')))
    return result,review

if __name__=='__main__':
    parser=ArgumentParser(description=__doc__)
    parser.add_argument('--refresh',action='store_true',help='Bypass local response cache')
    parser.add_argument('--output',type=Path,default=CACHE/'wikidata-candidates.json')
    args=parser.parse_args()
    result,review=refresh_records(read(DATA/'featured-places.json'),args.refresh)
    if not result: raise RuntimeError('No coordinates to publish')
    save(args.output,result,True)
    save(args.output.with_suffix('.review.json'),review,True)
    print(len(result),'coordinates collected,',len(review),'records requiring review')
    print(args.output)
