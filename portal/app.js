/* =====================================================================
   Talent at Artium: the portal.
   Artium's star appears, the crest draws itself around it, the name and one
   plain line, then the star flares and its light becomes three bodies on
   one path. Everything readable is real HTML; the canvas is the picture.
   ===================================================================== */
import { layout, KEYS, PHOTOS, makeProjector, bodyPoints, photoSlots } from './world.js';
import { createSound } from './sound.js';

const html = document.documentElement;
const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const coarse = matchMedia('(hover: none)').matches;
const forced = /[?&]intro\b/.test(location.search);
let seen = false; try { seen = localStorage.getItem('taa.introSeen') === '1'; } catch (e) {}

const TAA = window.TAA || {};
const routes = KEYS.map(k => $(`.route[data-k="${k}"]`));
let canvas = $('#cosmos');
let cosmosTried = false;
let L = layout(innerWidth, innerHeight);
let cosmos = null, mode = 'flat', settled = false, hovered = -1, leaving = false;
let sound = null;
const rnd = (a, b) => a + Math.random() * (b - a);

/* ---------- timers that a skip can cancel ---------- */
let timers = [];
const at = (ms, fn) => timers.push(setTimeout(fn, ms));
const clearTimers = () => { timers.forEach(clearTimeout); timers = []; };

/* ---------- the unMute logo's mic: bars light from the bottom up, like a level meter ---------- */
const bars = [...document.querySelectorAll('.logo-unmute .bar')]; // first bar in the file is the bottom one
function showLevel(level) { bars.forEach((b, i) => { b.style.opacity = i < level ? 1 : 0.14; }); }
function meterFromBeat() {
  let lvl = 0;
  return () => {
    const target = Math.round(1 + cosmos.beat() * 4 + (hovered === 1 ? 0.4 : 0));
    lvl += Math.sign(target - lvl); // one step per frame, never a jump
    showLevel(lvl);
  };
}
function meterAlone() { // the still version: the same behaviour as the unMute site's own logo
  if (reduce) { showLevel(5); return; }
  let level = 0, target = 5, t = 0;
  (function tick() {
    t++;
    if (t > 6 && Math.random() < 0.35) target = 1 + Math.floor(Math.random() * 5);
    level += level < target ? 1 : level > target ? -1 : 0;
    showLevel(level);
    setTimeout(tick, 90 + Math.random() * 70);
  })();
}

/* ---------- put the links and labels where the bodies are ---------- */
function place(getBody) {
  routes.forEach((a, k) => {
    const b = getBody(k);
    const r = Math.max(34, b.r * 1.02);
    a.style.transform = `translate3d(${(b.x - r).toFixed(1)}px,${(b.y - r).toFixed(1)}px,0)`;
    a.style.width = a.style.height = (2 * r).toFixed(1) + 'px';
    a.dataset.side = L.labelSide[k];
  });
}

function setHover(k) {
  if (!settled || leaving) k = -1;
  if (k === hovered) return;
  hovered = k;
  routes.forEach((a, i) => a.classList.toggle('is-on', i === k));
  html.classList.toggle('focusing', k >= 0);
  if (cosmos) cosmos.setHover(k);
  if (flatCards) flatCards.forEach((g, i) => g.classList.toggle('on', i === k));
  if (k >= 0 && sound) sound.touch(k);
}

/* ---------- the line: words arrive close together, like someone speaking ---------- */
const say = $('#say');
const sayText = say.textContent.trim().replace(/\s+/g, ' ');
function speak() {
  say.innerHTML = '';
  let t = 0;
  sayText.split(' ').forEach((w, i, all) => {
    const s = document.createElement('span');
    s.className = 'w'; s.textContent = w;
    say.appendChild(s);
    if (i < all.length - 1) say.appendChild(document.createTextNode(' '));
    at(t, () => s.classList.add('in'));
    t += 38 + w.length * 9 + rnd(0, 30) + (/[,.]$/.test(w) ? 160 : 0);
  });
}

