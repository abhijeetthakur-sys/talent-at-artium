/* =====================================================================
   Artium Originals, on record: the listening room.
   A light room on a dotted ground. Every release sits on one shelf, newest first, as a CD, a
   cassette or a record (chosen once per song from its id, so it never changes). The one in front
   is centred; hover it for a dotted ring, drag it to spin it (it keeps turning, then slows), click
   it to play. Playing: the portable disc player rises, its clear lid swings open, the disc flies in
   (a tape or a record sends its song in as a disc), the lid closes and the song starts in the
   official player (YouTube, or Spotify where there is no video). The camera then takes a short,
   captioned look: the disc spinning, the dot-matrix display (the real title and time), the small
   print. Browsing away docks the player in the corner, still playing.
   Drawn with Three.js 0.170: brushed aluminium, a clear lid, CDs with a rainbow data side under a
   lacquered print, paper labels, soft shadows, studio reflections (RoomEnvironment plus softboxes).
   All songs ("/"): the full list with search. Deep links: records/#<song-id>.
   Data: ../releases.js (never hand-edit it). House rules: no years or counts on show; covers are
   shown whole (the cassette label, the lists), except where a disc prints them round.
   ===================================================================== */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const $ = (s) => document.querySelector(s);
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const norm = (s) => String(s || '').normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const smooth = (t) => t * t * (3 - 2 * t);
const count = (n) => { try { window.TAA && TAA.count && TAA.count(n); } catch (e) {} };
const UP = '../../';

const SONGS = ((window.ORIGINALS && window.ORIGINALS.songs) || []).slice()
  .sort((a, b) => String(b.date).localeCompare(String(a.date)));
const N = SONGS.length;
const byId = {}; SONGS.forEach((s, i) => { byId[s.id] = i; });
const by = (s) => (s.many ? 'Many voices' : s.lead);

/* ---------- each release: its colour (from the cover), its format, its tape shell ---------- */
const rgb = (h) => { h = h.replace('#', ''); return [0, 2, 4].map((i) => parseInt(h.substr(i, 2), 16) / 255); };
function hsl(c) { const mx = Math.max(...c), mn = Math.min(...c), l = (mx + mn) / 2, d = mx - mn; return { s: d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1)), l }; }
const hash = (str) => { let h = 2166136261; for (let k = 0; k < str.length; k++) { h ^= str.charCodeAt(k); h = Math.imul(h, 16777619); } return h >>> 0; };
const KINDS = ['cd', 'tape', 'vinyl'];
const KIND_NAME = { cd: 'CD', tape: 'Cassette', vinyl: 'Vinyl' };
const KIND_TAG = { cd: 'CD', tape: 'Tape', vinyl: 'LP' };
SONGS.forEach((s) => {
  const cols = (s.colors || ['#7a5c8a']).map((h) => ({ h, x: hsl(rgb(h)) }));
  s._glow = cols.slice().sort((a, b) => b.x.s * (1 - Math.abs(b.x.l - 0.5) * 1.6) - a.x.s * (1 - Math.abs(a.x.l - 0.5) * 1.6))[0].h;
  const c = rgb(s._glow); s._light = 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2] > 0.55;
  s._kind = KINDS[hash(s.id) % 3];
  s._shell = hash(s.id + ':shell') % 3;
});

/* =====================================================================
   THE ROOM
   ===================================================================== */
const stage = $('#stage');
let renderer;
try {
  renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  if (!renderer.getContext()) throw new Error('no context');
} catch (e) {
  document.body.classList.add('flat');   // no WebGL: the list is the page
  renderer = null;
}

const FOV = 30, CAM_Z = 10, GROUND_Z = -3.0;
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(FOV, 1, 0.05, 100);
const CAM_HOME = new THREE.Vector3(0, 0, CAM_Z), LOOK_HOME = new THREE.Vector3(0, 0, 0);
const camEye = CAM_HOME.clone(), camLook = LOOK_HOME.clone();
camera.position.copy(camEye); camera.lookAt(camLook);

const PAPER = 0xe9e8e4;
if (renderer) {
  renderer.setPixelRatio(Math.min(2, devicePixelRatio || 1));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NeutralToneMapping;   // keeps the paper white and the aluminium neutral
  renderer.toneMappingExposure = 1.0;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.VSMShadowMap;
  renderer.setClearColor(PAPER, 1);
  stage.appendChild(renderer.domElement);

  // what every surface reflects: a soft photo studio with a few long, bright softboxes
  const env = new RoomEnvironment();
  const box = (w, h, x, y, z, k) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(1, 1, 1).multiplyScalar(k), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); env.add(m); };
  box(14, 1.2, 0, 9, 7, 9);      // a long strip overhead, towards the camera: the line that runs across the aluminium
  box(1.2, 10, -10, 2, 6, 6);    // a tall softbox left
  box(0.9, 8, 11, 1, 3, 4);      // a thinner one right
  // dark flags, as in a product studio: metal needs something dark to reflect or it reads as white plastic
  const flag = (w, h, x, y, z, c) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); env.add(m); };
  flag(30, 6, 0, -6, 4, 0x2a2a2c);   // a dark band low in front: the lower half of every curve darkens
  flag(4, 14, 9, 0, -3, 0x1c1c1e);   // a black card off to the right
  flag(4, 12, -8, 1, -6, 0x333335);
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(env, 0.035).texture;
  scene.environmentIntensity = 0.95;

  // one soft key light, high and in front: everything leaves a soft shadow down and to the right
  const key = new THREE.DirectionalLight(0xfffaf3, 2.1);
  key.position.set(-1.6, 2.8, 12);
  key.target.position.set(0, 0, GROUND_Z);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  Object.assign(key.shadow.camera, { left: -11, right: 11, top: 8, bottom: -8, near: 2, far: 30 });
  key.shadow.radius = 16; key.shadow.blurSamples = 24; key.shadow.bias = -0.0004; key.shadow.normalBias = 0.015;
  scene.add(key, key.target);
  scene.add(new THREE.HemisphereLight(0xffffff, 0xd9d4cb, 0.55));

  // the ground: paper with a small square dot every so often, drawn in 3D so the camera can move over it
  const dc = document.createElement('canvas'); dc.width = dc.height = 64;
  const dx = dc.getContext('2d'); dx.fillStyle = '#e9e8e4'; dx.fillRect(0, 0, 64, 64); dx.fillStyle = '#b9b6af'; dx.fillRect(31, 31, 2.4, 2.4);
  const dt = new THREE.CanvasTexture(dc); dt.wrapS = dt.wrapT = THREE.RepeatWrapping; dt.colorSpace = THREE.SRGBColorSpace; dt.anisotropy = 8;
  const GW = 140, GH = 90, STEP = 0.5; dt.repeat.set(GW / STEP, GH / STEP);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(GW, GH), new THREE.MeshBasicMaterial({ map: dt, toneMapped: false }));
  ground.position.z = GROUND_Z; scene.add(ground);
  const shade = new THREE.Mesh(new THREE.PlaneGeometry(GW, GH), new THREE.ShadowMaterial({ color: 0x3b3128, opacity: 0.22 }));
  shade.position.z = GROUND_Z + 0.01; shade.receiveShadow = true; scene.add(shade);
}

/* =====================================================================
   MATERIALS AND TEXTURES
   ===================================================================== */
const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h || w; return c; };
const tex = (c, srgb = true) => { const t = new THREE.CanvasTexture(c); t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.anisotropy = 8; return t; };

// brushed metal: fine streaks of roughness, all one way
function brushedMap() {
  const c = canvas(1024), x = c.getContext('2d');
  x.fillStyle = '#a4a4a4'; x.fillRect(0, 0, 1024, 1024);
  for (let k = 0; k < 5200; k++) {
    const y = Math.random() * 1024, v = Math.random() < 0.5 ? 255 : 0;
    x.fillStyle = `rgba(${v},${v},${v},${0.03 + Math.random() * 0.07})`;
    x.fillRect(Math.random() * 1024 - 200, y, 200 + Math.random() * 900, Math.random() < 0.8 ? 1 : 2);
  }
  const t = tex(c, false); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}
