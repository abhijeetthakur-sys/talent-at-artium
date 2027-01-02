/* =====================================================================
   Artium Originals, the listening room.
   A light room on a dotted ground. Every release is a CD on one shelf, newest first, fanned out
   with the one in front centred. Hover it for a dotted ring (it lifts and tilts towards the
   pointer); drag it to spin it (it keeps turning, then slows); click it to play. Scrolling leans
   the discs into the motion. Playing: the portable disc player rises to the centre, its domed lid
   springs open, the disc flies in and drops onto the spindle, the lid snaps shut with a small
   bounce, and the song plays in the official player (YouTube, or Spotify where there is no video).
   The player's dot-matrix display shows the title (a real 5 x 7 font, scrolling) and the time.
   Browsing away docks the player in the corner, still playing. About the song opens in the room
   (credits, the story, the platforms), so the music never stops; it links out to the Originals page.
   Drawn with Three.js 0.170: a machined face plate over a brushed shell, a smoked domed lid, CDs
   with a rainbow data side under a matte print, soft shadows, studio reflections.
   All songs ("/"): the full list with search. Deep links: records/#<song-id>.
   Data: ../releases.js (never hand-edit it). House rules: no years or counts on show; covers are
   shown whole (the About sheet, the lists), except printed round on a disc.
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
const byId = {}; SONGS.forEach((s, i) => { byId[s.id] = i; });
const by = (s) => (s.many ? 'Many voices' : s.lead);
const hash = (str) => { let h = 2166136261; for (let k = 0; k < str.length; k++) { h ^= str.charCodeAt(k); h = Math.imul(h, 16777619); } return h >>> 0; };
const rgb = (h) => { h = h.replace('#', ''); return [0, 2, 4].map((i) => parseInt(h.substr(i, 2), 16) / 255); };
function hsl(c) { const mx = Math.max(...c), mn = Math.min(...c), l = (mx + mn) / 2, d = mx - mn; return { s: d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1)), l }; }
SONGS.forEach((s) => {
  const cols = (s.colors || ['#7a5c8a']).map((h) => ({ h, x: hsl(rgb(h)) }));
  s._glow = cols.slice().sort((a, b) => b.x.s * (1 - Math.abs(b.x.l - 0.5) * 1.6) - a.x.s * (1 - Math.abs(a.x.l - 0.5) * 1.6))[0].h;
});

/* ---------- springs: everything that moves by hand settles like a real object ---------- */
const spr = (x = 0) => ({ x, v: 0 });
function step(s, to, k, c, dt) {
  if (reduce) { s.x = to; s.v = 0; return s.x; }
  const n = Math.max(1, Math.ceil(dt / 0.012)), h = dt / n;
  for (let j = 0; j < n; j++) { s.v += (-k * (s.x - to) - c * s.v) * h; s.x += s.v * h; }
  return s.x;
}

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

const FOV = 30, CAM_Z = 10, GROUND_Z = -3.2, PAPER = 0xe9e8e4;
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(FOV, 1, 0.05, 100);
const camEye = new THREE.Vector3(0, 0, CAM_Z), camLook = new THREE.Vector3();
camera.position.copy(camEye);

if (renderer) {
  renderer.setPixelRatio(Math.min(2, devicePixelRatio || 1));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NeutralToneMapping;   // keeps the paper white and the aluminium neutral
  renderer.toneMappingExposure = 1.0;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.VSMShadowMap;
  renderer.setClearColor(PAPER, 1);
  stage.appendChild(renderer.domElement);
  scene.fog = new THREE.Fog(PAPER, 11, 24);   // the far discs fall back into the room

  // what every surface reflects: a soft photo studio, long bright softboxes, and dark flags
  // (metal needs something dark to reflect or it reads as white plastic)
  const env = new RoomEnvironment();
  const card = (w, h, x, y, z, col, k) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(col).multiplyScalar(k), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); env.add(m); };
  card(14, 1.2, 0, 9, 7, 0xffffff, 9);
  card(1.2, 10, -10, 2, 6, 0xffffff, 6);
  card(0.9, 8, 11, 1, 3, 0xffffff, 4);
  card(30, 6, 0, -6, 4, 0x2a2a2c, 1);
  card(4, 14, 9, 0, -3, 0x1c1c1e, 1);
  card(4, 12, -8, 1, -6, 0x333335, 1);
  card(22, 9, 0, -4.5, 12, 0x3c3c3f, 1);   // behind the camera, low: a flat metal face shades from bright at the top to dark below
  card(6, 4, 7, 3, 11, 0x55565a, 1);
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(env, 0.035).texture;
  scene.environmentIntensity = 0.95;

  const key = new THREE.DirectionalLight(0xfffaf3, 2.1);
  key.position.set(-1.6, 2.8, 12);
  key.target.position.set(0, 0, GROUND_Z);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  Object.assign(key.shadow.camera, { left: -11, right: 11, top: 8, bottom: -8, near: 2, far: 30 });
  key.shadow.radius = 16; key.shadow.blurSamples = 24; key.shadow.bias = -0.0004; key.shadow.normalBias = 0.015;
  scene.add(key, key.target);
  scene.add(new THREE.HemisphereLight(0xffffff, 0xd9d4cb, 0.55));

  const dc = document.createElement('canvas'); dc.width = dc.height = 64;
  const dx = dc.getContext('2d'); dx.fillStyle = '#e9e8e4'; dx.fillRect(0, 0, 64, 64); dx.fillStyle = '#b9b6af'; dx.fillRect(31, 31, 2.4, 2.4);
  const dt = new THREE.CanvasTexture(dc); dt.wrapS = dt.wrapT = THREE.RepeatWrapping; dt.colorSpace = THREE.SRGBColorSpace; dt.anisotropy = 8;
  const GW = 140, GH = 90; dt.repeat.set(GW / 0.5, GH / 0.5);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(GW, GH), new THREE.MeshBasicMaterial({ map: dt, toneMapped: false, fog: false }));
  ground.position.z = GROUND_Z; scene.add(ground);
  const shade = new THREE.Mesh(new THREE.PlaneGeometry(GW, GH), new THREE.ShadowMaterial({ color: 0x3b3128, opacity: 0.22, fog: false }));
  shade.position.z = GROUND_Z + 0.01; shade.receiveShadow = true; scene.add(shade);
}

/* =====================================================================
   MATERIALS
   ===================================================================== */
const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h || w; return c; };
const tex = (c, srgb = true) => { const t = new THREE.CanvasTexture(c); t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.anisotropy = 8; return t; };
function brushedMap() {
  const c = canvas(1024), x = c.getContext('2d');
  x.fillStyle = '#a4a4a4'; x.fillRect(0, 0, 1024, 1024);
  for (let k = 0; k < 5200; k++) {
    const v = Math.random() < 0.5 ? 255 : 0;
    x.fillStyle = `rgba(${v},${v},${v},${0.03 + Math.random() * 0.07})`;
    x.fillRect(Math.random() * 1024 - 200, Math.random() * 1024, 200 + Math.random() * 900, Math.random() < 0.8 ? 1 : 2);
  }
  const t = tex(c, false); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}
function speckleMap(lo = 200) {
  const c = canvas(256), x = c.getContext('2d'), d = x.createImageData(256, 256);
  for (let k = 0; k < d.data.length; k += 4) { const v = lo + Math.random() * (255 - lo); d.data[k] = d.data[k + 1] = d.data[k + 2] = v; d.data[k + 3] = 255; }
  x.putImageData(d, 0, 0);
  const t = tex(c, false); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(3, 3); return t;
}
function radialAniso(n = 512, from = 0.2) {
  const c = canvas(n), x = c.getContext('2d'), d = x.createImageData(n, n);
  for (let y = 0; y < n; y++) for (let xx = 0; xx < n; xx++) {
    const u = ((xx + 0.5) / n) * 2 - 1, v = -(((y + 0.5) / n) * 2 - 1), r = Math.hypot(u, v) || 1e-6, o = (y * n + xx) * 4;
    d.data[o] = (u / r * 0.5 + 0.5) * 255; d.data[o + 1] = (v / r * 0.5 + 0.5) * 255; d.data[o + 2] = r > from ? 255 : 0; d.data[o + 3] = 255;
  }
  x.putImageData(d, 0, 0); return tex(c, false);
}

