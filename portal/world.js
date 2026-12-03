/* =====================================================================
   The portal's world: what each avenue is made of, where it sits, and the
   camera that looks at it. Shared by the WebGL cosmos and the 2D fallback.
   Names, colours and URLs come from avenues.js (window.TAA). Only the
   photos and the shapes live here.
   ===================================================================== */

/* Photos must belong to their avenue.
   ATDP: the four mentors and the online sessions (Inner Room newsletters).
   unMute: live performance photos from the unMute site (no text, no logos).
   Originals: real release artwork, and one recording-session photo. */
export const PHOTOS = {
  atdp: [
    { src: 'img/portal/atdp-jaydeep.jpg',        alt: 'Jaydeep Bagwadkar, ATDP mentor, at a studio microphone', ar: 1 },
    { src: 'img/portal/atdp-session-sidhi.jpg',  alt: 'An online ATDP session with Sidhi Krishnamoorthy',       ar: 1.9 },
    { src: 'img/portal/atdp-sidhi.jpg',          alt: 'Sidhi Krishnamoorthy, ATDP mentor',                     ar: 0.86 },
    { src: 'img/portal/atdp-session-rachel.jpg', alt: 'An online ATDP session with Rachel Dohling',            ar: 1.68 },
    { src: 'img/portal/atdp-rachel.jpg',         alt: 'Rachel Dohling, ATDP mentor',                           ar: 0.72 },
    { src: 'img/portal/atdp-session-shrey.jpg',  alt: 'An online ATDP session with Shrey Jadav',               ar: 1.79 },
    { src: 'img/portal/atdp-shrey.jpg',          alt: 'Shrey Jadav, ATDP mentor',                              ar: 1.0 }
  ],
  unmute: [
    { src: 'img/portal/unmute-sudheesh.jpg',     alt: 'Sudheesh Kakkunath performing at unMute London',        ar: 0.8 },
    { src: 'img/portal/unmute-gayathri.jpg',     alt: 'P.T. Gayathri performing at unMute Hyderabad',          ar: 0.8 },
    { src: 'img/portal/unmute-thanika.jpg',      alt: 'Thanika Varunkumar performing at unMute London',        ar: 0.8 },
    { src: 'img/portal/unmute-bhavya.jpg',       alt: 'Bhavya Tumuluru performing at unMute Hyderabad',        ar: 1.0 },
    { src: 'img/portal/unmute-prashanthine.jpg', alt: 'Prashanthine Saravanan performing at unMute Chennai',   ar: 0.8 },
    { src: 'img/portal/unmute-alyna.jpg',        alt: 'Alyna Shaikh performing at unMute Hyderabad',           ar: 1.0 }
  ],
  originals: [
    { src: 'img/portal/orig-neon-signs.jpg',     alt: 'Neon Signs by Vyshnavi Moola, release artwork',         ar: 1 },
    { src: 'img/portal/orig-jesus.jpg',          alt: 'Jesus U R The One by Mikhil George, release artwork',   ar: 1 },
    { src: 'img/portal/orig-guru-bin.jpg',       alt: 'Guru Bin Kaun Bataave Baat by Kaustubh Bagchi, release artwork', ar: 1 },
    { src: 'img/portal/orig-studio.jpg',         alt: 'A recording session for an Artium Originals release',   ar: 0.75 },
    { src: 'img/portal/orig-hari-hari.jpg',      alt: 'Hari Hari Naam Japo Re by Paramita Roy, release artwork', ar: 1 },
    { src: 'img/portal/orig-jo-radhe.jpg',       alt: 'Jo Radhe Ka Prem by Kaushiki Guha Thakurta, release artwork', ar: 1 },
    { src: 'img/portal/orig-vaanil.jpg',         alt: 'Vaanil Megame by Vinisha Vinoth, release artwork',      ar: 1.78 }
  ]
};

export const KEYS = ['atdp', 'unmute', 'originals'];

/* Glow colours, tuned for light on black (the brand hexes stay in avenues.js). */
export const GLOW = {
  atdp:      { core: [1.0, 0.88, 0.62], mid: [0.91, 0.64, 0.24], outer: [0.80, 0.38, 0.10] },
  unmute:    { core: [1.0, 0.80, 0.90], mid: [0.95, 0.10, 0.50], outer: [0.55, 0.0, 0.30] },
  originals: { core: [0.82, 0.87, 1.0], mid: [0.30, 0.44, 1.0],  outer: [0.16, 0.22, 0.85] }
};