// fine speckle, so no plastic surface is ever perfectly even
function speckleMap() {
  const c = canvas(256), x = c.getContext('2d'), d = x.createImageData(256, 256);
  for (let k = 0; k < d.data.length; k += 4) { const v = 200 + Math.random() * 55; d.data[k] = d.data[k + 1] = d.data[k + 2] = v; d.data[k + 3] = 255; }
  x.putImageData(d, 0, 0);
  const t = tex(c, false); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(3, 3); return t;
}
// a disc's tracks run round it: stretch its shine out from the centre (anisotropy direction per pixel)
function radialAniso(n = 512, from = 0) {
  const c = canvas(n), x = c.getContext('2d'), d = x.createImageData(n, n);
  for (let y = 0; y < n; y++) for (let xx = 0; xx < n; xx++) {
    const u = ((xx + 0.5) / n) * 2 - 1, v = -(((y + 0.5) / n) * 2 - 1), r = Math.hypot(u, v) || 1e-6, o = (y * n + xx) * 4;
    d.data[o] = (u / r * 0.5 + 0.5) * 255; d.data[o + 1] = (v / r * 0.5 + 0.5) * 255; d.data[o + 2] = r > from ? 255 : 0; d.data[o + 3] = 255;
  }
  x.putImageData(d, 0, 0); return tex(c, false);
}
// vinyl grooves as a normal map, with the quiet bands between tracks
function grooveNormal(n = 1024) {
  const c = canvas(n), x = c.getContext('2d'), d = x.createImageData(n, n);
  const gaps = [0.6, 0.71, 0.83];
  for (let y = 0; y < n; y++) for (let xx = 0; xx < n; xx++) {
    const u = ((xx + 0.5) / n) * 2 - 1, v = -(((y + 0.5) / n) * 2 - 1), r = Math.hypot(u, v) || 1e-6, o = (y * n + xx) * 4;
    let amp = r > 0.42 && r < 0.975 ? 1 : 0;
    gaps.forEach((g) => { if (Math.abs(r - g) < 0.0035) amp = 0.25; });
    const dh = Math.sin(r * 420 + Math.sin(r * 57) * 0.6) * 0.16 * amp + (r > 0.975 ? (r - 0.975) * 14 : 0);
    let Nx = -dh * u / r, Ny = -dh * v / r, Nz = 1; const L = Math.hypot(Nx, Ny, Nz);
    d.data[o] = (Nx / L * 0.5 + 0.5) * 255; d.data[o + 1] = (Ny / L * 0.5 + 0.5) * 255; d.data[o + 2] = (Nz / L * 0.5 + 0.5) * 255; d.data[o + 3] = 255;
  }
  x.putImageData(d, 0, 0); return tex(c, false);
}

const M = {}, G = {};
const CD_R = 0.82, CD_T = 0.014, CD_IN = 0.24, VR = 0.9, VT = 0.026, VL = 0.36;
const TW = 1.74, TH = 1.1, TD = 0.17;
const PW = 2.1, PH = 3.0, PD = 0.34, WELL_Y = 0.42, WELL_R = 0.93;
function materials() {
  const brush = brushedMap(), speck = speckleMap(), radial = radialAniso(512, 0.2);
  M.alu = new THREE.MeshPhysicalMaterial({ color: 0xb4b8bd, metalness: 1, roughness: 0.4, roughnessMap: brush, anisotropy: 0.8, clearcoat: 0.08, clearcoatRoughness: 0.4, envMapIntensity: 1.05 });
  M.aluPolish = new THREE.MeshPhysicalMaterial({ color: 0xe2e4e7, metalness: 1, roughness: 0.16, envMapIntensity: 1.1 });
  M.chrome = new THREE.MeshPhysicalMaterial({ color: 0xf2f3f5, metalness: 1, roughness: 0.07 });
  M.rubber = new THREE.MeshPhysicalMaterial({ color: 0xcfd0d1, roughness: 0.62, roughnessMap: speck, sheen: 0.4, sheenRoughness: 0.8, sheenColor: 0xffffff });
  M.pink = new THREE.MeshPhysicalMaterial({ color: 0xE4007C, roughness: 0.4, roughnessMap: speck, clearcoat: 0.55, clearcoatRoughness: 0.25 });
  M.darkRub = new THREE.MeshPhysicalMaterial({ color: 0x1b1c1f, roughness: 0.55, flatShading: true });
  M.glassDark = new THREE.MeshPhysicalMaterial({ color: 0x08090b, roughness: 0.1, clearcoat: 1, clearcoatRoughness: 0.05 });
  M.clear = new THREE.MeshPhysicalMaterial({ color: 0xffffff, metalness: 0, roughness: 0.04, transparent: true, opacity: 0.12, clearcoat: 1, clearcoatRoughness: 0.02, depthWrite: false, side: THREE.DoubleSide, envMapIntensity: 1.8 });
  M.hub = new THREE.MeshPhysicalMaterial({ color: 0xf1f4f6, roughness: 0.08, transparent: true, opacity: 0.34, clearcoat: 1, depthWrite: false, side: THREE.DoubleSide, envMapIntensity: 1.4 });
  M.mirror = new THREE.MeshPhysicalMaterial({ color: 0xe8eaee, metalness: 1, roughness: 0.08 });
  M.data = new THREE.MeshPhysicalMaterial({ color: 0xd6dade, metalness: 1, roughness: 0.14, iridescence: 1, iridescenceIOR: 1.75, iridescenceThicknessRange: [180, 820], anisotropy: 0.9, anisotropyMap: radial });
  M.cdEdge = new THREE.MeshPhysicalMaterial({ color: 0xcfd7de, roughness: 0.2, transparent: true, opacity: 0.75 });
  M.vinyl = new THREE.MeshPhysicalMaterial({ color: 0x030303, roughness: 0.3, clearcoat: 0.12, clearcoatRoughness: 0.2, envMapIntensity: 0.22, specularIntensity: 0.3, normalMap: grooveNormal(), normalScale: new THREE.Vector2(0.25, 0.25), anisotropy: 1, anisotropyMap: radial });
  M.vinylEdge = new THREE.MeshPhysicalMaterial({ color: 0x060606, roughness: 0.4, clearcoat: 0.3, envMapIntensity: 0.4 });
  M.hole = new THREE.MeshBasicMaterial({ color: 0x141313 });
  M.shells = [0x1e1f22, 0xe7e4dd, 0x9da0a5].map((c, k) => new THREE.MeshPhysicalMaterial({ color: c, roughness: k === 1 ? 0.42 : 0.34, roughnessMap: speck, clearcoat: 0.5, clearcoatRoughness: 0.3 }));
  M.cavity = new THREE.MeshStandardMaterial({ color: 0x121214, roughness: 0.9 });
  M.screw = new THREE.MeshPhysicalMaterial({ color: 0xbfc2c6, metalness: 1, roughness: 0.32 });

  G.cdPrint = new THREE.RingGeometry(CD_R * CD_IN, CD_R * 0.985, 160, 1);
  G.cdBand = new THREE.RingGeometry(CD_R * 0.2, CD_R * CD_IN, 96, 1);
  G.cdHub = new THREE.RingGeometry(CD_R * 0.125, CD_R * 0.2, 96, 1);
  G.cdRim = new THREE.RingGeometry(CD_R * 0.985, CD_R, 160, 1);
  G.cdData = new THREE.RingGeometry(CD_R * 0.2, CD_R * 0.985, 160, 1);
  G.cdEdge = new THREE.CylinderGeometry(CD_R, CD_R, CD_T, 160, 1, true).rotateX(Math.PI / 2);
  G.cdRidge = new THREE.TorusGeometry(CD_R * 0.17, 0.004, 8, 96);
  G.vinyl = new THREE.CylinderGeometry(VR, VR, VT, 180, 1).rotateX(Math.PI / 2);
  G.vLabel = new THREE.CircleGeometry(VR * VL, 96);
  G.vHole = new THREE.CylinderGeometry(0.026, 0.026, VT * 1.1, 24).rotateX(Math.PI / 2);
  G.shell = new RoundedBoxGeometry(TW, TH, TD, 4, 0.06);
  G.screw = new THREE.CylinderGeometry(0.026, 0.026, 0.012, 20).rotateX(Math.PI / 2);
  G.reel = new THREE.CircleGeometry(0.16, 64);
}

/* ---------- covers ---------- */
const imgCache = {};
const loadImg = (src) => imgCache[src] || (imgCache[src] = new Promise((ok) => { const i = new Image(); i.decoding = 'async'; i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src; }));
const artOf = (s) => UP + (s.art || s.thumb);
function coverFit(x, img, cx, cy, w, h) { const k = Math.max(w / img.naturalWidth, h / img.naturalHeight), iw = img.naturalWidth * k, ih = img.naturalHeight * k; x.drawImage(img, cx - iw / 2, cy - ih / 2, iw, ih); }
function containFit(x, img, cx, cy, w, h) { const k = Math.min(w / img.naturalWidth, h / img.naturalHeight), iw = img.naturalWidth * k, ih = img.naturalHeight * k; x.drawImage(img, cx - iw / 2, cy - ih / 2, iw, ih); }

