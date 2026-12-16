"""Validate and import the supplied release or explicitly refresh upstream archives."""
import argparse,subprocess,sys,pathlib
parser=argparse.ArgumentParser(description=__doc__)
parser.add_argument('--refresh',action='store_true',help='Refresh upstream LGD, Overture, photographs and spatial joins')
parser.add_argument('--validate-only',action='store_true')
args=parser.parse_args()
root=pathlib.Path(__file__).resolve().parents[1]
steps=['fetch_boundaries','check_geography','fetch_overture_places','fetch_destination_images','optimize_images','fetch_tourist_destinations'] if args.refresh else []
steps+=['generate_coverage_report']
if not args.validate_only:steps+=['import_database']
for n,step in enumerate(steps,1):
    print(f'{n}/{len(steps)} {step}',flush=True)
    subprocess.run([sys.executable,'scripts/'+step+'.py'],check=True,cwd=root)
