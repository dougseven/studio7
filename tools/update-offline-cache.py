#!/usr/bin/env python3
"""Rewrite games/sw.js, the Neon Arcade offline cache.

Run this after adding or changing anything in games/ (a game, the arcade page,
the vendor files or the icons):

    python3 tools/update-offline-cache.py

Add --check to only report whether games/sw.js is up to date (exit code 1 if
not) without changing it. The tests run it that way.

It lists every file the arcade needs offline and stamps a version made from
their contents, so phones that installed Neon Arcade fetch the new files the
next time they open it.
"""
import hashlib, json, pathlib, sys

GAMES = pathlib.Path(__file__).resolve().parent.parent / 'games'
files = sorted(
    [p for p in GAMES.glob('*.html')]
    + [GAMES / 'manifest.webmanifest']
    + [p for p in (GAMES / 'icons').glob('*.png')]
    + [p for p in (GAMES / 'vendor').rglob('*') if p.is_file() and p.suffix != '.txt']
)
h = hashlib.sha256()
for p in files:
    h.update(p.relative_to(GAMES).as_posix().encode()); h.update(p.read_bytes())
version = h.hexdigest()[:12]
names = ['./'] + [p.relative_to(GAMES).as_posix() for p in files]

sw = f'''/* Neon Arcade offline cache. Made by tools/update-offline-cache.py: run it again
   after changing anything in games/, rather than editing this file. */
const VERSION = '{version}';
const FILES = {json.dumps(names, indent=1)};
const CACHE = 'neon-arcade-' + VERSION;

/* fetch every file once, then switch the open pages over to this version */
self.addEventListener('install', e => {{
  e.waitUntil(caches.open(CACHE)
    .then(c => c.addAll(FILES.map(f => new Request(f, {{ cache: 'reload' }}))))
    .then(() => self.skipWaiting()));
}});
self.addEventListener('activate', e => {{
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => k.startsWith('neon-arcade-') && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
}});
/* answer from the cache at once and refresh that copy in the background; fall back to
   the network for anything not cached yet */
self.addEventListener('fetch', e => {{
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  e.respondWith(caches.open(CACHE).then(c => c.match(req, {{ ignoreSearch: true }}).then(hit => {{
    const net = fetch(req).then(res => {{ if (res.ok && res.type === 'basic') c.put(req, res.clone()); return res; }});
    if (hit) {{ e.waitUntil(net.catch(() => {{}})); return hit; }}
    return net;
  }})));
}});
'''
if '--check' in sys.argv[1:]:
    current = (GAMES / 'sw.js').read_text() == sw
    print(f'games/sw.js is {"up to date" if current else "out of date: run python3 tools/update-offline-cache.py"}')
    sys.exit(0 if current else 1)
(GAMES / 'sw.js').write_text(sw)
print(f'games/sw.js: version {version}, {len(names)} files')