// a CD's printed face: the cover, printed round, with a glossy lacquer over it
function cdCanvas(s, img) {
  const n = 1024, R = n / 2, c = canvas(n), x = c.getContext('2d');
  x.fillStyle = s._glow; x.fillRect(0, 0, n, n);
  if (img) coverFit(x, img, R, R, n, n);
  const g = x.createRadialGradient(R * 0.7, R * 0.6, R * 0.1, R, R, R);
  g.addColorStop(0, 'rgba(255,255,255,.06)'); g.addColorStop(1, 'rgba(0,0,0,.1)');
  x.fillStyle = g; x.fillRect(0, 0, n, n);
  x.strokeStyle = 'rgba(255,255,255,.28)'; x.lineWidth = 3; x.beginPath(); x.arc(R, R, R * (CD_IN / 0.985) + 2, 0, Math.PI * 2); x.stroke();
  return tex(c);
}
// a record's label: the cover, printed round (a label is round)
function labelCanvas(s, img) {
  const n = 640, R = n / 2, c = canvas(n), x = c.getContext('2d');
  x.fillStyle = s._glow; x.fillRect(0, 0, n, n);
  if (img) coverFit(x, img, R, R, n, n);
  const g = x.createRadialGradient(R * 0.7, R * 0.55, 0, R, R, R);
  g.addColorStop(0, 'rgba(255,255,255,.07)'); g.addColorStop(1, 'rgba(0,0,0,.18)');
  x.fillStyle = g; x.fillRect(0, 0, n, n);
  x.strokeStyle = 'rgba(0,0,0,.35)'; x.lineWidth = n * 0.012; x.beginPath(); x.arc(R, R, R * 0.985, 0, Math.PI * 2); x.stroke();
  return tex(c);
}
// a cassette's paper label: the title across a band of the cover's colour, the whole cover at the
// left, the window cut out in the middle (the reels show through it), the facts at the right
const LW = 1.56, LH = 0.74, LY = 0.1, WIN = { x: 0, y: 0.02, w: 0.64, h: 0.22 }, REELS = [-0.2, 0.2];
function fitText(x, str, max, size, weight) { let f = size; do { x.font = `${weight} ${f}px Archivo, system-ui, sans-serif`; f -= 1; } while (x.measureText(str).width > max && f > 10); }
function tapeCanvas(s, img) {
  const w = 1024, h = Math.round(w * LH / LW), k = w / LW, c = canvas(w, h), x = c.getContext('2d');
  const px = (X) => (X + LW / 2) * k, py = (Y) => (LH / 2 - (Y - LY)) * k;
  x.fillStyle = '#f2eee6'; x.beginPath(); x.roundRect(0, 0, w, h, 18); x.fill();
  // paper grain
  for (let n = 0; n < 2200; n++) { x.fillStyle = `rgba(0,0,0,${Math.random() * 0.035})`; x.fillRect(Math.random() * w, Math.random() * h, 1.5, 1.5); }
  // the band with the title
  const bandH = (0.47 - 0.27) * k;
  x.fillStyle = s._glow; x.beginPath(); x.roundRect(0, 0, w, bandH, [18, 18, 0, 0]); x.fill();
  x.fillStyle = s._light ? '#161415' : '#f7f4ee';
  fitText(x, s.title, w * 0.62, 46, 800); x.textBaseline = 'middle'; x.fillText(s.title, 30, bandH * 0.52);
  x.textAlign = 'right'; fitText(x, by(s), w * 0.3, 26, 500); x.globalAlpha = 0.8; x.fillText(by(s), w - 30, bandH * 0.54); x.globalAlpha = 1; x.textAlign = 'left';
  // ruled lines, like a real label
  x.strokeStyle = 'rgba(22,20,21,.13)'; x.lineWidth = 2;
  for (let yy = bandH + 44; yy < h - 20; yy += 44) { x.beginPath(); x.moveTo(px(0.36), yy); x.lineTo(w - 26, yy); x.stroke(); }
  // the whole cover
  const S = 0.34 * k, cx = px(-0.56), cy = py(0.04);
  x.fillStyle = '#ddd8cf'; x.fillRect(cx - S / 2, cy - S / 2, S, S);
  if (img) containFit(x, img, cx, cy, S, S);
  x.strokeStyle = 'rgba(0,0,0,.12)'; x.lineWidth = 2; x.strokeRect(cx - S / 2, cy - S / 2, S, S);
  // the facts
  x.fillStyle = '#2a2627'; x.font = '700 22px Archivo, system-ui, sans-serif'; x.fillText('A', px(0.38), py(0.16));
  x.font = '600 19px Archivo, system-ui, sans-serif'; x.fillStyle = 'rgba(22,20,21,.62)';
  x.fillText(String(s.language || '').toUpperCase(), px(0.46), py(0.16));
  x.fillText(String(s.genre || '').toUpperCase(), px(0.46), py(0.02));
  x.fillText('ARTIUM ORIGINALS', px(0.38), py(-0.13));
  // the window: cut clean through the paper
  x.globalCompositeOperation = 'destination-out';
  x.beginPath(); x.roundRect(px(WIN.x - WIN.w / 2), py(WIN.y + WIN.h / 2), WIN.w * k, WIN.h * k, WIN.h * k / 2); x.fill();
  x.globalCompositeOperation = 'source-over';
  x.strokeStyle = 'rgba(22,20,21,.35)'; x.lineWidth = 3;
  x.beginPath(); x.roundRect(px(WIN.x - WIN.w / 2) - 3, py(WIN.y + WIN.h / 2) - 3, WIN.w * k + 6, WIN.h * k + 6, WIN.h * k / 2 + 3); x.stroke();
  return tex(c);
}
// a reel of tape: the brown pack wound round a white hub with its teeth
function reelTex(pack) {
  const n = 256, R = n / 2, c = canvas(n), x = c.getContext('2d');
  x.fillStyle = '#3a2a21'; x.beginPath(); x.arc(R, R, R * pack, 0, Math.PI * 2); x.fill();
  x.strokeStyle = 'rgba(255,230,200,.06)'; x.lineWidth = 1;
  for (let r = R * 0.38; r < R * pack; r += 2.5) { x.beginPath(); x.arc(R, R, r, 0, Math.PI * 2); x.stroke(); }
  x.fillStyle = '#efece6'; x.beginPath(); x.arc(R, R, R * 0.36, 0, Math.PI * 2); x.fill();
  x.fillStyle = '#1b1b1d'; x.beginPath(); x.arc(R, R, R * 0.24, 0, Math.PI * 2); x.fill();
  x.fillStyle = '#efece6';
  for (let a = 0; a < 6; a++) { x.save(); x.translate(R, R); x.rotate(a * Math.PI / 3); x.fillRect(-4, -R * 0.24, 8, R * 0.09); x.restore(); }
  return tex(c);
}

/* =====================================================================
   THE THINGS ON THE SHELF
   ===================================================================== */
