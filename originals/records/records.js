/* =====================================================================
   Artium Originals, on record.
   Every release as a real record, newest first, drawn in 3D (Three.js): black vinyl with
   grooves that catch the light in a long streak, the release's own artwork on the label,
   soft shadows, a turntable in the corner. Scroll, drag or use the arrow keys along the
   shelf; the record in front is described on the left. Play lifts it onto the turntable,
   the arm swings over, and the official player starts (YouTube, or Spotify where there is
   no video), visible while it plays. Sleeves: the same shelf as a stack of whole covers.
   All songs ("/"): the full list with search. Deep links: records/#<song-id>.
   Data: ../releases.js (never hand-edit it). House rules: no years or counts on show.
   ===================================================================== */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const $ = (s) => document.querySelector(s);
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const norm = (s) => String(s || '').normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const count = (n) => { try { window.TAA && TAA.count && TAA.count(n); } catch (e) {} };
const UP = '../../';

const SONGS = ((window.ORIGINALS && window.ORIGINALS.songs) || []).slice()
  .sort((a, b) => String(b.date).localeCompare(String(a.date)));
const N = SONGS.length;
const byId = {}; SONGS.forEach((s, i) => { byId[s.id] = i; });
const by = (s) => (s.many ? 'Many voices' : s.lead);

/* ---------- each release's colour, from its cover ---------- */
const rgb = (h) => { h = h.replace('#', ''); return [0, 2, 4].map((i) => parseInt(h.substr(i, 2), 16) / 255); };
function hsl(c) {
  const mx = Math.max(...c), mn = Math.min(...c), l = (mx + mn) / 2, d = mx - mn;
  const s = d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1));
  return { s, l };
}
SONGS.forEach((s) => {
  const cols = (s.colors || ['#7a5c8a']).map((h) => ({ h, x: hsl(rgb(h)) }));
  s._glow = cols.slice().sort((a, b) => b.x.s * (1 - Math.abs(b.x.l - 0.5) * 1.6) - a.x.s * (1 - Math.abs(a.x.l - 0.5) * 1.6))[0].h;
  s._base = cols[0].h;
});

/* =====================================================================
   THE SCENE
   ===================================================================== */
const stage = $('#stage');
let renderer;
try {
  renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  if (!renderer.getContext()) throw new Error('no context');
} catch (e) {
  document.body.classList.add('flat');   // no WebGL: the list is the page
  renderer = null;
}

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 100);
camera.position.set(0, 0.25, 7.2);
camera.lookAt(0, 0, 0);

const RAD = 1, THICK = 0.024, LAB = 0.38;
const shelf = [], sleeves = [];
let deck, deckRecord, arm, pivot;

if (renderer) {
  renderer.setPixelRatio(Math.min(1.75, devicePixelRatio || 1));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.VSMShadowMap;
  stage.appendChild(renderer.domElement);
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(studio(), 0.02).texture;
  renderer.setClearColor(0x000000, 0);   // the room itself (dark, one warm pool of light) is drawn in CSS behind the canvas

  // one soft key light from the front left, high: every record leaves a soft round shadow behind it
  const key = new THREE.DirectionalLight(0xfff6ec, 2.0);
  key.position.set(-3.5, 5.5, 7);
  key.target.position.set(0.5, -0.5, -2);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  Object.assign(key.shadow.camera, { left: -8, right: 8, top: 6, bottom: -6, near: 1, far: 25 });
  key.shadow.radius = 10; key.shadow.blurSamples = 20; key.shadow.bias = -0.0004;
  scene.add(key, key.target);
  scene.add(new THREE.HemisphereLight(0xfff1e6, 0x2a2220, 0.45));
  // a warm light from behind and above: it finds the records' edges and the sleeves' top corners against the dark
  const rim = new THREE.DirectionalLight(0xffd9b8, 1.4); rim.position.set(2.5, 5, -6); scene.add(rim);
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(80, 50), new THREE.ShadowMaterial({ opacity: 0.38 }));
  wall.position.z = -3.2; wall.receiveShadow = true;
  scene.add(wall);
}

/* ---------- what the records reflect: a dim photo studio with long softboxes ----------
   Polished black vinyl shows almost nothing but its lights. Long, bright strips in a dark
   room are what draw the white "bowtie" across a record as its grooves catch them. */
function studio() {
  const s = new THREE.Scene();
  const lit = (c, k) => new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), side: THREE.DoubleSide });
  const room = new THREE.Mesh(new THREE.BoxGeometry(40, 24, 40), lit(0x2a2826, 1));
  room.material.side = THREE.BackSide; s.add(room);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), lit(0x8d8781, 1));
  floor.rotation.x = -Math.PI / 2; floor.position.y = -11.9; s.add(floor);
  const box = (w, h, x, y, z, k) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), lit(0xffffff, k)); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
  box(22, 1.6, 0, 10, 6, 14);      // a long strip overhead, towards the camera
  box(1.4, 14, -12, 1, 7, 10);     // a tall softbox left
  box(1.0, 12, 13, 2, 2, 6);    // a thinner one right
  box(18, 7, 2, -1, 18, 0.9);     // broad, soft fill from behind the camera
  return s;
}

