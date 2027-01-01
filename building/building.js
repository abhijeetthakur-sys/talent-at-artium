/* =====================================================================
   The Talent building. Outside: the building at the visitor's own time of
   day, with real neon signs (the avenues' real logos) that light at dusk.
   Click a sign or a window: the camera dives in, and the room offers its
   ways into that avenue's site (handed over with TAA.go, avenues.js).
   Layout and links: scene.js. The living photo: photo.js. Drawn stand-ins
   (only if the photos fail): art.js.
   ===================================================================== */

import { W, H, OUTSIDE, ORDER, ROOMS } from './scene.js';
import { outsideSVG, roomSVG } from './art.js';
import { photoLayer } from './photo.js';

const TAA = window.TAA;
const A = (k) => TAA.byKey[k];
const $ = (s) => document.querySelector(s);
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const slug = (s) => s.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const norm = (s) => s.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const count = (n) => { try { TAA.count && TAA.count(n); } catch (e) {} };
const ARROW = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';
const LENS = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/></svg>';

const outside = $('#outside'), viewport = $('#viewport'), world = $('#world');
const room = $('#room'), panel = $('#panel'), tip = $('#tip');

/* ---------------- time of day ---------------- */
const PHASES = ['morning', 'afternoon', 'evening', 'night'];
const LIT = (p) => p === 'evening' || p === 'night';
function autoPhase(d = new Date()) {
  const h = d.getHours() + d.getMinutes() / 60;
  if (h >= 5 && h < 11) return 'morning';
  if (h >= 11 && h < 17) return 'afternoon';
  if (h >= 17 && h < 19.5) return 'evening';
  return 'night';
}
let mode = 'auto', phase = null;
function wanted() {
  const a = autoPhase();
  if (mode === 'day') return LIT(a) ? 'afternoon' : a;
  if (mode === 'night') return a === 'evening' ? 'evening' : 'night';
  return a;
}
const HELLO = {
  morning: 'Good morning. ATDP, unMute, Originals and The Stage, under one roof. Step into any room.',
  afternoon: 'Good afternoon. ATDP, unMute, Originals and The Stage, under one roof. Step into any room.',
  evening: 'Good evening. ATDP, unMute, Originals and The Stage, under one roof. The signs are coming on.',
  night: 'ATDP, unMute, Originals and The Stage, under one roof. The signs are on: step into any room.'
};
function setPhase(p) {
  if (p === phase) return;
  const wasLit = phase && LIT(phase);
  phase = p;
  outside.dataset.phase = p;
  outside.classList.toggle('lit', LIT(p));
  $('#hello').textContent = HELLO[p];
  $('#time').classList.toggle('night', LIT(p));
  document.querySelectorAll('#time button').forEach((b) => b.setAttribute('aria-pressed', String((b.dataset.t === 'night') === LIT(p))));
  if (LIT(p) && !wasLit) ignite();
  if (!LIT(p)) [signs.roof, ...ORDER.map((k) => signs[k])].forEach((s) => s && s.classList.remove('ignite', 'buzz'));   // by day the neon is off (the ignite animation would hold its glow)
  showPhoto();
}
document.querySelectorAll('#time button').forEach((b) => b.addEventListener('click', () => {
  const want = b.dataset.t;
  // choosing what the clock already says goes back to following the clock
  mode = (want === 'night') === LIT(autoPhase()) ? 'auto' : want;
  setPhase(wanted());
  count('building/time-' + want);
}));
setInterval(() => { if (mode === 'auto') setPhase(wanted()); }, 60000);

/* ---------------- the photos: one camera, four times of day ---------------- */
const photo = photoLayer($('#photos'), { photos: OUTSIDE.photos, lake: OUTSIDE.lake, W, H, reduce, onAny: () => showPhoto() });
function showPhoto() {
  if (!phase) return;
  const p = photo.show(phase);
  outside.classList.toggle('has-photo', !!p);
  const bd = $('#backdrop');
  if (p) { bd.style.backgroundImage = `url("${OUTSIDE.photos[p]}")`; bd.classList.add('on'); } else bd.classList.remove('on');
}
// nothing floats on black: the signs and lights appear with the photo they belong to
photo.ready.then(() => outside.classList.add('ready'));
setTimeout(() => outside.classList.add('ready'), 3200);
// the drawn building stands in only if no photo has come within a few seconds
setTimeout(() => { if (!photo.has()) $('#art').innerHTML = outsideSVG(); }, 3000);