function shadowy(o, cast = true) { o.traverse((m) => { if (m.isMesh) { m.castShadow = cast && !m.material.transparent; m.receiveShadow = true; } }); return o; }
function makeCD(s) {
  const spin = new THREE.Group();
  const print = new THREE.MeshPhysicalMaterial({ color: s._glow, roughness: 0.55, clearcoat: 0.12, clearcoatRoughness: 0.06, envMapIntensity: 0.22, specularIntensity: 0.2 });
  const top = new THREE.Mesh(G.cdPrint, print); top.position.z = CD_T / 2 + 0.0008;
  const band = new THREE.Mesh(G.cdBand, M.mirror); band.position.z = CD_T / 2 + 0.0005;
  const hub = new THREE.Mesh(G.cdHub, M.hub); hub.position.z = CD_T / 2;
  const rim = new THREE.Mesh(G.cdRim, M.hub); rim.position.z = CD_T / 2;
  const data = new THREE.Mesh(G.cdData, M.data); data.rotation.y = Math.PI; data.position.z = -CD_T / 2 - 0.0005;
  const hubB = new THREE.Mesh(G.cdHub, M.hub); hubB.rotation.y = Math.PI; hubB.position.z = -CD_T / 2;
  const edge = new THREE.Mesh(G.cdEdge, M.cdEdge);
  const ridge = new THREE.Mesh(G.cdRidge, M.hub); ridge.position.z = CD_T / 2 + 0.002;
  spin.add(top, band, hub, rim, data, hubB, edge, ridge);
  shadowy(spin); top.castShadow = true; data.castShadow = true;
  spin.userData.art = (img) => { print.map = cdCanvas(s, img); print.color.set(0xffffff); print.needsUpdate = true; };
  return spin;
}
function makeVinyl(s) {
  const spin = new THREE.Group();
  const disc = new THREE.Mesh(G.vinyl, [M.vinylEdge, M.vinyl, M.vinyl]);
  const mk = () => new THREE.MeshStandardMaterial({ color: s._glow, roughness: 0.62, envMapIntensity: 0.5, polygonOffset: true, polygonOffsetFactor: -2 });
  const front = new THREE.Mesh(G.vLabel, mk()), back = new THREE.Mesh(G.vLabel, mk());
  front.position.z = VT / 2 + 0.0008; back.position.z = -VT / 2 - 0.0008; back.rotation.y = Math.PI;
  const hole = new THREE.Mesh(G.vHole, M.hole);
  spin.add(disc, front, back, hole);
  shadowy(spin);
  spin.userData.art = (img) => { const t = labelCanvas(s, img); [front, back].forEach((m) => { m.material.map = t; m.material.color.set(0xffffff); m.material.needsUpdate = true; }); };
  return spin;
}
let REEL_TEX;
function makeTape(s) {
  const g = new THREE.Group();
  const shellMat = M.shells[s._shell];
  const shell = new THREE.Mesh(G.shell, shellMat);
  const F = TD / 2;
  const cavity = new THREE.Mesh(new THREE.PlaneGeometry(WIN.w + 0.06, WIN.h + 0.06), M.cavity); cavity.position.set(WIN.x, WIN.y, F + 0.001);
  if (!REEL_TEX) REEL_TEX = [reelTex(0.97), reelTex(0.64)];
  const reels = REELS.map((rx, k) => { const m = new THREE.Mesh(G.reel, new THREE.MeshStandardMaterial({ map: REEL_TEX[k], transparent: true, roughness: 0.7 })); m.position.set(rx, WIN.y, F + 0.002); return m; });
  const win = new THREE.Mesh(new THREE.PlaneGeometry(WIN.w + 0.02, WIN.h + 0.02), M.clear); win.position.set(WIN.x, WIN.y, F + 0.003);
  const labelMat = new THREE.MeshStandardMaterial({ color: 0xf2eee6, roughness: 0.86, alphaTest: 0.5, transparent: false });
  const label = new THREE.Mesh(new THREE.PlaneGeometry(LW, LH), labelMat); label.position.set(0, LY, F + 0.004);
  // the raised strip along the bottom, with its holes
  const sh = new THREE.Shape(); sh.moveTo(-0.56, -0.53); sh.lineTo(0.56, -0.53); sh.lineTo(0.45, -0.31); sh.lineTo(-0.45, -0.31); sh.closePath();
  const strip = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.014, bevelEnabled: true, bevelThickness: 0.006, bevelSize: 0.008, bevelSegments: 2 }), shellMat); strip.position.z = F - 0.004;
  const holes = [[-0.3, 'c'], [-0.11, 's'], [0.11, 's'], [0.3, 'c']].map(([hx, t]) => { const m = new THREE.Mesh(t === 'c' ? new THREE.CircleGeometry(0.03, 24) : new THREE.PlaneGeometry(0.05, 0.05), M.cavity); m.position.set(hx, -0.42, F + 0.018); return m; });
  const screws = [[-0.82, 0.5], [0.82, 0.5], [-0.82, -0.5], [0.82, -0.5], [0, -0.475]].map(([sx, sy]) => { const m = new THREE.Mesh(G.screw, M.screw); m.position.set(sx, sy, F + (sy === -0.475 ? 0.02 : 0.002)); return m; });
  g.add(shell, cavity, ...reels, win, label, strip, ...holes, ...screws);
  shadowy(g);
  g.userData.reels = reels;
  g.userData.art = (img) => { labelMat.map = tapeCanvas(s, img); labelMat.color.set(0xffffff); labelMat.needsUpdate = true; };
  return g;
}

const items = {};   // song index -> its object on the shelf, made when it first comes near
function item(i) {
  if (items[i]) return items[i];
  const s = SONGS[i], outer = new THREE.Group();
  const body = s._kind === 'cd' ? makeCD(s) : s._kind === 'vinyl' ? makeVinyl(s) : makeTape(s);
  outer.add(body);
  outer.userData = { i, kind: s._kind, spin: body, vel: 0, angle: 0, reels: body.userData.reels || null };
  body.rotation.z = s._kind === 'tape' ? 0 : ((hash(s.id) % 360) * Math.PI) / 180;
  outer.userData.angle = body.rotation.z;
  loadImg(artOf(s)).then((img) => { body.userData.art(img); artDone(); });
  scene.add(outer);
  return (items[i] = outer);
}

/* =====================================================================
   THE PORTABLE DISC PLAYER (our own design)
   ===================================================================== */
let player3, lidHinge, seat, dmTex, dmLow, dmCtx, playBtnMeshes = {};
function dotMatrix() {
  const c = canvas(640, 190); dmCtx = c.getContext('2d');
  dmLow = canvas(64, 19);
  dmTex = tex(c);
  drawDisplay('ON RECORD', '', '', 0);
  return dmTex;
}
let dmLast = '';
function drawDisplay(l1, l2, l2r, off) {
  const key = l1 + '|' + l2 + '|' + l2r + '|' + off;
  if (key === dmLast || !dmCtx) return; dmLast = key;
  const lx = dmLow.getContext('2d', { willReadFrequently: true });
  lx.clearRect(0, 0, 64, 19); lx.fillStyle = '#fff'; lx.textBaseline = 'top'; lx.font = '700 8px Archivo, system-ui, sans-serif';
  const w1 = lx.measureText(l1).width;
  if (w1 > 62) { const span = w1 + 14, o = off % span; lx.fillText(l1, 1 - o, 0); lx.fillText(l1, 1 - o + span, 0); } else lx.fillText(l1, 1, 0);
  lx.fillText(l2, 1, 10);
  if (l2r) { lx.textAlign = 'right'; lx.fillText(l2r, 63, 10); lx.textAlign = 'left'; }
  const d = lx.getImageData(0, 0, 64, 19).data, x = dmCtx;
  x.fillStyle = '#060709'; x.fillRect(0, 0, 640, 190);
  for (let yy = 0; yy < 19; yy++) for (let xx = 0; xx < 64; xx++) {
    const lit = d[(yy * 64 + xx) * 4 + 3] > 110;
    x.fillStyle = lit ? '#f6f1e6' : 'rgba(255,255,255,.05)';
    x.beginPath(); x.arc(xx * 10 + 5, yy * 10 + 5, lit ? 3.9 : 3.3, 0, Math.PI * 2); x.fill();
  }
  dmTex.needsUpdate = true;
}
function arcTextTex() {
  const n = 1024, R = n / 2, c = canvas(n), x = c.getContext('2d');
  const unit = 'ARTIUM ORIGINALS   ·   HANDLE DISCS BY THE EDGE   ·   ON RECORD   ·   ';
  x.font = '600 19px Archivo, system-ui, sans-serif'; x.fillStyle = 'rgba(38,38,42,.62)'; x.textBaseline = 'middle'; x.textAlign = 'center';
  const rad = R * 0.935; let a = -Math.PI / 2, k = 0;
  while (a < Math.PI * 1.5 - 0.02) {
    const ch = unit[k % unit.length], w = x.measureText(ch).width + 2.2;
    const mid = a + w / 2 / rad;
    x.save(); x.translate(R + Math.cos(mid) * rad, R + Math.sin(mid) * rad); x.rotate(mid + Math.PI / 2); x.fillText(ch, 0, 0); x.restore();
    a += w / rad; k++;
  }
  return tex(c);
}
function glyphTex(kind, col) {
  const c = canvas(128, 64), x = c.getContext('2d'); x.fillStyle = col;
  const tri = (x0, dir) => { x.beginPath(); x.moveTo(x0, 20); x.lineTo(x0 + 16 * dir, 32); x.lineTo(x0, 44); x.closePath(); x.fill(); };
  if (kind === 'play') { tri(46, 1); x.fillRect(70, 21, 5, 22); x.fillRect(79, 21, 5, 22); }
  if (kind === 'prev') { x.fillRect(40, 21, 4, 22); tri(62, -1); tri(78, -1); }
  if (kind === 'next') { tri(50, 1); tri(66, 1); x.fillRect(84, 21, 4, 22); }
  return tex(c);
}
function textTex(lines, w, h, size, col) {
  const c = canvas(w, h), x = c.getContext('2d'); x.fillStyle = col; x.textBaseline = 'top';
  lines.forEach((l, k) => { x.font = `${k ? 500 : 700} ${size}px Archivo, system-ui, sans-serif`; x.fillText(l, 0, k * size * 1.45); });
  return tex(c);
}
function wellTex() {
  const n = 512, R = n / 2, c = canvas(n), x = c.getContext('2d');
  const g = x.createRadialGradient(R, R, 0, R, R, R);
  g.addColorStop(0, '#34353a'); g.addColorStop(0.8, '#26272b'); g.addColorStop(0.95, '#141517'); g.addColorStop(1, '#0c0c0e');
  x.fillStyle = g; x.fillRect(0, 0, n, n);
  x.strokeStyle = 'rgba(255,255,255,.035)'; for (let r = R * 0.3; r < R * 0.92; r += 6) { x.beginPath(); x.arc(R, R, r, 0, Math.PI * 2); x.stroke(); }
  return tex(c);
}
function makePlayer() {
  const p = new THREE.Group(), F = PD / 2;
  const body = new THREE.Mesh(new RoundedBoxGeometry(PW, PH, PD, 6, 0.16), M.alu);
  const well = new THREE.Mesh(new THREE.CircleGeometry(WELL_R, 128), new THREE.MeshStandardMaterial({ map: wellTex(), roughness: 0.78 })); well.position.set(0, WELL_Y, F + 0.001);
  const lip = new THREE.Mesh(new THREE.TorusGeometry(WELL_R + 0.012, 0.02, 16, 160), M.aluPolish); lip.position.set(0, WELL_Y, F);
  const spindle = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.115, 0.05, 48).rotateX(Math.PI / 2), M.chrome); spindle.position.set(0, WELL_Y, F + 0.025);
  const balls = [0, 1, 2].map((k) => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.014, 12, 8), M.chrome); const a = k * Math.PI * 2 / 3; m.position.set(Math.cos(a) * 0.072, WELL_Y + Math.sin(a) * 0.072, F + 0.052); return m; });
  seat = new THREE.Group(); seat.position.set(0, WELL_Y, F + 0.036);
  // the clear lid, hinged on the left
  lidHinge = new THREE.Group(); lidHinge.position.set(-WELL_R - 0.03, WELL_Y, F + 0.078);
  const lid = new THREE.Group(); lid.position.x = WELL_R + 0.03;
  const glass = new THREE.Mesh(new THREE.CircleGeometry(WELL_R + 0.02, 128), M.clear);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(WELL_R + 0.02, 0.026, 16, 160), M.aluPolish);
  const print = new THREE.Mesh(new THREE.CircleGeometry(WELL_R, 128), new THREE.MeshStandardMaterial({ map: arcTextTex(), transparent: true, depthWrite: false, roughness: 0.4 })); print.position.z = 0.002;
  const latch = new THREE.Mesh(new RoundedBoxGeometry(0.09, 0.24, 0.05, 3, 0.02), M.aluPolish); latch.position.set(WELL_R + 0.06, 0, -0.01);
  lid.add(glass, print, ring, latch);
  const barrels = [-0.36, 0.36].map((by) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.22, 24), M.aluPolish); m.position.set(0, by, -0.02); return m; });
  lidHinge.add(lid, ...barrels);
  // the display
  const disp = new THREE.Mesh(new RoundedBoxGeometry(1.08, 0.4, 0.03, 3, 0.012), M.glassDark); disp.position.set(-0.38, -0.8, F + 0.004);
  const dots = new THREE.Mesh(new THREE.PlaneGeometry(0.98, 0.29), new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0xffffff, emissiveMap: dotMatrix(), emissiveIntensity: 1.05, roughness: 0.3 })); dots.position.set(-0.38, -0.8, F + 0.0205);
  const cover = new THREE.Mesh(new THREE.PlaneGeometry(1.02, 0.34), M.clear); cover.position.set(-0.38, -0.8, F + 0.022);
  // the label's logo and the small print
  const logo = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.62 * 493 / 1125), new THREE.MeshStandardMaterial({ transparent: true, roughness: 0.5, depthWrite: false }));
  logo.position.set(0.6, -0.7, F + 0.002);
  new THREE.TextureLoader().load(UP + 'img/brand/originals-logo-black.png', (t) => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; logo.material.map = t; logo.material.needsUpdate = true; });
  const micro = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.127), new THREE.MeshStandardMaterial({ map: textTex(['PORTABLE DISC PLAYER', 'Made for the songs of Artium Originals'], 700, 127, 26, 'rgba(30,30,34,.78)'), transparent: true, depthWrite: false, roughness: 0.5 }));
  micro.position.set(0.62, -0.95, F + 0.002);
  // the keys: previous, play (in the label's pink), next
  const keys = [['prev', -0.56, M.rubber, '#3a3b3f'], ['play', 0, M.pink, '#ffffff'], ['next', 0.56, M.rubber, '#3a3b3f']].map(([k, kx, mat, col]) => {
    const b = new THREE.Mesh(new RoundedBoxGeometry(0.46, 0.22, 0.07, 4, 0.05), mat); b.position.set(kx, -1.24, F + 0.02); b.userData.btn = k;
    const gl = new THREE.Mesh(new THREE.PlaneGeometry(0.24, 0.12), new THREE.MeshBasicMaterial({ map: glyphTex(k, col), transparent: true, depthWrite: false, toneMapped: false })); gl.position.set(kx, -1.24, F + 0.0555); gl.userData.btn = k;
    playBtnMeshes[k] = b; return [b, gl];
  }).flat();
  // the volume wheel on the right edge, a headphone socket on top
  const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.19, 0.1, 44).rotateX(Math.PI / 2), M.darkRub); wheel.position.set(PW / 2 - 0.06, -0.2, 0);
  const jack = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.05, 32), M.chrome); jack.position.set(0.62, PH / 2 + 0.012, 0);
  const jackHole = new THREE.Mesh(new THREE.CircleGeometry(0.022, 24), M.hole); jackHole.rotation.x = -Math.PI / 2; jackHole.position.set(0.62, PH / 2 + 0.038, 0);
  // the seams of the case
  const seam = new THREE.Mesh(new THREE.BoxGeometry(PW - 0.2, 0.004, 0.002), M.cavity); seam.position.set(0, -0.52, F + 0.001);
  p.add(body, well, lip, spindle, ...balls, seat, lidHinge, disp, dots, cover, logo, micro, ...keys, wheel, jack, jackHole, seam);
  shadowy(p);
  scene.add(p);
  return p;
}