/* ---------- the vinyl: grooves as a normal map, their shine as an anisotropy map ---------- */
function grooveTextures(n = 1024) {
  const nc = document.createElement('canvas'), ac = document.createElement('canvas');
  nc.width = nc.height = ac.width = ac.height = n;
  const nx = nc.getContext('2d'), ax = ac.getContext('2d');
  const nd = nx.createImageData(n, n), ad = ax.createImageData(n, n);
  const gaps = [0.6, 0.71, 0.83];   // the quiet bands between tracks
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const u = ((x + 0.5) / n) * 2 - 1, v = -(((y + 0.5) / n) * 2 - 1), r = Math.hypot(u, v) || 1e-6;
    const ux = u / r, uy = v / r, o = (y * n + x) * 4;
    let amp = r > 0.45 && r < 0.975 ? 1 : 0;
    gaps.forEach((g) => { if (Math.abs(r - g) < 0.0035) amp = 0.25; });
    const ph = r * 420 + Math.sin(r * 57) * 0.6;
    const dh = Math.sin(ph) * 0.16 * amp + (r > 0.975 ? (r - 0.975) * 14 : 0);
    let Nx = -dh * ux, Ny = -dh * uy, Nz = 1; const L = Math.hypot(Nx, Ny, Nz); Nx /= L; Ny /= L; Nz /= L;
    nd.data[o] = (Nx * 0.5 + 0.5) * 255; nd.data[o + 1] = (Ny * 0.5 + 0.5) * 255; nd.data[o + 2] = (Nz * 0.5 + 0.5) * 255; nd.data[o + 3] = 255;
    // the grooves run round the record, so a light is smeared across them, out from the
    // centre: the roughness is stretched radially and each softbox draws a bowtie
    ad.data[o] = (ux * 0.5 + 0.5) * 255; ad.data[o + 1] = (uy * 0.5 + 0.5) * 255; ad.data[o + 2] = amp ? 255 : 90; ad.data[o + 3] = 255;
  }
  nx.putImageData(nd, 0, 0); ax.putImageData(ad, 0, 0);
  const tn = new THREE.CanvasTexture(nc), ta = new THREE.CanvasTexture(ac);
  [tn, ta].forEach((t) => { t.colorSpace = THREE.NoColorSpace; t.anisotropy = 8; });
  return { tn, ta };
}

let vinylMat, edgeMat, discGeo, labelGeo, holeMat, holeGeo;
function materials() {
  const { tn, ta } = grooveTextures();
  vinylMat = new THREE.MeshPhysicalMaterial({
    color: 0x020202, roughness: 0.24, metalness: 0, clearcoat: 0.35, clearcoatRoughness: 0.12, specularIntensity: 1,
    normalMap: tn, normalScale: new THREE.Vector2(0.25, 0.25), anisotropy: 1, anisotropyMap: ta, envMapIntensity: 1
  });
  edgeMat = new THREE.MeshPhysicalMaterial({ color: 0x050505, roughness: 0.35, clearcoat: 0.6, clearcoatRoughness: 0.2, envMapIntensity: 0.8 });
  discGeo = new THREE.CylinderGeometry(RAD, RAD, THICK, 160, 1);
  discGeo.rotateX(Math.PI / 2);
  labelGeo = new THREE.CircleGeometry(LAB, 96);
  holeGeo = new THREE.CylinderGeometry(0.026, 0.026, THICK * 1.06, 24); holeGeo.rotateX(Math.PI / 2);
  holeMat = new THREE.MeshBasicMaterial({ color: 0x0c0b0b });
}

/* ---------- the label: the release's artwork, printed round ---------- */
const imgCache = {};
const loadImg = (src) => imgCache[src] || (imgCache[src] = new Promise((ok) => { const i = new Image(); i.decoding = 'async'; i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src; }));
function labelCanvas(s, img, size) {
  const c = document.createElement('canvas'); c.width = c.height = size;
  const x = c.getContext('2d'), R = size / 2;
  x.fillStyle = s._glow; x.fillRect(0, 0, size, size);
  if (img) {   // the artwork fills the round label (a label is round: its corners go, as on a real record)
    const k = Math.max(size / img.naturalWidth, size / img.naturalHeight);
    const w = img.naturalWidth * k, h = img.naturalHeight * k;
    x.drawImage(img, R - w / 2, R - h / 2, w, h);
  }
  // a thin pressed ring at the edge, and the faint sheen of printed paper
  const g = x.createRadialGradient(R * 0.7, R * 0.55, 0, R, R, R);
  g.addColorStop(0, 'rgba(255,255,255,.07)'); g.addColorStop(1, 'rgba(0,0,0,.18)');
  x.fillStyle = g; x.fillRect(0, 0, size, size);
  x.strokeStyle = 'rgba(0,0,0,.35)'; x.lineWidth = size * 0.012;
  x.beginPath(); x.arc(R, R, R * 0.985, 0, Math.PI * 2); x.stroke();
  x.strokeStyle = 'rgba(255,255,255,.18)'; x.lineWidth = size * 0.004;
  x.beginPath(); x.arc(R, R, R * 0.16, 0, Math.PI * 2); x.stroke();
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}
function setLabel(rec, s, full) {
  const want = full ? UP + s.art : UP + (s.thumb || s.art);
  if (rec.userData.label === want) return;
  rec.userData.label = want;
  loadImg(want).then((img) => {
    if (rec.userData.label !== want) return;
    const t = labelCanvas(s, img, full ? 640 : 320);
    rec.userData.labels.forEach((m) => { if (m.material.map) m.material.map.dispose(); m.material.map = t; m.material.color.set(0xffffff); m.material.needsUpdate = true; });
  });
}

function makeRecord(s, i) {
  const outer = new THREE.Group(), spin = new THREE.Group();
  const disc = new THREE.Mesh(discGeo, [edgeMat, vinylMat, vinylMat]);
  disc.castShadow = disc.receiveShadow = true;
  const mk = () => new THREE.MeshStandardMaterial({ color: new THREE.Color(s._glow), roughness: 0.62, metalness: 0, polygonOffset: true, polygonOffsetFactor: -2 });
  const front = new THREE.Mesh(labelGeo, mk()), back = new THREE.Mesh(labelGeo, mk());
  front.position.z = THICK / 2 + 0.0008; back.position.z = -THICK / 2 - 0.0008; back.rotation.y = Math.PI;
  front.receiveShadow = back.receiveShadow = true;
  const hole = new THREE.Mesh(holeGeo, holeMat);
  spin.add(disc, front, back, hole);
  spin.rotation.z = ((i * 47) % 360) * Math.PI / 180;
  outer.add(spin);
  outer.userData = { i, spin, labels: [front, back], label: null };
  disc.userData.i = i;
  return outer;
}