const M = {}, G = {};
const CD_R = 0.82, CD_T = 0.012, PRINT_IN = 0.24, PRINT_OUT = 0.955;
const PW = 2.1, PH = 3.0, PD = 0.3, WELL_R = 0.9, WELL_Y = 0.45;
function materials() {
  const brush = brushedMap(), speck = speckleMap(), blast = speckleMap(150), radial = radialAniso();
  blast.repeat.set(2, 2);
  M.shell = new THREE.MeshPhysicalMaterial({ color: 0xa7abb1, metalness: 1, roughness: 0.42, roughnessMap: brush, anisotropy: 0.8, envMapIntensity: 1.05 });
  M.plate = new THREE.MeshPhysicalMaterial({ color: 0xc3c7cc, metalness: 1, roughness: 0.34, roughnessMap: blast, clearcoat: 0.05, envMapIntensity: 1.1 });   // bead-blasted
  M.aluPolish = new THREE.MeshPhysicalMaterial({ color: 0xe2e4e7, metalness: 1, roughness: 0.14, envMapIntensity: 1.15 });
  M.chrome = new THREE.MeshPhysicalMaterial({ color: 0xf2f3f5, metalness: 1, roughness: 0.06 });
  M.rubber = new THREE.MeshPhysicalMaterial({ color: 0xcfd0d1, roughness: 0.62, roughnessMap: speck, sheen: 0.4, sheenRoughness: 0.8, sheenColor: 0xffffff });
  M.pink = new THREE.MeshPhysicalMaterial({ color: 0xE4007C, roughness: 0.4, roughnessMap: speck, clearcoat: 0.55, clearcoatRoughness: 0.25 });
  M.darkRub = new THREE.MeshPhysicalMaterial({ color: 0x1b1c1f, roughness: 0.55, flatShading: true });
  M.glassDark = new THREE.MeshPhysicalMaterial({ color: 0x08090b, roughness: 0.1, clearcoat: 1, clearcoatRoughness: 0.05 });
  M.clear = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.04, transparent: true, opacity: 0.1, clearcoat: 1, clearcoatRoughness: 0.02, depthWrite: false, side: THREE.DoubleSide, envMapIntensity: 1.8 });
  M.smoke = new THREE.MeshPhysicalMaterial({ color: 0xc9d2da, roughness: 0.03, transparent: true, opacity: 0.2, clearcoat: 1, clearcoatRoughness: 0.02, depthWrite: false, side: THREE.DoubleSide, envMapIntensity: 2.1 });
  M.hub = new THREE.MeshPhysicalMaterial({ color: 0xf1f4f6, roughness: 0.18, transparent: true, opacity: 0.38, clearcoat: 1, depthWrite: false, side: THREE.DoubleSide, envMapIntensity: 1.4 });
  M.mirror = new THREE.MeshPhysicalMaterial({ color: 0xe8eaee, metalness: 1, roughness: 0.08 });
  M.data = new THREE.MeshPhysicalMaterial({ color: 0xd6dade, metalness: 1, roughness: 0.14, iridescence: 1, iridescenceIOR: 1.75, iridescenceThicknessRange: [180, 820], anisotropy: 0.9, anisotropyMap: radial });
  M.cdEdge = new THREE.MeshPhysicalMaterial({ color: 0xcfd7de, roughness: 0.2, transparent: true, opacity: 0.75 });
  M.hole = new THREE.MeshBasicMaterial({ color: 0x141313 });
  M.cavity = new THREE.MeshStandardMaterial({ color: 0x121214, roughness: 0.9 });
  M.screw = new THREE.MeshPhysicalMaterial({ color: 0xbfc2c6, metalness: 1, roughness: 0.32 });

  G.print = new THREE.RingGeometry(CD_R * PRINT_IN, CD_R * PRINT_OUT, 160, 1);
  G.band = new THREE.RingGeometry(CD_R * PRINT_OUT, CD_R * 0.985, 160, 1);
  G.inner = new THREE.RingGeometry(CD_R * 0.2, CD_R * PRINT_IN, 96, 1);
  G.hub = new THREE.RingGeometry(CD_R * 0.125, CD_R * 0.2, 96, 1);
  G.rim = new THREE.RingGeometry(CD_R * 0.985, CD_R, 160, 1);
  G.data = new THREE.RingGeometry(CD_R * 0.2, CD_R * 0.985, 160, 1);
  G.edge = new THREE.CylinderGeometry(CD_R, CD_R, CD_T, 160, 1, true).rotateX(Math.PI / 2);
  G.ridge = new THREE.TorusGeometry(CD_R * 0.17, 0.0045, 8, 96);
  G.lip = new THREE.TorusGeometry(CD_R * 0.125, 0.0035, 8, 64);
}

/* ---------- covers ---------- */
const imgCache = {};
const loadImg = (src) => imgCache[src] || (imgCache[src] = new Promise((ok) => { const i = new Image(); i.decoding = 'async'; i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src; }));
const artOf = (s) => UP + (s.art || s.thumb);
function coverFit(x, img, cx, cy, w, h) { const k = Math.max(w / img.naturalWidth, h / img.naturalHeight), iw = img.naturalWidth * k, ih = img.naturalHeight * k; x.drawImage(img, cx - iw / 2, cy - ih / 2, iw, ih); }
function printCanvas(s, img) {
  const n = 1024, R = n / 2, c = canvas(n), x = c.getContext('2d');
  x.fillStyle = s._glow; x.fillRect(0, 0, n, n);
  if (img) coverFit(x, img, R, R, n, n);
  const g = x.createRadialGradient(R * 0.7, R * 0.6, R * 0.1, R, R, R);
  g.addColorStop(0, 'rgba(255,255,255,.05)'); g.addColorStop(1, 'rgba(0,0,0,.1)');
  x.fillStyle = g; x.fillRect(0, 0, n, n);
  x.strokeStyle = 'rgba(255,255,255,.3)'; x.lineWidth = 3; x.beginPath(); x.arc(R, R, R * (PRINT_IN / PRINT_OUT) + 2, 0, Math.PI * 2); x.stroke();
  return tex(c);
}
// the etched ring round the hub, where a real disc carries its matrix code
function etchCanvas(s) {
  const n = 512, R = n / 2, c = canvas(n), x = c.getContext('2d');
  const text = ('ARTIUM ORIGINALS  ' + s.id.toUpperCase().replace(/-/g, ' ') + '  ').repeat(3);
  x.font = '600 11px Archivo, system-ui, sans-serif'; x.fillStyle = 'rgba(40,42,46,.55)'; x.textAlign = 'center'; x.textBaseline = 'middle';
  const rad = R * 0.9; let a = -Math.PI / 2, k = 0;
  while (a < Math.PI * 1.5 - 0.05 && k < 400) { const ch = text[k % text.length], w = x.measureText(ch).width + 1.2, mid = a + w / 2 / rad; x.save(); x.translate(R + Math.cos(mid) * rad, R + Math.sin(mid) * rad); x.rotate(mid + Math.PI / 2); x.fillText(ch, 0, 0); x.restore(); a += w / rad; k++; }
  return tex(c);
}

/* =====================================================================
   THE DISCS
   ===================================================================== */