/* ---------- voices: some stars are people ---------- */
let voiceTimer = 0, liveVoices = [], voiceOrder = [], voiceIdx = 0;
function solidRects() {
  const rs = [];
  routes.forEach(a => { rs.push(a.getBoundingClientRect(), a.querySelector('.label').getBoundingClientRect()); });
  $$('.bar .mark, .bar .ctrl').forEach(e => rs.push(e.getBoundingClientRect()));
  rs.push({ left: 0, top: innerHeight - 84, right: 260, bottom: innerHeight }); // the avenue pill
  liveVoices.forEach(v => rs.push(v.node.getBoundingClientRect()));
  return rs;
}
function overlaps(a, b, pad) { return !(a.right + pad < b.left || a.left - pad > b.right || a.bottom + pad < b.top || a.top - pad > b.bottom); }
function spawnVoice() {
  if (!cosmos || !settled || leaving || document.hidden || hovered >= 0) return;
  if (liveVoices.length >= (L.mobile ? 1 : 2)) return;
  const list = (TAA.voices && TAA.voices.list) || [];
  if (!list.length) return;
  if (!voiceOrder.length) voiceOrder = list.slice().sort(() => Math.random() - 0.5);
  const v = voiceOrder[voiceIdx++ % voiceOrder.length];
  if (liveVoices.some(l => l.v === v)) return;
  const slot = [...Array(cosmos.voiceCount).keys()].find(i => !liveVoices.some(l => l.i === i));
  if (slot == null) return;
  const node = document.createElement('figure');
  node.className = 'q';
  node.setAttribute('aria-hidden', 'true');
  node.innerHTML = '<blockquote></blockquote><figcaption><b></b><span></span></figcaption>';
  node.querySelector('blockquote').textContent = v.quote;
  node.querySelector('b').textContent = v.name;
  node.querySelector('span').textContent = v.where;
  $('#voices').appendChild(node);
  const w = node.offsetWidth, h = node.offsetHeight;
  const solids = solidRects();
  const m = L.mobile ? 18 : 40;
  let spot = null;
  for (let t = 0; t < 60 && !spot; t++) {
    const x = m + 22 + Math.random() * Math.max(0, innerWidth - w - 2 * m - 22);
    const y = (L.mobile ? 76 : 92) + Math.random() * Math.max(0, innerHeight - h - (L.mobile ? 160 : 190));
    const r = { left: x - 22, top: y - 8, right: x + w, bottom: y + h };
    if (!solids.some(s => overlaps(r, s, L.mobile ? 10 : 22))) spot = { x, y };
  }
  if (!spot) { node.remove(); return; }
  const world = cosmos.unproject(spot.x - 16, spot.y + 13, L.camZ + rnd(-1.5, 2.5));
  cosmos.voice(slot, world, true);
  const item = { v, i: slot, node, world };
  liveVoices.push(item);
  placeVoice(item);
  requestAnimationFrame(() => requestAnimationFrame(() => node.classList.add('in')));
  setTimeout(() => dropVoice(item), rnd(9500, 13000));
}
function dropVoice(item) {
  if (!liveVoices.includes(item)) return;
  item.node.classList.remove('in'); item.node.classList.add('out');
  cosmos && cosmos.voice(item.i, null, false);
  setTimeout(() => { item.node.remove(); liveVoices = liveVoices.filter(l => l !== item); }, 1700);
}
function placeVoice(item) {
  const p = cosmos.project(item.world);
  item.node.style.transform = `translate3d(${(p.x + 16).toFixed(1)}px,${(p.y - 13).toFixed(1)}px,0)`;
}
function startVoices() {
  clearTimeout(voiceTimer);
  const next = first => { voiceTimer = setTimeout(() => { spawnVoice(); next(); }, first ? rnd(1200, 2600) : rnd(3800, 8200)); };
  next(true);
}
function hushVoices() { liveVoices.slice().forEach(dropVoice); }

/* ---------- where Artium's star is on screen ---------- */
function starOf(svg) {
  const r = svg.getBoundingClientRect(); // the star sits at (50%, 12%) of the crest's box
  return { x: r.left + r.width * 0.5, y: r.top + r.height * 0.1201 };
}