/* =====================================================================
   STATE AND LAYOUT
   ===================================================================== */
let filter = 'all', order = SONGS.map((s, i) => i), posOf = {};
let pos = 0, target = 0, cur = -1;
let playing = -1, isPlaying = false, drift = 0, playSeq = 0;
let W = 1, H = 1, halfW = 1, halfH = 1, phone = false, lastNow = 0;
let pm = 0, dk = 0, lidOpen = 0, lidTarget = 0, discSpeed = 0;
let disc3 = null, flying = null, tour = null, touring = false;
const reindex = () => { posOf = {}; order.forEach((i, k) => { posOf[i] = k; }); };
reindex();

function resize() {
  const r = stage.getBoundingClientRect();
  const w = Math.max(1, Math.round(r.width || innerWidth)), h = Math.max(1, Math.round(r.height || innerHeight));
  if (w === W && h === H) return;
  W = w; H = h; phone = W < 720;
  camera.aspect = W / H; camera.updateProjectionMatrix();
  halfH = CAM_Z * Math.tan((FOV * Math.PI) / 360); halfW = halfH * camera.aspect;
  if (renderer) renderer.setSize(W, H, false);
}

const SIZE = { cd: 1, vinyl: 0.92, tape: 0.98 };
const P = new THREE.Vector3(), Q = new THREE.Quaternion(), E = new THREE.Euler(), S3 = new THREE.Vector3();
function placeItem(o, d) {
  const ad = Math.abs(d), sg = Math.sign(d), near = Math.min(ad, 1), far = Math.max(0, ad - 1);
  const sp1 = phone ? Math.min(2.3, halfW * 1.15) : 2.55, sp2 = phone ? 1.6 : 1.95;
  const unit = phone ? Math.min(0.78, halfW / 1.55) : 1;
  let x = sg * (near * sp1 + far * sp2), y = (phone ? 0.42 : 0.12) - near * 0.1, z = -(near * 1.35 + far * 0.3);
  // while a song is on, the shelf steps back behind the player and opens out
  const h = smooth(pm);
  x *= 1 + h * (phone ? 0.35 : 0.62); y += h * (phone ? 0.1 : -0.05); z -= h * 0.8;
  const sc = unit * SIZE[o.userData.kind] * (1 + (1 - near) * 0.16) * (1 - h * 0.3);
  o.position.set(x, y, z);
  o.rotation.set(-0.16 + near * 0.04, clamp(-d * 0.16, -0.45, 0.45), o.userData.kind === 'tape' ? sg * -0.04 : 0);
  o.scale.setScalar(sc);
}
function playerPose() {
  const hid = { p: [0, -halfH - 2.8, 0.4], r: [-0.3, 0, 0], s: phone ? 0.7 : 1 };
  const ctr = phone
    ? { p: [0, -0.42, 0.6], r: [-0.05, -0.12, 0], s: Math.min(0.74, (halfW * 1.45) / PW) }
    : { p: [0, -0.08, 1.0], r: [-0.06, -0.16, 0], s: 1 };
  const dock = phone
    ? { p: [halfW - 0.55, -halfH + 2.35, 0.6], r: [-0.08, -0.3, 0], s: 0.3 }
    : { p: [halfW - 1.05, -halfH + 1.45, 0.8], r: [-0.08, -0.35, 0], s: 0.4 };
  const a = smooth(dk), b = smooth(pm);
  const v = (k, n) => lerp(lerp(hid[k][n], dock[k][n], a), ctr[k][n], b);
  player3.position.set(v('p', 0), v('p', 1), v('p', 2));
  player3.rotation.set(v('r', 0), v('r', 1), v('r', 2));
  player3.scale.setScalar(lerp(lerp(hid.s, dock.s, a), ctr.s, b));
}

/* =====================================================================
   THE FRAME
   ===================================================================== */