/* ---------- sleeves: the cover, always whole, on a thin card ---------- */
let sleeveGeo, sleeveSide;
function makeSleeve(s, i) {
  if (!sleeveGeo) { sleeveGeo = new RoundedBoxGeometry(2.05, 2.05, 0.05, 2, 0.012); sleeveSide = new THREE.MeshStandardMaterial({ color: 0x221c1c, roughness: 0.72 }); /* printed card: thin dark edges, as a real sleeve's */ }
  // RoundedBoxGeometry has one material group: a plain card, with the cover as a separate face on top
  const card = new THREE.Mesh(sleeveGeo, sleeveSide);
  card.castShadow = card.receiveShadow = true;
  const face = new THREE.Mesh(new THREE.PlaneGeometry(2.04, 2.04), new THREE.MeshStandardMaterial({ color: new THREE.Color(s._glow), roughness: 0.55 }));
  face.position.z = 0.0262; face.receiveShadow = true;
  const g = new THREE.Group(); g.add(card, face);
  g.userData = { i, face, art: null };
  card.userData.i = i; face.userData.i = i;
  return g;
}
function setCover(sl, s, full) {
  const want = full ? UP + s.art : UP + (s.thumb || s.art);
  if (sl.userData.art === want) return;
  sl.userData.art = want;
  loadImg(want).then((img) => {
    if (!img || sl.userData.art !== want) return;
    const t = new THREE.Texture(img); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.needsUpdate = true;
    // covers are shown whole: a cover that isn't square is fitted inside the card, never cropped
    const ar = img.naturalWidth / img.naturalHeight;
    sl.userData.face.scale.set(ar >= 1 ? 1 : ar, ar >= 1 ? 1 / ar : 1, 1);
    const m = sl.userData.face.material; if (m.map) m.map.dispose(); m.map = t; m.color.set(0xffffff); m.needsUpdate = true;
  });
}

/* ---------- the turntable ----------
   Built to a real deck's proportions, in its own units (a record is 1 in radius, about 15 cm):
   a walnut plinth on four feet, a machined aluminium platter with strobe dots and a felt mat,
   and a tonearm whose stylus really lands in the groove: the arm's angle is solved from the
   pivot, the spindle and the groove's radius, so it sets down on the lead-in and tracks
   inward as the song plays. Top of the plinth is z = 0.25. */
