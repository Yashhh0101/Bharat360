"""Obtain checksum-pinned Overture Places category extracts from India Geodata."""
import json, zipfile, re, argparse
from place_io import ROOT, DATA, CACHE, fetch, save, read
from classify_destinations import classify, CATEGORIES
METADATA='https://raw.githubusercontent.com/yashveeeeeeer/india-geodata/main/data/urban/overture-places/metadata.json'
RELEASES='https://github.com/yashveeeeeeer/india-geodata/releases/download/'
LOCK=DATA/'overture-sources.json'
ALLOWED={'CC0-1.0','Apache-2.0','CDLA-Permissive-2.0'}
THRESHOLDS={'fort':.48,'museum':.62,'monument':.63,'historic_site':.70,'mountain':.76,
    'waterfall':.53,'national_park':.63,'beach':.63,'park':.75,'nature_reserve':.68,
    'restaurant':.90,'coffee_shop':.85,'cafe':.82,'art_gallery':.82,'shopping_mall':.90,
    'hindu_place_of_worship':.85,'muslim_place_of_worship':.88,'christian_place_of_worship':.89}
# Favor named visitor sites. Basic-category labels alone are particularly noisy for businesses.
INCLUDE={
    'national_park':r'park|sanctuary|reserve|abhayaaranya',
    'park':r'park|garden|bagh|udyan|vanam|arboretum',
    'fort':r'fort|gadh|garh|killa|kila|gad|garhi|durg|qila|kot',
    'museum':r'museum|sangrahal|gallery|planetarium|archive|science cent',
    'nature_reserve':r'sanctuary|reserve|forest|jungle|park|wildlife',
    'garden':r'garden|bagh|botan|udyan|arboretum',
    'lake':r'lake|jheel|tal|sagar|sarovar|kere|talab|pond|reservoir|dighi|kund',
    'monument':r'pillar|stupa|tower|statue|monument|fort|memorial|mahal|mausoleum|gate|tomb|temple|mandir|shrine|minar|masjid|column|rock|cave|samadhi|ruins|chhatri',
    'beach':r'beach|coast|shore|sea front|chowpatty',
    'waterfall':r'fall|dhara|jharna|cascade',
    'hindu_place_of_worship':r'temple|mandir|devasthan|devaswom|kovil',
    'muslim_place_of_worship':r'mosque|masjid|dargah',
    'christian_place_of_worship':r'church|cathedral|basilica',
    'place_of_worship':r'gurudwara|gurdwara|monastery|shrine|temple',
    'cafe':r'cafe|café|coffee|kaffee|cafeteria',
    'market':r'market|bazaar|bazar|haat',
    'shopping_mall':r'mall',
    'art_gallery':r'gallery|art centre|art center'
}
INVALID=re.compile(r'\b(hotel|society|apartment[s]?|residency|villas?|properties|pvt|swedish|lat|long|district|realty|resorts?|school|college|factory|industrial|solutions|consultants|office|parking|lodge|residential|apartments|hospital|agency|gym|medical|store|nursery|housing|computers|salon|infotech|web|royal homes|constructions?|dental|bank|clinic|motors|services|contractors?|private limited|estate|police station|http|www|internet|cyber|branch|enterprises)\b|[-_]\d{5,}|\d{7}|[$#@<>]|�',re.I)
GENERIC={'park','national park','municipal park','garden','lake','beach','temple','mandir','mosque','jama masjid','village','buddha vihar','monument','restaurant','cafe','coffee shop','coffee house','fort','mountain','food court','children park','childrens park','children s park','public park','water falls','waterfall','waterfalls','new park','central park','community park','playground','play ground','school park','city park','city garden','museum','church','shopping mall','market','nature park','play park','photo point','sunset point','view point','tourist place','village park','colony park'}
def select(item,kind):
    p=item['properties']
    name=' '.join((p['name'] or '').strip(' ,.-').split())
    if not p['state_lgd'] or not 5<=len(name)<=95 or INVALID.search(name) or len(re.findall('[a-zA-Z]',name))<4:
        return
    if re.sub(r'\W+',' ',name.casefold()).strip() in GENERIC:
        return
    if p['operating_status'] not in (None,'open') or (p['confidence'] or 0)<THRESHOLDS.get(kind,.7):
        return
    if kind in INCLUDE and not re.search(INCLUDE[kind],name,re.I):
        return
    if p['basic_category']!=kind or not set(p['licenses'].split('|'))<=ALLOWED:
        return
    categories=classify(name,kind)
    if not categories: return
    lon,lat=item['geometry']['coordinates']
    if not 6<lat<37 or not 68<lon<98: return
    return dict(name=name,lon=round(lon,7),lat=round(lat,7),categories=categories,kind=kind,
                stateId=str(int(p['state_lgd'])),confidence=round(p['confidence'],4),overtureId=p['id'],
                licence=p['licenses'],providers=p['sources'])

def extract():
    meta=read(LOCK)
    jobs=sorted(meta['files'],key=lambda f:f['size_bytes'])
    selected=[]
    notices=None
    for record in jobs:
        name=record['filename']
        if not re.fullmatch('categories-[a-z_\\-]+.zip',name): raise ValueError('Invalid archive name')
        path=fetch(RELEASES+record['release_tag']+'/'+name,CACHE/name,record['sha256'])
        with zipfile.ZipFile(path) as z:
            texts=[z.read(n).decode() for n in ['CREDITS.txt','terms/NOTICE.txt','terms/apache.txt','terms/CDLA-Permissive-2.0.txt','terms/cc0.txt']]
            if notices and notices!=texts: raise ValueError('Different notices must be reviewed')
            notices=texts
            for n in z.namelist():
                kind=n.removesuffix('.geojson')
                if kind not in CATEGORIES: continue
                if z.getinfo(n).file_size>190_000_000: raise ValueError('Unexpected member size')
                obj=json.loads(z.read(n))
                selected.extend(place for f in obj['features'] if (place:=select(f,kind)))
                del obj
        print(name,len(selected),'cumulative named candidates',flush=True)
    if not selected: raise ValueError('Empty extract')
    output=ROOT/'public/licences/places.txt'
    output.parent.mkdir(parents=True,exist_ok=True)
    output.write_text('Bharat360 filtered, normalised and deduplicated records from India Geodata, assigned LGD districts and added travel categories.\n\n'+'\n\n'.join(notices),encoding='utf8')
    save(CACHE/'overture.json',selected)

if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--check',action='store_true',help='Check latest catalogue without changing the reviewed lock')
    args=parser.parse_args()
    if args.check:
        m=read(fetch(METADATA,CACHE/'latest.json',refresh=True))
        print('Published',m['storage']['release_tag'],'reviewed',read(LOCK)['release'])
    else: extract()