/* ---------- layout: one path, three bodies ---------- */
export function layout(w, h) {
  const aspect = w / h;
  const mobile = aspect < 0.8;
  const fov = mobile ? 50 : 36;
  const camZ = 16;
  const visH = 2 * camZ * Math.tan((fov * Math.PI) / 360);
  const visW = visH * aspect;
  let centers, radii, path, labelSide, field;

  // place a body so that it appears at screen offset (sx, sy), whatever its depth:
  // far bodies sit further out in the world so the spacing on screen stays even
  const at = (sx, sy, z) => [sx * (camZ - z) / camZ, sy * (camZ - z) / camZ, z];
  if (mobile) {
    // a balanced zig-zag down the screen: ATDP and Originals on one side, unMute on the other,
    // evenly spaced; each body at its own depth and size
    const x = Math.min(1.2, visW * 0.17);
    const yS = Math.min(4.25, visH * 0.285);
    centers = [at(-x, yS, -1.4), at(x, 0.1, 1.0), at(-x, -yS + 0.2, -0.3)];
    const r = Math.min(1.5, visW * 0.215);
    radii = [r * 1.08, r * 0.72, r * 0.95];
    labelSide = ['right', 'left', 'right'];
    path = [at(-visW * 0.75, visH * 0.4, -1), centers[0], at(0.1, yS * 0.5, 0.2), centers[1], at(-0.2, -yS * 0.45, 0.3), centers[2], at(visW * 0.62, -visH * 0.6, -1)];
    field = [visW * 3.2, visH * 2.6];
  } else {
    // unMute in the middle, ATDP and Originals at equal distances either side on screen;
    // depth, size and a slight vertical lilt keep it from feeling stiff
    const s = Math.min(5.6, visW * 0.29);
    centers = [at(-s, 0.95, -2.6), at(0, -0.6, 1.4), at(s, 0.65, -0.6)];
    const r = Math.min(2.35, visW * 0.125, visH * 0.225);
    radii = [r, r * 0.68, r * 0.84];
    labelSide = ['below', 'below', 'below'];
    // the thread enters off the left edge, stitches the three bodies in an S, and leaves off the right edge
    path = [at(-visW * 0.64, -2.3, -1.2), centers[0], at(-s * 0.52, -1.55, -0.2), centers[1], at(s * 0.5, -0.55, 0.5), centers[2], at(visW * 0.64, 1.9, -1.4)];
    field = [visW * 3.6, visH * 3.2];
  }
  return { mobile, fov, camZ, aspect, visW, visH, centers, radii, path: samplePath(path, 48), labelSide, field };
}

/* Catmull-Rom through the control points, resampled evenly. */
function samplePath(pts, n) {
  const P = [pts[0]].concat(pts, [pts[pts.length - 1]]);
  const raw = [];
  for (let s = 1; s < P.length - 2; s++) {
    for (let k = 0; k < 40; k++) {
      const t = k / 40, p0 = P[s - 1], p1 = P[s], p2 = P[s + 1], p3 = P[s + 2];
      const t2 = t * t, t3 = t2 * t;
      raw.push([0, 1, 2].map(i => 0.5 * ((2 * p1[i]) + (-p0[i] + p2[i]) * t + (2 * p0[i] - 5 * p1[i] + 4 * p2[i] - p3[i]) * t2 + (-p0[i] + 3 * p1[i] - 3 * p2[i] + p3[i]) * t3)));
    }
  }
  raw.push(pts[pts.length - 1]);
  const len = [0];
  for (let i = 1; i < raw.length; i++) len.push(len[i - 1] + Math.hypot(raw[i][0] - raw[i - 1][0], raw[i][1] - raw[i - 1][1], raw[i][2] - raw[i - 1][2]));
  const out = [], total = len[len.length - 1];
  let j = 0;
  for (let i = 0; i < n; i++) {
    const d = (i / (n - 1)) * total;
    while (j < len.length - 2 && len[j + 1] < d) j++;
    const f = (d - len[j]) / Math.max(1e-6, len[j + 1] - len[j]);
    out.push([0, 1, 2].map(c => raw[j][c] + (raw[j + 1][c] - raw[j][c]) * f));
  }
  return out;
}