const DK = {
  S: [-0.38, -0.02],           // the spindle
  P: [1.08, 0.72],             // the tonearm's pivot
  L: 1.70,                     // effective length: pivot to stylus
  TOP: 0.25, REC: 0.454,       // plinth top; the record's centre height on the mat
  REST: [1.08, -0.62]          // the arm rest
};
function canvasTex(w, h, draw, srgb = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.anisotropy = 8;
  return t;
}
function walnut() {   // quarter-sawn walnut: long, slightly wavy grain in warm browns
  return canvasTex(1024, 512, (x, w, h) => {
    const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#4a2e1c'); g.addColorStop(0.5, '#5a3822'); g.addColorStop(1, '#46291a');
    x.fillStyle = g; x.fillRect(0, 0, w, h);
    for (let i = 0; i < 260; i++) {
      const y0 = Math.random() * h, a = 2 + Math.random() * 6, f = 0.002 + Math.random() * 0.004, ph = Math.random() * 6.28;
      x.strokeStyle = Math.random() < 0.5 ? `rgba(30,16,8,${0.08 + Math.random() * 0.22})` : `rgba(140,92,56,${0.05 + Math.random() * 0.12})`;
      x.lineWidth = 0.6 + Math.random() * 2.2; x.beginPath();
      for (let X = 0; X <= w; X += 8) { const Y = y0 + Math.sin(X * f + ph) * a + Math.sin(X * f * 3.1 + ph) * a * 0.3; X ? x.lineTo(X, Y) : x.moveTo(X, Y); }
      x.stroke();
    }
  });
}
function strobe() {   // the platter's rim: four rows of strobe dots on brushed aluminium
  return canvasTex(2048, 64, (x, w, h) => {
    const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#d9d7d3'); g.addColorStop(0.5, '#b8b5b0'); g.addColorStop(1, '#8d8a86');
    x.fillStyle = g; x.fillRect(0, 0, w, h);
    x.fillStyle = 'rgba(40,38,36,.55)';
    [[10, 180], [24, 167], [38, 136], [52, 120]].forEach(([y, n]) => { for (let i = 0; i < n; i++) { x.beginPath(); x.arc((i + 0.5) * w / n, y, 2.2, 0, 7); x.fill(); } });
  });
}
function softShadow() {
  return canvasTex(256, 256, (x, w, h) => {
    const g = x.createRadialGradient(w / 2, h / 2, w * 0.18, w / 2, h / 2, w / 2);
    g.addColorStop(0, 'rgba(0,0,0,.55)'); g.addColorStop(0.55, 'rgba(0,0,0,.28)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    x.fillStyle = g; x.fillRect(0, 0, w, h);
  });
}
// the arm's angle (from the pivot) that puts the stylus at radius r from the spindle
function armAngleFor(r) {
  const [px, py] = DK.P, [sx, sy] = DK.S, dx = sx - px, dy = sy - py, d = Math.hypot(dx, dy), L = DK.L;
  const a = (L * L - r * r + d * d) / (2 * d), h = Math.sqrt(Math.max(0, L * L - a * a));
  const bx = px + (a * dx) / d, by = py + (a * dy) / d;
  const c1 = [bx - (h * dy) / d, by + (h * dx) / d], c2 = [bx + (h * dy) / d, by - (h * dx) / d];
  const ang = (c) => Math.atan2(c[1] - py, c[0] - px);
  const rest = -Math.PI / 2;   // pick the solution on the rest side (the arm swings in from the right)
  return Math.abs(ang(c1) - rest) < Math.abs(ang(c2) - rest) ? ang(c1) : ang(c2);
}
const ARM_REST = Math.atan2(DK.REST[1] - DK.P[1], DK.REST[0] - DK.P[0]);
function makeDeck() {
  const g = new THREE.Group();
  const wood = new THREE.MeshPhysicalMaterial({ map: walnut(), roughness: 0.5, clearcoat: 0.35, clearcoatRoughness: 0.45, envMapIntensity: 0.55 });
  const alu = new THREE.MeshStandardMaterial({ color: 0xd8d6d2, metalness: 1, roughness: 0.28, envMapIntensity: 1 });
  const chrome = new THREE.MeshStandardMaterial({ color: 0xeeeeee, metalness: 1, roughness: 0.12, envMapIntensity: 1.1 });
  const black = new THREE.MeshStandardMaterial({ color: 0x141416, metalness: 0.55, roughness: 0.38 });
  const rubber = new THREE.MeshStandardMaterial({ color: 0x0c0c0d, roughness: 0.9 });
  const felt = new THREE.MeshStandardMaterial({ color: 0x0b0b0d, roughness: 1, envMapIntensity: 0.2 });
  const cyl = (r, hgt, mat, x, y, z, seg = 48) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, hgt, seg), mat); m.rotation.x = Math.PI / 2; m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; return m; };

  // contact shadow: the deck stands on something
  const sh = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 3.7), new THREE.MeshBasicMaterial({ map: softShadow(), transparent: true, depthWrite: false, color: 0x000000 }));
  sh.position.z = -0.2; g.add(sh);
  // plinth and feet
  const plinth = new THREE.Mesh(new RoundedBoxGeometry(3.1, 2.4, 0.42, 6, 0.045), wood);
  plinth.position.z = DK.TOP - 0.21; plinth.receiveShadow = true; g.add(plinth);
  [[-1.32, -1.0], [1.32, -1.0], [-1.32, 1.0], [1.32, 1.0]].forEach(([x, y]) => g.add(cyl(0.13, 0.08, black, x, y, DK.TOP - 0.46)));
  // platter: a thin shadow gap, the machined rim with strobe dots, the felt mat, the spindle
  const [sx, sy] = DK.S;
  g.add(cyl(0.98, 0.02, rubber, sx, sy, DK.TOP + 0.01, 96));
  const rim = new THREE.MeshStandardMaterial({ map: strobe(), metalness: 1, roughness: 0.32, envMapIntensity: 1 });
  const platter = new THREE.Mesh(new THREE.CylinderGeometry(1.06, 1.06, 0.16, 160, 1), [rim, alu, alu]);
  platter.rotation.x = Math.PI / 2; platter.position.set(sx, sy, DK.TOP + 0.1); platter.castShadow = platter.receiveShadow = true; g.add(platter);
  const mat = cyl(1.02, 0.012, felt, sx, sy, DK.TOP + 0.186, 128); g.add(mat);
  g.add(cyl(0.02, 0.1, chrome, sx, sy, DK.TOP + 0.24, 16));
  // tonearm base (fixed): a black plinth disc and the bearing housing
  const [px, py] = DK.P;
  g.add(cyl(0.24, 0.05, black, px, py, DK.TOP + 0.025, 64));
  g.add(cyl(0.15, 0.12, alu, px, py, DK.TOP + 0.11, 64));
  // the arm rest: a post with a small rubber cradle
  const [rx, ry] = DK.REST;
  g.add(cyl(0.028, 0.26, alu, rx, ry, DK.TOP + 0.13, 20));
  const cradle = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.06, 0.05), rubber); cradle.position.set(rx, ry, DK.TOP + 0.26); g.add(cradle);
  // cue lever beside the pivot
  g.add(cyl(0.05, 0.16, alu, px - 0.32, py - 0.1, DK.TOP + 0.08, 24));
  const lever = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.035, 0.03), black); lever.position.set(px - 0.4, py - 0.1, DK.TOP + 0.17); g.add(lever);
  // speed selector and the start button (the Originals pink, in an aluminium bezel)
  g.add(cyl(0.12, 0.05, alu, -1.28, -0.98, DK.TOP + 0.025, 48));
  g.add(cyl(0.085, 0.03, alu, -0.96, -0.98, DK.TOP + 0.015, 40));
  g.add(cyl(0.07, 0.04, new THREE.MeshStandardMaterial({ color: 0xE4007C, roughness: 0.4 }), -0.96, -0.98, DK.TOP + 0.03, 40));

  // the arm itself: built pointing along -y from the pivot, then turned to its angle
  pivot = new THREE.Group(); pivot.position.set(px, py, 0); g.add(pivot);
  arm = new THREE.Group(); pivot.add(arm);
  const L = DK.L, zt = 0.56, tipZ = DK.REC + 0.014;
  const along = (len, r, mat, y0, z) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, 20), mat); m.position.set(0, y0 - len / 2, z); m.castShadow = true; return m; };
  arm.add(cyl(0.085, 0.16, black, 0, 0, zt, 40));                 // gimbal
  arm.add(along(L - 0.2, 0.021, chrome, -0.05, zt));                // arm tube
  arm.add(along(0.5, 0.026, chrome, 0.5, zt));                      // rear stub
  const cw = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.115, 0.22, 48), black); cw.position.set(0, 0.36, zt); cw.castShadow = true; arm.add(cw);
  const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.118, 0.118, 0.03, 48), alu); ring.position.set(0, 0.24, zt); arm.add(ring);
  // headshell, angled so the cartridge sits tangent to the groove, the cartridge, a finger lift and the stylus
  const head = new THREE.Group(); head.position.set(0, -L, 0); head.rotation.z = -0.42; arm.add(head);
  const shell = new THREE.Mesh(new RoundedBoxGeometry(0.12, 0.3, 0.022, 2, 0.008), black); shell.position.set(0, 0.06, zt - 0.03); shell.castShadow = true; head.add(shell);
  const cart = new THREE.Mesh(new RoundedBoxGeometry(0.1, 0.15, 0.07, 2, 0.012), alu); cart.position.set(0, 0.0, zt - 0.075); cart.castShadow = true; head.add(cart);
  const lift = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.16, 10), alu); lift.rotation.z = Math.PI / 2; lift.position.set(0.12, 0.12, zt - 0.025); head.add(lift);
  const tip = new THREE.Mesh(new THREE.ConeGeometry(0.008, zt - 0.115 - tipZ, 8), chrome); tip.rotation.x = Math.PI / 2; tip.position.set(0, 0, (zt - 0.115 + tipZ) / 2); head.add(tip);
  arm.userData = { lift: 0 };
  arm.rotation.z = ARM_REST + Math.PI / 2;

  deckRecord = new THREE.Group(); deckRecord.position.set(sx, sy, DK.REC); g.add(deckRecord);
  return g;
}