const tweens = [];
const tween = (dur, fn, done) => { tweens.push({ t0: performance.now(), dur, fn, done }); };
let dmTick = 0, dmOff = 0;
function frame(now) {
  requestAnimationFrame(frame);
  if (!renderer) return;
  const dt = Math.min(0.05, (now - (lastNow || now)) / 1000); lastNow = now;
  const k = (rate) => (reduce ? 1 : 1 - Math.exp(-dt * rate));
  pos += (target - pos) * k(7);
  if (Math.abs(target - pos) < 0.0005) pos = target;
  const c = order[clamp(Math.round(pos), 0, order.length - 1)];
  if (c !== cur && c != null) show(c);

  // the player: hidden until a song is on; centred while the playing song is the one in front
  const hero = playing >= 0 && order[Math.round(target)] === playing ? 1 : 0;
  pm += (hero - pm) * k(3.2);
  dk += ((playing >= 0 ? 1 : 0) - dk) * k(3.2);
  document.body.classList.toggle('has-player', playing >= 0);

  // the shelf
  Object.values(items).forEach((o) => { o.visible = false; });
  const lo = Math.max(0, Math.floor(pos - 4)), hi = Math.min(order.length - 1, Math.ceil(pos + 4));
  for (let n = lo; n <= hi; n++) {
    const i = order[n], o = item(i), d = n - pos;
    o.visible = !(o.userData.kind === 'cd' && (i === playing || (flying && flying.i === i)));   // a CD in the player has left the shelf
    placeItem(o, d);
    const u = o.userData;
    if (Math.abs(u.vel) > 0.001) { u.angle += u.vel * dt; u.vel *= Math.exp(-dt * 1.5); }
    if (u.reels) { u.reels[0].rotation.z = u.angle * 2.2; u.reels[1].rotation.z = u.angle * 2.9; }
    else u.spin.rotation.z = u.angle;
  }

  // the lid, the disc in the player, the flight
  for (let t = tweens.length - 1; t >= 0; t--) { const tw = tweens[t], p = clamp((now - tw.t0) / tw.dur, 0, 1); tw.fn(p); if (p >= 1) { tweens.splice(t, 1); if (tw.done) tw.done(); } }
  lidOpen += (lidTarget - lidOpen) * k(5.5);
  lidHinge.rotation.y = -1.9 * smooth(clamp(lidOpen, 0, 1));
  playerPose();
  discSpeed += ((isPlaying && disc3 && !reduce ? 9 : 0) - discSpeed) * k(1.6);
  if (disc3) disc3.rotation.z -= discSpeed * dt;
  if (isPlaying) drift += dt;

  // the camera: home, or on its tour of the player
  if (tour) {
    const st = tour.steps[tour.k];
    player3.updateMatrixWorld();
    const lk = new THREE.Vector3(...st.look), ey = new THREE.Vector3(...st.eye).sub(lk).multiplyScalar(phone ? 1.9 : 1).add(lk);   // a narrow screen needs the camera further back
    const eye = player3.localToWorld(ey), look = player3.localToWorld(lk);
    camEye.lerp(eye, k(2.4)); camLook.lerp(look, k(2.8));
  } else { camEye.lerp(CAM_HOME, k(2.6)); camLook.lerp(LOOK_HOME, k(3)); }
  camera.position.copy(camEye); camera.lookAt(camLook);

  // the display, ten times a second
  if (now - dmTick > 100) { dmTick = now; dmOff++; updateDisplay(); updateDeck(); }
  hoverRing();
  renderer.render(scene, camera);
  if (!loaded) loadTick();
}

/* ---------- the display and the deck ---------- */
const hms = (t) => { t = Math.max(0, Math.floor(t || 0)); return `${Math.floor(t / 3600)}:${String(Math.floor(t / 60) % 60).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`; };
const ms = (t) => { t = Math.max(0, Math.floor(t || 0)); return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`; };
function elapsed() { return yt && yt.getCurrentTime && SONGS[playing] && SONGS[playing].yt ? yt.getCurrentTime() || 0 : drift; }
function duration() { return yt && yt.getDuration && SONGS[playing] && SONGS[playing].yt ? yt.getDuration() || 0 : 0; }
let readingUntil = 0;
function updateDisplay() {
  if (playing < 0) { drawDisplay('ON RECORD', 'READY', '', 0); return; }
  const s = SONGS[playing];
  if (performance.now() < readingUntil) { drawDisplay('READING', '-:--:--', KIND_TAG[s._kind].toUpperCase(), 0); return; }
  const blink = !isPlaying && (dmOff >> 2) % 2;
  drawDisplay(s.title.toUpperCase(), blink ? '' : hms(elapsed()), isPlaying ? KIND_TAG[s._kind].toUpperCase() : 'PAUSE', dmOff);
}
function updateDeck() {
  if (playing < 0) { $('#np-time').textContent = ''; $('#np-prog').style.transform = 'scaleX(0)'; return; }
  const e = elapsed(), d = duration();
  $('#np-time').textContent = d ? `${ms(e)} / ${ms(d)}` : ms(e);
  $('#np-prog').style.transform = `scaleX(${d ? clamp(e / d, 0, 1).toFixed(4) : 0})`;
}

/* ---------- the dotted ring round the one in front ---------- */
const ringEl = $('#ring');
let hovering = false, dragging = null;
const V = new THREE.Vector3(), Vr = new THREE.Vector3();
function frontScreen() {
  const i = order[Math.round(target)], o = items[i]; if (!o) return null;
  o.updateMatrixWorld();
  const R = o.userData.kind === 'tape' ? TW * 0.56 : o.userData.kind === 'vinyl' ? VR : CD_R;
  o.getWorldPosition(V);
  Vr.setFromMatrixColumn(camera.matrixWorld, 0).multiplyScalar(R * o.scale.x).add(V);
  V.project(camera); Vr.project(camera);
  const x = (V.x * 0.5 + 0.5) * W, y = (-V.y * 0.5 + 0.5) * H, xr = (Vr.x * 0.5 + 0.5) * W;
  return { x, y, r: Math.abs(xr - x) };
}
function hoverRing() {
  const on = (hovering || (dragging && dragging.mode === 'spin')) && !touring && pm < 0.05 && Math.abs(pos - target) < 0.15;
  ringEl.classList.toggle('on', on);
  if (!on) return;
  const f = frontScreen(); if (!f) return;
  const size = f.r * 2 * 1.14;
  ringEl.style.width = ringEl.style.height = size + 'px';
  ringEl.style.transform = `translate(${(f.x - size / 2).toFixed(1)}px, ${(f.y - size / 2).toFixed(1)}px)`;
}

/* =====================================================================
   THE RELEASE IN FRONT
   ===================================================================== */
const PLATS = [['spotify', 'Spotify'], ['apple', 'Apple Music'], ['jiosaavn', 'JioSaavn'], ['youtube', 'YouTube']];
function show(i) {
  cur = i;
  const s = SONGS[i];
  $('#t-title').textContent = s.title;
  $('#t-by').textContent = by(s);
  $('#t-kind').textContent = KIND_NAME[s._kind];
  $('#t-lang').textContent = s.language || '';
  $('#t-genre').textContent = s.genre || '';
  $('#plats').innerHTML = PLATS.filter((p) => s[p[0]]).map((p) => `<a href="${esc(s[p[0]])}" target="_blank" rel="noopener">${p[1]}</a>`).join('') +
    `<a class="more" href="../#${esc(s.id)}">About the song</a>`;
  document.documentElement.style.setProperty('--glow', s._glow);
  const n = posOf[i];
  $('#prev').disabled = n === 0; $('#next').disabled = n === order.length - 1;
  $('#tag').textContent = playing === i ? (isPlaying ? 'Playing · drag to spin' : 'Paused · drag to spin') : playable(s) ? 'Play · drag to spin' : 'Drag to spin';
  stage.setAttribute('aria-label', `${s.title}, by ${by(s)}, on ${KIND_NAME[s._kind]}. Arrow keys move along the shelf, Enter plays`);
  queueEl.querySelectorAll('li').forEach((li) => li.classList.toggle('cur', +li.dataset.i === i));
  const li = queueEl.querySelector(`li[data-i="${i}"]`);
  if (li) { const q = $('.queue'), top = li.offsetTop - q.clientHeight / 2 + li.offsetHeight / 2; q.scrollTo({ top, behavior: reduce ? 'auto' : 'smooth' }); }
  syncDeck();
  history.replaceState(null, '', location.pathname + location.search + '#' + s.id);
}
function syncDeck() {
  const s = SONGS[playing >= 0 ? playing : cur]; if (!s) return;
  $('#np-title').textContent = s.title; $('#np-by').textContent = by(s) + ' · ' + KIND_NAME[s._kind];
  const img = $('#np-art'), src = UP + (s.thumb || s.art); if (img.getAttribute('src') !== src) img.src = src;
  const on = playing >= 0 && isPlaying;
  $('#play').classList.toggle('on', on);
  $('#play').setAttribute('aria-label', on ? 'Pause' : playing >= 0 ? 'Resume' : 'Play ' + s.title);
  $('#play').disabled = playing < 0 && !playable(s);
  document.body.classList.toggle('is-playing', on);
  queueEl.querySelectorAll('li').forEach((li) => li.classList.toggle('on', +li.dataset.i === playing));
}
function goTo(n, user) {
  target = clamp(Math.round(n), 0, order.length - 1);
  if (reduce) pos = target;
  if (user) count('originals/records/move');
}
const goSong = (i, user) => { if (posOf[i] == null) setFilter('all'); goTo(posOf[i], user); };

/* ---------- the shelf, in order (right) ---------- */
const queueEl = $('#queue');
function renderQueue() {
  queueEl.innerHTML = order.map((i) => { const s = SONGS[i]; return `<li data-i="${i}"><button type="button"><img src="${UP}${esc(s.thumb || s.art)}" alt="" loading="lazy"><span><b>${esc(s.title)}</b><small>${esc(by(s))}</small></span><em>${KIND_TAG[s._kind]}</em></button></li>`; }).join('');
  queueEl.querySelectorAll('button').forEach((b) => b.addEventListener('click', () => { endTour(); goSong(+b.parentNode.dataset.i, true); }));
}
function setFilter(f) {
  filter = f;
  const keep = cur;
  order = SONGS.map((s, i) => i).filter((i) => f === 'all' || SONGS[i]._kind === f);
  reindex(); renderQueue();
  const n = posOf[keep] != null ? posOf[keep] : 0;
  pos = target = n; cur = -1;
  document.querySelectorAll('.seg button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.f === f)));
}
document.querySelectorAll('.seg button').forEach((b) => b.addEventListener('click', () => { setFilter(b.dataset.f); count('originals/records/filter-' + b.dataset.f); }));

/* =====================================================================
   PLAYING: the disc flies into the player, the lid closes, the song starts
   ===================================================================== */
let yt = null, ytReady = null;
const playerEl = $('#player');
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
function setPlaying(on) { isPlaying = on; syncDeck(); if (cur >= 0) $('#tag').textContent = playing === cur ? (on ? 'Playing · drag to spin' : 'Paused · drag to spin') : 'Play · drag to spin'; }

function startAudio(s, i) {
  playerEl.hidden = false;
  if (s.yt) {
    $('#spv').hidden = true; $('#spv').innerHTML = ''; playerEl.classList.remove('sp');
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
              else if (e.data === 0) { setPlaying(false); const n = posOf[playing]; if (n != null && n < order.length - 1) { const nx = order[n + 1]; goTo(n + 1); setTimeout(() => play(nx), 900); } }
            }
          }
        });
      } else yt.loadVideoById(s.yt);
    });
  } else {
    if (yt && yt.pauseVideo) yt.pauseVideo();
    const yv = document.getElementById('ytv'); if (yv) yv.hidden = true;
    playerEl.classList.add('sp');
    const sp = $('#spv'); sp.hidden = false;
    sp.innerHTML = `<iframe title="Spotify player: ${esc(s.title)}" src="https://open.spotify.com/embed/track/${spotifyId(s.spotify)}?utm_source=artium-originals" allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"></iframe>`;
    setPlaying(true);
  }
}