/* ---------- sequence ---------- */
function showRoute(k) { routes[k].classList.add('shown'); }
function settle() {
  settled = true;
  html.classList.remove('intro', 'g-star', 'g-draw', 'g-fill', 'g-name', 'g-flare', 'g-gone');
  html.classList.add('docked', 'settled');
  try { localStorage.setItem('taa.introSeen', '1'); } catch (e) {}
  startVoices();
  if (coarse) startSpotlight();
}
/* the light leaves the star and settles into the bodies, each in its own time */
function gather(scale = 1) {
  const C = cosmos;
  const d = [rnd(2300, 2800), rnd(1900, 2400), rnd(2500, 3100)].map(x => x * scale);
  const g = [rnd(0, 200), rnd(250, 600), rnd(450, 900)].map(x => x * scale);
  C.to('fr', 1, 3200 * scale, 'inOut3', 100 * scale);
  C.to('fa', 1, d[0], 'inOut3', g[0]);
  C.to('fu', 1, d[1], 'inOut3', g[1]);
  C.to('fo', 1, d[2], 'inOut3', g[2]);
  KEYS.forEach((_, k) => at(g[k] + d[k] * 0.7, () => showRoute(k)));
  at(Math.max(...d.map((x, i) => x + g[i])) * 0.95, settle);
}
function bloomFrom(pt, strength = 1) {
  const C = cosmos;
  C.setOrigin(pt.x, pt.y);
  C.set('note', 0); C.set('noteSize', 0.4);
  C.to('note', strength, 260, 'out3');
  C.to('noteSize', 4.5 * strength, 700, 'out3');
  C.to('note', 0, 1400, 'out3', 300);
  C.to('fade', 1, 500, 'out3');
  C.to('bloom', 1, 1900, 'outExpo');
}
function resetStage() {
  const C = cosmos;
  clearTimers(); hushVoices(); clearTimeout(voiceTimer); stopSpotlight();
  settled = false; skipping = false; setHover(-1);
  ['bloom', 'fade', 'fa', 'fu', 'fo', 'fr', 'note'].forEach(k => C.set(k, 0));
  routes.forEach(a => a.classList.remove('shown'));
  html.classList.remove('docked', 'settled', 'g-star', 'g-draw', 'g-fill', 'g-name', 'g-flare', 'g-gone');
}
function intro() {
  resetStage();
  window.__taaIntroAt = performance.now(); // read by the screenshot script
  html.classList.add('intro');
  say.innerHTML = '';
  // Artium's star, then the crest drawing itself around it, then the name and the line
  at(250, () => html.classList.add('g-star'));
  at(rnd(900, 1100), () => html.classList.add('g-draw'));
  at(2600, () => html.classList.add('g-fill'));
  at(2300, () => html.classList.add('g-name'));
  at(2900, speak);
  // the star flares and its light becomes everything else
  at(6900, flare);
}
function flare() {
  html.classList.add('g-flare');
  bloomFrom(starOf($('.genesis .crest')), 1);
  at(rnd(250, 450), () => gather(1));
  at(1200, () => { html.classList.add('docked', 'g-gone'); });
}
function arrive() {
  // returning visitors: the light pours straight out of the star in the header's crest
  resetStage();
  html.classList.add('docked');
  requestAnimationFrame(() => {
    bloomFrom(starOf($('.bar .crest')), 0.6);
    at(150, () => gather(0.8));
  });
}
let skipping = false;
function skip() {
  if (settled || !cosmos || skipping) return;
  skipping = true;
  clearTimers();
  const star = $('.genesis .crest');
  const pt = html.classList.contains('g-star') ? starOf(star) : { x: innerWidth / 2, y: innerHeight * 0.4 };
  html.classList.add('g-flare');
  bloomFrom(pt, 0.8);
  at(120, () => gather(0.6));
  at(500, () => html.classList.add('docked', 'g-gone'));
}

/* ---------- into an avenue ---------- */
function enter(k, e) {
  const key = KEYS[k];
  const go = () => (TAA.go ? TAA.go(key, { clientX: innerWidth / 2, clientY: innerHeight / 2 }) : (location.href = routes[k].href));
  if (!cosmos || !settled || reduce) { TAA.go ? TAA.go(key, e) : (location.href = routes[k].href); return; }
  if (leaving) return;
  setHover(k);
  leaving = true;
  html.classList.add('leaving');
  hushVoices(); stopSpotlight();
  if (sound) sound.touch(k);
  // the dive, then the avenue's own flood (avenues.js). Once the flood covers the screen,
  // stop drawing so the GPU and main thread are free for the next page.
  cosmos.warp(k, () => { go(); setTimeout(() => { if (cosmos) cosmos.park(); canvas.style.visibility = 'hidden'; }, 1000); }, 0.34);
}
addEventListener('pageshow', e => {
  if (!e.persisted) return;
  // back from an avenue: a clean portal, already settled, nothing mid-flight
  leaving = false; html.classList.remove('leaving');
  canvas.style.visibility = '';
  if (cosmos) { cosmos.resetWarp(); cosmos.start(); setHover(-1); }
});