if (renderer) {
  materials();
  SONGS.forEach((s, i) => {
    const r = makeRecord(s, i); r.visible = false; shelf.push(r); scene.add(r);
    const sl = makeSleeve(s, i); sl.visible = false; sleeves.push(sl); scene.add(sl);
  });
  deck = makeDeck(); scene.add(deck);
}

/* =====================================================================
   LAYOUT AND MOTION: one continuous position along the shelf
   ===================================================================== */
const DECK = {};
let pm = 0, view = 'records', vmix = 0, pos = 0, target = 0, cur = -1, W = 1, H = 1, halfW = 1, halfH = 1, phone = false;
function resize() {
  if (!renderer) return;
  W = stage.clientWidth || innerWidth; H = stage.clientHeight || innerHeight; phone = W < 720;
  if (W === resize.w && H === resize.h) return; resize.w = W; resize.h = H;
  renderer.setSize(W, H, false);
  camera.aspect = W / H;
  camera.fov = phone ? 40 : 28;
  camera.updateProjectionMatrix();
  halfH = Math.tan((camera.fov * Math.PI) / 360) * camera.position.z; halfW = halfH * camera.aspect;
  // at rest it sits low, right of centre, tipped towards you; playing, it comes forward into the light
  DECK.rest = { p: new THREE.Vector3(phone ? 0 : halfW * 0.3, phone ? -halfH * 0.3 : -halfH * 0.56, 1.2), rx: -1.08, rz: 0.1, s: phone ? 0.3 : Math.min(0.4, halfW / 6.6) };
  DECK.hero = { p: new THREE.Vector3(phone ? 0 : halfW * 0.2, phone ? halfH * 0.2 : -halfH * 0.16, phone ? 1.0 : 1.4), rx: -0.88, rz: phone ? 0 : 0.06, s: phone ? 0.4 : Math.min(0.56, halfW / 5) };
}
const tmpE = new THREE.Euler(0, 0, 0, 'YXZ'), tmpV = new THREE.Vector3(), tmpQ = new THREE.Quaternion();
const slotA = new THREE.Object3D(), slotB = new THREE.Object3D();
/* Records view: each release is its sleeve with the record slid half out to the right. The one in
   front is big and central, with its record half out; the next ones climb away to the right;
   the passed ones sink back behind it (never over the title). */
function placePackage(o, d) {
  const a = Math.abs(d), f = Math.min(1, a);
  const X0 = phone ? -0.42 : halfW * 0.02 - 0.35, Y0 = phone ? 0.5 : 0.38, sc = phone ? 0.6 : 0.9;
  // the next ones stand further back into the room, not just further along
  const x = d < 0 ? d * 0.42 : d * 1.9 + f * 0.7;
  o.position.set(X0 + x * sc, Y0 + (d < 0 ? d * 0.12 : d * 0.42 - a * a * 0.015) * sc, d < 0 ? d * 2.6 : -a * 2.6);
  tmpE.set(0.2 + f * 0.1, -0.42 - d * 0.05, 0.02);
  o.quaternion.setFromEuler(tmpE);
  o.scale.setScalar(sc);
}
// Sleeves view: the same shelf as a stack of whole covers
function placeStack(o, d) {
  const a = Math.abs(d), f = Math.min(1, a), sg = d < 0 ? -1 : 1;
  const X0 = phone ? 0 : halfW * 0.16, Y0 = phone ? -0.1 : 0, sc = phone ? 0.7 : 0.82;
  o.position.set(X0, Y0 + (-d * 0.2 - sg * f * 1.25) * sc, -a * 0.06 + (1 - f) * 0.7);
  tmpE.set(-0.3 - f * 0.95, 0, 0);
  o.quaternion.setFromEuler(tmpE);
  o.scale.setScalar(sc);
}
// one release: sleeve and record together, blended between the two views; while a record plays the shelf steps back
function placeRelease(i, d, rec, sl) {
  placePackage(slotA, d); placeStack(slotB, d);
  const e = vmix * vmix * (3 - 2 * vmix);
  sl.position.lerpVectors(slotA.position, slotB.position, e);
  sl.quaternion.slerpQuaternions(slotA.quaternion, slotB.quaternion, e);
  sl.scale.lerpVectors(slotA.scale, slotB.scale, e);
  const h = pm * pm * (3 - 2 * pm);
  if (h > 0.001) sl.position.add(tmpV.set(phone ? halfW * 2.6 : halfW * 1.05, phone ? halfH * 0.3 : 0.5, phone ? -3 : -4.6).multiplyScalar(h));
  // the record: half out of its sleeve (more for the one in front), sliding home as the view turns to Sleeves
  const out = (1.02 - 0.4 * Math.min(1, Math.abs(d))) * (1 - e);   // the one in front: exactly half out
  rec.visible = rec.visible && out > 0.03;
  if (!rec.visible) return;
  rec.quaternion.copy(sl.quaternion); rec.scale.copy(sl.scale);
  rec.position.copy(sl.position).add(tmpV.set(out * sl.scale.x, 0, 0).applyQuaternion(sl.quaternion));
}

let flying = null, playing = -1, isPlaying = false;
/* the tonearm's state: 'rest' on its post, 'cue' hovering over the lead-in, 'down' in the groove.
   Its angle follows the stylus's radius on the record, so it tracks inward as the song plays. */