function play(i) {
  const s = SONGS[i];
  if (!playable(s)) return;
  count('originals/records/play/' + s.id);
  const seq = ++playSeq;
  endTour();
  if (order[Math.round(target)] !== i) goSong(i);
  const was = disc3;
  playing = i; drift = 0; isPlaying = false; syncDeck();
  startAudio(s, i);   // straight away, inside the click, so no browser blocks the sound
  if (!renderer) return;
  readingUntil = performance.now() + (reduce ? 0 : 1900);
  // the old disc lifts out and fades away
  if (was) {
    disc3 = null; seat.remove(was); scene.add(was);
    player3.updateMatrixWorld(); seat.updateMatrixWorld(); seat.matrixWorld.decompose(P, Q, S3);
    was.position.copy(P); was.quaternion.copy(Q); was.scale.copy(S3);
    const p0 = was.position.clone(), up = new THREE.Vector3(0, 0, 1).applyQuaternion(Q);
    if (reduce) scene.remove(was);
    else tween(520, (t) => { was.position.copy(p0).addScaledVector(up, ease(t) * 1.2).y += ease(t) * 0.8; was.scale.copy(S3).multiplyScalar(1 - t * 0.9); }, () => scene.remove(was));
  }
  const d = makeCD(s); loadImg(artOf(s)).then((img) => d.userData.art(img));
  if (reduce) { seat.add(d); disc3 = d; return; }
  lidTarget = 1;
  // where it starts: the disc itself, or (for a tape or a record) rising out of it
  const src = items[i]; src.updateMatrixWorld();
  const p0 = new THREE.Vector3(), q0 = new THREE.Quaternion(), s0 = new THREE.Vector3();
  (src.userData.kind === 'cd' ? src.userData.spin : src).matrixWorld.decompose(p0, q0, s0);
  if (src.userData.kind !== 'cd') s0.multiplyScalar(0.55);
  d.position.copy(p0); d.quaternion.copy(q0); d.scale.copy(s0); scene.add(d);
  flying = { i, d };
  const p1 = new THREE.Vector3(), q1 = new THREE.Quaternion(), s1 = new THREE.Vector3(), above = new THREE.Vector3();
  const seatNow = () => { player3.updateMatrixWorld(); seat.matrixWorld.decompose(p1, q1, s1); above.set(0, 0, 0.75).applyQuaternion(q1).multiplyScalar(s1.x).add(p1); };
  tween(1150, (t) => {
    if (seq !== playSeq) return;
    seatNow(); const e = ease(t);
    d.position.lerpVectors(p0, above, e); d.position.z += Math.sin(Math.PI * t) * 1.1;
    d.quaternion.slerpQuaternions(q0, q1, e);
    d.scale.lerpVectors(s0, s1, e);
  }, () => {
    if (seq !== playSeq) { scene.remove(d); return; }
    const from = d.position.clone(), qa = d.quaternion.clone();
    tween(420, (t) => { seatNow(); const e = smooth(t); d.position.lerpVectors(from, p1, e); d.quaternion.slerpQuaternions(qa, q1, e); }, () => {
      scene.remove(d); flying = null;
      if (seq !== playSeq) return;
      d.position.set(0, 0, 0); d.quaternion.identity(); d.scale.setScalar(1); seat.add(d); disc3 = d;
      lidTarget = 0;
      setTimeout(() => { if (seq === playSeq) startTour(seq); }, 650);
    });
  });
}
function togglePlay() {
  if (playing >= 0 && yt && SONGS[playing].yt && yt.getPlayerState) { if (isPlaying) yt.pauseVideo(); else yt.playVideo(); return; }
  if (playing >= 0) return;   // Spotify plays inside its own card
  play(cur);
}
$('#play').addEventListener('click', togglePlay);
$('#p-close').addEventListener('click', stopAll);
function stopAll() {
  if (yt && yt.stopVideo) yt.stopVideo();
  $('#spv').innerHTML = '';
  playerEl.hidden = true;
  playSeq++; endTour();
  if (disc3) { seat.remove(disc3); disc3 = null; }
  playing = -1; lidTarget = 0; setPlaying(false); syncDeck();
}

/* ---------- the camera's tour: the disc, the display, the small print ---------- */
const capEl = $('#cap'), capT = $('#capt');
const STEPS = [
  { cap: 'The disc, spinning', eye: [1.35, WELL_Y + 1.05, 2.6], look: [0.0, WELL_Y - 0.1, PD / 2] },
  { cap: 'The display', eye: [-0.2, -0.56, 1.12], look: [-0.38, -0.8, PD / 2] },
  { cap: 'The small print', eye: [1.2, -0.6, 1.3], look: [0.55, -0.84, PD / 2] }
];
function startTour(seq) {
  if (reduce || !renderer) return;
  tour = { k: 0, seq, steps: STEPS }; touring = true; document.body.classList.add('touring');
  const stepTo = (k) => {
    if (!tour || tour.seq !== seq) return;
    if (k >= STEPS.length) { endTour(); return; }
    tour.k = k; capEl.classList.remove('on');
    setTimeout(() => { if (tour && tour.seq === seq) { capT.textContent = STEPS[k].cap; capEl.classList.add('on'); } }, 350);
    tour.timer = setTimeout(() => stepTo(k + 1), 2700);
  };
  stepTo(0);
}
function endTour() {
  if (!tour && !touring) return;
  if (tour) clearTimeout(tour.timer);
  tour = null; touring = false; document.body.classList.remove('touring'); capEl.classList.remove('on');
}

/* =====================================================================
   MOVING ALONG, SPINNING, CLICKING
   ===================================================================== */
