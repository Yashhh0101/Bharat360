"""Shared file and network utilities for Bharat360 destination imports."""
from pathlib import Path
import os, json, time, hashlib, urllib.request, urllib.error
from datetime import date
ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / 'data'
CACHE = Path(os.getenv('BHARAT_PLACES_CACHE', DATA / 'raw' / 'places'))
CACHE.mkdir(exist_ok=True, parents=True)
LIMIT = int(os.getenv('BHARAT_DOWNLOAD_MB', '1024')) * 1024 * 1024
TODAY = date.today().isoformat()
AGENT = os.getenv('BHARAT_USER_AGENT','Bharat360Travel/1.0 (educational travel catalogue; Wikimedia and Overture open data)')
last = 0

def save(path, value, pretty=False):
    path.parent.mkdir(parents=True, exist_ok=True)
    temp = path.with_suffix('.tmp')
    temp.write_text(json.dumps(value, ensure_ascii=False, indent=2 if pretty else None,
                               separators=None if pretty else (',', ':')), encoding='utf8')
    temp.replace(path)

def read(path):
    return json.loads(path.read_text(encoding='utf8'))

def sha(path):
    with path.open('rb') as f:
        return hashlib.file_digest(f, 'sha256').hexdigest()

def fetch(url, dest, checksum=None, refresh=False, headers=None):
    """Atomic download. Resume interrupted, checksummed archives only."""
    global last
    if not url.startswith('https://'):
        raise ValueError('Require HTTPS')
    if not refresh and dest.exists() and (not checksum or sha(dest)==checksum):
        return dest
    part = dest.with_suffix(dest.suffix+'.part')
    dest.parent.mkdir(parents=True, exist_ok=True)
    for attempt in range(4):
        time.sleep(max(0, last + 1.25 - time.monotonic()))
        last = time.monotonic()
        size = part.stat().st_size if checksum and part.exists() else 0
        req = urllib.request.Request(url, headers={'User-Agent':AGENT, **(headers or {})})
        if size:
            req.add_header('Range', f'bytes={size}-')
        try:
            print('Retrieving', dest.name, flush=True)
            with urllib.request.urlopen(req, timeout=90) as r:
                append = bool(size and r.status==206)
                if not append: size=0
                if size+int(r.headers.get('Content-Length',0))>LIMIT:
                    raise ValueError('Transfer exceeds BHARAT_DOWNLOAD_MB')
                with part.open('ab' if append else 'wb') as f:
                    while chunk := r.read(1024**2):
                        size += len(chunk)
                        if size>LIMIT: raise ValueError('Transfer exceeds BHARAT_DOWNLOAD_MB')
                        f.write(chunk)
            if not size or (checksum and sha(part)!=checksum):
                part.unlink(missing_ok=True)
                raise IOError('Missing file or unexpected SHA256')
            part.replace(dest)
            return dest
        except OSError as e:
            with (CACHE/'errors.log').open('a', encoding='utf8') as log:
                print(TODAY,dest.name,repr(e),file=log)
            if getattr(e,'code',0)==416: part.unlink(missing_ok=True)
            if attempt==3 or getattr(e,'code',0) in (400,401,403,404): raise
            retry=getattr(e,'headers',{}).get('Retry-After','')
            time.sleep(max(2**attempt,int(retry) if retry.isdigit() else 0))