let armMode = 'rest', armAng = ARM_REST, armLift = 0, drift = 0, lastNow = 0;
const R_IN = 0.965, R_OUT = 0.43;   // lead-in and run-out radii
function progress() {
  try { if (yt && yt.getDuration && SONGS[playing] && SONGS[playing].yt) { const d = yt.getDuration(); if (d > 0) return clamp(yt.getCurrentTime() / d, 0, 1); } } catch (e) {}
  return clamp(drift / 210, 0, 1);   // no clock from the player (Spotify): a steady three and a half minutes
}
const t0 = performance.now();
function frame(now) {
  requestAnimationFrame(frame);
  pos += (target - pos) * (reduce ? 1 : 0.12);
  if (Math.abs(target - pos) < 0.0005) pos = target;
  const r = Math.round(pos);
  if (r !== cur) show(r);
  $('#thumb').style.transform = `translateY(${((pos / Math.max(1, N - 1)) * ($('#rail').clientHeight - 18)).toFixed(1)}px)`;
  if (!renderer) return;
  vmix += ((view === 'sleeves' ? 1 : 0) - vmix) * (reduce ? 1 : 0.12);
  // the playing moment: while the record on the turntable is the one in front, the deck comes forward and the shelf steps back
  const hero = playing >= 0 && view === 'records' && Math.round(target) === playing ? 1 : 0;
  pm += (hero - pm) * (reduce ? 1 : 0.045);
  document.body.classList.toggle('hero', hero === 1);
  const lo = Math.floor(pos - 6), hi = Math.ceil(pos + 6);
  for (let i = 0; i < N; i++) {
    const rec = shelf[i], sl = sleeves[i], near = i >= lo && i <= hi;
    const d = i - pos;
    sl.visible = near && (d > -2.5 || vmix > 0.02);
    rec.visible = sl.visible && vmix < 0.98 && flying !== i && i !== playing;   // a record on the turntable has left its sleeve
    if (!sl.visible) continue;
    placeRelease(i, d, rec, sl);
    setCover(sl, SONGS[i], Math.abs(d) < 1.2);
    // distance: the further back a sleeve stands, the more it falls out of the light
    const fm = sl.userData.face.material; if (fm.map) fm.color.setScalar(clamp(1 - Math.max(0, d) * 0.2 * (1 - vmix), 0.35, 1));
    if (rec.visible) {
      if (!reduce) rec.userData.spin.rotation.z -= Math.abs(d) < 0.5 ? 0.004 : 0.0015;
      setLabel(rec, SONGS[i], Math.abs(d) < 1.2);
    }
  }
  // the turntable: the arm swings in when a record is on, the record turns at 33 1/3
  const dt = Math.min(0.1, (now - (lastNow || now)) / 1000); lastNow = now;
  if (armMode === 'down' && isPlaying) drift += dt;
  const goal = armMode === 'rest' ? ARM_REST : armAngleFor(armMode === 'down' ? R_IN - (R_IN - R_OUT) * progress() : R_IN);
  const off = goal - armAng;
  armAng = reduce ? goal : armAng + Math.sign(off) * Math.min(Math.abs(off), dt * 0.9, Math.abs(off) * 0.12 + 0.0005);
  const settled = Math.abs(goal - armAng) < 0.004;
  // lifted while it travels or is paused; lowered gently once it's over the groove (or on its rest)
  const liftTo = (armMode === 'down' && settled && isPlaying) || (armMode === 'rest' && settled) ? 0 : 0.07;
  armLift += (liftTo - armLift) * (reduce ? 1 : Math.min(1, dt * (liftTo ? 6 : 2.2)));
  arm.rotation.z = armAng + Math.PI / 2;
  arm.position.z = armLift;
  const h = pm * pm * (3 - 2 * pm);
  deck.position.lerpVectors(DECK.rest.p, DECK.hero.p, h);
  deck.position.y -= vmix * halfH * 1.2;   // the sleeves need the room: the turntable steps down out of view
  deck.rotation.set(DECK.rest.rx + (DECK.hero.rx - DECK.rest.rx) * h, 0, DECK.rest.rz + (DECK.hero.rz - DECK.rest.rz) * h);
  deck.scale.setScalar(DECK.rest.s + (DECK.hero.s - DECK.rest.s) * h);
  if (player && !player.hidden && SONGS[playing] && SONGS[playing].yt) $('#p-prog').style.transform = `scaleX(${progress().toFixed(4)})`;
  if (isPlaying && deckRecord.children[0] && !reduce) deckRecord.children[0].userData.spin.rotation.z -= 0.058;
  renderer.render(scene, camera);
}

/* =====================================================================
   THE RECORD IN FRONT
   ===================================================================== */
const PLATS = [['spotify', 'Spotify'], ['apple', 'Apple Music'], ['jiosaavn', 'JioSaavn'], ['youtube', 'YouTube']];
function show(i) {
  cur = i;
  const s = SONGS[i];
  $('#title').textContent = s.title;
  $('#by').textContent = by(s);
  $('#line').textContent = s.line || '';
  $('#plats').innerHTML = PLATS.filter((p) => s[p[0]]).map((p) => `<a href="${esc(s[p[0]])}" target="_blank" rel="noopener">${p[1]}</a>`).join('') +
    `<a class="more" href="../#${esc(s.id)}">About the song</a>`;
  document.documentElement.style.setProperty('--glow', s._glow);
  $('#railtag').textContent = s.genre + ' · ' + s.language;
  $('#prev').disabled = i === 0; $('#next').disabled = i === N - 1;
  stage.setAttribute('aria-label', `${s.title}, by ${by(s)}. Record ${''}on the shelf: use the arrow keys for the next one, Enter to play`);
  syncPlay();
  history.replaceState(null, '', location.pathname + location.search + '#' + s.id);
}
function goTo(i, user) {
  target = clamp(Math.round(i), 0, N - 1);
  if (reduce) pos = target;
  if (user) count('originals/records/move');
}