function makeCD(s) {
  const spin = new THREE.Group();
  const printMat = new THREE.MeshPhysicalMaterial({ color: s._glow, roughness: 0.55, roughnessMap: null, clearcoat: 0.12, clearcoatRoughness: 0.06, envMapIntensity: 0.22, specularIntensity: 0.2 });
  const top = new THREE.Mesh(G.print, printMat); top.position.z = CD_T / 2 + 0.0008;
  const band = new THREE.Mesh(G.band, M.mirror); band.position.z = CD_T / 2 + 0.0004;
  const inner = new THREE.Mesh(G.inner, M.mirror); inner.position.z = CD_T / 2 + 0.0004;
  const etch = new THREE.Mesh(G.inner, new THREE.MeshBasicMaterial({ map: etchCanvas(s), transparent: true, depthWrite: false })); etch.position.z = CD_T / 2 + 0.0007;
  const hub = new THREE.Mesh(G.hub, M.hub); hub.position.z = CD_T / 2;
  const rim = new THREE.Mesh(G.rim, M.hub); rim.position.z = CD_T / 2;
  const data = new THREE.Mesh(G.data, M.data); data.rotation.y = Math.PI; data.position.z = -CD_T / 2 - 0.0005;
  const hubB = new THREE.Mesh(G.hub, M.hub); hubB.rotation.y = Math.PI; hubB.position.z = -CD_T / 2;
  const edge = new THREE.Mesh(G.edge, M.cdEdge);
  const ridge = new THREE.Mesh(G.ridge, M.hub); ridge.position.z = CD_T / 2 + 0.002;
  const lip = new THREE.Mesh(G.lip, M.hub); lip.position.z = 0;
  spin.add(top, band, inner, etch, hub, rim, data, hubB, edge, ridge, lip);
  spin.traverse((m) => { if (m.isMesh) { m.castShadow = !m.material.transparent; m.receiveShadow = true; } });
  spin.userData.art = (img) => { printMat.map = printCanvas(s, img); printMat.color.set(0xffffff); printMat.needsUpdate = true; };
  return spin;
}
const items = {};
function item(i) {
  if (items[i]) return items[i];
  const s = SONGS[i], outer = new THREE.Group(), body = makeCD(s);
  outer.add(body);
  const a0 = ((hash(s.id) % 360) * Math.PI) / 180;
  outer.userData = { i, spin: body, angle: a0, vel: 0, lift: spr(), tx: spr(), ty: spr() };
  body.rotation.z = a0;
  loadImg(artOf(s)).then((img) => { body.userData.art(img); arts++; });
  scene.add(outer);
  return (items[i] = outer);
}

/* =====================================================================
   THE PORTABLE DISC PLAYER (our own design)
   A brushed shell with a bead-blasted face plate machined over it: real openings for the disc
   well, the display and the keys, each with a chamfered edge that catches the light.
   ===================================================================== */
let player3, lidHinge, seat, dmTex, dmCtx, led, wheel, keys = {};
const FACE = PD / 2, PLATE_T = 0.04, BEV = 0.012, PF = FACE + BEV * 2 + PLATE_T;
const LID_R = WELL_R + 0.07;