/* ---------------- signs ---------------- */
function logo(k, h, w = h * 3) {
  const a = A(k);
  if (k === 'unmute') return a.svg;
  if (k === 'stage') return `<span class="word" style="font-size:${Math.min(h * 0.46, w * 0.098).toFixed(1)}px">${esc(a.name)}</span>`;
  return `<img src="${a.logo}" alt="" decoding="async">`;
}
const dist = (p, q) => Math.hypot(q[0] - p[0], q[1] - p[1]);
const quadSize = (q) => [(dist(q[0], q[1]) + dist(q[3], q[2])) / 2, (dist(q[0], q[3]) + dist(q[1], q[2])) / 2];
// a sign: the real logo set onto the photo's blank board (or standing on a roof), in perspective
function sign(k, q, cls = '', inner) {
  const [w, h] = quadSize(q);
  const el = document.createElement(cls ? 'div' : 'button');
  el.className = `sign s-${k} ${cls}`;
  el.style.cssText = `width:${w.toFixed(1)}px;height:${h.toFixed(1)}px;transform:${quadMatrix(w, h, q)};--c:${A(k).color}`;
  el.innerHTML = `<span class="spill"></span><span class="tube">${inner || logo(k, h, w)}</span>`;
  if (!cls) { el.type = 'button'; el.dataset.room = k; el.setAttribute('aria-label', `${A(k).name}: ${ROOMS[k].name}. Step inside`); }
  return el;
}
const signs = {}, glows = {};
function buildOutside() {
  const rq = OUTSIDE.roof.q, rh = quadSize(rq)[1];
  const roof = sign('talent', rq, 'roof', `<img src="${A('talent').logo}" alt=""><span class="stack"><b style="font-size:${(rh * 0.46).toFixed(1)}px">TALENT</b><span style="font-size:${(rh * 0.17).toFixed(1)}px">at Artium Academy</span></span>`);
  roof.style.setProperty('--c', '#FFD9A8');
  $('#signs').appendChild(roof);
  signs.roof = roof;
  ORDER.forEach((k) => {
    const { sign: sg, window: wb } = OUTSIDE.rooms[k];
    const g = document.createElement('div');
    g.className = 'glow win';
    g.style.cssText = `left:${wb.x - 24}px;top:${wb.y - 18}px;width:${wb.w + 48}px;height:${wb.h + 36}px;--c:${A(k).color}`;
    $('#lights').appendChild(g); glows[k] = g;
    if (OUTSIDE.rooms[k].water) {   // the neon on the water: a broken streak of its colour, never a readable mirror image
      const wt = OUTSIDE.rooms[k].water, st = document.createElement('div');
      st.className = 'streak';
      st.style.cssText = `left:${wt.x - wt.w / 2}px;top:${wt.y}px;width:${wt.w}px;height:${wt.h}px;--c:${A(k).color}`;
      $('#lights').appendChild(st);
    }
    const hit = document.createElement('button');
    hit.className = 'hit'; hit.type = 'button'; hit.tabIndex = -1; hit.dataset.room = k;
    hit.setAttribute('aria-hidden', 'true');
    hit.style.cssText = `left:${wb.x - 8}px;top:${wb.y - 8}px;width:${wb.w + 16}px;height:${wb.h + 16}px`;
    $('#signs').appendChild(hit);
    const sEl = sign(k, sg.q, '');
    $('#signs').appendChild(sEl); signs[k] = sEl;
  });
  // the dock: the same four rooms, for keyboards, phones and anyone who'd rather not hunt
  $('#rooms').innerHTML = ORDER.map((k) => `<button type="button" data-room="${k}" style="--c:${A(k).color}"><i></i><span><b>${esc(A(k).name)}</b><small>${esc(ROOMS[k].name)}</small></span></button>`).join('');
  document.querySelectorAll('[data-room]').forEach((el) => {
    const k = el.dataset.room;
    el.addEventListener('pointerenter', () => hot(k, true, el));
    el.addEventListener('pointerleave', () => hot(k, false));
    el.addEventListener('focus', () => hot(k, true, el));
    el.addEventListener('blur', () => hot(k, false));
    el.addEventListener('click', (e) => { if (dragged) return; enter(k, e); });
  });
}
function hot(k, on, from) {
  signs[k].classList.toggle('hot', on);
  glows[k].classList.toggle('hot', on);
  document.querySelector(`#rooms [data-room="${k}"]`).classList.toggle('hot', on);
  if (!on || !matchMedia('(hover: hover)').matches) { tip.classList.remove('on'); return; }
  const r = signs[k].getBoundingClientRect();
  tip.innerHTML = `<em>${esc(A(k).verb)} · ${esc(A(k).name)}</em>${esc(ROOMS[k].name)}. Step inside`;
  tip.style.left = clamp(r.left + r.width / 2, 120, innerWidth - 120) + 'px';
  tip.style.top = Math.max(60, r.top - 58) + 'px';
  tip.classList.add('on');
}
function ignite() {
  if (reduce) return;
  [signs.roof, ...ORDER.map((k) => signs[k])].forEach((s, i) => {
    s.classList.remove('ignite'); void s.offsetWidth;
    s.style.setProperty('--d', (0.25 + i * 0.32 + Math.random() * 0.25).toFixed(2) + 's');
    s.classList.add('ignite');
  });
}
(function buzz() {   // now and then one tube stutters, as old neon does
  setTimeout(() => {
    if (phase && LIT(phase) && !reduce && room.hidden) {
      const s = signs[ORDER[Math.floor(Math.random() * ORDER.length)]];
      s.classList.remove('ignite'); s.classList.add('buzz');
      setTimeout(() => s.classList.remove('buzz'), 600);
    }
    buzz();
  }, 9000 + Math.random() * 12000);
})();

