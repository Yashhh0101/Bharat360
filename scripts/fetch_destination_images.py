"""Reproduce the reviewed photograph set from pinned Wikimedia Commons files."""
import argparse, re
from urllib.parse import urlparse
from place_io import CACHE, DATA, read, fetch

def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--id',help='Restrict download to one destination')
    args=parser.parse_args()
    photos=read(DATA/'photo-sources.json')
    selected=[p for p in photos if not args.id or p['destinationId']==args.id]
    if not selected: raise ValueError('No matching approved photograph')
    for p in selected:
        url=p['download']
        if not re.fullmatch('CC BY(-SA)? (2[.]0|2[.]5|3[.]0|4[.]0)',p['licence']):
            raise ValueError('Unreviewed licence')
        if not p['attribution'] or not p['licenceUrl'].startswith('https://creativecommons.org/licenses/'):
            raise ValueError('Missing attribution or licence')
        if urlparse(url).hostname not in ('thumb.wikimedia.org','upload.wikimedia.org'):
            raise ValueError('Unexpected source host')
        if not re.fullmatch('[a-z0-9-]+',p['destinationId']): raise ValueError('Invalid slug')
        fetch(url,CACHE/(p['destinationId']+'.jpg'),p['sha256'])
    print(len(selected),'verified Wikimedia Commons originals or derivatives')
if __name__=='__main__': main()