/* the display: a real 5 x 7 dot-matrix font */
const FONT = {
  A: '01110100011000111111100011000110001', B: '11110100011000111110100011000111110', C: '01110100011000010000100001000101110',
  D: '11110100011000110001100011000111110', E: '11111100001000011110100001000011111', F: '11111100001000011110100001000010000',
  G: '01110100011000010111100011000101111', H: '10001100011000111111100011000110001', I: '01110001000010000100001000010001110',
  J: '00111000100001000010000101001001100', K: '10001100101010011000101001001010001', L: '10000100001000010000100001000011111',
  M: '10001110111010110101100011000110001', N: '10001100011100110101100111000110001', O: '01110100011000110001100011000101110',
  P: '11110100011000111110100001000010000', Q: '01110100011000110001101011001001101', R: '11110100011000111110101001001010001',
  S: '01111100001000001110000010000111110', T: '11111001000010000100001000010000100', U: '10001100011000110001100011000101110',
  V: '10001100011000110001100010101000100', W: '10001100011000110101101011010101010', X: '10001100010101000100010101000110001',
  Y: '10001100011000101010001000010000100', Z: '11111000010001000100010001000011111',
  0: '01110100011001110101110011000101110', 1: '00100011000010000100001000010001110', 2: '01110100010000100010001000100011111',
  3: '11111000100010000010000011000101110', 4: '00010001100101010010111110001000010', 5: '11111100001111000001000011000101110',
  6: '00110010001000011110100011000101110', 7: '11111000010001000100010000100001000', 8: '01110100011000101110100011000101110',
  9: '01110100011000101111000010001001100',
  ' ': '00000000000000000000000000000000000', ':': '00000011000110000000011000110000000', '.': '00000000000000000000000000110001100',
  ',': '00000000000000000000011000010001000', '-': '00000000000000011111000000000000000', "'": '01100001000100000000000000000000000',
  '!': '00100001000010000100001000000000100', '?': '01110100010000100010001000000000100', '&': '01100100101010001000101011001001101',
  '/': '00001000100001000100010000100010000', '(': '00010001000100001000010000010000010', ')': '01000001000001000010000100010001000',
  '>': '01000011000111001111011100110001000', '=': '11011110111101111011110111101111011'
};
const GW_ = 84, GH_ = 18;
let dmLast = '', dmLit = new Uint8Array(GW_ * GH_);
function putText(str, x0, y0, xmin, xmax) {
  let x = x0;
  for (const ch of str) {
    const g = FONT[ch] || FONT[' '];
    for (let r = 0; r < 7; r++) for (let c = 0; c < 5; c++) {
      const px = x + c, py = y0 + r;
      if (g[r * 5 + c] === '1' && px >= xmin && px < xmax && py >= 0 && py < GH_) dmLit[py * GW_ + px] = 1;
    }
    x += 6;
  }
  return x - x0;
}
const dmClean = (s) => norm(s).toUpperCase().replace(/[^A-Z0-9 :.,'!?&/()-]/g, ' ').replace(/\s+/g, ' ').trim();
function drawDisplay(l1, l2, l2r, off) {
  const key = l1 + '|' + l2 + '|' + l2r + '|' + off;
  if (key === dmLast || !dmCtx) return; dmLast = key;
  dmLit.fill(0);
  const w1 = l1.length * 6;
  if (w1 > GW_ - 2) { const span = w1 + 18, o = off % span; putText(l1, 1 - o, 1, 0, GW_); putText(l1, 1 - o + span, 1, 0, GW_); }
  else putText(l1, 1, 1, 0, GW_);
  putText(l2, 1, 10, 0, GW_);
  if (l2r) putText(l2r, GW_ - l2r.length * 6, 10, 0, GW_);
  const x = dmCtx, C = 10;
  x.fillStyle = '#050607'; x.fillRect(0, 0, GW_ * C, GH_ * C);
  x.fillStyle = 'rgba(255,255,255,.045)';
  for (let yy = 0; yy < GH_; yy++) for (let xx = 0; xx < GW_; xx++) if (!dmLit[yy * GW_ + xx]) { x.beginPath(); x.arc(xx * C + 5, yy * C + 5, 3.2, 0, Math.PI * 2); x.fill(); }
  x.fillStyle = 'rgba(255,236,210,.16)';
  for (let yy = 0; yy < GH_; yy++) for (let xx = 0; xx < GW_; xx++) if (dmLit[yy * GW_ + xx]) { x.beginPath(); x.arc(xx * C + 5, yy * C + 5, 6.5, 0, Math.PI * 2); x.fill(); }
  x.fillStyle = '#fbf3e4';
  for (let yy = 0; yy < GH_; yy++) for (let xx = 0; xx < GW_; xx++) if (dmLit[yy * GW_ + xx]) { x.beginPath(); x.arc(xx * C + 5, yy * C + 5, 3.9, 0, Math.PI * 2); x.fill(); }
  dmTex.needsUpdate = true;
}
function arcTextTex(unit, size, col, radK) {
  const n = 1024, R = n / 2, c = canvas(n), x = c.getContext('2d');
  x.font = `600 ${size}px Archivo, system-ui, sans-serif`; x.fillStyle = col; x.textBaseline = 'middle'; x.textAlign = 'center';
  const rad = R * radK; let a = -Math.PI / 2, k = 0;
  while (a < Math.PI * 1.5 - 0.02 && k < 2000) { const ch = unit[k % unit.length], w = x.measureText(ch).width + 2.2, mid = a + w / 2 / rad; x.save(); x.translate(R + Math.cos(mid) * rad, R + Math.sin(mid) * rad); x.rotate(mid + Math.PI / 2); x.fillText(ch, 0, 0); x.restore(); a += w / rad; k++; }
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
  g.addColorStop(0, '#35363b'); g.addColorStop(0.8, '#27282c'); g.addColorStop(0.94, '#151618'); g.addColorStop(1, '#0a0a0c');
  x.fillStyle = g; x.fillRect(0, 0, n, n);
  x.strokeStyle = 'rgba(255,255,255,.035)'; for (let r = R * 0.3; r < R * 0.92; r += 6) { x.beginPath(); x.arc(R, R, r, 0, Math.PI * 2); x.stroke(); }
  return tex(c);
}
const rrect = (p, x, y, w, h, r) => { p.moveTo(x + r, y); p.lineTo(x + w - r, y); p.quadraticCurveTo(x + w, y, x + w, y + r); p.lineTo(x + w, y + h - r); p.quadraticCurveTo(x + w, y + h, x + w - r, y + h); p.lineTo(x + r, y + h); p.quadraticCurveTo(x, y + h, x, y + h - r); p.lineTo(x, y + r); p.quadraticCurveTo(x, y, x + r, y); return p; };
const DISP = { x: -0.36, y: -0.78, w: 1.16, h: 0.4 }, KEYS = { y: -1.2, w: 1.8, h: 0.28 };
function makePlayer() {
  const p = new THREE.Group();
  const shell = new THREE.Mesh(new RoundedBoxGeometry(PW, PH, PD, 6, 0.15), M.shell);
  // the face plate, with its openings
  const shp = rrect(new THREE.Shape(), -PW / 2 + 0.07, -PH / 2 + 0.07, PW - 0.14, PH - 0.14, 0.11);
  const well = new THREE.Path(); well.absarc(0, WELL_Y, WELL_R + 0.03, 0, Math.PI * 2, true); shp.holes.push(well);
  shp.holes.push(rrect(new THREE.Path(), DISP.x - DISP.w / 2, DISP.y - DISP.h / 2, DISP.w, DISP.h, 0.06));
  shp.holes.push(rrect(new THREE.Path(), -KEYS.w / 2, KEYS.y - KEYS.h / 2, KEYS.w, KEYS.h, 0.13));
  const plate = new THREE.Mesh(new THREE.ExtrudeGeometry(shp, { depth: PLATE_T, bevelEnabled: true, bevelThickness: BEV, bevelSize: BEV, bevelSegments: 3, curveSegments: 64 }), M.plate);
  plate.position.z = FACE + BEV;
  // the well: its floor, the spindle, the seat the disc drops onto
  const floor = new THREE.Mesh(new THREE.CircleGeometry(WELL_R + 0.03, 128), new THREE.MeshStandardMaterial({ map: wellTex(), roughness: 0.78 })); floor.position.set(0, WELL_Y, FACE + 0.001);
  const spindle = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 0.03, 48).rotateX(Math.PI / 2), M.chrome); spindle.position.set(0, WELL_Y, FACE + 0.015);
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.03, 48).rotateX(Math.PI / 2), M.chrome); cap.position.set(0, WELL_Y, FACE + 0.045);
  const dot = new THREE.Mesh(new THREE.CircleGeometry(0.018, 24), new THREE.MeshStandardMaterial({ color: 0xE4007C, roughness: 0.4 })); dot.position.set(0, WELL_Y, FACE + 0.061);
  const balls = [0, 1, 2].map((k) => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.013, 12, 8), M.chrome); const a = k * Math.PI * 2 / 3 + 0.5; m.position.set(Math.cos(a) * 0.085, WELL_Y + Math.sin(a) * 0.085, FACE + 0.032); return m; });
  seat = new THREE.Group(); seat.position.set(0, WELL_Y, FACE + 0.036);
  // the smoked, gently domed lid, hinged on the left
  lidHinge = new THREE.Group(); lidHinge.position.set(-LID_R - 0.02, WELL_Y, PF + 0.016);
  const lid = new THREE.Group(); lid.position.x = LID_R + 0.02;
  const pts = []; for (let j = 0; j <= 20; j++) { const t = j / 20; pts.push(new THREE.Vector2(LID_R * t, 0.034 * (1 - t * t))); }
  const dome = new THREE.Mesh(new THREE.LatheGeometry(pts, 128).rotateX(Math.PI / 2), M.smoke);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(LID_R, 0.022, 16, 160), M.aluPolish);
  const ringPrint = new THREE.Mesh(new THREE.CircleGeometry(LID_R * 0.99, 128), new THREE.MeshStandardMaterial({ map: arcTextTex('ARTIUM ORIGINALS   ·   THE LISTENING ROOM   ·   HANDLE DISCS BY THE EDGE   ·   ', 18, 'rgba(34,34,38,.6)', 0.935), transparent: true, depthWrite: false, roughness: 0.4 }));
  ringPrint.position.z = 0.001;
  const latch = new THREE.Mesh(new RoundedBoxGeometry(0.08, 0.22, 0.045, 3, 0.02), M.aluPolish); latch.position.set(LID_R + 0.045, 0, -0.008);
  lid.add(dome, ringPrint, rim, latch);
  const barrels = [-0.36, 0.36].map((yy) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.22, 24), M.aluPolish); m.position.set(0, yy, -0.012); return m; });
  lidHinge.add(lid, ...barrels);
  // the display, set down into its opening under glass
  const disp = new THREE.Mesh(new RoundedBoxGeometry(DISP.w - 0.02, DISP.h - 0.02, 0.02, 3, 0.01), M.glassDark); disp.position.set(DISP.x, DISP.y, FACE + 0.012);
  const c = canvas(GW_ * 10, GH_ * 10); dmCtx = c.getContext('2d'); dmTex = tex(c);
  const dots = new THREE.Mesh(new THREE.PlaneGeometry(1.02, 1.02 * GH_ / GW_), new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0xffffff, emissiveMap: dmTex, emissiveIntensity: 1.0, roughness: 0.3 }));
  dots.position.set(DISP.x, DISP.y + 0.02, FACE + 0.0225);
  const label = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 0.05), new THREE.MeshBasicMaterial({ map: textTex(['NOW PLAYING                          TIME'], 1000, 50, 30, 'rgba(255,255,255,.34)'), transparent: true, depthWrite: false }));
  label.position.set(DISP.x, DISP.y - 0.14, FACE + 0.0226);
  const cover = new THREE.Mesh(new THREE.PlaneGeometry(DISP.w - 0.03, DISP.h - 0.03), M.clear); cover.position.set(DISP.x, DISP.y, FACE + 0.03);
  drawDisplay('THE LISTENING ROOM', '', '', 0);
  // the label's logo and the small print, on the plate
  const logo = new THREE.Mesh(new THREE.PlaneGeometry(0.52, 0.52 * 493 / 1125), new THREE.MeshStandardMaterial({ transparent: true, roughness: 0.5, depthWrite: false }));
  logo.position.set(0.62, -0.71, PF + 0.001);
  new THREE.TextureLoader().load(UP + 'img/brand/originals-logo-black.png', (t) => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; logo.material.map = t; logo.material.needsUpdate = true; });
  const micro = new THREE.Mesh(new THREE.PlaneGeometry(0.56, 0.1), new THREE.MeshStandardMaterial({ map: textTex(['PORTABLE DISC PLAYER', 'The listening room · Artium Originals'], 560, 100, 22, 'rgba(30,30,34,.75)'), transparent: true, depthWrite: false, roughness: 0.5 }));
  micro.position.set(0.63, -0.91, PF + 0.001);
  // the keys sit in their slot and press in when used
  const keyMeshes = [['prev', -0.6, M.rubber, '#3a3b3f'], ['play', 0, M.pink, '#ffffff'], ['next', 0.6, M.rubber, '#3a3b3f']].map(([k, kx, mat, col]) => {
    const g = new THREE.Group(); g.position.set(kx, KEYS.y, FACE + 0.048);
    const b = new THREE.Mesh(new RoundedBoxGeometry(0.54, 0.2, 0.07, 4, 0.045), mat); b.userData.btn = k;
    const gl = new THREE.Mesh(new THREE.PlaneGeometry(0.24, 0.12), new THREE.MeshBasicMaterial({ map: glyphTex(k, col), transparent: true, depthWrite: false, toneMapped: false })); gl.position.z = 0.0355; gl.userData.btn = k;
    g.add(b, gl); keys[k] = { g, s: spr() }; return g;
  });
  const slotFloor = new THREE.Mesh(new THREE.PlaneGeometry(KEYS.w, KEYS.h), M.cavity); slotFloor.position.set(0, KEYS.y, FACE + 0.001);
  // a pink light for "playing", screws at the corners, the volume wheel, a hold switch, a socket, a loop
  led = new THREE.Mesh(new THREE.SphereGeometry(0.02, 16, 10), new THREE.MeshStandardMaterial({ color: 0x3a1020, emissive: 0xff2a8a, emissiveIntensity: 0 })); led.position.set(0.72, 1.32, PF);
  const screws = [[-0.9, 1.34], [0.9, 1.34], [-0.9, -1.34], [0.9, -1.34]].map(([sx, sy]) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.008, 20).rotateX(Math.PI / 2), M.screw); m.position.set(sx, sy, PF + 0.002); const sl = new THREE.Mesh(new THREE.PlaneGeometry(0.03, 0.005), M.hole); sl.position.set(sx, sy, PF + 0.0065); sl.rotation.z = hash(sx + ':' + sy) % 3; return [m, sl]; }).flat();
  wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.1, 40).rotateX(Math.PI / 2), M.darkRub); wheel.position.set(PW / 2 - 0.05, -0.1, 0);
  const hold = new THREE.Mesh(new RoundedBoxGeometry(0.05, 0.2, 0.08, 3, 0.02), M.aluPolish); hold.position.set(-PW / 2 - 0.012, 0.9, 0);
  const jack = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.04, 32), M.chrome); jack.position.set(0.6, PH / 2 + 0.01, 0);
  const jackHole = new THREE.Mesh(new THREE.CircleGeometry(0.022, 24), M.hole); jackHole.rotation.x = -Math.PI / 2; jackHole.position.set(0.6, PH / 2 + 0.031, 0);
  const loop = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.018, 12, 32), M.aluPolish); loop.rotation.y = Math.PI / 2; loop.position.set(-PW / 2 + 0.16, PH / 2 + 0.03, 0);
  p.add(shell, plate, floor, spindle, cap, dot, ...balls, seat, lidHinge, disp, dots, label, cover, logo, micro, slotFloor, ...keyMeshes, led, ...screws, wheel, hold, jack, jackHole, loop);
  p.traverse((m) => { if (m.isMesh) { m.castShadow = !m.material.transparent; m.receiveShadow = true; } });
  scene.add(p);
  return p;
}