/* ---------------- fitting the 1600 x 900 stage to the screen ---------------- */
let s = 1, tx = 0, ty = 0, pan = null, mx = 0, my = 0, px = 0, py = 0;
function fit() {
  const vw = innerWidth, vh = innerHeight;
  const portrait = vw / vh < 1;
  s = portrait ? Math.max(vw / 1180, (vh * 0.6) / H) : Math.max(vw / W, vh / H) * 1.02;
  const ww = W * s, hh = H * s;
  const minX = vw - ww;
  tx = pan == null ? (portrait ? vw / 2 - 800 * s : minX / 2) : clamp(pan, minX, 0);
  ty = portrait ? (vh - hh) / 2 - vh * 0.02 : (vh - hh) * 0.35;
  place();
  photo.size(s);
  fitRoom();
}
function place() { world.style.transform = `translate(${(tx + px).toFixed(1)}px,${(ty + py).toFixed(1)}px) scale(${s})`; }
addEventListener('resize', fit);

// a slow camera: it follows the pointer a little, never on rails
if (!reduce) {
  addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') { mx = e.clientX / innerWidth - 0.5; my = e.clientY / innerHeight - 0.5; } });
  (function drift(t) {
    const wob = Math.sin(t / 5200) * 3, wob2 = Math.cos(t / 7100) * 2;
    px += (-mx * 14 + wob - px) * 0.05; py += (-my * 8 + wob2 - py) * 0.05;
    if (room.hidden) place(); else placeRoom();
    requestAnimationFrame(drift);
  })(0);
}

// on a phone the building is wider than the screen: drag to look along it
let dragged = false;
(function drag() {
  let x0 = null, t0 = 0;
  viewport.addEventListener('pointerdown', (e) => { if (W * s <= innerWidth + 2) return; x0 = e.clientX; t0 = tx; dragged = false; });
  addEventListener('pointermove', (e) => {
    if (x0 == null) return;
    const d = e.clientX - x0;
    if (Math.abs(d) > 6) dragged = true;
    if (dragged) { pan = t0 + d; tx = clamp(pan, innerWidth - W * s, 0); place(); }
  });
  addEventListener('pointerup', () => { x0 = null; setTimeout(() => { dragged = false; }, 0); });
})();

