/* =====================================================================
   Artium Originals. Everything here is drawn from releases.js (and artist
   photos from people.js): add a release to the sheet, run
   originals/tools/build.py, and it appears everywhere on its own.

   A release belongs to its lead artist (song.lead). Composers and lyricists
   are credited by role, never shown as the owners of someone else's release.
   Plays always go through the official players (YouTube IFrame API, or the
   Spotify embed where there is no video), so the artists get the streams.
   ===================================================================== */
(function () {
  'use strict';
  var D = window.ORIGINALS || { songs: [] };
  var SONGS = D.songs.slice().sort(function (a, b) { return b.date.localeCompare(a.date) || a.title.localeCompare(b.title); });
  if (!SONGS.length) return;
  var PHOTOS = window.ORIGINALS_PEOPLE || {};
  var byId = new Map(SONGS.map(function (s) { return [s.id, s]; }));
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var slug = function (s) { return s.normalize('NFKD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''); };
  var MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  var fmtDate = function (d) { var p = d.split('-').map(Number); return p[2] + ' ' + MONTHS[p[1] - 1] + ' ' + p[0]; };
  var art = function (s) { return '../' + s.art; };
  var thumb = function (s) { return '../' + (s.thumb || s.art); };
  var ph = function (s) { var c = s.colors || []; return c.length ? 'linear-gradient(135deg,' + c[0] + ',' + c[4] + ' 55%,' + c[8] + ')' : '#222'; };
  var list = function (a) { return a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1]; };
  var rng = function (seed) { return function () { seed |= 0; seed = seed + 0x6D2B79F5 | 0; var t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
  var UNMUTE = 'https://artiumunmute.vercel.app/artist/index.html?a=';

  /* ---------- people: what each person led, and what they composed or wrote for others ---------- */
  var PEOPLE = new Map();
  function person(n) {
    var p = PEOPLE.get(n);
    if (!p) { p = { name: n, slug: slug(n), songs: [], led: [], sang: [], composed: [], wrote: [], credited: [] }; PEOPLE.set(n, p); }
    return p;
  }
  SONGS.forEach(function (s) {
    if (s.lead) person(s.lead).led.push(s);
    [['singers', 'sang'], ['music', 'composed'], ['lyrics', 'wrote']].forEach(function (r) {
      s[r[0]].forEach(function (n) { var p = person(n); p[r[1]].push(s); if (p.songs.indexOf(s) < 0) p.songs.push(s); });
    });
    if (s.lead) { var lp = person(s.lead); if (lp.songs.indexOf(s) < 0) lp.songs.push(s); }
    // everyone else on the release: producers, engineers, players, artwork, video (from the release form)
    (s.credits || []).forEach(function (c) { if (!c.person) return; c.names.forEach(function (n) { var p = person(n); p.credited.push({ s: s, role: c.role }); if (p.songs.indexOf(s) < 0) p.songs.push(s); }); });
  });
  var bySlug = new Map();
  PEOPLE.forEach(function (p) { bySlug.set(p.slug, p); p.photo = PHOTOS[p.slug] && PHOTOS[p.slug].photo ? '../' + PHOTOS[p.slug].photo : ''; });
  // ATDP students, from the ATDP page's own cleared list (../atdp/students.js), so Originals can point back to the programme
  var inATDP = new Set(((window.ATDP || {}).people || []).map(function (p) { return p.name.toLowerCase().trim(); }));
  function atdpOf(p) { return inATDP.has(p.name.toLowerCase().trim()); }
  var unmuteOf = new Map(); SONGS.forEach(function (s) { (s.unmute || []).forEach(function (u) { unmuteOf.set(u.name, u); }); });
  var peopleOf = function (s) { var a = (s.lead ? [s.lead] : []).concat(s.singers, s.music, s.lyrics); return a.filter(function (n, i) { return a.indexOf(n) === i; }); };
  var credit = function (s) { return s.lead || (s.many ? 'Many voices' : list(s.singers.length ? s.singers : s.music)); };
  var LEADS = []; PEOPLE.forEach(function (p) { if (p.led.length) LEADS.push(p); });
  // the roster: faces first, then those with the most releases, then the newest
  LEADS.sort(function (a, b) { return (!!b.photo - !!a.photo) || (b.led.length - a.led.length) || b.led[0].date.localeCompare(a.led[0].date); });
  var HUBS = []; PEOPLE.forEach(function (p) { var core = new Set(p.led.concat(p.sang, p.composed, p.wrote)); p._core = core.size; if (core.size >= 2) HUBS.push(p); });
  HUBS.sort(function (a, b) { return b._core - a._core || a.name.localeCompare(b.name); });
  /* a person's role in plain words, never a count: "Singer", "Composer of Vaanil Megame" */
  function roleLine(p) {
    var w = [];
    if (p.led.length || p.sang.length) w.push('Singer');
    if (p.composed.length) w.push('composer');
    if (p.wrote.length) w.push('lyricist');
    if (p.led.length) return list(w).replace(/^./, function (c) { return c.toUpperCase(); });
    var titles = function (a) { var t = a.slice(0, 2).map(function (s) { return s.title; }); return list(t) + (a.length > 2 ? ' and more' : ''); };
    var parts = [];
    if (p.composed.length) parts.push('Composer of ' + titles(p.composed));
    if (p.wrote.length) parts.push((parts.length ? 'lyricist of ' : 'Lyricist of ') + titles(p.wrote));
    if (!parts.length && p.sang.length) parts.push('Singer on ' + titles(p.sang));
    if (!parts.length && p.credited.length) { var r0 = p.credited[0].role; parts.push(r0 + ' on ' + titles(p.credited.filter(function (c) { return c.role === r0; }).map(function (c) { return c.s; }))); }
    return parts.join('; ');
  }
  function picture(p) {
    if (p.photo) return { src: p.photo, face: true };
    if (p.led.length) return { src: art(p.led[0]), face: false, s: p.led[0] };
    return null;
  }

  /* ---------- colour ---------- */
  function hsl(hex) {
    var n = parseInt(hex.slice(1), 16), r = (n >> 16 & 255) / 255, g = (n >> 8 & 255) / 255, b = (n & 255) / 255;
    var mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn, h = 0, s2 = 0;
    if (d) { s2 = d / (1 - Math.abs(2 * l - 1)); h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h = (h * 60 + 360) % 360; }
    return [h, s2, l];
  }
  SONGS.forEach(function (s) {
    var best = null;
    (s.colors || []).forEach(function (c) { var x = hsl(c), sc = x[1] * (1 - Math.abs(x[2] - 0.5) * 1.7); if (!best || sc > best.sc) best = { h: x[0], l: x[2], sc: sc, c: c }; });
    s._hue = best || { h: 0, l: 0.5, sc: 0, c: '#888' };
    s._grey = s._hue.sc < 0.2;
    s._accent = s._hue.c;
  });
  var COLOUR_ORDER = SONGS.slice().sort(function (a, b) {
    if (a._grey !== b._grey) return a._grey ? 1 : -1;
    if (a._grey) return b._hue.l - a._hue.l;
    return ((a._hue.h + 25) % 360) - ((b._hue.h + 25) % 360);
  });
  // genre groups for the collection, in this order; anything the sheet adds later lands in the last one
  var GENRES = [
    { label: 'Pop', test: function (s) { return /pop/i.test(s.genre || ''); } },
    { label: 'Devotional', test: function (s) { return s.genre === 'Devotional'; } },
    { label: 'Classical', test: function (s) { return s.genre === 'Classical'; } },
    { label: 'Folk and more', test: function () { return true; } }
  ];
  SONGS.forEach(function (s) { for (var i = 0; i < GENRES.length; i++) if (GENRES[i].test(s)) { s._genre = GENRES[i].label; break; } });

  /* ---------- shared bits ---------- */
  function platLinks(s) {
    return [['spotify', 'Spotify'], ['apple', 'Apple Music'], ['jiosaavn', 'JioSaavn'], ['youtube', 'YouTube']].filter(function (x) { return s[x[0]]; })
      .map(function (x) { return '<a href="' + esc(s[x[0]]) + '" target="_blank" rel="noopener" aria-label="Listen on ' + x[1] + ': ' + esc(s.title) + '">' + x[1] + '</a>'; }).join('');
  }
  function pLink(n) { var p = PEOPLE.get(n); return '<a class="person-link" href="#p/' + p.slug + '">' + esc(n) + '</a>'; }
  function byLine(s) { return s.lead ? pLink(s.lead) : 'Many voices, from across Artium'; }
  var PLAY_ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l11-6.5z"/></svg>';
  /* share a song: the song card from the unMute site's share.js (story or post, cover art, where to listen), or the link if that is not loaded */
  var SHARE_LOG = 'https://script.google.com/macros/s/AKfycbxuoOuCJkiU6EgbmIwfTIs5eWXAPTZrx0aD_bJ2J8vI59YtjWuv_JwZ39s1NtVFpexVIw/exec';   // the Shares tab of the unMute performers sheet
  var SHARE_ICON = '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 13V2.5M6 6l4-4 4 4M4 10v6.5h12V10" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  function shareButton(s) { return '<button type="button" class="play share" data-share="' + s.id + '" aria-label="Share ' + esc(s.title) + '">' + SHARE_ICON + '<span>Share</span></button>'; }
  function shareSong(s, btn) {
    var url = 'https://talent-at-artium.vercel.app/originals/s/' + s.id + '/';
    if (window.UMShare && UMShare.originals) return UMShare.originals(s, { returnFocus: btn, endpoint: SHARE_LOG });
    if (navigator.share) navigator.share({ title: s.title, url: url }).catch(function () {});
    else if (navigator.clipboard) navigator.clipboard.writeText(url).then(function () { btn.querySelector('span').textContent = 'Link copied'; });
  }
  function playButton(s) { return '<button type="button" class="play" data-play="' + s.id + '">' + PLAY_ICON + '<span>' + (s.yt ? 'Play' : 'Play on Spotify') + '</span></button>'; }

  /* header: one Talent at Artium entry, like unMute's */
  document.querySelectorAll('[data-taa-open]').forEach(function (a) {
    a.addEventListener('click', function (e) { if (window.TAA && TAA.open && !(e.metaKey || e.ctrlKey || e.shiftKey)) { e.preventDefault(); TAA.open(); } });
  });

  /* =====================================================================
     THE STAGE: the featured release, set big, over a slow wall of covers.
     The near covers are live: hover features one, a click plays it.
     ===================================================================== */
  var stage = $('#stage'), cloud = $('#cloud'), washes = $('#washes'), featureEl = $('#feature'), fcover = $('#fcover'), fslot = $('#fc-slot');
  var mobile = innerWidth < 760;
  var R = rng(23), CARDS = [];
  var cloudSongs = mobile ? SONGS.slice(0, 22) : SONGS.slice();
  var baseSize = mobile ? 118 : 176;
  cloudSongs.forEach(function (s, i) {
    var a = document.createElement('a');
    a.className = 'card'; a.href = '#' + s.id; a.tabIndex = -1; a.dataset.id = s.id;
    a.style.setProperty('--ph', ph(s)); a.style.setProperty('--cs', baseSize + 'px');
    var n = Math.pow(R(), 1.25);                       // depth: 0 far, 1 near; most covers sit far back
    var live = n > 0.42;                               // near and mid covers can be touched; deep ones are visibly out of focus
    a.classList.add(live ? 'live' : 'far');
    if (live) a.setAttribute('aria-label', s.title);
    var c = { s: s, el: a, n: n, z: -1050 + n * 1150, x0: R(), y: (i + R() * 0.8) / cloudSongs.length, sp: 4 + 18 * n, f: 0, op: -1 };
    a.innerHTML = '<img alt="" decoding="async" loading="' + (i < 30 ? 'eager' : 'lazy') + '" src="' + (n > 0.6 ? art(s) : thumb(s)) + '">';
    var img = a.querySelector('img'); img.onload = function () { img.classList.add('ld'); };
    cloud.appendChild(a);
    s._card = c; CARDS.push(c);
  });
  (function () { var ys = CARDS.map(function (c) { return c.y; }); for (var i = ys.length - 1; i > 0; i--) { var j = (R() * (i + 1)) | 0; var t = ys[i]; ys[i] = ys[j]; ys[j] = t; } CARDS.forEach(function (c, i) { c.y = ys[i]; }); })();

  var featured = null, hot = null, lastWash = null, cycleTimer = 0, pauseUntil = 0;
  var playingId = null, isPlaying = false, stageVisible = true;
  // the stage's own running order: newest to oldest (SONGS is sorted by release date, newest first)
  var ORDER = SONGS.slice().sort(function (x, y) { return x.date < y.date ? 1 : x.date > y.date ? -1 : 0; });
  var orderPos = 0;
  function feature(s) {
    if (featured === s) return;
    var prev = featured; featured = s;
    if (hot) hot.el.classList.remove('hot');
    hot = s._card || null;
    if (hot) hot.el.classList.add('hot');
    var c = s.colors;
    var w = document.createElement('div'); w.className = 'wash';
    w.style.background = 'radial-gradient(ellipse 50% 60% at 76% 46%,' + c[4] + ' 0%,transparent 70%),radial-gradient(ellipse 40% 50% at 18% 30%,' + c[1] + ' 0%,transparent 72%),radial-gradient(ellipse 40% 45% at 92% 92%,' + c[7] + ' 0%,transparent 70%)';
    w.style.filter = 'saturate(1.3)';
    washes.appendChild(w);
    requestAnimationFrame(function () { requestAnimationFrame(function () { w.style.opacity = '.55'; }); });
    if (lastWash) { var old = lastWash; old.style.opacity = '0'; setTimeout(function () { old.remove(); }, 1500); }
    lastWash = w;
    // the big cover: crossfades to the new one, always whole
    fcover.style.setProperty('--glow', s._accent); fslot.style.setProperty('--ph', ph(s));
    fcover.setAttribute('aria-label', 'Play ' + s.title + (s.lead ? ' by ' + s.lead : ''));
    // the cover changes with its title, at once: an image that is already loaded first, then the full-size art
    var quick = (s._card && s._card.el.querySelector('img.ld') || {}).src || thumb(s);
    var im = new Image(); im.alt = ''; im.src = quick;
    fslot.querySelectorAll('img').forEach(function (x) { x.classList.remove('on'); setTimeout(function () { x.remove(); }, 900); });
    fslot.appendChild(im);
    requestAnimationFrame(function () { requestAnimationFrame(function () { im.classList.add('on'); }); });
    if (quick.indexOf('/thumb/') >= 0) { var full = new Image(); full.onload = function () { if (featured === s) im.src = full.src; }; full.src = art(s); }
    var html = '<p class="f-kick">' + (s === SONGS[0] ? 'Newest release' : s.id === playingId ? 'Now playing' : 'From the label') + '</p>' +
      '<a class="f-title" href="#' + s.id + '">' + s.title.split(' ').map(function (wd, i) { return '<span class="w"><span style="--wd:' + (i * 0.06).toFixed(2) + 's">' + esc(wd) + '</span></span>'; }).join(' ') + '</a>' +
      '<p class="f-who">' + byLine(s) + '</p>' +
      '<div class="f-act">' + playButton(s) + '<a class="more" href="#' + s.id + '">Credits and links</a></div>';
    var swap = function () {
      featureEl.classList.remove('out', 'in');
      featureEl.innerHTML = html;
      syncPlayButtons();
      void featureEl.offsetWidth;
      requestAnimationFrame(function () { featureEl.classList.add('in'); });
    };
    if (prev && !reduce) { featureEl.classList.add('out'); setTimeout(swap, 380); } else swap();
  }
  function cycle() {
    clearTimeout(cycleTimer);
    cycleTimer = setTimeout(function () {
      if (Date.now() > pauseUntil && !playingId && !document.hidden && stageVisible && !document.body.classList.contains('panel-open')) {
        // carry on from whatever is on stage now (a hovered cover included), towards older releases
        var at = ORDER.indexOf(featured);
        orderPos = ((at >= 0 ? at : orderPos) + 1) % ORDER.length;
        feature(ORDER[orderPos]);
      }
      cycle();
    }, 7000);
  }
  cloud.addEventListener('pointerover', function (e) {
    var a = e.target.closest('.card.live'); if (!a || e.pointerType !== 'mouse') return;
    pauseUntil = Date.now() + 10000;
    if (!playingId) feature(byId.get(a.dataset.id));
  });
  cloud.addEventListener('click', function (e) {
    var a = e.target.closest('.card.live'); if (!a) return;
    e.preventDefault();
    startQueueFrom(a.dataset.id);
  });
  fcover.addEventListener('click', function () { if (featured) { if (featured.id === playingId) return; startQueueFrom(featured.id); } });

  var wave = $('#wave'), waveLine = $('#wave-line'), waveGlow = $('#wave-glow');
  var mouse = { x: 0.5, y: 0.5, sx: -1, sy: -1, in: false };
  stage.addEventListener('pointermove', function (e) {
    var r = stage.getBoundingClientRect();
    mouse.x = (e.clientX - r.left) / r.width; mouse.y = (e.clientY - r.top) / r.height; mouse.sx = e.clientX - r.left; mouse.sy = e.clientY - r.top; mouse.in = true;
  }, { passive: true });
  stage.addEventListener('pointerleave', function () { mouse.in = false; });
  var px = 0, py = 0, t0 = performance.now(), last = t0, raf = 0, energy = 0;
  function frame(now) {
    raf = requestAnimationFrame(frame);
    var dt = Math.min(0.05, (now - last) / 1000); last = now;
    var t = reduce ? 0 : (now - t0) / 1000;
    var W = stage.clientWidth, H = stage.clientHeight;
    px += ((mouse.in ? mouse.x - 0.5 : 0) - px) * 0.05; py += ((mouse.in ? mouse.y - 0.5 : 0) - py) * 0.05;
    var span = W * 1.5, margin = W * 0.25;
    CARDS.forEach(function (c) {
      c.f += ((c === hot ? 1 : 0) - c.f) * (1 - Math.exp(-dt * 4));
      var x = ((c.x0 * span - t * c.sp) % span + span) % span - margin;
      var top = mobile ? 82 : 112, y = top + c.y * Math.max(0, H - top - baseSize * 0.6); // the header band stays clear
      var z = c.z + c.f * 120;
      x += px * 60 * c.n; y += py * 30 * c.n;
      c.el.style.transform = 'translate3d(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px,' + z.toFixed(0) + 'px)';
      var op = Math.min(1, (c.n > 0.42 ? 0.45 + 0.55 * c.n : 0.08 + 0.4 * c.n) + c.f * 0.4);
      if (Math.abs(op - c.op) > 0.01) { c.el.style.opacity = op.toFixed(2); c.op = op; }
      c.el.style.zIndex = Math.round(c.n * 100);
    });
    // the pink wave: the stage's horizon, quiet when idle, alive while a song plays, and it answers the cursor
    var target = playingId && isPlaying ? 1 : 0.2;
    energy += (target - energy) * (1 - Math.exp(-dt * 2));
    var Hh = wave.clientHeight || 150, mid = Hh / 2;
    var cx = W * (mobile ? 0.5 : 0.62 + 0.12 * Math.sin(t * 0.07)), sig = W * (0.08 + 0.12 * energy);
    var amp = (14 + 40 * energy) * (playingId && isPlaying ? 0.75 + 0.25 * Math.sin(t * 3.1) * Math.sin(t * 1.3 + 1) : 1);
    var my = mouse.sy - wave.offsetTop;
    var near = mouse.in && Math.abs(my - mid) < 140 ? 1 - Math.abs(my - mid) / 140 : 0;
    var d = '', step = mobile ? 5 : 6;
    for (var x = 0; x <= W + step; x += step) {
      var b = Math.exp(-Math.pow((x - cx) / sig, 2));
      var m = near * Math.exp(-Math.pow((x - mouse.sx) / 110, 2));
      var y = mid + amp * b * Math.sin(x * 0.05 - t * (2.2 + 3 * energy)) + 22 * m * Math.sin(x * 0.07 - t * 6) + 1.2 * Math.sin(x * 0.012 + t * 0.6);
      d += (x ? 'L' : 'M') + x + ' ' + y.toFixed(1);
    }
    wave.setAttribute('viewBox', '0 0 ' + W + ' ' + Hh);
    waveLine.setAttribute('d', d); waveGlow.setAttribute('d', d);
    if (reduce) { cancelAnimationFrame(raf); raf = 0; }
  }
  function startLoop() { if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); } }
  function stopLoop() { cancelAnimationFrame(raf); raf = 0; }
  if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { stageVisible = es[0].isIntersecting; if (stageVisible && !document.hidden) startLoop(); else stopLoop(); }).observe(stage);
  document.addEventListener('visibilitychange', function () { if (document.hidden) stopLoop(); else if (stageVisible) startLoop(); });
  addEventListener('resize', function () { if (reduce) startLoop(); });

  /* =====================================================================
     THE ARTISTS: lead artists, with their faces (people.js) or their newest
     cover, their releases, and their unMute and Stage stitches. Bounded: a
     scrolling roster, and everyone else one click away.
     ===================================================================== */
  var roster = $('#roster');
  roster.innerHTML = LEADS.map(function (p) {
    var pic = picture(p), u = unmuteOf.get(p.name);
    var story = p.led.filter(function (s) { return s.story; })[0];
    var links = [];
    if (u) links.push('<a href="' + UNMUTE + encodeURIComponent(u.slug) + '" data-avenue-link="unmute" data-avenue-deep>Live at unMute ' + esc(u.city) + '</a>');
    if (atdpOf(p)) links.push('<a href="../atdp/" data-avenue-link="atdp">ATDP student</a>');
    if (rich(p)) links.unshift('<a href="#p/' + p.slug + '">The full story</a>');
    else if (story) links.push('<a href="' + esc(story.story) + '" target="_blank" rel="noopener">Read the story</a>');
    return '<li class="artist">' +
      '<a class="a-img' + (pic.face ? '' : ' cover') + '" href="#p/' + p.slug + '" style="--ph:' + ph(p.led[0]) + '" aria-label="' + esc(p.name) + '">' +
        (u ? '<span class="a-badge"><i></i>unMute</span>' : '') +
        '<img alt="" loading="lazy" decoding="async" src="' + pic.src + '"></a>' +
      '<h3 class="a-name"><a href="#p/' + p.slug + '">' + esc(p.name) + '</a></h3>' +
      '<p class="a-role">' + esc(roleLine(p)) + '</p>' +
      '<div class="a-rel">' + p.led.slice(0, 4).map(function (s) { return '<a href="#' + s.id + '" style="--ph:' + ph(s) + '" aria-label="' + esc(s.title) + '"><img alt="" loading="lazy" src="' + thumb(s) + '"></a>'; }).join('') + '</div>' +
      (links.length ? '<p class="a-links">' + links.join('') + '</p>' : '') +
    '</li>';
  }).join('');
  var roPrev = $('#ro-prev'), roNext = $('#ro-next');
  function roState() { roPrev.disabled = roster.scrollLeft < 8; roNext.disabled = roster.scrollLeft + roster.clientWidth > roster.scrollWidth - 8; }
  roPrev.addEventListener('click', function () { roster.scrollBy({ left: -roster.clientWidth * 0.8, behavior: reduce ? 'auto' : 'smooth' }); });
  roNext.addEventListener('click', function () { roster.scrollBy({ left: roster.clientWidth * 0.8, behavior: reduce ? 'auto' : 'smooth' }); });
  roster.addEventListener('scroll', roState, { passive: true }); roState();

  /* =====================================================================
     THE RICH PROFILE: for anyone in people.js with a journey, studio photos,
     words or more photos. A story first, a gallery second; every photo whole.
     ===================================================================== */
  var profEl = $('#profile'), pfBody = $('#pf-body'), profSlug = null, profFocus = null;
  function richData(p) { return PHOTOS[p.slug] || {}; }
  function rich(p) { var d = richData(p); return !!((d.gallery && d.gallery.length) || (d.journey && d.journey.length) || (d.studio && ((d.studio.photos || []).length || (d.studio.videos || []).length)) || (d.words && d.words.length) || (d.extra && d.extra.length)); }
  var site = function (path) { return '../' + path; };
  function avenueChip(p, avenue) {
    if (avenue === 'unmute') { var u = unmuteOf.get(p.name); return u ? '<a class="chip" style="--dot:#E00073" href="' + UNMUTE + encodeURIComponent(u.slug) + '" data-avenue-link="unmute" data-avenue-deep><i></i>Live at unMute ' + esc(u.city) + '</a>' : '<span class="chip" style="--dot:#E00073"><i></i>unMute</span>'; }
    if (avenue === 'originals') return '<button type="button" class="chip" style="--dot:#4C6FFF" data-scroll="pf-studio"><i></i>Artium Originals</button>';
    if (avenue === 'atdp') return '<a class="chip" style="--dot:#E8A33D" href="../atdp/" data-avenue-link="atdp"><i></i>ATDP student</a>';
    return '';
  }
  function videoEmbed(url) {
    var m = /(?:youtu\.be\/|shorts\/|[?&]v=|embed\/)([A-Za-z0-9_-]{11})/.exec(url || '');
    if (m) return 'https://www.youtube.com/embed/' + m[1] + '?rel=0&playsinline=1';
    var ig = /instagram\.com\/(?:reel|p)\/([A-Za-z0-9_-]+)/.exec(url || '');
    if (ig) return 'https://www.instagram.com/reel/' + ig[1] + '/embed';
    return '';
  }
  function profileView(p) {
    var d = richData(p), u = unmuteOf.get(p.name);
    var st = d.studio && byId.get(d.studio.song) ? d.studio : null, studioSong = st ? byId.get(st.song) : null;
    var main = studioSong || p.led[0] || null;
    var heroSrc = d.hero ? site(d.hero) : p.photo || (main ? art(main) : '');
    var h = '';
    // hero
    h += '<header class="pf-hero" style="--g1:' + (main ? main._accent : 'transparent') + '">' +
      (heroSrc ? '<figure class="pf-portrait"><img alt="' + esc(p.name) + '" src="' + heroSrc + '"></figure>' : '') +
      '<div><p class="pf-kick">Artium Originals</p>' +
      '<h2 class="pf-name" id="pf-name" tabindex="-1">' + esc(p.name) + '</h2>' +
      '<p class="pf-role">' + esc(roleLine(p)) + (main ? ', <a href="#' + main.id + '">' + esc(main.title) + '</a>' : '') + '</p>' +
      (main ? '<div class="pf-acts">' + playButton(main) + shareButton(main) + '<span class="plats">' + platLinks(main) + '</span></div>' : '') +
      '<div class="pf-chips">' + (atdpOf(p) ? avenueChip(p, 'atdp') : '') + (u ? avenueChip(p, 'unmute') : '') + (main && main.story ? '<a class="chip" href="' + esc(main.story) + '" target="_blank" rel="noopener"><i></i>Read the story</a>' : '') + '</div>' +
      '</div></header>';
    // the gallery: every photo whole, caption underneath (journey, studio and extra photos in one list, no repeats)
    var items = [], seen = {};
    function addPic(img, caption) { if (!img || seen[img] || img === d.hero) return; seen[img] = 1; items.push({ img: img, caption: caption || '' }); }
    (d.gallery || []).forEach(function (j) { addPic(j.img, j.caption); });
    (d.journey || []).forEach(function (j) { addPic(j.img, j.caption); });
    var sPhotos = st ? (st.photos || []) : [], sVideos = st ? (st.videos || []).map(videoEmbed).filter(Boolean) : [];
    sPhotos.forEach(function (src) { addPic(src, studioSong ? 'Recording ' + studioSong.title + (st.where ? ' at ' + st.where : '') : ''); });
    (d.extra || []).forEach(function (x) { addPic(x.img, x.caption); });
    if (items.length || sVideos.length) {
      h += '<section class="pf-sec" id="pf-studio" aria-labelledby="pf-g"><h3 class="pf-h" id="pf-g">Gallery</h3><div class="gallery">' +
        items.map(function (x, i) { return '<figure style="--i:' + i + '"><button type="button" class="gtile" data-src="' + site(x.img) + '" data-cap="' + esc(x.caption) + '" aria-label="View photo' + (x.caption ? ': ' + esc(x.caption) : '') + '"><img alt="" loading="lazy" src="' + site(x.img) + '">' + (x.caption ? '<span class="gcap">' + esc(x.caption) + '</span>' : '') + '</button></figure>'; }).join('') +
        sVideos.map(function (src) { return '<figure class="vid"><iframe src="' + src + '" title="' + esc(p.name) + ' in the studio" loading="lazy" allow="autoplay; clipboard-write; encrypted-media; picture-in-picture; web-share" allowfullscreen></iframe></figure>'; }).join('') +
        '</div></section>';
    }
    // words: only real quotes, only if there are any
    if (d.words && d.words.length) {
      h += '<section class="pf-sec" aria-label="Words"><div class="words">' + d.words.map(function (w) { return '<figure><blockquote>' + esc(w.text) + '</blockquote>' + (w.by ? '<cite>' + esc(w.by) + '</cite>' : '') + '</figure>'; }).join('') + '</div></section>';
    }
    // the release(s), with their unMute performance as a matching video tile beside it
    if (p.led.length) {
      var live = u && (u.vids || [])[0];
      h += '<section class="pf-sec" aria-labelledby="pf-r"><h3 class="pf-h" id="pf-r">' + (p.led.length > 1 ? 'Releases' : 'The release') + '</h3><div class="pf-releases">' + p.led.map(function (x) {
        return '<div class="rel"><a class="cov" href="#' + x.id + '" style="--ph:' + ph(x) + '"><img alt="" loading="lazy" src="' + thumb(x) + '"></a><div><b><a href="#' + x.id + '">' + esc(x.title) + '</a></b>' + playButton(x) + '<p class="plats">' + platLinks(x) + '</p></div></div>';
      }).join('') +
      (live ? '<a class="vtile" href="https://www.youtube.com/watch?v=' + esc(live.id) + '" target="_blank" rel="noopener" aria-label="Watch ' + esc(live.song || 'the performance') + ' live at unMute ' + esc(u.city) + ' on YouTube"><span class="vth"><img src="https://i.ytimg.com/vi/' + esc(live.id) + '/maxresdefault.jpg" alt="" loading="lazy"><i class="vplay"></i></span><span class="vk"><b></b>Live at unMute ' + esc(u.city) + '</span>' + (live.song ? '<span class="vt">' + esc(live.song) + '</span>' : '') + '</a>' : '') +
      '</div></section>';
    }
    var others = p.songs.filter(function (x) { return p.led.indexOf(x) < 0; });
    if (others.length) h += '<section class="pf-sec"><h3 class="pf-h">Also worked on</h3><div class="minis" style="margin-top:22px;max-width:900px">' + others.map(function (x) { return mini(x); }).join('') + '</div></section>';
    return h;
  }
  /* gallery: tiles fade in as they come into view; a click opens the whole photo in a viewer */
  function revealTiles() {
    var figs = [].slice.call(pfBody.querySelectorAll('.gallery figure'));
    if (reduce || !('IntersectionObserver' in window)) { figs.forEach(function (f) { f.classList.add('in'); }); return; }
    var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }); }, { root: profEl, rootMargin: '0px 0px -8% 0px' });
    figs.forEach(function (f) { io.observe(f); });
  }
  var lb = null, lbList = [], lbAt = 0, lbFrom = null;
  function lbBuild() {
    lb = document.createElement('div'); lb.className = 'lightbox'; lb.setAttribute('role', 'dialog'); lb.setAttribute('aria-modal', 'true'); lb.setAttribute('aria-label', 'Photo viewer'); lb.hidden = true;
    lb.innerHTML = '<button type="button" class="lb-x" aria-label="Close">&times;</button><button type="button" class="lb-n lb-prev" aria-label="Previous photo">&lsaquo;</button>' +
      '<figure><img alt=""><figcaption></figcaption></figure><button type="button" class="lb-n lb-next" aria-label="Next photo">&rsaquo;</button>';
    document.body.appendChild(lb);
    lb.addEventListener('click', function (e) { if (e.target.closest('.lb-x') || e.target === lb || e.target.tagName === 'FIGURE') lbClose(); else if (e.target.closest('.lb-prev')) lbGo(-1); else if (e.target.closest('.lb-next')) lbGo(1); });
    var x0 = null;
    lb.addEventListener('touchstart', function (e) { x0 = e.touches[0].clientX; }, { passive: true });
    lb.addEventListener('touchend', function (e) { if (x0 == null) return; var dx = e.changedTouches[0].clientX - x0; x0 = null; if (Math.abs(dx) > 50) lbGo(dx < 0 ? 1 : -1); }, { passive: true });
    document.addEventListener('keydown', function (e) {
      if (lb.hidden) return;
      if (e.key === 'Escape') { e.stopPropagation(); lbClose(); } else if (e.key === 'ArrowRight') lbGo(1); else if (e.key === 'ArrowLeft') lbGo(-1);
    }, true);
  }
  function lbShow() {
    var it = lbList[lbAt], img = lb.querySelector('img'), cap = lb.querySelector('figcaption');
    img.classList.remove('on'); img.src = it.src; img.alt = it.cap || '';
    cap.textContent = it.cap; cap.hidden = !it.cap;
    var on = function () { img.classList.add('on'); }; if (img.complete) requestAnimationFrame(on); else img.onload = on;
    lb.querySelector('.lb-prev').hidden = lb.querySelector('.lb-next').hidden = lbList.length < 2;
  }
  function lbGo(d) { lbAt = (lbAt + d + lbList.length) % lbList.length; lbShow(); }
  function lbClose() { lb.classList.remove('open'); setTimeout(function () { lb.hidden = true; }, reduce ? 0 : 250); if (lbFrom) lbFrom.focus({ preventScroll: true }); }
  pfBody.addEventListener('click', function (e) {
    var t = e.target.closest('.gtile'); if (!t) return;
    if (!lb) lbBuild();
    lbList = [].slice.call(pfBody.querySelectorAll('.gtile')).map(function (b) { return { src: b.getAttribute('data-src'), cap: b.getAttribute('data-cap') }; });
    lbAt = [].indexOf.call(pfBody.querySelectorAll('.gtile'), t); lbFrom = t;
    lb.hidden = false; lbShow(); void lb.offsetWidth; lb.classList.add('open'); lb.querySelector('.lb-x').focus({ preventScroll: true });
  });
  function openProfile(p) {
    closePanel();
    var first = profEl.hidden;
    if (first) profFocus = document.activeElement;
    if (profSlug !== p.slug) { pfBody.innerHTML = profileView(p); profEl.scrollTop = 0; revealTiles(); }
    profSlug = p.slug;
    profEl.hidden = false; document.body.classList.add('pf-open'); document.documentElement.style.overflow = 'hidden';
    var n = $('#pf-name'); if (n && first) setTimeout(function () { n.focus({ preventScroll: true }); }, 60);
    syncPlayButtons();
  }
  function closeProfile() {
    if (profEl.hidden) return;
    profEl.hidden = true; document.body.classList.remove('pf-open'); document.documentElement.style.overflow = ''; profSlug = null;
    if (profFocus && profFocus.focus && document.contains(profFocus)) profFocus.focus({ preventScroll: true });
  }
  $('#pf-back').addEventListener('click', function () { history.pushState(null, '', location.pathname + location.search); route(); });
  profEl.addEventListener('click', function (e) { var b = e.target.closest('[data-scroll]'); if (b) { var t = document.getElementById(b.dataset.scroll); if (t) t.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' }); } });


  /* =====================================================================
     THE COLLECTION: every release, by colour, by the people who made it, or by genre.
     ===================================================================== */
  var field = $('#field'), tilesEl = $('#tiles'), labelsEl = $('#labels'), deco = $('#deco'), tip = $('#tip'), statusEl = $('#status');
  SONGS.forEach(function (s) {
    var a = document.createElement('a');
    a.className = 'tile'; a.href = '#' + s.id; a.dataset.id = s.id; a.setAttribute('role', 'listitem');
    a.setAttribute('aria-label', s.title + ', ' + credit(s));
    a.style.setProperty('--ph', ph(s));
    a.innerHTML = '<span class="face"><img alt="" loading="lazy" decoding="async" width="240" height="240" src="' + thumb(s) + '"></span><span class="eq" aria-hidden="true"><i></i><i></i><i></i></span>';
    var img = a.querySelector('img'); img.onload = function () { img.classList.add('ld'); };
    tilesEl.appendChild(a);
    s._el = a;
  });

  function layoutGroups(W, groups) {
    var mob = W < 760, S = mob ? 62 : 80, g = mob ? 6 : 8, lab = 36, gx = mob ? 22 : 56, gy = mob ? 34 : 48, pad = mob ? 16 : 70;
    var maxCols = Math.max(1, Math.floor((W - 2 * pad + g) / (S + g)));
    var rows = [], row = [], x = 0;
    groups.forEach(function (gr) {
      var n = gr.items.length;
      var cols = Math.max(1, Math.min(n, maxCols, gr.cols || Math.round(Math.sqrt(n) * (mob ? 1.6 : 1.35))));
      var w = cols * (S + g) - g, h = (gr.label ? lab : 0) + Math.ceil(n / cols) * (S + g) - g;
      if (row.length && x + w > W - 2 * pad) { rows.push(row); row = []; x = 0; }
      row.push({ gr: gr, cols: cols, w: w, h: h, x: x }); x += w + gx;
    });
    if (row.length) rows.push(row);
    var pos = new Map(), labels = [], y = 10, order = [];
    rows.forEach(function (r) {
      var rw = r[r.length - 1].x + r[r.length - 1].w, off = pad + Math.max(0, (W - 2 * pad - rw) / 2), rh = 0;
      r.forEach(function (it) {
        var bx = off + it.x, top = y + (it.gr.label ? lab : 0);
        if (it.gr.label) labels.push({ cls: 'grp' + (it.gr.person ? ' person' : ''), href: it.gr.person ? '#p/' + it.gr.person.slug : '', html: esc(it.gr.label), x: bx, y: y });
        it.gr.items.forEach(function (s, i) {
          pos.set(s.id, { x: bx + (i % it.cols) * (S + g), y: top + Math.floor(i / it.cols) * (S + g), s: S });
          order.push(s.id);
        });
        rh = Math.max(rh, it.h);
      });
      y += rh + gy;
    });
    return { pos: pos, H: y, labels: labels, deco: '', order: order };
  }
  function layoutColour(W) {
    if (W < 760) return layoutGroups(W, [{ label: '', items: COLOUR_ORDER, cols: 5 }]);
    var S = 70, gap = S * 1.1, ring = S * 1.14, b = ring / (2 * Math.PI), r0 = 128;
    var pts = [], th = 0;
    COLOUR_ORDER.forEach(function (s) { var r = r0 + b * th; pts.push({ s: s, r: r, th: th }); th += gap / r; });
    var Rr = pts[pts.length - 1].r + S * 0.75;
    var k = Math.min(1, (W - 60) / (2 * Rr)), H = 2 * Rr * k + 40, cx = W / 2, cy = H / 2;
    var pos = new Map(), path = [];
    pts.forEach(function (p) {
      var x = cx + Math.cos(p.th - Math.PI / 2) * p.r * k, y = cy + Math.sin(p.th - Math.PI / 2) * p.r * k;
      pos.set(p.s.id, { x: x - S * k / 2, y: y - S * k / 2, s: S * k });
    });
    for (var t = 0; t <= th + 0.4; t += 0.05) { var r = (r0 + b * t) * k; path.push((t ? 'L' : 'M') + (cx + Math.cos(t - Math.PI / 2) * r).toFixed(1) + ' ' + (cy + Math.sin(t - Math.PI / 2) * r).toFixed(1)); }
    var dd = (r0 - S * 0.62) * 2 * k;
    return {
      pos: pos, H: H, order: COLOUR_ORDER.map(function (s) { return s.id; }),
      deco: '<path d="' + path.join('') + '" fill="none" stroke="rgba(244,236,223,.08)" stroke-width="1"/>',
      labels: [{ cls: 'disc', html: '<img src="../img/brand/originals-logo-white.png" alt="">', x: cx - dd / 2, y: cy - dd / 2, style: '--d:' + dd + 'px' }]
    };
  }
  function layoutPeople(W) {
    if (W < 760) {
      var seenIds = new Set(), groups = [];
      HUBS.forEach(function (p) {
        var items = p.songs.filter(function (s) { return !seenIds.has(s.id); });
        items.forEach(function (s) { seenIds.add(s.id); });
        if (items.length) groups.push({ label: p.name, items: items, person: p });
      });
      var rest = SONGS.filter(function (s) { return !seenIds.has(s.id); });
      if (rest.length) groups.push({ label: 'And more voices', items: rest });
      return layoutGroups(W, groups);
    }
    var S = 54, H = Math.round(Math.max(780, Math.min(1040, W * 0.62))), pad = 40, rand = rng(11);
    var nodes = [], idx = new Map();
    HUBS.forEach(function (p, i) {
      var a = i / HUBS.length * Math.PI * 2;
      idx.set('p:' + p.name, nodes.length);
      nodes.push({ hub: p, r: 22 + p.name.length * 3.1, x: W / 2 + Math.cos(a) * W * 0.3, y: H / 2 + Math.sin(a) * H * 0.3, vx: 0, vy: 0 });
    });
    SONGS.forEach(function (s) {
      var hs = peopleOf(s).filter(function (n) { return idx.has('p:' + n); });
      var h = hs.length ? nodes[idx.get('p:' + hs[0])] : null, a = rand() * Math.PI * 2;
      idx.set(s.id, nodes.length);
      nodes.push({ s: s, r: S * 0.6, free: !h, x: h ? h.x + Math.cos(a) * 60 : W / 2 + Math.cos(a) * W * 0.42, y: h ? h.y + Math.sin(a) * 60 : H / 2 + Math.sin(a) * H * 0.42, vx: 0, vy: 0 });
    });
    var edges = [];
    SONGS.forEach(function (s) { peopleOf(s).forEach(function (n) { if (idx.has('p:' + n)) edges.push([idx.get('p:' + n), idx.get(s.id)]); }); });
    var N = nodes.length;
    for (var it = 0; it < 420; it++) {
      var al = 1 - it / 420;
      for (var i = 0; i < N; i++) for (var j = i + 1; j < N; j++) {
        var A = nodes[i], B = nodes[j], dx = B.x - A.x, dy = B.y - A.y, d2 = dx * dx + dy * dy + 0.01, d = Math.sqrt(d2), min = A.r + B.r + 6;
        var f = (A.hub && B.hub ? 9000 : 2200) / d2 + (d < min ? (min - d) * 0.5 : 0);
        dx /= d; dy /= d; A.vx -= dx * f; A.vy -= dy * f; B.vx += dx * f; B.vy += dy * f;
      }
      edges.forEach(function (e) {
        var A = nodes[e[0]], B = nodes[e[1]], dx = B.x - A.x, dy = B.y - A.y, d = Math.sqrt(dx * dx + dy * dy) + 0.01, L = A.r + 46;
        var f = (d - L) * 0.035 * al; dx /= d; dy /= d;
        A.vx += dx * f * 0.4; A.vy += dy * f * 0.4; B.vx -= dx * f; B.vy -= dy * f;
      });
      nodes.forEach(function (n) {
        var gg = n.free ? 0.0035 : 0.012;
        n.vx += (W / 2 - n.x) * gg * (H / W); n.vy += (H / 2 - n.y) * gg;
        n.vx *= 0.82; n.vy *= 0.82;
        n.x = Math.min(W - pad - n.r, Math.max(pad + n.r, n.x + n.vx));
        n.y = Math.min(H - pad - n.r, Math.max(pad + n.r, n.y + n.vy));
      });
    }
    var pos = new Map(), labels = [], lines = [], order = [];
    nodes.forEach(function (n) { if (n.s) pos.set(n.s.id, { x: n.x - S / 2, y: n.y - S / 2, s: S }); });
    nodes.forEach(function (n) {
      if (!n.hub) return;
      var dot = Math.round(8 + Math.sqrt(n.hub.songs.length) * 2.5);
      labels.push({ cls: 'hub', href: '#p/' + n.hub.slug, hub: n.hub.slug, html: '<i></i>' + esc(n.hub.name), x: n.x - n.r + 6, y: n.y - 14, style: '--dot:' + dot + 'px' });
      n.x = n.x - n.r + 6 + 4 + dot / 2;
      n.hub.songs.forEach(function (s) { if (order.indexOf(s.id) < 0) order.push(s.id); });
    });
    edges.forEach(function (e) {
      var A = nodes[e[0]], B = nodes[e[1]], mx = (A.x + B.x) / 2 + (B.y - A.y) * 0.12, my = (A.y + B.y) / 2 - (B.x - A.x) * 0.12;
      lines.push('<path data-hub="' + A.hub.slug + '" data-song="' + B.s.id + '" d="M' + A.x.toFixed(1) + ' ' + A.y.toFixed(1) + 'Q' + mx.toFixed(1) + ' ' + my.toFixed(1) + ' ' + B.x.toFixed(1) + ' ' + B.y.toFixed(1) + '" fill="none" stroke="rgba(224,64,181,.2)" stroke-width="1"/>');
    });
    SONGS.forEach(function (s) { if (order.indexOf(s.id) < 0) order.push(s.id); });
    return { pos: pos, H: H, labels: labels, deco: lines.join(''), order: order };
  }
  function layoutGenre(W) {
    var groups = GENRES.map(function (m) { return { label: m.label, items: SONGS.filter(function (s) { return s._genre === m.label; }) }; }).filter(function (g) { return g.items.length; });
    return layoutGroups(W, groups);
  }

  var LAYOUTS = { colour: layoutColour, people: layoutPeople, genre: layoutGenre };
  var mode = 'colour';
  try { var saved = localStorage.getItem('originals.view'); if (saved === 'mood') saved = 'genre'; if (LAYOUTS[saved]) mode = saved; } catch (e) {}
  var current = null, arrangeId = 0, focusPerson = null;
  var modeLine = { colour: 'Warm at the centre, cooling outward. Pick any cover.', people: innerWidth < 760 ? 'Tap a name to follow them.' : 'Threads join every release to the people who made it. Pick anyone to follow them.', genre: 'Pop, devotional, classical and more. Pick any cover.' };

  function arrange(animate) {
    var W = field.clientWidth, L = LAYOUTS[mode](W);
    current = L;
    field.style.height = Math.ceil(L.H) + 'px';
    var rand = rng(mode.length * 97 + 3);
    SONGS.forEach(function (s, i) {
      var p = L.pos.get(s.id); if (!p) return;
      s._el.style.setProperty('--d', (animate && !reduce ? Math.round(i * 5 + rand() * 160) : 0) + 'ms');
      if (!animate) s._el.style.transition = 'none';
      s._el.style.transform = 'translate3d(' + p.x.toFixed(1) + 'px,' + p.y.toFixed(1) + 'px,0) scale(' + (p.s / 100).toFixed(4) + ')';
      if (!animate) { void s._el.offsetWidth; s._el.style.transition = ''; }
    });
    Array.prototype.forEach.call(labelsEl.children, function (el) { el.classList.remove('in'); setTimeout(function () { el.remove(); }, 500); });
    deco.style.opacity = 0;
    var later = animate && !reduce ? 650 : 0, mine = ++arrangeId;
    setTimeout(function () { if (mine !== arrangeId) return; deco.innerHTML = L.deco; deco.style.opacity = 1; }, later);
    L.labels.forEach(function (lb, i) {
      var el = document.createElement(lb.href ? 'a' : 'div');
      el.className = 'lab ' + lb.cls;
      if (lb.href) { el.href = lb.href; if (lb.hub) el.dataset.hub = lb.hub; }
      el.innerHTML = lb.html;
      el.style.transform = 'translate(' + lb.x.toFixed(1) + 'px,' + lb.y.toFixed(1) + 'px)';
      if (lb.style) el.setAttribute('style', el.getAttribute('style') + ';' + lb.style);
      el.style.setProperty('--ld', (later / 1000 + i * 0.02) + 's');
      labelsEl.appendChild(el);
      requestAnimationFrame(function () { requestAnimationFrame(function () { el.classList.add('in'); }); });
    });
    document.querySelectorAll('.views button').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.mode === mode)); });
    applyFocus();
  }
  document.querySelectorAll('.views button').forEach(function (b) {
    b.addEventListener('click', function () {
      if (b.dataset.mode === mode) return;
      mode = b.dataset.mode;
      try { localStorage.setItem('originals.view', mode); } catch (e) {}
      arrange(true);
    });
  });
  var rt = 0, lastW = 0;
  addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(function () { if (field.clientWidth !== lastW) { lastW = field.clientWidth; arrange(false); } }, 150); });

  function showTip(s) {
    var p = current && current.pos.get(s.id); if (!p) return;
    tip.innerHTML = '<b>' + esc(s.title) + '</b><span>' + esc(credit(s)) + '</span>';
    tip.style.transform = 'translate(0,0)';
    var w = tip.offsetWidth, h = tip.offsetHeight, W = field.clientWidth;
    var left = Math.max(8, Math.min(W - w - 8, p.x + p.s / 2 - w / 2)), top = p.y - h - 14;
    if (top < 0) top = p.y + p.s * 1.08 + 10;
    tip.style.transform = 'translate(' + left + 'px,' + top + 'px)';
    tip.classList.add('on');
    lightThreads(function (el) { return el.dataset.song === s.id; });
  }
  function hideTip() { tip.classList.remove('on'); lightThreads(null); }
  function lightThreads(test) {
    if (mode !== 'people' || field.clientWidth < 760) return;
    deco.querySelectorAll('path').forEach(function (el) {
      var on = test && test(el);
      el.setAttribute('stroke', on ? 'rgba(240,120,210,.9)' : test ? 'rgba(224,64,181,.07)' : 'rgba(224,64,181,.2)');
      el.setAttribute('stroke-width', on ? '1.6' : '1');
    });
  }
  tilesEl.addEventListener('pointerover', function (e) { var a = e.target.closest('.tile'); if (a && e.pointerType === 'mouse') showTip(byId.get(a.dataset.id)); });
  tilesEl.addEventListener('pointerout', function (e) { var a = e.target.closest('.tile'); if (a && !a.contains(e.relatedTarget)) hideTip(); });
  tilesEl.addEventListener('focusin', function (e) { var a = e.target.closest('.tile'); if (a) showTip(byId.get(a.dataset.id)); });
  tilesEl.addEventListener('focusout', hideTip);
  labelsEl.addEventListener('pointerover', function (e) {
    var h = e.target.closest('.lab.hub'); if (!h) return;
    var p = bySlug.get(h.dataset.hub);
    lightThreads(function (el) { return el.dataset.hub === h.dataset.hub; });
    SONGS.forEach(function (s) { s._el.classList.toggle('dim', p.songs.indexOf(s) < 0); });
  });
  labelsEl.addEventListener('pointerout', function (e) { var h = e.target.closest('.lab.hub'); if (h && !h.contains(e.relatedTarget)) { lightThreads(null); applyFocus(); } });
  function applyFocus() {
    SONGS.forEach(function (s) { s._el.classList.toggle('dim', !!focusPerson && focusPerson.songs.indexOf(s) < 0); });
    statusEl.textContent = focusPerson ? 'Lit up: ' + focusPerson.name + '.' : modeLine[mode];
  }

  /* =====================================================================
     SEARCH: songs and people, with keyboard support
     ===================================================================== */
  var sEl = $('#search'), sq = $('#sq'), sRes = $('#s-results'), sHint = $('#s-hint'), sActive = -1, sItems = [], sLastFocus = null;
  var norm = function (s) { return String(s || '').normalize('NFKD').replace(/[̀-ͯ]/g, '').toLowerCase(); };
  SONGS.forEach(function (s) { s._text = norm([s.title, s.lead, s.language, s.genre, s._genre].concat(s.singers, s.music, s.lyrics).join(' ')); s._ttl = norm(s.title); });
  PEOPLE.forEach(function (p) { p._n = norm(p.name); });
  function mark(text, q) {
    var t = norm(text), out = esc(text);
    var w = q.split(/\s+/).filter(Boolean)[0]; if (!w) return out;
    var i = t.indexOf(w); if (i < 0) return out;
    return esc(text.slice(0, i)) + '<mark>' + esc(text.slice(i, i + w.length)) + '</mark>' + esc(text.slice(i + w.length));
  }
  function runSearch() {
    var q = norm(sq.value.trim()), words = q.split(/\s+/).filter(Boolean);
    sItems = [];
    if (!words.length) { sRes.innerHTML = ''; sq.setAttribute('aria-expanded', 'false'); setHint(); return; }
    var people = [], songs = [];
    PEOPLE.forEach(function (p) { if (words.every(function (w) { return p._n.indexOf(w) >= 0; })) people.push(p); });
    people.sort(function (a, b) { return (b._n.indexOf(words[0]) === 0) - (a._n.indexOf(words[0]) === 0) || b.led.length - a.led.length || a.name.localeCompare(b.name); });
    SONGS.forEach(function (s) { if (words.every(function (w) { return s._text.indexOf(w) >= 0; })) songs.push(s); });
    var score = function (s) { return (s._ttl.indexOf(words[0]) === 0 ? 3 : s._ttl.indexOf(words[0]) >= 0 ? 2 : norm(s.lead).indexOf(words[0]) >= 0 ? 1 : 0); };
    songs.sort(function (a, b) { return score(b) - score(a) || b.date.localeCompare(a.date); });
    var html = '';
    if (people.length) {
      html += '<li class="s-group" role="presentation">Artists</li>';
      people.slice(0, 5).forEach(function (p) {
        var pic = picture(p);
        sItems.push({ kind: 'p', p: p });
        html += '<li class="s-item" role="option" id="sr-' + (sItems.length - 1) + '" data-i="' + (sItems.length - 1) + '">' +
          '<span class="th' + (pic && pic.face ? ' face' : '') + '" style="--ph:' + (pic && pic.s ? ph(pic.s) : '#2a1a24') + '">' + (pic ? '<img alt="" src="' + (pic.face ? pic.src : thumb(pic.s)) + '">' : '') + '</span>' +
          '<span class="tx"><b>' + mark(p.name, q) + '</b><small>' + esc(roleLine(p)) + '</small></span></li>';
      });
    }
    if (songs.length) {
      html += '<li class="s-group" role="presentation">Songs</li>';
      songs.slice(0, 8).forEach(function (s) {
        sItems.push({ kind: 's', s: s });
        html += '<li class="s-item" role="option" id="sr-' + (sItems.length - 1) + '" data-i="' + (sItems.length - 1) + '">' +
          '<span class="th" style="--ph:' + ph(s) + '"><img alt="" src="' + thumb(s) + '"></span>' +
          '<span class="tx"><b>' + mark(s.title, q) + '</b><small>' + esc(credit(s)) + (s._genre ? ', ' + esc(s._genre) : '') + '</small></span>' +
          '<button type="button" class="sp" data-sp="' + s.id + '" aria-label="Play ' + esc(s.title) + '" tabindex="-1">' + PLAY_ICON + '</button></li>';
      });
    }
    sRes.innerHTML = html;
    sq.setAttribute('aria-expanded', String(!!sItems.length));
    setActive(sItems.length ? 0 : -1);
    if (!sItems.length) sHint.innerHTML = 'Nothing for “' + esc(sq.value.trim()) + '”. Try a song title or an artist’s name.';
    else sHint.innerHTML = '<kbd>↑</kbd> <kbd>↓</kbd> to move, <kbd>Enter</kbd> to open, <kbd>Esc</kbd> to close';
  }
  function setHint() {
    var sug = LEADS.slice(0, 4).map(function (p) { return '<button type="button" data-q="' + esc(p.name.split(' ')[0]) + '">' + esc(p.name) + '</button>'; }).join(' ');
    sHint.innerHTML = 'Search by song or artist, or try ' + sug + ' or <button type="button" data-q="Raag">Raag</button>.';
  }
  function setActive(i) {
    sActive = i;
    sRes.querySelectorAll('.s-item').forEach(function (el) { el.setAttribute('aria-selected', String(+el.dataset.i === i)); });
    if (i >= 0) { sq.setAttribute('aria-activedescendant', 'sr-' + i); var el = $('#sr-' + i); if (el) el.scrollIntoView({ block: 'nearest' }); } else sq.removeAttribute('aria-activedescendant');
  }
  function choose(i, play) {
    var it = sItems[i]; if (!it) return;
    closeSearch(true);
    if (it.kind === 'p') location.hash = 'p/' + it.p.slug;
    else if (play) startQueueFrom(it.s.id);
    else location.hash = it.s.id;
  }
  function openSearch() { sLastFocus = document.activeElement; sEl.hidden = false; document.documentElement.style.overflow = 'hidden'; sq.value = ''; runSearch(); sq.focus(); }
  function closeSearch(keepFocus) { sEl.hidden = true; document.documentElement.style.overflow = ''; if (!keepFocus && sLastFocus && sLastFocus.focus) sLastFocus.focus(); }
  $('#find').addEventListener('click', openSearch);
  $('#s-close').addEventListener('click', function () { closeSearch(); });
  sEl.addEventListener('click', function (e) {
    if (e.target === sEl) { closeSearch(); return; }
    var qb = e.target.closest('[data-q]'); if (qb) { sq.value = qb.dataset.q; runSearch(); sq.focus(); return; }
    var spb = e.target.closest('[data-sp]'); if (spb) { var li = spb.closest('.s-item'); choose(+li.dataset.i, true); return; }
    var item = e.target.closest('.s-item'); if (item) choose(+item.dataset.i, false);
  });
  sRes.addEventListener('pointermove', function (e) { var item = e.target.closest('.s-item'); if (item && +item.dataset.i !== sActive) setActive(+item.dataset.i); });
  sq.addEventListener('input', runSearch);
  sq.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowDown') { e.preventDefault(); if (sItems.length) setActive((sActive + 1) % sItems.length); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); if (sItems.length) setActive((sActive - 1 + sItems.length) % sItems.length); }
    else if (e.key === 'Enter') { e.preventDefault(); if (sActive >= 0) choose(sActive, e.shiftKey); }
    else if (e.key === 'Escape') { e.preventDefault(); closeSearch(); }
  });
  sEl.addEventListener('keydown', function (e) { if (e.key === 'Tab') { e.preventDefault(); sq.focus(); } });
  addEventListener('keydown', function (e) {
    if (e.key === '/' && sEl.hidden && !/input|textarea/i.test((document.activeElement || {}).tagName || '')) { e.preventDefault(); openSearch(); }
  });

  /* =====================================================================
     THE PANEL: one song, one person, or everyone
     ===================================================================== */
  var panel = $('#panel'), body = $('#panel-body'), lastFocus = null, sel = null;
  function mini(s, note) {
    return '<a class="mini" href="#' + s.id + '"><span class="c" style="--ph:' + ph(s) + '"><img alt="" loading="lazy" src="' + thumb(s) + '"></span><b>' + esc(s.title) + '</b><small>' + esc(note || credit(s)) + '</small></a>';
  }
  function stitchFor(u) {
    return '<p class="p-stitch">' + esc(u.name) + ' has also sung live at <b>unMute ' + esc(u.city) + '</b>. <a href="' + UNMUTE + encodeURIComponent(u.slug) + '" data-avenue-link="unmute" data-avenue-deep>See ' + esc(u.name.split(' ')[0]) + ' on unMute</a></p>';
  }
  function songView(s) {
    var facts = [['Released', fmtDate(s.date)], ['Language', s.language], ['Genre', s.subgenre || s.genre]].filter(function (f) { return f[1]; });
    var credits = [['Artist', s.lead ? [s.lead] : null], ['Vocals', s.many ? null : s.singers.filter(function (n) { return n !== s.lead; })], ['Music', s.music], ['Lyrics', s.lyrics]].filter(function (c) { return c[1] && c[1].length; });
    var groups = [];
    if (s.lead) { var lp = PEOPLE.get(s.lead), mine = lp.led.filter(function (x) { return x !== s; }); if (mine.length) groups.push({ head: 'More from ' + pLink(s.lead), items: mine, note: null }); }
    s.music.concat(s.lyrics).forEach(function (n) {
      if (n === s.lead) return;
      var p = PEOPLE.get(n), other = p.songs.filter(function (x) { return x !== s; });
      if (other.length) groups.push({ head: 'Also with ' + pLink(n), items: other, note: function (x) { return credit(x); } });
    });
    var shown = new Set([s.id]);
    var moreHtml = groups.slice(0, 3).map(function (g) {
      var items = g.items.filter(function (x) { return !shown.has(x.id); }).slice(0, 8);
      items.forEach(function (x) { shown.add(x.id); });
      return items.length ? '<section class="p-more"><h3>' + g.head + '</h3><div class="minis">' + items.map(function (x) { return mini(x); }).join('') + '</div></section>' : '';
    }).join('');
    return '<div class="p-cover" style="--ph:' + ph(s) + ';--glow:' + s._accent + '"><img alt="Cover of ' + esc(s.title) + '" src="' + art(s) + '"></div>' +
      '<h2 class="p-title" id="panel-title" tabindex="-1">' + esc(s.title) + '</h2>' +
      '<p class="p-by">' + byLine(s) + '</p>' +
      '<dl class="p-facts">' + facts.map(function (f) { return '<div><dt>' + f[0] + '</dt><dd>' + esc(f[1]) + '</dd></div>'; }).join('') + '</dl>' +
      '<div class="p-play">' + playButton(s) + shareButton(s) + '</div>' +
      '<p class="plats p-links">' + platLinks(s) + '</p>' +
      (s.line || s.about ? '<p class="p-line">' + esc(s.line || s.about) + (s.story ? '<br><a href="' + esc(s.story) + '" target="_blank" rel="noopener">Read the story</a>' : '') + '</p>' : '') +
      (credits.length || (s.credits || []).length ? '<dl class="p-credits">' + credits.map(function (c) { return '<div><dt>' + c[0] + '</dt><dd>' + list(c[1].map(pLink)) + '</dd></div>'; }).join('') +
        (s.credits || []).map(function (c) { return '<div><dt>' + esc(c.role) + '</dt><dd>' + (c.person ? list(c.names.map(pLink)) : esc(c.names.join(', '))) + '</dd></div>'; }).join('') + '</dl>' : '') +
      (s.unmute || []).map(stitchFor).join('') + moreHtml;
  }
  function personView(p) {
    var u = unmuteOf.get(p.name), pic = picture(p);
    var role = function (s) { var a = []; if (p.composed.indexOf(s) >= 0) a.push('music'); if (p.wrote.indexOf(s) >= 0) a.push('lyrics'); if (p.sang.indexOf(s) >= 0 && s.lead !== p.name) a.push('vocals'); return (a.length ? a.join(' and ').replace(/^./, function (c) { return c.toUpperCase(); }) + ', ' : '') + (s.lead ? 'for ' + s.lead : 'many voices'); };
    var others = p.songs.filter(function (s) { return p.led.indexOf(s) < 0; });
    var img = pic ? (pic.face ? '<div class="p-face"><img alt="' + esc(p.name) + '" src="' + pic.src + '"></div>' : '<a class="p-cover-link" href="#' + pic.s.id + '" aria-label="Open ' + esc(pic.s.title) + '"><div class="p-cover" style="--ph:' + ph(pic.s) + ';--glow:' + pic.s._accent + '"><img alt="" src="' + pic.src + '"></div></a>') : '';
    return img +
      '<h2 class="p-person" id="panel-title" tabindex="-1">' + esc(p.name) + '</h2>' +
      '<p class="p-roles">' + esc(roleLine(p)) + '</p>' +
      (atdpOf(p) ? '<div class="pf-chips p-chips">' + avenueChip(p, 'atdp') + '</div>' : '') +
      (u ? stitchFor(u) : '') +
      (p.led.length ? '<div class="p-play"><button type="button" class="play" data-playall="' + p.slug + '">' + PLAY_ICON + '<span>' + (p.led.length > 1 ? 'Play all' : 'Play') + '</span></button>' + shareButton(p.led[0]) + '</div>' +
        (p.led.length === 1 ? '<p class="plats p-links">' + platLinks(p.led[0]) + '</p>' : '') +
        '<section class="p-songs"><h3>Releases</h3><div class="minis">' + p.led.map(function (s) { return mini(s, s.genre || ''); }).join('') + '</div></section>' : '') +
      (others.length ? '<section class="p-songs"><h3>' + (p.led.length ? 'Also worked on' : 'Worked on') + '</h3><div class="minis">' + others.map(function (s) { return mini(s, role(s)); }).join('') + '</div></section>' : '');
  }
  function everyoneView() {
    var all = []; PEOPLE.forEach(function (p) { all.push(p); });
    all.sort(function (a, b) { return a.name.localeCompare(b.name); });
    return '<h2 class="p-person" id="panel-title" tabindex="-1">Everyone on the label</h2>' +
      '<p class="p-roles">Singers, composers and lyricists</p>' +
      '<ul class="everyone">' + all.map(function (p) { return '<li><a href="#p/' + p.slug + '">' + esc(p.name) + '</a><small>' + esc(roleLine(p)) + '</small></li>'; }).join('') + '</ul>';
  }
  function openPanel(html) {
    if (!panel.classList.contains('open')) lastFocus = document.activeElement;
    body.innerHTML = html; panel.scrollTop = 0;
    panel.classList.add('open'); panel.setAttribute('aria-hidden', 'false'); document.body.classList.add('panel-open');
    panel.setAttribute('role', 'dialog'); panel.setAttribute('aria-labelledby', 'panel-title');
    var t = $('#panel-title', panel); if (t) setTimeout(function () { t.focus({ preventScroll: true }); }, 60);
    syncPlayButtons();
  }
  function closePanel() {
    if (!panel.classList.contains('open')) return;
    panel.classList.remove('open'); panel.setAttribute('aria-hidden', 'true'); document.body.classList.remove('panel-open');
    if (sel) { sel.classList.remove('sel'); sel = null; }
    focusPerson = null; applyFocus();
    if (lastFocus && lastFocus.focus && document.contains(lastFocus)) lastFocus.focus({ preventScroll: true });
  }
  function clearHash() {
    // closing a song from inside a profile returns to the profile
    if (profSlug && panel.classList.contains('open')) { location.hash = 'p/' + profSlug; return; }
    history.pushState(null, '', location.pathname + location.search); route();
  }
  $('#panel-close').addEventListener('click', clearHash);
  addEventListener('keydown', function (e) {
    if (e.key !== 'Escape' || !sEl.hidden) return;
    if (panel.classList.contains('open')) clearHash();
    else if (profSlug) { history.pushState(null, '', location.pathname + location.search); route(); }
  });
  $('.brand').addEventListener('click', function (e) { e.preventDefault(); history.pushState(null, '', location.pathname + location.search); route(); scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' }); });

  /* deep links: #<song-id> opens a song, #p/<person> a person, #everyone the full list */
  /* back arrow inside the side panel: from a song or person you opened from another panel, one step back */
  var trail = [], curPanel = '', goingBack = false, pback = $('#panel-back');
  function trackPanel(h, isPanel) {
    if (!isPanel) { trail = []; curPanel = ''; goingBack = false; } else { if (!goingBack && curPanel && curPanel !== h) trail.push(curPanel); goingBack = false; curPanel = h; }
    if (pback) pback.hidden = !trail.length;
  }
  if (pback) pback.addEventListener('click', function () { if (trail.length) { goingBack = true; location.hash = trail.pop(); } });
  function route() {
    var h = decodeURIComponent(location.hash.slice(1));
    var isPanel = h === 'everyone' || (h.indexOf('p/') === 0 ? !!bySlug.get(h.slice(2)) && !rich(bySlug.get(h.slice(2))) : !!byId.get(h));
    trackPanel(h, isPanel);
    if (!h || h === 'artists' || h === 'collection') { closePanel(); closeProfile(); return; }
    if (h === 'everyone') { closeProfile(); focusPerson = null; applyFocus(); openPanel(everyoneView()); return; }
    if (h.indexOf('p/') === 0) {
      var p = bySlug.get(h.slice(2)); if (!p) { closePanel(); closeProfile(); return; }
      if (rich(p)) { focusPerson = null; applyFocus(); openProfile(p); return; }
      closeProfile();
      focusPerson = p; applyFocus();
      if (sel) { sel.classList.remove('sel'); sel = null; }
      openPanel(personView(p));
      return;
    }
    var s = byId.get(h); if (!s) { closePanel(); closeProfile(); return; }
    focusPerson = null; applyFocus();
    if (sel) sel.classList.remove('sel');
    sel = s._el; sel.classList.add('sel');
    openPanel(songView(s));
  }
  addEventListener('hashchange', route);

  /* =====================================================================
     THE PLAYER: the official embed, always visible while it plays
     ===================================================================== */
  var dock = $('#dock'), queue = [], qi = -1, yt = null, ytReady = null;
  function loadYT() {
    if (ytReady) return ytReady;
    ytReady = new Promise(function (res) {
      if (window.YT && window.YT.Player) { res(); return; }
      var prev = window.onYouTubeIframeAPIReady;
      window.onYouTubeIframeAPIReady = function () { if (prev) prev(); res(); };
      var sc = document.createElement('script'); sc.src = 'https://www.youtube.com/iframe_api'; sc.async = true; document.head.appendChild(sc);
    });
    return ytReady;
  }
  function spotifyId(u) { var m = /track\/([A-Za-z0-9]+)/.exec(u || ''); return m ? m[1] : ''; }
  function playable(s) { return !!(s.yt || spotifyId(s.spotify)); }
  function setQueue(ids, startId) {
    queue = ids.map(function (id) { return byId.get(id); }).filter(function (s) { return s && playable(s); });
    qi = Math.max(0, queue.findIndex(function (s) { return s.id === startId; }));
  }
  function startQueueFrom(id) {
    var order = current ? current.order : SONGS.map(function (s) { return s.id; });
    var start = order.indexOf(id);
    setQueue(start >= 0 ? order.slice(start).concat(order.slice(0, start)) : [id].concat(order), id);
    playAt(qi);
  }
  function playAt(i) {
    if (i < 0 || i >= queue.length) return;
    qi = i;
    var s = queue[i];
    dock.hidden = false; dock.classList.remove('min'); document.body.classList.add('has-dock');
    dock.style.setProperty('--glow', s._accent);
    $('#dock-title').textContent = s.title; $('#dock-by').textContent = credit(s); $('#dock-now').href = '#' + s.id;
    $('#dock-links').innerHTML = platLinks(s);
    var nx = queue[i + 1];
    $('#dock-upnext').innerHTML = nx ? 'Up next: <a href="#' + nx.id + '">' + esc(nx.title) + '</a>' : '';
    $('#dock-prev').disabled = i === 0; $('#dock-next').disabled = !nx;
    playingId = s.id;
    featured = null; feature(s);
    if (s.yt) {
      $('#spwrap').hidden = true; $('#spwrap').innerHTML = ''; $('#ytwrap').hidden = false; dock.classList.remove('sp');
      loadYT().then(function () {
        if (playingId !== s.id) return;
        if (!yt) {
          yt = new YT.Player('ytv', {
            videoId: s.yt, width: '100%', height: '100%',
            playerVars: { autoplay: 1, rel: 0, playsinline: 1, modestbranding: 1 },
            events: {
              onReady: function (e) { e.target.playVideo(); },
              onStateChange: function (e) {
                if (e.data === 1) setPlaying(true);
                else if (e.data === 2) setPlaying(false);
                else if (e.data === 0) { setPlaying(false); if (qi < queue.length - 1) playAt(qi + 1); }
              }
            }
          });
        } else yt.loadVideoById(s.yt);
      });
    } else {
      if (yt && yt.pauseVideo) yt.pauseVideo();
      $('#ytwrap').hidden = true; dock.classList.add('sp');
      var sp = $('#spwrap'); sp.hidden = false;
      sp.innerHTML = '<iframe title="Spotify player: ' + esc(s.title) + '" src="https://open.spotify.com/embed/track/' + spotifyId(s.spotify) + '?utm_source=artium-originals" allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture" loading="lazy"></iframe>';
      setPlaying(true);
    }
    markPlaying();
  }
  function setPlaying(on) { isPlaying = on; document.body.classList.toggle('playing', on); document.body.classList.toggle('paused', !on); markPlaying(); }
  function markPlaying() {
    SONGS.forEach(function (s) { s._el.classList.toggle('playing', s.id === playingId); });
    syncPlayButtons();
  }
  function syncPlayButtons() {
    document.querySelectorAll('[data-play]').forEach(function (b) {
      var on = b.dataset.play === playingId && isPlaying, s = byId.get(b.dataset.play);
      b.classList.toggle('on', on);
      b.querySelector('span').textContent = on ? 'Playing' : (s.yt ? 'Play' : 'Play on Spotify');
    });
  }
  function stop() {
    if (yt && yt.stopVideo) yt.stopVideo();
    $('#spwrap').innerHTML = '';
    dock.hidden = true; playingId = null; setPlaying(false); document.body.classList.remove('has-dock');
  }
  document.addEventListener('click', function (e) {
    var sb = e.target.closest('[data-share]');
    if (sb) { e.preventDefault(); var ss = byId.get(sb.dataset.share); if (ss) shareSong(ss, sb); return; }
    var b = e.target.closest('[data-play]');
    if (b) {
      e.preventDefault();
      var id = b.dataset.play;
      if (id === playingId && dock.classList.contains('min')) { dock.classList.remove('min'); if (yt && yt.playVideo) yt.playVideo(); return; }
      if (id === playingId) return;
      startQueueFrom(id);
      return;
    }
    var pa = e.target.closest('[data-playall]');
    if (pa) {
      var p = bySlug.get(pa.dataset.playall), led = p.led.filter(playable);
      if (!led.length) return;
      setQueue(led.map(function (s) { return s.id; }), led[0].id);
      playAt(qi);
    }
  });
  $('#dock-next').addEventListener('click', function () { playAt(qi + 1); });
  $('#dock-prev').addEventListener('click', function () { playAt(qi - 1); });
  $('#dock-close').addEventListener('click', stop);
  $('#dock-min').addEventListener('click', function () {
    var min = !dock.classList.contains('min');
    if (min) { if (yt && yt.pauseVideo) yt.pauseVideo(); if (!$('#spwrap').hidden) $('#spwrap').innerHTML = ''; }
    else if (queue[qi]) { if (queue[qi].yt) { if (yt && yt.playVideo) yt.playVideo(); } else playAt(qi); }
    dock.classList.toggle('min', min);
    $('#dock-min').setAttribute('aria-label', min ? 'Show the player and resume' : 'Pause and minimise the player');
  });
  if (window.requestIdleCallback) requestIdleCallback(function () { loadYT(); }, { timeout: 4000 }); else setTimeout(loadYT, 2500);

  /* voices: Originals quotes appear here once they are added to voices.js */
  if (window.TAA && TAA.voices) { var vEl = document.createElement('div'); vEl.setAttribute('aria-hidden', 'true'); vEl.style.cssText = 'position:fixed;inset:0;z-index:1;pointer-events:none'; document.body.appendChild(vEl); TAA.voices.mount(vEl, { avenue: 'originals', max: 1 }); }

  /* go */
  feature(SONGS[0]);
  startLoop(); if (!reduce) cycle();
  lastW = field.clientWidth;
  arrange(false);
  route();
})();
