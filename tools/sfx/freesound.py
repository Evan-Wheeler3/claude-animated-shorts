#!/usr/bin/env python3
"""Search and fetch CC0 sound effects from Freesound (freesound.org/apiv2). The API key is injected by the session's network
proxy (saved on the cloud environment), so no key appears here.

  python3 tools/sfx/freesound.py search "cable snap" [--max 2.5] [--n 8]      # list CC0 hits: id, rating, downloads, duration, name
  python3 tools/sfx/freesound.py get <id> <name>                              # download the HQ preview to assets/sfx/<name>.mp3
                                                                              # and record it in assets/sfx/sources.json
Only CC0 ("Creative Commons 0") sounds are ever listed or fetched.
"""
import json, os, sys, urllib.parse, urllib.request

API = 'https://freesound.org/apiv2'
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../assets/sfx')
CC0 = 'http://creativecommons.org/publicdomain/zero/1.0/'
FIELDS = 'id,name,duration,license,avg_rating,num_downloads,username,tags,previews,url'


def call(path, **q):
    url = f'{API}{path}?' + urllib.parse.urlencode(q)
    with urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': 'holdup-sfx/1'}), timeout=30) as r:
        return json.load(r)


def search(query, maxdur=6.0, n=8):
    d = call('/search/text/', query=query, filter=f'license:"Creative Commons 0" duration:[0.05 TO {maxdur}]',
             sort='score', fields=FIELDS, page_size=n)
    return [x for x in d['results'] if x['license'] == CC0]


def get(sid, name):
    x = call(f'/sounds/{sid}/', fields=FIELDS)
    if x['license'] != CC0:
        sys.exit(f'{sid} is not CC0 ({x["license"]}): refused')
    os.makedirs(ROOT, exist_ok=True)
    dst = os.path.join(ROOT, f'{name}.mp3')
    with urllib.request.urlopen(x['previews']['preview-hq-mp3'], timeout=60) as r, open(dst, 'wb') as f:
        f.write(r.read())
    man = os.path.join(ROOT, 'sources.json')
    src = json.load(open(man)) if os.path.exists(man) else {}
    src[name] = {'freesound_id': x['id'], 'title': x['name'], 'author': x['username'], 'license': 'CC0-1.0', 'url': x['url'],
                 'duration_s': round(x['duration'], 2)}
    json.dump(src, open(man, 'w'), indent=1, sort_keys=True)
    print(f'{name}.mp3  <- #{x["id"]} "{x["name"]}" by {x["username"]} ({x["duration"]:.2f} s, CC0)')


if __name__ == '__main__':
    a = sys.argv[1:]
    if a and a[0] == 'search':
        mx = float(a[a.index('--max') + 1]) if '--max' in a else 6.0
        n = int(a[a.index('--n') + 1]) if '--n' in a else 8
        for x in search(a[1], mx, n):
            print(f'{x["id"]:>7}  r{x["avg_rating"]:.1f} d{x["num_downloads"]:>6}  {x["duration"]:5.2f}s  {x["name"][:60]}  [{",".join(x["tags"][:5])}]')
    elif a and a[0] == 'get':
        get(int(a[1]), a[2])
    else:
        print(__doc__)