let wheelT = 0;
addEventListener('wheel', (e) => {
  if (!$('#list').hidden || e.target.closest('.player, .queue')) return;
  e.preventDefault(); endTour();
  const dlt = (Math.abs(e.deltaY) > Math.abs(e.deltaX) ? e.deltaY : e.deltaX) * (e.deltaMode === 1 ? 30 : 1);
  target = clamp(target + dlt * 0.0032, 0, order.length - 1);
  if (reduce) pos = target;
  clearTimeout(wheelT); wheelT = setTimeout(() => { goTo(target); }, 140);
}, { passive: false });

const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
function pick(x, y) {
  if (!renderer) return null;
  const r = stage.getBoundingClientRect();
  ndc.set(((x - r.left) / r.width) * 2 - 1, -((y - r.top) / r.height) * 2 + 1);
  ray.setFromCamera(ndc, camera);
  const list = Object.values(items).filter((o) => o.visible);
  if (playing >= 0) list.push(player3);
  const hits = ray.intersectObjects(list, true);
  for (const h of hits) {
    let o = h.object, btn = null;
    while (o) { if (o.userData.btn && !btn) btn = o.userData.btn; if (o === player3) return { player: true, btn }; if (o.userData.i != null && o.userData.kind) return { i: o.userData.i }; o = o.parent; }
  }
  return null;
}
const isFront = (hit) => hit && hit.i != null && hit.i === order[Math.round(target)] && Math.abs(pos - target) < 0.3 && pm < 0.5;
stage.addEventListener('pointerdown', (e) => {
  if (e.button > 0) return;
  endTour();
  const hit = pick(e.clientX, e.clientY);
  dragging = { x0: e.clientX, y0: e.clientY, moved: false, hit, t: performance.now() };
  if (isFront(hit)) {
    const f = frontScreen(), o = items[hit.i];
    Object.assign(dragging, { mode: 'spin', cx: f.x, cy: f.y, a: Math.atan2(e.clientY - f.y, e.clientX - f.x), o, vel: 0 });
    o.userData.vel = 0;
  } else Object.assign(dragging, { mode: 'shelf', start: target });
  try { stage.setPointerCapture(e.pointerId); } catch (err) {}
  stage.classList.add('dragging');
});
stage.addEventListener('pointermove', (e) => {
  if (!dragging) {
    const hit = pick(e.clientX, e.clientY);
    hovering = isFront(hit);
    stage.classList.toggle('over', !!hit);
    return;
  }
  const dx = e.clientX - dragging.x0, dy = e.clientY - dragging.y0;
  if (Math.hypot(dx, dy) > 6) dragging.moved = true;
  if (dragging.mode === 'spin') {
    const a = Math.atan2(e.clientY - dragging.cy, e.clientX - dragging.cx);
    let da = a - dragging.a; if (da > Math.PI) da -= Math.PI * 2; if (da < -Math.PI) da += Math.PI * 2;
    dragging.a = a;
    const u = dragging.o.userData, now = performance.now(), ddt = Math.max(0.008, (now - dragging.t) / 1000);
    u.angle -= da; dragging.vel = lerp(dragging.vel, -da / ddt, 0.5); dragging.t = now;
  } else if (dragging.moved) {
    target = clamp(dragging.start - dx / (phone ? 150 : 230), 0, order.length - 1);
    if (reduce) pos = target;
  }
});
function endDrag(e) {
  if (!dragging) return;
  const d = dragging; dragging = null; stage.classList.remove('dragging');
  if (d.mode === 'spin') {
    if (d.moved) { d.o.userData.vel = performance.now() - d.t < 80 ? clamp(d.vel, -40, 40) : 0; return; }
    const i = d.hit.i;
    if (playing === i) togglePlay(); else play(i);
    return;
  }
  if (d.moved) { goTo(target); return; }
  if (!e || e.type === 'pointercancel') return;
  const hit = d.hit;
  if (!hit) return;
  if (hit.player) {
    if (pm < 0.5) { goSong(playing, true); return; }
    if (hit.btn === 'play') togglePlay();
    else if (hit.btn === 'prev' || hit.btn === 'next') { const n = posOf[playing] + (hit.btn === 'next' ? 1 : -1); if (order[n] != null) play(order[n]); }
    return;
  }
  if (hit.i != null) {
    if (hit.i === order[Math.round(target)]) { if (playing === hit.i) togglePlay(); else play(hit.i); }
    else goSong(hit.i, true);
  }
}
stage.addEventListener('pointerup', endDrag);
stage.addEventListener('pointercancel', endDrag);
stage.addEventListener('pointerleave', () => { if (!dragging) { hovering = false; stage.classList.remove('over'); } });

addEventListener('keydown', (e) => {
  if (e.target.closest('input') || !$('#list').hidden) return;
  if (e.key === '/') { e.preventDefault(); openList(); return; }
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  if (e.key === 'Escape') { endTour(); return; }
  if (e.target.closest('button, a') && (e.key === 'Enter' || e.key === ' ')) return;
  if (e.key === 'ArrowRight' || e.key === 'ArrowDown') { e.preventDefault(); endTour(); goTo(target + 1, true); }
  else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') { e.preventDefault(); endTour(); goTo(target - 1, true); }
  else if (e.key === 'Home') { e.preventDefault(); goTo(0, true); }
  else if (e.key === 'End') { e.preventDefault(); goTo(order.length - 1, true); }
  else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); if (playing === cur) togglePlay(); else play(cur); }
});
$('#prev').addEventListener('click', () => { endTour(); goTo(target - 1, true); });
$('#next').addEventListener('click', () => { endTour(); goTo(target + 1, true); });

/* =====================================================================
   ALL SONGS
   ===================================================================== */
const list = $('#list'), q = $('#q'), songsEl = $('#songs');
let lastFocus = null;
songsEl.innerHTML = SONGS.map((s, i) => `<li data-i="${i}" data-n="${esc(norm(s.title + ' ' + by(s) + ' ' + (s.singers || []).join(' ') + ' ' + s.language + ' ' + s.genre + ' ' + KIND_NAME[s._kind]))}"><button type="button"><img src="${UP}${esc(s.thumb || s.art)}" alt="" loading="lazy"><b>${esc(s.title)}</b> <span>${esc(by(s))}</span><small>${esc(s.language)} · ${KIND_TAG[s._kind]}</small></button></li>`).join('') +
  '<li class="none" hidden>Nothing by that name yet.</li>';
songsEl.querySelectorAll('li[data-i] button').forEach((b) => b.addEventListener('click', () => {
  const i = +b.parentNode.dataset.i;
  if (!renderer) { play(i); return; }
  closeList(); goSong(i, true); count('originals/records/list-pick');
}));
function filterList() {
  const words = norm(q.value.trim()).split(/\s+/).filter(Boolean);
  let any = false;
  songsEl.querySelectorAll('li[data-i]').forEach((li) => { const ok = words.every((w) => li.dataset.n.includes(w)); li.hidden = !ok; any = any || ok; });
  songsEl.querySelector('.none').hidden = any;
}
q.addEventListener('input', filterList);
q.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') { const f = songsEl.querySelector('li[data-i]:not([hidden]) button'); if (f) f.click(); }
  if (e.key === 'Escape') { if (q.value) { q.value = ''; filterList(); } else closeList(); }
  if (e.key === 'ArrowDown') { e.preventDefault(); const f = songsEl.querySelector('li[data-i]:not([hidden]) button'); if (f) f.focus(); }
});
list.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !document.body.classList.contains('flat')) closeList(); });
function openList() {
  lastFocus = document.activeElement; endTour();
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

/* =====================================================================
   LOADING, THEN START
   ===================================================================== */
let loaded = false, arts = 0, shown = 0;
const loadEl = $('#load');
function artDone() { arts++; }
function loadTick() {
  const want = Math.min(100, 30 + arts * 14);   // the room is up; then the covers nearest the front
  shown += (want - shown) * 0.12;
  $('#loadn').textContent = Math.round(shown);
  $('#loadbar').style.transform = `scaleX(${(shown / 100).toFixed(3)})`;
  if (shown > 99.2) finishLoad();
}
function finishLoad() { if (loaded) return; loaded = true; $('#loadn').textContent = '100'; loadEl.classList.add('done'); }
setTimeout(finishLoad, 5000);   // never hold the room back for a slow cover

if (renderer) { materials(); player3 = makePlayer(); }
renderQueue();
const fromHash = () => { const i = byId[decodeURIComponent(location.hash.slice(1))]; return i == null ? null : i; };
const first = fromHash();
pos = target = first == null ? 0 : posOf[first];
addEventListener('hashchange', () => { const i = fromHash(); if (i != null && i !== cur) goSong(i); });
addEventListener('resize', resize);
if (window.ResizeObserver) new ResizeObserver(() => resize()).observe(stage);
addEventListener('load', resize);
resize();
if (!renderer) {
  finishLoad(); list.hidden = false; list.classList.add('on');
  show(order[pos]);
}
if (document.fonts && document.fonts.load) document.fonts.load('700 40px Archivo').then(() => { dmLast = ''; });
requestAnimationFrame(frame);