/* ---------- touch screens: no hover, so the bodies take turns, unevenly ---------- */
let spot = 0, spotK = -1;
function startSpotlight() {
  stopSpotlight();
  const next = () => {
    spot = setTimeout(() => {
      if (!leaving && !document.hidden) { spotK = spotK >= 2 ? -1 : spotK + 1; setHover(spotK); }
      next();
    }, spotK === -1 ? rnd(2200, 3200) : rnd(3600, 5200));
  };
  next();
}
function stopSpotlight() { clearTimeout(spot); spot = 0; }

/* ---------- wiring ---------- */
routes.forEach((a, k) => {
  a.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') setHover(k); });
  a.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') setHover(-1); });
  a.addEventListener('focus', () => setHover(k));
  a.addEventListener('blur', () => setHover(-1));
  a.addEventListener('click', e => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button > 0) return;
    e.preventDefault(); e.stopPropagation();
    enter(k, e);
  });
});

/* ---------- the still version (no WebGL, or reduced motion) ---------- */
let flatCards = null;
function drawFlat() {
  const w = innerWidth, h = innerHeight, dpr = Math.min(devicePixelRatio || 1, 2);
  canvas.width = w * dpr; canvas.height = h * dpr;
  const ctx = canvas.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, w, h);
  const P = makeProjector(L, w, h);
  ctx.globalCompositeOperation = 'lighter';
  let s = 3;
  const r1 = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 900; i++) {
    const p = P([(r1() - 0.5) * L.field[0], (r1() - 0.5) * L.field[1], -46 + r1() * 50]);
    ctx.fillStyle = `rgba(255,243,225,${(0.15 + Math.pow(r1(), 3) * 0.7).toFixed(3)})`;
    ctx.fillRect(p.x, p.y, 1.1, 1.1);
  }
  // the path: one continuous thread, amber to pink to blue, with a soft glow around it
  const pts = L.path.map(P);
  const grad = ctx.createLinearGradient(pts[0].x, pts[0].y, pts[47].x, pts[47].y);
  grad.addColorStop(0.15, 'rgb(242,168,66)'); grad.addColorStop(0.5, 'rgb(242,31,133)'); grad.addColorStop(0.85, 'rgb(87,120,255)');
  const stroke = (w, a, blur) => {
    ctx.save(); ctx.globalAlpha = a; ctx.strokeStyle = grad; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.shadowColor = 'rgba(255,200,220,.6)'; ctx.shadowBlur = blur;
    ctx.beginPath(); pts.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y))); ctx.stroke(); ctx.restore();
  };
  stroke(7, 0.08, 18); stroke(1.3, 0.75, 6);
  const glows = ['232,163,61', '224,0,115', '76,111,255'];
  KEYS.forEach((_, k) => {
    const C = L.centers[k], R = L.radii[k], pc = P(C);
    const g = ctx.createRadialGradient(pc.x, pc.y, 0, pc.x, pc.y, R * pc.s * 1.9);
    g.addColorStop(0, `rgba(${glows[k]},.22)`); g.addColorStop(1, `rgba(${glows[k]},0)`);
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(pc.x, pc.y, R * pc.s * 1.9, 0, 7); ctx.fill();
    bodyPoints(k, L.mobile ? 3200 : 5200).forEach(q => {
      const p = P([C[0] + q.p[0] * R, C[1] + q.p[1] * R, C[2] + q.p[2] * R]);
      ctx.fillStyle = `rgba(${q.c.map(v => Math.round(v * 255)).join(',')},${Math.min(1, q.a * 0.55).toFixed(3)})`;
      const z = 1.4 * (p.s / 60);
      ctx.fillRect(p.x - z / 2, p.y - z / 2, z, z);
    });
  });
  ctx.globalCompositeOperation = 'source-over';
  return P;
}
function buildFlatCards() {
  const host = $('#flatcards');
  flatCards = KEYS.map(key => {
    const g = document.createElement('div');
    g.className = 'cardset';
    PHOTOS[key].forEach(ph => {
      const im = new Image();
      im.src = ph.src; im.alt = ''; im.decoding = 'async'; im.loading = 'lazy';
      im.style.aspectRatio = Math.min(1.6, Math.max(0.72, ph.ar));
      g.appendChild(im);
    });
    host.appendChild(g);
    return g;
  });
}
function placeFlatCards(P) {
  flatCards.forEach((g, k) => {
    const slots = photoSlots(L, k, g.children.length), C = L.centers[k];
    [...g.children].forEach((im, i) => {
      const f = slots[i].fan;
      const p = P([C[0] + f[0], C[1] + f[1], C[2] + f[2]]);
      im.style.height = ((L.mobile ? 0.66 : 0.92) * p.s).toFixed(0) + 'px';
      im.style.transform = `translate(-50%,-50%) translate(${p.x.toFixed(0)}px,${p.y.toFixed(0)}px)`;
    });
  });
}
function startFlat() {
  mode = 'flat';
  if (cosmosTried) { const c2 = canvas.cloneNode(); canvas.replaceWith(c2); canvas = c2; }
  html.classList.add('flat');
  html.classList.remove('intro');
  buildFlatCards();
  const relay = () => {
    L = layout(innerWidth, innerHeight);
    const P = drawFlat();
    place(k => { const c = P(L.centers[k]); return { x: c.x, y: c.y, r: L.radii[k] * c.s }; });
    placeFlatCards(P);
  };
  relay();
  addEventListener('resize', relay);
  routes.forEach(a => { a.classList.add('shown'); a.setAttribute('data-solid', ''); a.querySelector('.label').setAttribute('data-solid', ''); });
  settled = true;
  html.classList.add('docked', 'settled');
  requestAnimationFrame(() => html.classList.add('lit'));
  meterAlone();
  if (TAA.voices) TAA.voices.mount($('#voices'), { avenue: 'all', max: L.mobile ? 1 : 2, every: 5200, life: 10500 });
}