/* ---------------- going in ----------------
   One continuous move: the camera flies at the room's window, and as the window fills
   the screen the room is already there, still drifting in. Nothing blurs (Safari stalls
   on filters over a scaled photo) and the room photos are loaded before anyone clicks. */
const roomPics = {};
function roomPic(k) {
  if (!roomPics[k]) {
    const im = new Image();
    im.decoding = 'async';
    im.src = ROOMS[k].photo;
    roomPics[k] = { im, ready: (im.decode ? im.decode() : new Promise((r) => { im.onload = r; })).then(() => im).catch(() => null) };
  }
  return roomPics[k];
}
function preloadRooms() { ORDER.forEach((k, i) => setTimeout(() => roomPic(k), i * 250)); }

let inRoom = null, busy = false, peek = null;
const DIVE = 1250;   // ms: the glide to the window; the room shows through the glass on the way
// the camera's move: bring the window to the middle of the screen and fill the screen with it
function toWindow(k) {
  const b = OUTSIDE.rooms[k].window, vw = innerWidth, vh = innerHeight;
  const cx = tx + px + (b.x + b.w / 2) * s, cy = ty + py + (b.y + b.h / 2) * s;
  const z = clamp(Math.max(vw / (b.w * s), vh / (b.h * s)) * 1.04, 2, 11);
  return `translate(${(vw / 2 - z * cx).toFixed(1)}px,${(vh / 2 - z * cy).toFixed(1)}px) scale(${z.toFixed(3)})`;
}
// the room, seen through its own window: it lives in the outside's world, so it grows with the move
function makePeek(k, on) {
  if (peek) peek.remove();
  const b = OUTSIDE.rooms[k].window;
  peek = document.createElement('div');
  peek.className = 'peek' + (on ? ' on' : '');
  peek.style.cssText = `left:${b.x}px;top:${b.y}px;width:${b.w}px;height:${b.h}px;background-image:url("${ROOMS[k].photo}");--c:${A(k).color}`;
  $('#lights').appendChild(peek);
  return peek;
}
async function enter(k, ev, push = true) {
  if (inRoom || busy) return;
  inRoom = k; busy = true;
  hot(k, false);
  count('building/enter-' + k);
  if (push) history.pushState({ room: k }, '', '#' + k);
  const pic = roomPic(k);
  if (reduce || !ev) {
    await Promise.race([pic.ready, new Promise((r) => setTimeout(r, 1200))]);
    await buildRoom(k); show(false); busy = false; return;
  }
  await Promise.race([pic.ready, new Promise((r) => setTimeout(r, 900))]);
  makePeek(k);
  outside.classList.add('going');
  glows[k].classList.add('hot');
  viewport.classList.remove('returning');
  viewport.style.transformOrigin = '0 0';
  void viewport.offsetWidth;
  viewport.classList.add('diving');
  viewport.style.transform = toWindow(k);
  requestAnimationFrame(() => peek && peek.classList.add('on'));
  const built = buildRoom(k);
  await Promise.all([built, new Promise((r) => setTimeout(r, DIVE * 0.86))]);
  show(true);
  busy = false;
}
function show(moving) {
  room.hidden = false;
  outside.inert = true;
  room.classList.toggle('still', !moving);
  fitRoom();
  requestAnimationFrame(() => requestAnimationFrame(() => room.classList.add('on')));
  setTimeout(() => {
    photo.stop();
    viewport.classList.remove('diving'); viewport.style.transform = '';
    outside.classList.remove('going');
    if (peek) { peek.remove(); peek = null; }
    ORDER.forEach((k) => glows[k].classList.remove('hot'));
  }, 700);
  setTimeout(() => { const f = room.querySelector(innerWidth < 720 ? '.opts a' : '.lettering a'); f && f.focus({ preventScroll: true }); }, 450);
}
function leave() {
  if (!inRoom) return;
  const k = inRoom; inRoom = null;
  room.classList.remove('on');
  room.classList.add('leaving');
  outside.inert = false;
  photo.start();
  if (!reduce) {
    // back out through the same window: the room shrinks back into its glass, and the building comes round it
    makePeek(k, true);
    viewport.classList.remove('diving', 'returning');
    viewport.style.transformOrigin = '0 0';
    viewport.style.transform = toWindow(k);
    void viewport.offsetWidth;
    viewport.classList.add('returning');
    viewport.style.transform = '';
    requestAnimationFrame(() => peek && peek.classList.remove('on'));
    setTimeout(() => { if (peek && !inRoom) { peek.remove(); peek = null; } }, 1300);
  }
  setTimeout(() => { if (!inRoom) { room.hidden = true; room.classList.remove('leaving'); } }, 500);
  setTimeout(() => { const d = document.querySelector(`#rooms [data-room="${k}"]`); d && d.focus({ preventScroll: true }); }, 120);
}
// arriving from an avenue's "Outside" button: start at that room's window and pull back
function arriveFrom(k) {
  if (reduce || !OUTSIDE.rooms[k]) return;
  // the visitor was in this room: start inside its window and step back out to the building
  makePeek(k, true);
  viewport.style.transformOrigin = '0 0';
  viewport.style.transform = toWindow(k);
  void viewport.offsetWidth;
  Promise.race([photo.ready, new Promise((r) => setTimeout(r, 1600))]).then(() => requestAnimationFrame(() => {
    viewport.classList.add('returning', 'slow');
    viewport.style.transform = '';
    requestAnimationFrame(() => peek && peek.classList.remove('on'));
    setTimeout(() => { viewport.classList.remove('returning', 'slow'); if (peek && !inRoom) { peek.remove(); peek = null; } }, 2600);
  }));
}
$('#back').addEventListener('click', () => { if (history.state && history.state.room) history.back(); else { leave(); history.replaceState(null, '', location.pathname + location.search); } });
addEventListener('keydown', (e) => { if (e.key === 'Escape' && inRoom && !e.target.closest('.find')) $('#back').click(); });
addEventListener('popstate', () => {
  const k = location.hash.slice(1);
  if (ROOMS[k]) { if (inRoom !== k) { if (inRoom) leave(); setTimeout(() => enter(k, null, false), inRoom ? 720 : 0); } }
  else if (inRoom) leave();
});