/* =====================================================================
   STATE AND LAYOUT
   ===================================================================== */
const order = SONGS.map((s, i) => i), posOf = {}; order.forEach((i, k) => { posOf[i] = k; });
let pos = 0, target = 0, cur = -1, prevPos = 0;
let playing = -1, isPlaying = false, drift = 0, playSeq = 0;
let W = 1, H = 1, halfW = 1, halfH = 1, phone = false, lastNow = 0;
let pm = 0, dk = 0, discSpeed = 0, disc3 = null, flying = null;
const lidS = spr(), seatS = spr(), kickS = spr(), leanS = spr(), swayX = spr(), swayY = spr(), wheelS = spr(), camX = spr(), camY = spr();
let lidTo = 0, mx = 0, my = 0, volume = 80;

function resize() {
  const r = stage.getBoundingClientRect();
  const w = Math.max(1, Math.round(r.width || innerWidth)), h = Math.max(1, Math.round(r.height || innerHeight));
  if (w === W && h === H) return;
  W = w; H = h; phone = W < 720;
  camera.aspect = W / H; camera.updateProjectionMatrix();
  halfH = CAM_Z * Math.tan((FOV * Math.PI) / 360); halfW = halfH * camera.aspect;
  if (renderer) renderer.setSize(W, H, false);
}