/* ---------- moving along: wheel, drag, keys, the rail, a click on a record ---------- */
let wheelT = 0, acc = 0;
addEventListener('wheel', (e) => {
  if (!$('#list').hidden || e.target.closest('.player')) return;
  e.preventDefault();
  acc += (Math.abs(e.deltaY) > Math.abs(e.deltaX) ? e.deltaY : e.deltaX) * (e.deltaMode === 1 ? 30 : 1);
  if (Math.abs(acc) >= 60) { target = clamp(Math.round(target) + (acc > 0 ? 1 : -1), 0, N - 1); acc = 0; if (reduce) pos = target; }
  clearTimeout(wheelT); wheelT = setTimeout(() => { acc = 0; }, 180);
}, { passive: false });
let drag = null, dragStart = 0, moved = false;
stage.addEventListener('pointerdown', (e) => { drag = [e.clientX, e.clientY]; dragStart = target; moved = false; });
addEventListener('pointermove', (e) => {
  if (!drag) return;
  const dx = e.clientX - drag[0], dy = e.clientY - drag[1];
  const d = view === 'records' ? (Math.abs(dx) > Math.abs(dy) ? -dx : dy) : -dy;
  if (Math.abs(d) > 6) moved = true;
  if (moved) { target = clamp(dragStart + d / (view === 'records' ? 200 : 110), 0, N - 1); if (reduce) pos = target; }
});
addEventListener('pointerup', (e) => {
  if (!drag) return;
  drag = null;
  if (moved) { target = clamp(Math.round(target), 0, N - 1); return; }
  if (!renderer || !e.target.closest('#stage')) return;
  const hit = pick(e.clientX, e.clientY);
  if (hit == null) return;
  if (hit === cur && Math.abs(pos - cur) < 0.2) togglePlay(); else goTo(hit, true);
});
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
function pick(x, y) {
  const r = stage.getBoundingClientRect();
  ndc.set(((x - r.left) / r.width) * 2 - 1, -((y - r.top) / r.height) * 2 + 1);
  ray.setFromCamera(ndc, camera);
  const list = (view === 'records' ? shelf.concat(sleeves) : sleeves).filter((o) => o.visible);
  const hits = ray.intersectObjects(list, true);
  for (const h of hits) { let o = h.object; while (o && o.userData.i == null) o = o.parent; if (o) return o.userData.i; }
  return null;
}
stage.addEventListener('pointermove', (e) => { if (!drag && renderer) stage.style.cursor = pick(e.clientX, e.clientY) != null ? 'pointer' : ''; });
addEventListener('keydown', (e) => {
  if (e.target.closest('input') || !$('#list').hidden) return;
  if (e.key === '/') { e.preventDefault(); openList(); return; }
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  if (e.key === 'ArrowRight' || e.key === 'ArrowDown') { e.preventDefault(); goTo(target + 1, true); }
  else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') { e.preventDefault(); goTo(target - 1, true); }
  else if (e.key === 'Home') { e.preventDefault(); goTo(0, true); }
  else if (e.key === 'End') { e.preventDefault(); goTo(N - 1, true); }
  else if ((e.key === 'Enter' || e.key === ' ') && (e.target === stage || e.target === document.body)) { e.preventDefault(); togglePlay(); }
});
$('#prev').addEventListener('click', () => goTo(target - 1, true));
$('#next').addEventListener('click', () => goTo(target + 1, true));
$('#rail').addEventListener('click', (e) => { const r = $('#rail').getBoundingClientRect(); goTo(((e.clientY - r.top) / r.height) * (N - 1), true); });
document.querySelectorAll('.seg button').forEach((b) => b.addEventListener('click', () => {
  view = b.dataset.view; document.body.dataset.view = view;
  document.querySelectorAll('.seg button').forEach((o) => o.setAttribute('aria-pressed', String(o === b)));
  count('originals/records/view-' + view);
}));

/* =====================================================================
   THE TURNTABLE AND THE OFFICIAL PLAYER
   ===================================================================== */
let yt = null, ytReady = null;
const player = $('#player');
function loadYT() {
  if (ytReady) return ytReady;
  ytReady = new Promise((res) => {
    if (window.YT && window.YT.Player) { res(); return; }
    const prev = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => { if (prev) prev(); res(); };
    const sc = document.createElement('script'); sc.src = 'https://www.youtube.com/iframe_api'; sc.async = true; document.head.appendChild(sc);
  });
  return ytReady;
}
const spotifyId = (u) => { const m = /track\/([A-Za-z0-9]+)/.exec(u || ''); return m ? m[1] : ''; };
const playable = (s) => !!(s && (s.yt || spotifyId(s.spotify)));
function syncPlay() {
  const s = SONGS[cur], on = playing === cur && isPlaying;
  document.body.classList.toggle('is-playing', isPlaying);
  $('#play').classList.toggle('on', on);
  $('#play span').textContent = on ? 'Pause' : playing === cur ? 'Resume' : (s && !s.yt && s.spotify ? 'Play on Spotify' : 'Play');
  $('#play').disabled = !playable(s);
}
function setPlaying(on) { isPlaying = on; armMode = playing < 0 ? 'rest' : on ? 'down' : 'cue'; syncPlay(); }