/* A plain pinhole camera at (ox, oy, camZ) looking down -z: used by the fallback. */
export function makeProjector(L, w, h, ox = 0, oy = 0) {
  const f = (h / 2) / Math.tan((L.fov * Math.PI) / 360);
  return function (p) {
    const z = L.camZ - p[2];
    return { x: w / 2 + ((p[0] - ox) * f) / z, y: h / 2 - ((p[1] - oy) * f) / z, s: f / z };
  };
}

/* ---------- the three shapes, on the CPU (fallback; the shader mirrors these) ---------- */
function rand(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }

export function bodyPoints(k, n, seed = 7) {
  const R = rand(seed + k * 101), out = [];
  for (let i = 0; i < n; i++) {
    const s = [R(), R(), R(), R()], h1 = R(), h2 = R();
    let p, c, a;
    if (k === 0) {
      const arm = Math.floor(s[3] * 3), ph = s[2], r = Math.pow(1 - ph, 0.8);
      const ang = arm * 2.0944 + (s[1] - 0.5) * 1.25 + ph * 2.8;
      p = [Math.cos(ang) * r, Math.sin(ang) * r * 0.8, (s[0] - 0.5) * 0.5 * (0.25 + r)];
      p[0] += 0.16 * r * Math.sin(ang * 3 + s[0] * 6); p[1] += 0.16 * r * Math.cos(ang * 2 + s[1] * 5);
      a = Math.min(1, ph / 0.18) * Math.min(1, (1 - ph) / 0.2);
      if (h1 < 0.1) { const d = norm([s[1] - 0.5, s[2] - 0.5, s[3] - 0.5]); const rr = h2 * h2 * 0.28; p = d.map(v => v * rr); a = 1; }
      c = mix3(GLOW.atdp.core, GLOW.atdp.outer, Math.min(1, Math.hypot(p[0], p[1])));
    } else if (k === 1) {
      const u = s[1] * 2 - 1, th = s[2] * 6.2832, q = Math.sqrt(1 - u * u);
      let r = Math.pow(s[0], 0.6);
      if (h1 < 0.24) r = (Math.floor(s[3] * 3) + 1) / 3 * 0.95;
      p = [q * Math.cos(th) * r, u * r, q * Math.sin(th) * r];
      c = r < 0.6 ? mix3(GLOW.unmute.core, GLOW.unmute.mid, r / 0.6) : mix3(GLOW.unmute.mid, GLOW.unmute.outer, (r - 0.6) / 0.4);
      a = 0.8;
    } else {
      const ang = s[3] * 6.2832;
      let rr, b;
      if (h1 < 0.15) { rr = 0.09 + 0.2 * Math.sqrt(s[1]); c = [0.7, 0.76, 1]; b = 0.7; }
      else {
        const g = Math.floor(s[1] * 44);
        rr = 0.34 + 0.66 * (g + 0.5 + (s[2] - 0.5) * 0.3) / 44;
        const sheen = Math.pow(Math.abs(Math.cos(ang - 0.7)), 12);
        c = mix3([0.17, 0.25, 0.95], [0.82, 0.87, 1], sheen);
        b = (g % 8 < 0.5 ? 0.12 : 1) * (0.32 + 1.5 * sheen) * (0.75 + 0.5 * h2);
      }
      p = [Math.cos(ang) * rr, (s[0] - 0.5) * 0.02, Math.sin(ang) * rr];
      p = rotZ(rotX(p, 1.05), -0.16);
      a = b;
    }
    out.push({ p, c, a });
  }
  return out;
}
function norm(v) { const l = Math.hypot(v[0], v[1], v[2]) || 1; return v.map(x => x / l); }
function mix3(a, b, t) { t = Math.max(0, Math.min(1, t)); return [0, 1, 2].map(i => a[i] + (b[i] - a[i]) * t); }
function rotX(p, a) { const c = Math.cos(a), s = Math.sin(a); return [p[0], p[1] * c - p[2] * s, p[1] * s + p[2] * c]; }
function rotZ(p, a) { const c = Math.cos(a), s = Math.sin(a); return [p[0] * c - p[1] * s, p[0] * s + p[1] * c, p[2]]; }

/* Where each photo sits when its avenue is in focus (the still version; the WebGL
   version moves the same ring). A tilted orbit: front cards low, back cards high. */
export function photoSlots(L, k, n) {
  const R = L.radii[k];
  return Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2 + k * 1.1 + 0.5;
    return { fan: [Math.cos(a) * R * (L.mobile ? 1.52 : 1.72), -Math.sin(a) * R * 0.46 + R * 0.06, Math.sin(a) * R * 1.4] };
  });
}