// the shelf: a fan of discs, the one in front square to you, the others turned in towards it
function placeDisc(o, d, t, dt) {
  const u = o.userData, ad = Math.abs(d), sg = Math.sign(d), near = Math.min(ad, 1), far = Math.max(0, ad - 1);
  const sp1 = phone ? Math.min(2.0, halfW * 1.05) : 2.4, sp2 = phone ? 1.05 : 1.3;
  const unit = phone ? Math.min(0.8, halfW / 1.5) : 1;
  const h = smooth(pm);
  let x = sg * (near * sp1 + far * sp2), y = (phone ? 0.42 : 0.14) - near * 0.06, z = -(near * 1.45 + far * 0.5);
  x *= 1 + h * (phone ? 0.35 : 0.6); y += h * (phone ? 0.15 : -0.02); z -= h * 0.9;
  y += reduce ? 0 : Math.sin(t * 0.8 + u.i * 1.7) * 0.018 * (1 - h);   // the faintest float
  // the one in front answers the pointer: lifts, and tilts towards it
  const front = ad < 0.5 && hovering && h < 0.05;
  step(u.lift, front ? 1 : 0, 90, 13, dt);
  step(u.tx, front ? -hov.y * 0.22 : 0, 80, 12, dt);
  step(u.ty, front ? hov.x * 0.28 : 0, 80, 12, dt);
  z += u.lift.x * 0.28;
  o.position.set(x, y, z);
  o.rotation.set(-0.1 + near * 0.03 + u.tx.x, -sg * near * 0.52 + leanS.x * (0.6 + near * 0.4) + u.ty.x, leanS.x * -0.12);
  o.scale.setScalar(unit * (1 + (1 - near) * 0.16) * (1 - h * 0.25));
}
function playerPose(dt) {
  const hid = { p: [0, -halfH - 2.8, 0.4], r: [-0.3, 0, 0], s: phone ? 0.7 : 1 };
  const ctr = phone ? { p: [0, -0.42, 0.6], r: [-0.05, -0.1, 0], s: Math.min(0.74, (halfW * 1.45) / PW) } : { p: [0, -0.1, 1.0], r: [-0.05, -0.14, 0], s: 1 };
  const dock = phone ? { p: [halfW - 0.55, -halfH + 2.35, 0.6], r: [-0.08, -0.3, 0], s: 0.3 } : { p: [halfW - 1.05, -halfH + 1.45, 0.8], r: [-0.08, -0.35, 0], s: 0.4 };
  const a = smooth(dk), b = smooth(pm), v = (k, n) => lerp(lerp(hid[k][n], dock[k][n], a), ctr[k][n], b);
  step(swayX, b > 0.9 && !phone ? my * 0.07 : 0, 30, 9, dt);
  step(swayY, b > 0.9 && !phone ? mx * 0.12 : 0, 30, 9, dt);
  step(kickS, 0, 160, 9, dt);
  player3.position.set(v('p', 0), v('p', 1), v('p', 2) + kickS.x);
  player3.rotation.set(v('r', 0) + swayX.x, v('r', 1) + swayY.x, v('r', 2));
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
  const t = now / 1000;
  const k = (rate) => (reduce ? 1 : 1 - Math.exp(-dt * rate));
  prevPos = pos;
  pos += (target - pos) * k(7);
  if (Math.abs(target - pos) < 0.0005) pos = target;
  const vel = dt ? (pos - prevPos) / dt : 0;
  step(leanS, clamp(-vel * 0.09, -0.35, 0.35), 60, 10, dt);   // the discs lean into the motion, then settle
  const c = order[clamp(Math.round(pos), 0, order.length - 1)];
  if (c !== cur && c != null) show(c);

  const hero = playing >= 0 && order[Math.round(target)] === playing ? 1 : 0;
  pm += (hero - pm) * k(3.2);
  dk += ((playing >= 0 ? 1 : 0) - dk) * k(3.2);
  document.body.classList.toggle('has-player', playing >= 0);

  Object.values(items).forEach((o) => { o.visible = false; });
  const lo = Math.max(0, Math.floor(pos - 4)), hi = Math.min(order.length - 1, Math.ceil(pos + 4));
  for (let n = lo; n <= hi; n++) {
    const i = order[n], o = item(i), u = o.userData;
    o.visible = !(i === playing || (flying && flying.i === i));   // a disc in the player has left the shelf
    placeDisc(o, n - pos, t, dt);
    if (Math.abs(u.vel) > 0.001) { u.angle += u.vel * dt; u.vel *= Math.exp(-dt * 1.4); }
    u.spin.rotation.z = u.angle;
  }

  for (let j = tweens.length - 1; j >= 0; j--) { const tw = tweens[j], p = clamp((now - tw.t0) / tw.dur, 0, 1); tw.fn(p); if (p >= 1) { tweens.splice(j, 1); if (tw.done) tw.done(); } }
  // the lid springs open; shut, it lands on the plate with a little bounce
  step(lidS, lidTo, lidTo ? 55 : 120, lidTo ? 11 : 9, dt);
  if (lidS.x > 0) { lidS.x = 0; lidS.v = -lidS.v * 0.32; }
  lidHinge.rotation.y = lidS.x;
  playerPose(dt);
  step(seatS, 0, 220, 10, dt);
  if (disc3) { disc3.position.z = seatS.x; disc3.rotation.z -= discSpeed * dt; disc3.rotation.x = Math.sin(t * discSpeed) * 0.004 * (discSpeed / 9); }
  discSpeed += ((isPlaying && disc3 && !reduce ? 9 : 0) - discSpeed) * k(1.4);
  Object.values(keys).forEach((kk) => { step(kk.s, 0, 320, 16, dt); kk.g.position.z = FACE + 0.048 + kk.s.x; });
  step(wheelS, (volume / 100) * Math.PI * 1.5, 40, 10, dt); wheel.rotation.z = -wheelS.x;
  led.material.emissiveIntensity += ((isPlaying ? 2.2 : playing >= 0 ? 0.4 + 0.4 * Math.sin(t * 4) : 0) - led.material.emissiveIntensity) * k(6);
  if (isPlaying) drift += dt;

  // the camera drifts a touch with the pointer: the room has depth
  step(camX, reduce ? 0 : mx * 0.32, 18, 8, dt); step(camY, reduce ? 0 : my * 0.2, 18, 8, dt);
  camEye.set(camX.x, camY.x, CAM_Z); camLook.set(camX.x * 0.12, camY.x * 0.1, 0);
  camera.position.copy(camEye); camera.lookAt(camLook);

  if (now - dmTick > 90) { dmTick = now; dmOff++; updateDisplay(); updateDeck(); }
  hoverRing();
  renderer.render(scene, camera);
  if (!loaded) loadTick();
}

/* ---------- the display and the deck ---------- */
const hms = (s) => { s = Math.max(0, Math.floor(s || 0)); return `${Math.floor(s / 3600)}:${String(Math.floor(s / 60) % 60).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`; };
const ms = (s) => { s = Math.max(0, Math.floor(s || 0)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
const ytOn = () => yt && yt.getCurrentTime && SONGS[playing] && SONGS[playing].yt;
function elapsed() { return ytOn() ? yt.getCurrentTime() || 0 : drift; }
function duration() { return ytOn() ? yt.getDuration() || 0 : 0; }
let readingUntil = 0;
function updateDisplay() {
  if (playing < 0) { drawDisplay('THE LISTENING ROOM', 'READY', '', 0); return; }
  const s = SONGS[playing];
  if (performance.now() < readingUntil) { drawDisplay('READING DISC', '-:--:--', '', 0); return; }
  const blink = !isPlaying && (dmOff >> 3) % 2;
  drawDisplay(dmClean(s.title + ' - ' + by(s)), blink ? '' : hms(elapsed()), isPlaying ? '> PLAY' : 'PAUSED', Math.floor(dmOff / 1.5));
}
function updateDeck() {
  if (playing < 0) { $('#np-time').textContent = ''; return; }
  const e = elapsed(), d = duration();
  $('#np-time').textContent = d ? `${ms(e)} / ${ms(d)}` : ms(e);
  $('#np-prog').style.transform = `scaleX(${d ? clamp(e / d, 0, 1).toFixed(4) : 0})`;
  $('#seek').setAttribute('aria-valuenow', d ? Math.round((e / d) * 100) : 0);
}

/* ---------- the dotted ring round the disc in front ---------- */
const ringEl = $('#ring');
let hovering = false, dragging = null;
const hov = { x: 0, y: 0 };
const V = new THREE.Vector3(), Vr = new THREE.Vector3();
function frontScreen() {
  const i = order[Math.round(target)], o = items[i]; if (!o) return null;
  o.updateMatrixWorld(); o.getWorldPosition(V);
  Vr.setFromMatrixColumn(camera.matrixWorld, 0).multiplyScalar(CD_R * o.scale.x).add(V);
  V.project(camera); Vr.project(camera);
  const x = (V.x * 0.5 + 0.5) * W, y = (-V.y * 0.5 + 0.5) * H, xr = (Vr.x * 0.5 + 0.5) * W;
  return { x, y, r: Math.abs(xr - x) };
}
function hoverRing() {
  const on = (hovering || (dragging && dragging.mode === 'spin')) && pm < 0.05 && Math.abs(pos - target) < 0.15;
  ringEl.classList.toggle('on', on);
  if (!on) return;
  const f = frontScreen(); if (!f) return;
  const size = f.r * 2 * 1.16;
  ringEl.style.width = ringEl.style.height = size + 'px';
  ringEl.style.transform = `translate(${(f.x - size / 2).toFixed(1)}px, ${(f.y - size / 2).toFixed(1)}px)`;
}

/* =====================================================================
   THE DISC IN FRONT, AND ABOUT THE SONG
   ===================================================================== */
const PLATS = [['spotify', 'Spotify'], ['apple', 'Apple Music'], ['jiosaavn', 'JioSaavn'], ['youtube', 'YouTube']];
const platLinks = (s) => PLATS.filter((p) => s[p[0]]).map((p) => `<a href="${esc(s[p[0]])}" target="_blank" rel="noopener">${p[1]}</a>`).join('');
function show(i) {
  cur = i;
  const s = SONGS[i];
  $('#t-title').textContent = s.title;
  $('#t-by').textContent = by(s);
  $('#t-lang').textContent = s.language || '';
  $('#t-genre').textContent = s.genre || '';
  $('#plats').innerHTML = platLinks(s);
  document.documentElement.style.setProperty('--glow', s._glow);
  const n = posOf[i];
  $('#prev').disabled = n === 0; $('#next').disabled = n === order.length - 1;
  tagText();
  stage.setAttribute('aria-label', `${s.title}, by ${by(s)}. Arrow keys move along the shelf, Enter plays`);
  queueEl.querySelectorAll('li').forEach((li) => li.classList.toggle('cur', +li.dataset.i === i));
  const li = queueEl.querySelector(`li[data-i="${i}"]`);
  if (li) { const q = $('.queue'); q.scrollTo({ top: li.offsetTop - q.clientHeight / 2 + li.offsetHeight / 2, behavior: reduce ? 'auto' : 'smooth' }); }
  if (!aboutEl.hidden) fillAbout(i);
  syncDeck();
  history.replaceState(null, '', location.pathname + location.search + '#' + s.id);
}
function tagText() { if (cur < 0) return; $('#tag').textContent = playing === cur ? (isPlaying ? 'Playing · drag to spin' : 'Paused · drag to spin') : playable(SONGS[cur]) ? 'Play · drag to spin' : 'Drag to spin'; }
function syncDeck() {
  const s = SONGS[playing >= 0 ? playing : cur]; if (!s) return;
  $('#np-title').textContent = s.title; $('#np-by').textContent = by(s);
  const img = $('#np-art'), src = UP + (s.thumb || s.art); if (img.getAttribute('src') !== src) img.src = src;
  const on = playing >= 0 && isPlaying;
  $('#play').classList.toggle('on', on);
  $('#play').setAttribute('aria-label', on ? 'Pause' : playing >= 0 ? 'Resume' : 'Play ' + s.title);
  $('#play').disabled = playing < 0 && !playable(s);
  $('.vol').classList.toggle('off', !(playing >= 0 && s.yt));
  document.body.classList.toggle('is-playing', on);
  queueEl.querySelectorAll('li').forEach((li) => li.classList.toggle('on', +li.dataset.i === playing));
}
function goTo(n, user) { target = clamp(Math.round(n), 0, order.length - 1); if (reduce) pos = target; if (user) count('originals/records/move'); }
const goSong = (i, user) => goTo(posOf[i], user);

const queueEl = $('#queue');
queueEl.innerHTML = order.map((i) => { const s = SONGS[i]; return `<li data-i="${i}"><button type="button"><img src="${UP}${esc(s.thumb || s.art)}" alt="" loading="lazy"><span><b>${esc(s.title)}</b><small>${esc(by(s))}</small></span><em>${esc(s.language || '')}</em></button></li>`; }).join('');
queueEl.querySelectorAll('button').forEach((b) => b.addEventListener('click', () => goSong(+b.parentNode.dataset.i, true)));

const aboutEl = $('#about');
function fillAbout(i) {
  const s = SONGS[i], list = (a) => (a || []).filter(Boolean).join(', ');
  $('#a-art').src = UP + s.art; $('#a-art').alt = 'Cover of ' + s.title;
  $('#a-title').textContent = s.title; $('#a-by').textContent = by(s) + (s.language ? ' · ' + s.language : '') + (s.genre ? ' · ' + s.genre : '');
  $('#a-line').textContent = s.line || '';
  $('#a-text').textContent = s.about || '';
  const rows = [['Sung by', list(s.singers)], ['Music', list(s.music)], ['Lyrics', list(s.lyrics)]].concat((s.credits || []).map((c) => [c.role, list(c.names)]));
  $('#a-cred').innerHTML = rows.filter((r) => r[0] && r[1]).map((r) => `<div><dt>${esc(r[0])}</dt><dd>${esc(r[1])}</dd></div>`).join('');
  $('#a-plats').innerHTML = platLinks(s);
  const st = $('#a-story'); st.hidden = !s.story; if (s.story) st.href = s.story;
  $('#a-page').href = '../#' + encodeURIComponent(s.id);
}
let aboutFocus = null;
function openAbout() {
  if (cur < 0) return;
  aboutFocus = document.activeElement;
  fillAbout(cur); aboutEl.hidden = false; requestAnimationFrame(() => aboutEl.classList.add('on'));
  setTimeout(() => $('#a-close').focus(), 50);
  count('originals/records/about');
}
function closeAbout() {
  if (aboutEl.hidden) return;
  aboutEl.classList.remove('on'); setTimeout(() => { if (!aboutEl.classList.contains('on')) aboutEl.hidden = true; }, 380);
  if (aboutFocus && aboutFocus.focus) aboutFocus.focus();
}
$('#aboutbtn').addEventListener('click', openAbout);
$('#aboutbtn2').addEventListener('click', () => (aboutEl.hidden ? openAbout() : closeAbout()));
$('#a-close').addEventListener('click', closeAbout);
aboutEl.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.stopPropagation(); closeAbout(); } });