/* ---------------- a room ---------------- */
let rs = 1;
function fitRoom() {
  const vw = innerWidth, vh = innerHeight;
  rs = Math.max(vw / W, vh / H);
  const rw = $('#rworld');
  // on a phone, look straight at the back wall (its sign and photos); the panel sits below
  const x = vw < 720 ? clamp(vw / 2 - 800 * rs, vw - W * rs, 0) : (vw - W * rs) / 2;
  rbase = [x, (vh - H * rs) / 2];
  placeRoom();
}
let rbase = [0, 0];
function placeRoom() { $('#rworld').style.transform = `translate(${(rbase[0] + px * 0.8).toFixed(1)}px,${(rbase[1] + py * 0.8).toFixed(1)}px) scale(${rs * 1.015})`; }
function quadMatrix(w, h, q) {   // maps a w x h box onto four corners (TL, TR, BR, BL)
  const [[x0, y0], [x1, y1], [x2, y2], [x3, y3]] = q;
  const dx1 = x1 - x2, dx2 = x3 - x2, dy1 = y1 - y2, dy2 = y3 - y2;
  const sx = x0 - x1 + x2 - x3, sy = y0 - y1 + y2 - y3;
  const den = dx1 * dy2 - dx2 * dy1;
  const g = (sx * dy2 - dx2 * sy) / den, hh = (dx1 * sy - sx * dy1) / den;
  const a = x1 - x0 + g * x1, b = x3 - x0 + hh * x3, d = y1 - y0 + g * y1, e = y3 - y0 + hh * y3;
  return `matrix3d(${a / w},${d / w},0,${g / w},${b / h},${e / h},0,${hh / h},0,0,1,0,${x0},${y0},0,1)`;
}
async function buildRoom(k) {
  const r = ROOMS[k], a = A(k);
  room.style.setProperty('--c', a.color);
  const art = $('#rart');
  const im = await roomPic(k).ready;
  art.innerHTML = '';
  if (im) { const show = im.cloneNode(); show.className = 'rphoto'; show.alt = ''; art.appendChild(show); }
  else art.innerHTML = roomSVG(k);

  // the ways in, lettered on the wall under the sign: painted on brick (the paint takes the
  // brick's texture and light), or white vinyl on the studio's booth glass
  const url = (go) => (go ? new URL(go, a.url).href : a.url);
  const wl = $('#rwall'), wr = r.wall;
  wl.innerHTML = '';
  const lines = r.options.map((o) => `<a href="${url(o.go)}" data-go="${o.go || ''}" data-count="building/${k}/${slug(o.label)}"${wr.glass ? "" : ` title="${esc(o.sub)}"`}><b>${esc(o.label)}</b><small>${esc(o.sub)}</small></a>`).join('');
  const box = `left:${wr.x}px;top:${wr.y}px;width:${wr.w}px;height:${wr.h}px`;
  const paint = document.createElement('nav');
  paint.className = 'lettering ' + (wr.glass ? 'glass' : 'paint');
  paint.setAttribute('aria-label', 'Ways into ' + a.name);
  paint.style.cssText = box;
  paint.innerHTML = lines;
  wl.appendChild(paint);
  if (!wr.glass) {   // the same letters again, cut from the wall photo and multiplied over the paint
    const tex = document.createElement('div');
    tex.className = 'lettering tex'; tex.setAttribute('aria-hidden', 'true');
    tex.style.cssText = `${box};background-image:url("${r.photo}");background-position:${-wr.x}px ${-wr.y}px`;
    tex.innerHTML = lines.replace(/<a [^>]*>/g, '<span>').replace(/<\/a>/g, '</span>');
    wl.appendChild(tex);
    const twins = tex.children;
    [...paint.children].forEach((el, i) => {
      const on = () => twins[i].classList.add('hot'), off = () => twins[i].classList.remove('hot');
      el.addEventListener('pointerenter', on); el.addEventListener('pointerleave', off);
      el.addEventListener('focus', on); el.addEventListener('blur', off);
    });
  }
  (r.infront || []).forEach((poly) => {   // what stands in front of the wall, cut from the room photo itself
    const o = document.createElement('div');
    o.className = 'infront';
    o.style.cssText = `background-image:url("${r.photo}");clip-path:polygon(${poly.map(([x, y]) => x + 'px ' + y + 'px').join(',')})`;
    wl.appendChild(o);
  });
  $('#rsign').innerHTML = '';
  $('#rsign').appendChild(sign(k, r.sign, 'in'));

  panel.innerHTML = `
    <p class="kick"><i></i>${esc(a.verb)} · ${esc(a.label || a.name)}</p>
    <h2 id="rm-title">${esc(r.name)}</h2>
    <p class="line">${esc(a.line)}</p>
    <ul class="opts">${r.options.map((o) => `<li><a href="${url(o.go)}" data-go="${o.go || ''}" data-count="building/${k}/${slug(o.label)}"><span><b>${esc(o.label)}</b><small>${esc(o.sub)}</small></span>${ARROW}</a></li>`).join('')}</ul>
    ${r.search ? `<div class="find">${LENS}<input type="text" role="combobox" aria-expanded="false" aria-controls="res" aria-autocomplete="list" aria-label="Search ${esc(a.name)}" placeholder="${r.search === 'originals' ? 'Find a song or an artist' : 'Find an artist or a song'}" autocomplete="off" spellcheck="false"><ul class="res" id="res" role="listbox"></ul></div>` : ''}`;
  room.querySelectorAll('.opts a, .lettering a').forEach((el) => el.addEventListener('click', (e) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button === 1) return;
    e.preventDefault();
    TAA.go(k, e, el.dataset.go ? el.href : undefined);
  }));
  if (r.search) search(k, r.search);
}

