# Download CC0 Kenney audio packs (runs on a GitHub runner, which has open internet).
# usage: python tools/anim/fetch_kenney.py <outdir> pack-slug [pack-slug ...]
import sys, re, os, io, zipfile, urllib.request
out = sys.argv[1]; os.makedirs(out, exist_ok=True)
H = {'User-Agent': 'Mozilla/5.0'}
for slug in sys.argv[2:]:
    import json
    hid = f'assets/{slug}'.encode().hex()
    try:
        info = json.loads(urllib.request.urlopen(urllib.request.Request(f'https://kenney.nl/download-link/{hid}', headers={**H, 'Referer': f'https://kenney.nl/assets/{slug}'})).read())
    except Exception as e:
        print(slug, 'FAILED', e, flush=True); continue
    links = [info.get('url')]; print(slug, links, flush=True)
    if not links[0]: continue
    z = zipfile.ZipFile(io.BytesIO(urllib.request.urlopen(urllib.request.Request(links[0], headers=H)).read()))
    for n in z.namelist():
        if n.lower().endswith(('.ogg', '.wav', '.txt')):
            dst = os.path.join(out, slug, os.path.basename(n)); os.makedirs(os.path.dirname(dst), exist_ok=True)
            open(dst, 'wb').write(z.read(n))
    print(slug, 'files', len(os.listdir(os.path.join(out, slug))), flush=True)