/* =====================================================================
   PLAYING: the disc flies into the player, the lid shuts, the song plays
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
function setPlaying(on) { isPlaying = on; syncDeck(); tagText(); }
function press(k) { if (keys[k]) keys[k].s.v = -0.9; }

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
            onReady: (e) => { e.target.setVolume(volume); e.target.playVideo(); },
            onStateChange: (e) => {
              if (e.data === 1) setPlaying(true);
              else if (e.data === 2) setPlaying(false);
              else if (e.data === 0) { setPlaying(false); const n = posOf[playing]; if (n != null && n < order.length - 1) { const nx = order[n + 1]; goTo(n + 1); setTimeout(() => play(nx), 900); } }
            }
          }
        });
      } else { yt.loadVideoById(s.yt); yt.setVolume(volume); }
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
  if (order[Math.round(target)] !== i) goSong(i);
  const was = disc3;
  playing = i; drift = 0; isPlaying = false; syncDeck();
  startAudio(s, i);   // straight away, inside the click, so no browser blocks the sound
  press('play');
  if (!renderer) return;
  readingUntil = performance.now() + (reduce ? 0 : 1700);
  if (was) {   // the old disc lifts out and away
    disc3 = null; player3.updateMatrixWorld(); was.updateMatrixWorld();
    const P0 = new THREE.Vector3(), Q0 = new THREE.Quaternion(), S0 = new THREE.Vector3(); was.matrixWorld.decompose(P0, Q0, S0);
    seat.remove(was); scene.add(was); was.position.copy(P0); was.quaternion.copy(Q0); was.scale.copy(S0);
    const up = new THREE.Vector3(0, 0, 1).applyQuaternion(Q0);
    if (reduce) scene.remove(was);
    else tween(560, (p) => { const e = ease(p); was.position.copy(P0).addScaledVector(up, e * 1.4); was.position.y += e * 1.2; was.scale.copy(S0).multiplyScalar(1 - p * 0.85); }, () => scene.remove(was));
  }
  const d = makeCD(s); loadImg(artOf(s)).then((img) => d.userData.art(img));
  if (reduce) { seat.add(d); disc3 = d; return; }
  lidTo = -1.95;
  const src = items[i] || item(i); src.updateMatrixWorld();
  const p0 = new THREE.Vector3(), q0 = new THREE.Quaternion(), s0 = new THREE.Vector3();
  src.userData.spin.matrixWorld.decompose(p0, q0, s0);
  d.position.copy(p0); d.quaternion.copy(q0); d.scale.copy(s0); scene.add(d);
  flying = { i, d };
  const p1 = new THREE.Vector3(), q1 = new THREE.Quaternion(), s1 = new THREE.Vector3(), above = new THREE.Vector3();
  const seatNow = () => { player3.updateMatrixWorld(); seat.matrixWorld.decompose(p1, q1, s1); above.set(0, 0, 0.7).applyQuaternion(q1).multiplyScalar(s1.x).add(p1); };
  tween(1050, (p) => {
    if (seq !== playSeq) return;
    seatNow(); const e = ease(p);
    d.position.lerpVectors(p0, above, e); d.position.z += Math.sin(Math.PI * p) * 1.2; d.position.y += Math.sin(Math.PI * p) * 0.35;
    d.quaternion.slerpQuaternions(q0, q1, e);
    d.scale.lerpVectors(s0, s1, e);
  }, () => {
    if (seq !== playSeq) { scene.remove(d); return; }
    const from = d.position.clone(), qa = d.quaternion.clone();
    tween(300, (p) => { seatNow(); const e = p * p; d.position.lerpVectors(from, p1, e); d.quaternion.slerpQuaternions(qa, q1, smooth(p)); }, () => {
      scene.remove(d); flying = null;
      if (seq !== playSeq) return;
      d.position.set(0, 0, 0); d.quaternion.identity(); d.scale.setScalar(1); seat.add(d); disc3 = d;
      seatS.x = 0.012; seatS.v = -0.9;   // it drops onto the spindle
      kickS.v = -0.25;                    // and the player takes the weight
      setTimeout(() => { if (seq === playSeq) lidTo = 0; }, 160);
    });
  });
}
function togglePlay() {
  if (playing >= 0 && yt && SONGS[playing].yt && yt.getPlayerState) { press('play'); if (isPlaying) yt.pauseVideo(); else yt.playVideo(); return; }
  if (playing >= 0) return;   // Spotify plays inside its own card
  play(cur);
}
$('#play').addEventListener('click', togglePlay);
$('#p-close').addEventListener('click', () => {
  if (yt && yt.stopVideo) yt.stopVideo();
  $('#spv').innerHTML = '';
  playerEl.hidden = true; playSeq++;
  if (disc3) { seat.remove(disc3); disc3 = null; }
  playing = -1; lidTo = 0; setPlaying(false); syncDeck();
});
$('#vol').addEventListener('input', (e) => { volume = +e.target.value; if (yt && yt.setVolume) yt.setVolume(volume); });
$('#seek').addEventListener('click', (e) => {
  const d = duration(); if (!d || !yt || !yt.seekTo) return;
  const r = e.currentTarget.getBoundingClientRect(); yt.seekTo(clamp((e.clientX - r.left) / r.width, 0, 1) * d, true);
});

/* =====================================================================
   MOVING ALONG, SPINNING, CLICKING
   ===================================================================== */