// the record leaves the shelf and settles on the platter
function fly(i, done) {
  if (!renderer || reduce || view !== 'records') { done(); return; }
  const src = shelf[i];
  const p0 = new THREE.Vector3(), q0 = new THREE.Quaternion(), s0 = new THREE.Vector3();
  src.updateMatrixWorld(); src.matrixWorld.decompose(p0, q0, s0);
  const p1 = new THREE.Vector3(), q1 = new THREE.Quaternion(), s1 = new THREE.Vector3();
  deckRecord.updateMatrixWorld(); deckRecord.matrixWorld.decompose(p1, q1, s1);
  const f = makeRecord(SONGS[i], i); f.userData.label = null; setLabel(f, SONGS[i], true);
  f.userData.spin.rotation.z = src.userData.spin.rotation.z;
  scene.add(f); flying = i;
  const t0 = performance.now(), D = 1300;
  (function step(now) {
    const t = clamp((now - t0) / D, 0, 1), e = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
    deckRecord.updateMatrixWorld(); deckRecord.matrixWorld.decompose(p1, q1, s1);   // the deck is moving too: land where it is now
    f.position.lerpVectors(p0, p1, e); f.position.z += Math.sin(Math.PI * t) * 0.9;
    f.quaternion.slerpQuaternions(q0, q1, e);
    f.scale.lerpVectors(s0, s1, e);
    if (t < 1) requestAnimationFrame(step);
    else { scene.remove(f); flying = null; done(f); }
  })(t0);
}
function putOnDeck(i, rec) {
  deckRecord.clear();
  const r = rec || makeRecord(SONGS[i], i);
  r.position.set(0, 0, 0); r.quaternion.identity(); r.scale.setScalar(1);
  if (!rec) setLabel(r, SONGS[i], true);
  deckRecord.add(r);
}
function play(i) {
  const s = SONGS[i];
  if (!playable(s)) return;
  count('originals/records/play/' + s.id);
  armMode = 'rest'; drift = 0;
  const start = (rec) => {
    playing = i;
    if (renderer) putOnDeck(i, rec);
    player.hidden = false; document.body.classList.add('has-player');
    $('#p-title').textContent = s.title; $('#p-by').textContent = by(s);
    player.style.setProperty('--glow', s._glow);
    armMode = 'cue';
    if (s.yt) {
      $('#spv').hidden = true; $('#spv').innerHTML = ''; player.classList.remove('sp');
      const yv = document.getElementById('ytv'); if (yv) yv.hidden = false;
      loadYT().then(() => {
        if (playing !== i) return;
        if (!yt) {
          yt = new YT.Player('ytv', {
            videoId: s.yt, width: '100%', height: '100%',
            playerVars: { autoplay: 1, rel: 0, playsinline: 1, modestbranding: 1 },
            events: {
              onReady: (e) => e.target.playVideo(),
              onStateChange: (e) => {
                if (e.data === 1) setPlaying(true);
                else if (e.data === 2) setPlaying(false);
                else if (e.data === 0) { setPlaying(false); if (playing < N - 1) { const nx = playing + 1; goTo(nx); setTimeout(() => play(nx), 900); } }
              }
            }
          });
        } else yt.loadVideoById(s.yt);
      });
    } else {
      if (yt && yt.pauseVideo) yt.pauseVideo();
      const yv = document.getElementById('ytv'); if (yv) yv.hidden = true;
      player.classList.add('sp');
      const sp = $('#spv'); sp.hidden = false;
      sp.innerHTML = `<iframe title="Spotify player: ${esc(s.title)}" src="https://open.spotify.com/embed/track/${spotifyId(s.spotify)}?utm_source=artium-originals&theme=0" allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"></iframe>`;
      setPlaying(true);
    }
    syncPlay();
  };
  if (renderer && deckRecord.children.length) deckRecord.clear();
  fly(i, start);
}
function togglePlay() {
  if (playing === cur && yt && SONGS[cur].yt) { if (isPlaying) yt.pauseVideo(); else yt.playVideo(); return; }
  if (playing === cur) return;
  play(cur);
}
$('#play').addEventListener('click', togglePlay);
$('#p-close').addEventListener('click', () => {
  if (yt && yt.stopVideo) yt.stopVideo();
  $('#spv').innerHTML = '';
  player.hidden = true; document.body.classList.remove('has-player');
  if (renderer) deckRecord.clear();
  playing = -1; setPlaying(false);
});

/* =====================================================================
   ALL SONGS
   ===================================================================== */
const list = $('#list'), q = $('#q'), songsEl = $('#songs');
let lastFocus = null;
songsEl.innerHTML = SONGS.map((s, i) => `<li data-i="${i}" data-n="${esc(norm(s.title + ' ' + by(s) + ' ' + (s.singers || []).join(' ') + ' ' + s.language + ' ' + s.genre))}"><button type="button"><img src="${UP}${esc(s.thumb || s.art)}" alt="" loading="lazy"><b>${esc(s.title)}</b> <span>${esc(by(s))}</span><small>${esc(s.language)}</small></button></li>`).join('') +
  '<li class="none" hidden>Nothing by that name yet.</li>';
songsEl.querySelectorAll('li[data-i] button').forEach((b) => b.addEventListener('click', () => { closeList(); goTo(+b.parentNode.dataset.i, true); count('originals/records/list-pick'); }));
function filter() {
  const words = norm(q.value.trim()).split(/\s+/).filter(Boolean);
  let any = false;
  songsEl.querySelectorAll('li[data-i]').forEach((li) => { const ok = words.every((w) => li.dataset.n.includes(w)); li.hidden = !ok; any = any || ok; });
  songsEl.querySelector('.none').hidden = any;
}
q.addEventListener('input', filter);
q.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') { const f = songsEl.querySelector('li[data-i]:not([hidden]) button'); if (f) f.click(); }
  if (e.key === 'Escape') { if (q.value) { q.value = ''; filter(); } else closeList(); }
  if (e.key === 'ArrowDown') { e.preventDefault(); const f = songsEl.querySelector('li[data-i]:not([hidden]) button'); if (f) f.focus(); }
});
list.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !document.body.classList.contains('flat')) closeList(); });
function openList() {
  lastFocus = document.activeElement;
  list.hidden = false; requestAnimationFrame(() => list.classList.add('on'));
  songsEl.querySelectorAll('li').forEach((li) => li.classList.toggle('cur', +li.dataset.i === cur));
  setTimeout(() => q.focus(), 60);
}
function closeList() {
  if (document.body.classList.contains('flat')) return;
  list.classList.remove('on');
  setTimeout(() => { list.hidden = true; }, 350);
  if (lastFocus && lastFocus.focus) lastFocus.focus();
}
$('#all').addEventListener('click', openList);
$('#l-close').addEventListener('click', closeList);

/* ---------- start ---------- */
const fromHash = () => { const i = byId[decodeURIComponent(location.hash.slice(1))]; return i == null ? null : i; };
const first = fromHash();
pos = target = first == null ? 0 : first;
addEventListener('hashchange', () => { const i = fromHash(); if (i != null && i !== cur) goTo(i); });
addEventListener('resize', resize);
// Safari can lay the page out after this runs (or settle its size later): watch the stage itself, so the
// picture is never drawn for a box of the wrong shape (that squashes every record and the turntable)
if (window.ResizeObserver) new ResizeObserver(() => resize()).observe(stage);
addEventListener('load', resize);
resize();
if (!renderer) { list.hidden = false; list.classList.add('on'); }
requestAnimationFrame(frame);
