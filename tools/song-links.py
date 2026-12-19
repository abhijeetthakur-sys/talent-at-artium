#!/usr/bin/env python3
"""Song links for Artium Originals: talent-at-artium.vercel.app/originals/s/<song>/

  python3 tools/song-links.py      (run after releases.js changes; needs node)

Writes one small page per release in originals/s/<id>/index.html. Each page carries the song's cover, title and
artist for the preview WhatsApp, Instagram and the rest show, logs the visit to the Shares tab of the unMute
performers sheet (with the app it came from), then opens the song on the Originals page. A release without a
page yet still works: vercel.json sends /originals/s/<id> to originals/s/index.html, which just opens it.
The song share card (Share on each song) comes from artiumunmute.vercel.app/share.js.
"""
import html, json, os, shutil, subprocess

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SITE = 'https://talent-at-artium.vercel.app'
LOG = 'https://script.google.com/macros/s/AKfycbxuoOuCJkiU6EgbmIwfTIs5eWXAPTZrx0aD_bJ2J8vI59YtjWuv_JwZ39s1NtVFpexVIw/exec'

# names the app a visit came from (same as the unMute share links, tools/links.py there)
VIA = """function via() {
    var u = navigator.userAgent, r = document.referrer, q = location.search, h = '';
    try { h = r ? new URL(r).hostname.replace(/^www\./, '') : ''; } catch (e) {}
    var app = /Instagram/.test(u) ? 'Instagram' : /Barcelona/.test(u) ? 'Threads' : /FBAN|FBAV|FB_IAB|FBIOS|Messenger/.test(u) ? 'Facebook' :
      /LinkedInApp/.test(u) ? 'LinkedIn' : /Snapchat/.test(u) ? 'Snapchat' : /Twitter/.test(u) ? 'X' : /WhatsApp/.test(u) ? 'WhatsApp' :
      /Telegram/.test(u) ? 'Telegram' : /Pinterest/.test(u) ? 'Pinterest' : '';
    if (!app && h) app = /instagram/.test(h) ? 'Instagram' : /threads\.net/.test(h) ? 'Threads' : /facebook|fb\.|messenger/.test(h) ? 'Facebook' :
      /whatsapp/.test(h) ? 'WhatsApp' : /^t\.co$|twitter|^x\.com/.test(h) ? 'X' : /linkedin|lnkd/.test(h) ? 'LinkedIn' : /youtube/.test(h) ? 'YouTube' :
      /google\./.test(h) ? 'Google search' : /snapchat/.test(h) ? 'Snapchat' : /telegram/.test(h) ? 'Telegram' : /artium/.test(h) ? 'Artium site' : h;
    if (!app && /[?&](igsh|igshid)=/.test(q)) app = 'Instagram';
    if (!app && /[?&]fbclid=/.test(q)) app = 'Facebook or Instagram';
    if (!app && /android-app:\/\/com\.whatsapp/.test(r)) app = 'WhatsApp';
    return app || 'No trace (WhatsApp, Messages or typed)';
  }"""

PAGE = """<!doctype html>
<html lang="en"><head><meta charset="utf-8">
<title>{title}</title>
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="description" content="{desc}">
<meta property="og:type" content="music.song">
<meta property="og:site_name" content="Artium Originals">
<meta property="og:title" content="{title}">
<meta property="og:description" content="{desc}">
<meta property="og:url" content="{url}">
<meta property="og:image" content="{img}">
<meta name="twitter:card" content="summary_large_image">
<link rel="canonical" href="{dest_abs}">
<script>
(function () {{
  {via}
  try {{
    var body = JSON.stringify({{ kind: 'share', event: 'visit', artist: '{id}', name: {name_js}, page: location.href, ref: via(),
      device: /Mobi|Android|iPhone|iPad/.test(navigator.userAgent) ? 'phone' : 'computer' }});
    if (navigator.sendBeacon) navigator.sendBeacon('{log}', body);
  }} catch (e) {{}}
  location.replace('{dest}');
}})();
</script>
</head>
<body style="background:#0E080C"><p><a href="{dest}" style="color:#F4ECDF">{title}</a></p></body>
</html>
"""

FALLBACK = """<!doctype html>
<html lang="en"><head><meta charset="utf-8"><title>Artium Originals</title>
<meta property="og:title" content="Artium Originals"><meta property="og:description" content="Artium Academy's own label. Hear every release and meet the artists behind them.">
<script>
(function () {{
  {via}
  var id = (location.pathname.match(/\\/s\\/([^\\/]+)/) || [])[1] || '';
  try {{ if (id && navigator.sendBeacon) navigator.sendBeacon('{log}', JSON.stringify({{ kind: 'share', event: 'visit', artist: id, page: location.href, ref: via(), device: /Mobi|Android|iPhone|iPad/.test(navigator.userAgent) ? 'phone' : 'computer' }})); }} catch (e) {{}}
  location.replace('/originals/' + (id ? '#' + id : ''));
}})();
</script></head><body style="background:#0E080C"></body></html>
"""

def main():
    js = "global.window={};eval(require('fs').readFileSync('originals/releases.js','utf8'));process.stdout.write(JSON.stringify(window.ORIGINALS.songs))"
    songs = json.loads(subprocess.check_output(['node', '-e', js], cwd=ROOT))
    out = os.path.join(ROOT, 'originals', 's')
    keep = set()
    for s in songs:
        if not s.get('id'): continue
        names = [s['lead']] if s.get('lead') else (s.get('singers') or s.get('music') or [])
        by = 'Many voices from Artium' if s.get('many') and not s.get('lead') else ' & '.join(names)
        title = s['title'] + (' · ' + by if by else '')
        plats = [n for k, n in (('spotify', 'Spotify'), ('apple', 'Apple Music'), ('jiosaavn', 'JioSaavn'), ('youtube', 'YouTube')) if s.get(k)]
        desc = (s.get('line') or 'An Artium Originals release.') + (' Out now on ' + ', '.join(plats) + '.' if plats else '')
        dest = '/originals/#' + s['id']
        d = os.path.join(out, s['id']); os.makedirs(d, exist_ok=True); keep.add(s['id'])
        open(os.path.join(d, 'index.html'), 'w').write(PAGE.format(
            title=html.escape(title), desc=html.escape(desc), url=SITE + '/originals/s/' + s['id'] + '/', img=html.escape(SITE + '/' + s['art']),
            dest=dest, dest_abs=SITE + dest, id=s['id'], name_js=json.dumps('Song: ' + s['title'] + (', ' + by if by else '')), via=VIA, log=LOG))
    for name in os.listdir(out):   # releases that were taken down
        p = os.path.join(out, name)
        if os.path.isdir(p) and name not in keep: shutil.rmtree(p)
    open(os.path.join(out, 'index.html'), 'w').write(FALLBACK.format(via=VIA, log=LOG))
    print('Song links: %d releases (%s/originals/s/<song>/)' % (len(keep), SITE))

if __name__ == '__main__':
    main()