let wheelT = 0;
addEventListener('wheel', (e) => {
  if (!$('#list').hidden || e.target.closest('.player, .queue, .about')) return;
  e.preventDefault();
  const dl = (Math.abs(e.deltaY) > Math.abs(e.deltaX) ? e.deltaY : e.deltaX) * (e.deltaMode === 1 ? 30 : 1);
  target = clamp(target + dl * 0.0032, 0, order.length - 1);
  if (reduce) pos = target;
  clearTimeout(wheelT); wheelT = setTimeout(() => goTo(target), 140);
}, { passive: false });
addEventListener('pointermove', (e) => { mx = (e.clientX / innerWidth) * 2 - 1; my = -((e.clientY / innerHeight) * 2 - 1); });

const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
function pick(x, y) {
  if (!renderer) return null;
  const r = stage.getBoundingClientRect();
  ndc.set(((x - r.left) / r.width) * 2 - 1, -((y - r.top) / r.height) * 2 + 1);
  ray.setFromCamera(ndc, camera);
  const list = Object.values(items).filter((o) => o.visible);
  if (playing >= 0) list.push(player3);
  for (const h of ray.intersectObjects(list, true)) {
    let o = h.object, btn = null;
    while (o) { if (o.userData.btn && !btn) btn = o.userData.btn; if (o === player3) return { player: true, btn }; if (o.userData.spin) return { i: o.userData.i }; o = o.parent; }
  }
  return null;
}
const isFront = (hit) => hit && hit.i != null && hit.i === order[Math.round(target)] && Math.abs(pos - target) < 0.3 && pm < 0.5;
stage.addEventListener('pointerdown', (e) => {
  if (e.button > 0) return;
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
    if (hovering) { const f = frontScreen(); if (f) { hov.x = clamp((e.clientX - f.x) / f.r, -1, 1); hov.y = clamp((e.clientY - f.y) / f.r, -1, 1); } }
    stage.classList.toggle('over', !!hit);
    return;
  }
  const dx = e.clientX - dragging.x0, dy = e.clientY - dragging.y0;
  if (Math.hypot(dx, dy) > 6) dragging.moved = true;
  if (dragging.mode === 'spin') {
    const a = Math.atan2(e.clientY - dragging.cy, e.clientX - dragging.cx);
    let da = a - dragging.a; if (da > Math.PI) da -= Math.PI * 2; if (da < -Math.PI) da += Math.PI * 2;
    dragging.a = a;
    const now = performance.now(), ddt = Math.max(0.008, (now - dragging.t) / 1000);
    dragging.o.userData.angle -= da; dragging.vel = lerp(dragging.vel, -da / ddt, 0.5); dragging.t = now;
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
    if (playing === d.hit.i) togglePlay(); else play(d.hit.i);
    return;
  }
  if (d.moved) { goTo(target); return; }
  if (!e || e.type === 'pointercancel' || !d.hit) return;
  const hit = d.hit;
  if (hit.player) {
    if (pm < 0.5) { goSong(playing, true); return; }
    if (hit.btn === 'play') togglePlay();
    else if (hit.btn === 'prev' || hit.btn === 'next') { press(hit.btn); const n = posOf[playing] + (hit.btn === 'next' ? 1 : -1); if (order[n] != null) play(order[n]); }
    return;
  }
  if (hit.i === order[Math.round(target)]) { if (playing === hit.i) togglePlay(); else play(hit.i); }
  else goSong(hit.i, true);
}
stage.addEventListener('pointerup', endDrag);
stage.addEventListener('pointercancel', endDrag);
stage.addEventListener('pointerleave', () => { if (!dragging) { hovering = false; stage.classList.remove('over'); } });

addEventListener('keydown', (e) => {
  if (e.target.closest('input') || !$('#list').hidden) return;
  if (e.key === '/') { e.preventDefault(); openList(); return; }
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  if (e.key === 'Escape') { closeAbout(); return; }
  if (e.target.closest('button, a, .about')) return;
  if (e.key === 'ArrowRight' || e.key === 'ArrowDown') { e.preventDefault(); goTo(target + 1, true); }
  else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') { e.preventDefault(); goTo(target - 1, true); }
  else if (e.key === 'Home') { e.preventDefault(); goTo(0, true); }
  else if (e.key === 'End') { e.preventDefault(); goTo(order.length - 1, true); }
  else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); if (playing === cur) togglePlay(); else play(cur); }
});
$('#prev').addEventListener('click', () => goTo(target - 1, true));
$('#next').addEventListener('click', () => goTo(target + 1, true));

/* =====================================================================
   ALL SONGS
   ===================================================================== */
const list = $('#list'), q = $('#q'), songsEl = $('#songs');
let lastFocus = null;
songsEl.innerHTML = SONGS.map((s, i) => `<li data-i="${i}" data-n="${esc(norm(s.title + ' ' + by(s) + ' ' + (s.singers || []).join(' ') + ' ' + s.language + ' ' + s.genre))}"><button type="button"><img src="${UP}${esc(s.thumb || s.art)}" alt="" loading="lazy"><b>${esc(s.title)}</b> <span>${esc(by(s))}</span><small>${esc(s.language)}</small></button></li>`).join('') +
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

/* =====================================================================
   LOADING, THEN START
   ===================================================================== */
let loaded = false, arts = 0, shown = 0;
function loadTick() {
  shown += (Math.min(100, 30 + arts * 14) - shown) * 0.12;
  $('#loadn').textContent = Math.round(shown);
  $('#loadbar').style.transform = `scaleX(${(shown / 100).toFixed(3)})`;
  if (shown > 99.2) finishLoad();
}
function finishLoad() { if (loaded) return; loaded = true; $('#loadn').textContent = '100'; $('#load').classList.add('done'); }
setTimeout(finishLoad, 5000);   // never hold the room back for a slow cover

if (renderer) { materials(); player3 = makePlayer(); }
const fromHash = () => { const i = byId[decodeURIComponent(location.hash.slice(1))]; return i == null ? null : i; };
const first = fromHash();
pos = target = first == null ? 0 : posOf[first];
addEventListener('hashchange', () => { const i = fromHash(); if (i != null && i !== cur) goSong(i); });
addEventListener('resize', resize);
if (window.ResizeObserver) new ResizeObserver(() => resize()).observe(stage);
addEventListener('load', resize);
resize();
if (!renderer) { finishLoad(); list.hidden = false; list.classList.add('on'); show(order[pos]); }
requestAnimationFrame(frame);