/* ---------------- search, in the rooms that have a catalogue ---------------- */
const loaded = {};
function load(src) {
  return loaded[src] || (loaded[src] = new Promise((ok, no) => { const sc = document.createElement('script'); sc.src = src; sc.onload = ok; sc.onerror = no; document.head.appendChild(sc); }));
}
async function catalogue(kind) {
  const a = A(kind);
  if (kind === 'originals') {
    await load('../originals/releases.js');
    const songs = (window.ORIGINALS && window.ORIGINALS.songs) || [];
    const leads = [...new Set(songs.filter((x) => x.lead && !x.many).map((x) => x.lead))];
    return [
      ...songs.map((x) => ({ t: x.title, s: (x.many ? 'Many voices' : x.lead) + ' · ' + x.language, img: '../' + (x.thumb || x.art), href: a.url + 'records/#' + x.id })),
      ...leads.map((n) => ({ t: n, s: 'Artist on the label', href: a.url + '#p/' + slug(n) }))
    ];
  }
  await load('https://artiumunmute.vercel.app/data.js');
  const U = window.UNMUTE || { artists: [], editions: [] };
  const city = (id) => (U.editions.find((e) => e.id === id) || {}).city;
  const page = (x) => a.url + 'artist/index.html?a=' + x.slug;
  return [
    ...U.artists.map((x) => ({ t: x.name, s: [x.does, city(x.ed) && 'unMute ' + city(x.ed)].filter(Boolean).join(', '), href: page(x) })),
    ...U.artists.flatMap((x) => (x.songs || []).map((song) => ({ t: song, s: 'Sung by ' + x.name, href: page(x) })))
  ];
}
function search(k, kind) {
  const input = panel.querySelector('.find input'), list = panel.querySelector('.res');
  let items = null, hits = [], sel = -1;
  let asked = false;
  const prime = () => {
    if (asked) return; asked = true;
    catalogue(kind).then((x) => { items = x.map((i) => ({ ...i, n: norm(i.t + ' ' + i.s) })); run(); })
      .catch(() => { list.innerHTML = '<li class="none">Search is resting. Step into the site instead.</li>'; });
  };
  ['focus', 'pointerdown', 'input'].forEach((ev) => input.addEventListener(ev, prime));
  const run = () => {
    const q = norm(input.value.trim());
    if (!q || !items) { list.innerHTML = ''; input.setAttribute('aria-expanded', 'false'); return; }
    const words = q.split(/\s+/);
    hits = items.filter((i) => words.every((w) => i.n.includes(w)))
      .sort((a, b) => (norm(b.t).startsWith(q) - norm(a.t).startsWith(q)) || a.t.localeCompare(b.t)).slice(0, 7);
    sel = hits.length ? 0 : -1;
    list.innerHTML = hits.length ? hits.map((h, i) => `<li><a href="${h.href}" role="option" id="o${i}" aria-selected="${i === sel}">${h.img ? `<img src="${h.img}" alt="" loading="lazy">` : `<span class="dot">${esc(h.t[0])}</span>`}<span><b>${esc(h.t)}</b><small>${esc(h.s)}</small></span></a></li>`).join('') : '<li class="none">Nothing by that name yet.</li>';
    input.setAttribute('aria-expanded', String(!!hits.length));
    list.querySelectorAll('a').forEach((el, i) => el.addEventListener('click', (e) => { if (e.metaKey || e.ctrlKey) return; e.preventDefault(); count(`building/${k}/search-pick`); TAA.go(k, e, hits[i].href); }));
  };
  const mark = () => list.querySelectorAll('a').forEach((el, i) => { el.setAttribute('aria-selected', String(i === sel)); if (i === sel) input.setAttribute('aria-activedescendant', el.id); });
  input.addEventListener('input', run);
  input.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown' && hits.length) { e.preventDefault(); sel = (sel + 1) % hits.length; mark(); }
    else if (e.key === 'ArrowUp' && hits.length) { e.preventDefault(); sel = (sel - 1 + hits.length) % hits.length; mark(); }
    else if (e.key === 'Enter' && sel >= 0) { e.preventDefault(); count(`building/${k}/search-pick`); TAA.go(k, null, hits[sel].href); }
    else if (e.key === 'Escape') { if (input.value) { input.value = ''; run(); } else input.blur(); }
  });
}

/* ---------------- start ---------------- */
buildOutside();
fit();
setPhase(wanted());
photo.start();
const first = location.hash.slice(1);
const from = new URLSearchParams(location.search).get('from');
if (ROOMS[first]) enter(first, null, false);
else if (from) { arriveFrom(from); history.replaceState(null, '', location.pathname + location.hash); }
// the rooms' photos load quietly once the outside is up, so stepping in never waits
(window.requestIdleCallback || ((f) => setTimeout(f, 1200)))(preloadRooms, { timeout: 2500 });
