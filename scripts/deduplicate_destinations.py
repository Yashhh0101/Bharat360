"""Conservative spatial + lexical deduplication. Input order sets merge priority."""
import re, math, json, argparse, unicodedata
from collections import defaultdict
from difflib import SequenceMatcher
from pathlib import Path
from place_io import save, read

def normal(name):
    name=unicodedata.normalize('NFKD',name.casefold()).encode('ascii','ignore').decode()
    name = re.sub(r'\([^)]*\)', ' ', name)
    name = re.sub(r'\b(shri|sree|shree|sri|the|old|new|ji|sahib|historic|national|great|road|branch|india|my|at|of|by|and|a|amritsar|jaipur|delhi|agra|mumbai)\b',' ',name)
    name = re.sub(r'\btemple\b','mandir',name)
    name = re.sub(r'\bgurudwara\b','gurdwara',name)
    name = re.sub('qutb','qutub',name)
    name = re.sub('amer ','amber ',name)
    name = re.sub(r'waterfalls?|falls','fall',name)
    return ''.join(sorted(re.findall('[a-z0-9]+',name)))

def dedup(ordered):
    bins=defaultdict(list)
    ids=set()
    by_name=set()
    for p in ordered:
        key=p.get('id') or p.get('overtureId')
        if key and key in ids: continue
        x,y=p['lon'],p['lat']
        norm=normal(p['name'])
        if not norm: continue
        cat=p['categories'][0]
        bucket=math.floor(x*10),math.floor(y*10)
        if len(norm)>4 and (norm,p.get('districtId')) in by_name:
            continue
        duplicate=False
        for i in range(-1,2):
            for j in range(-1,2):
                for a,b,other,kind in bins.get((bucket[0]+i,bucket[1]+j),()):
                    distance2=((a-x)*98)**2+((b-y)*111)**2
                    if distance2>36: continue
                    if norm==other or (distance2<.0004 and cat==kind):
                        duplicate=True
                        break
                    if (distance2<1 or cat==kind and distance2<6) and min(len(norm),len(other))>=5:
                        if norm in other or other in norm or SequenceMatcher(None,norm,other).ratio()>.83:
                            duplicate=True
                            break
        if not duplicate:
            if key: ids.add(key)
            by_name.add((norm,p.get('districtId')))
            bins[bucket].append((x,y,norm,cat))
            yield p

if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('input',type=Path)
    parser.add_argument('output',type=Path)
    args=parser.parse_args()
    rows=read(args.input)
    unique=list(dedup(rows))
    print(len(rows),'rows,',len(unique),'distinct entries')
    save(args.output,unique)