/* ---------- start ---------- */
async function startCosmos() {
  cosmosTried = true;
  const { createCosmos } = await import('./cosmos.js');
  try { await Promise.race([document.fonts.load('800 100px Archivo'), new Promise(r => setTimeout(r, 1800))]); } catch (e) {}
  cosmos = await createCosmos(canvas, L, {});
  mode = 'gl';
  html.classList.add('gl');
  const meter = meterFromBeat();
  cosmos.onFrame(() => {
    place(k => cosmos.bodyScreen(k));
    liveVoices.forEach(placeVoice);
    meter();
  });
  cosmos.start();

  sound = createSound({ onPluck: g => cosmos && cosmos.pulse(0.35 * g) });
  const sb = $('#sound');
  sb.hidden = false;
  sb.addEventListener('click', async () => {
    if (sound.on) { sound.disable(); sb.setAttribute('aria-pressed', 'false'); sb.querySelector('.state').textContent = 'Sound off'; }
    else { await sound.enable(); sb.setAttribute('aria-pressed', 'true'); sb.querySelector('.state').textContent = 'Sound on'; }
  });

  const rp = $('#replay');
  rp.hidden = false;
  rp.addEventListener('click', () => { intro(); try { history.replaceState(null, '', location.pathname + '?intro'); } catch (e) {} });
  $('#skip').addEventListener('click', skip);
  addEventListener('keydown', e => {
    if (settled) return;
    if (e.key === 'Tab' || e.metaKey || e.ctrlKey || e.altKey) return;
    skip();
  });
  addEventListener('pointerdown', e => {
    if (settled || e.target.closest('.bar, #taa-avenues')) return;
    skip();
  });

  let rt = 0;
  addEventListener('resize', () => {
    clearTimeout(rt);
    rt = setTimeout(() => { L = layout(innerWidth, innerHeight); cosmos.relayout(L); hushVoices(); }, 120);
  });

  if (forced || !seen) intro(); else arrive();
}

function hasWebGL2() {
  try { const c = document.createElement('canvas'); return !!c.getContext('webgl2'); } catch (e) { return false; }
}

if (reduce || !hasWebGL2()) startFlat();
else startCosmos().catch(err => { console.warn('Cosmos unavailable, showing the still version.', err); clearTimers(); startFlat(); });
