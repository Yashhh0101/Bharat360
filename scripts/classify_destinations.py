"""Taxonomy for Overture basic categories. Ambiguous historic sites are screened by name."""
import re, json, argparse
from place_io import save, read

CATEGORIES={
    'amusement_park':'family places|adventure', 'aquarium':'family places|wildlife',
    'art_gallery':'museums', 'beach':'beaches|photography',
    'buddhist_place_of_worship':'religious places', 'cafe':'cafés', 'coffee_shop':'cafés',
    'castle':'forts|historical places', 'fort':'forts|historical places|monuments',
    'garden':'gardens|green places','lake':'lakes|photography',
    'lighthouse':'tourist attractions|photography', 'monument':'monuments',
    'mountain':'mountains','museum':'museums','national_park':'parks|wildlife|green places',
    'nature_reserve':'wildlife|green places', 'park':'parks|green places',
    'planetarium':'family places|tourist attractions','restaurant':'restaurants',
    'waterfall':'waterfalls|photography','zoo':'family places|wildlife',
    'historic_site':'historical places','market':'shopping','shopping_mall':'shopping',
    'dance_club':'nightlife','nightlife_venue':'nightlife','science_attraction':'family places|tourist attractions',
    'hindu_place_of_worship':'religious places','christian_place_of_worship':'religious places',
    'muslim_place_of_worship':'religious places','place_of_worship':'religious places'
}

def classify(name,kind):
    key=name.casefold()
    categories=CATEGORIES[kind].split('|')
    if kind=='historic_site':
        if re.search(r'\b(fort|fortress|qila|kila|garhi|durg)\b',key):
            return ['forts','historical places','monuments']
        if re.search(r'\b(palace|mahal|haveli)\b',key):
            return ['palaces','historical places']
        if re.search(r'\b(stupa|ruins|tomb|mausoleum|cenotaph|stepwell|baoli|memorial)\b',key):
            return ['monuments','historical places']
        return []
    return categories

if __name__=='__main__':
    from pathlib import Path
    parser=argparse.ArgumentParser(description='Classify records with name and kind fields')
    parser.add_argument('input',type=Path)
    parser.add_argument('output',type=Path)
    args=parser.parse_args()
    save(args.output,[dict(p,categories=classify(p['name'],p['kind'])) for p in read(args.input)])
