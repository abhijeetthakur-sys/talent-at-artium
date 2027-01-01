/* =====================================================================
   The drawn stand-ins: the building and its four rooms, drawn in SVG on
   the same 1600 x 900 canvas as the real photos. They show until the
   photos are in building/img/, and whenever a photo fails to load.
   Colours come from CSS custom properties, so the time of day repaints
   them (see building.css, [data-phase]).
   ===================================================================== */

import { OUTSIDE } from './scene.js';

function rng(seed) { let s = seed; return () => (s = (s * 16807) % 2147483647) / 2147483647; }

/* ---------------- outside ---------------- */
export function outsideSVG() {
  const r = rng(7);
  let stars = '';
  for (let i = 0; i < 110; i++) {
    const x = r() * 1600, y = r() * 420, s = r() * 1.3 + 0.3;
    stars += `<circle cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="${s.toFixed(2)}" style="animation-delay:${(r() * 6).toFixed(2)}s"/>`;
  }
  // a low city behind, with its own lit windows
  let city = '', cityLights = '';
  for (let x = -20; x < 1620;) {
    const w = 50 + r() * 90, h = 110 + r() * 230, y = 800 - h;
    if (x > 230 && x < 1370) { x += w; continue; }
    city += `<rect x="${x.toFixed(0)}" y="${y.toFixed(0)}" width="${w.toFixed(0)}" height="${h.toFixed(0)}"/>`;
    for (let wy = y + 14; wy < 780; wy += 22) for (let wx = x + 8; wx < x + w - 10; wx += 16)
      if (r() > 0.62) cityLights += `<rect x="${wx.toFixed(0)}" y="${wy.toFixed(0)}" width="6" height="9"/>`;
    x += w + 6;
  }
  const win = (k, inner) => {
    const b = OUTSIDE.rooms[k].window;
    let m = '';
    for (let x = b.x + b.w / 4; x < b.x + b.w - 5; x += b.w / 4) m += `<rect x="${x - 3}" y="${b.y}" width="6" height="${b.h}" class="mull"/>`;
    return `<g class="win win-${k}">
      <rect x="${b.x - 10}" y="${b.y - 10}" width="${b.w + 20}" height="${b.h + 20}" class="frame"/>
      <clipPath id="cw-${k}"><rect x="${b.x}" y="${b.y}" width="${b.w}" height="${b.h}"/></clipPath>
      <g clip-path="url(#cw-${k})">
        <rect x="${b.x}" y="${b.y}" width="${b.w}" height="${b.h}" class="in-wall in-${k}"/>
        <g class="inside" transform="translate(${b.x},${b.y})">${inner(b.w, b.h)}</g>
        <rect x="${b.x}" y="${b.y}" width="${b.w}" height="${b.h}" fill="url(#glass)" class="glass"/>
      </g>${m}
      <rect x="${b.x - 12}" y="${b.y + b.h + 8}" width="${b.w + 24}" height="8" class="sill"/>
    </g>`;
  };
  const atdp = (w, h) => `
    <rect x="24" y="${h - 96}" width="120" height="96" class="prop"/><rect x="30" y="${h - 92}" width="108" height="14" class="key"/>
    <g class="panel">${[0, 1, 2, 3].map((i) => `<rect x="${190 + i * 52}" y="34" width="40" height="40" rx="3"/>`).join('')}</g>
    <path d="M300 ${h} v-84 M286 ${h - 88} h28" class="stand"/><circle cx="300" cy="${h - 92}" r="7" class="prop"/>
    <circle cx="390" cy="40" r="26" class="lamp"/>`;
  const originals = (w, h) => `
    <rect x="30" y="30" width="170" height="100" rx="4" class="booth"/><path d="M40 130 h150" class="stand"/>
    <path d="M150 ${h} l40 -60 h220 l20 60 z" class="prop"/>
    ${[0, 1, 2, 3, 4, 5, 6, 7].map((i) => `<rect x="${206 + i * 24}" y="${h - 52}" width="12" height="4" class="led"/>`).join('')}
    <rect x="230" y="${h - 100}" width="46" height="36" class="prop"/><rect x="340" y="${h - 100}" width="46" height="36" class="prop"/>
    <rect x="0" y="6" width="${w}" height="4" class="strip"/>`;
  const stage = (w, h) => `
    ${[0, 1, 2].map((row) => `<rect x="14" y="${26 + row * 48}" width="130" height="4" class="prop"/>` +
      Array.from({ length: 11 }, (_, i) => `<rect x="${18 + i * 11}" y="${row * 48 + 4 + (i % 3) * 3}" width="8" height="${20 - (i % 3) * 3}" class="book b${i % 4}"/>`).join('')).join('')}
    <rect x="180" y="${h - 60}" width="140" height="10" class="prop"/><path d="M196 ${h - 50} v50 M304 ${h - 50} v50" class="stand"/>
    <path d="M250 0 v40" class="stand"/><path d="M226 56 l24 -18 l24 18 z" class="lamp"/>
    <rect x="200" y="${h - 76}" width="38" height="16" class="paper"/><rect x="250" y="${h - 74}" width="34" height="14" class="paper"/>`;
  const unmute = (w, h) => `
    <path d="M60 30 L110 ${h - 40} L10 ${h - 40} Z" class="cone"/><path d="M280 30 L330 ${h - 40} L230 ${h - 40} Z" class="cone"/>
    <rect x="0" y="${h - 46}" width="${w}" height="12" class="deck"/>
    <path d="M170 ${h - 46} v-74 M156 ${h - 124} h28" class="stand"/><circle cx="170" cy="${h - 126}" r="6" class="prop"/>
    ${Array.from({ length: 9 }, (_, i) => `<circle cx="${20 + i * 38}" cy="${h - 8}" r="12" class="crowd"/>`).join('')}
    ${Array.from({ length: 14 }, (_, i) => `<circle cx="${12 + i * 24}" cy="${16 + Math.sin(i) * 6}" r="3" class="bulb"/>`).join('')}`;

  const lamp = (x) => `<g class="streetlamp"><path d="M${x} 800 V630 q0 -14 16 -14 h26" class="pole"/><rect x="${x + 34}" y="612" width="22" height="8" rx="3" class="pole"/>
    <circle cx="${x + 45}" cy="626" r="70" fill="url(#lampglow)" class="lampglow"/></g>`;
  const tree = (x, y, s) => `<g class="tree" transform="translate(${x},${y}) scale(${s})"><path d="M-4 0 h8 v-90 h-8z"/><circle cx="0" cy="-110" r="46"/><circle cx="-34" cy="-86" r="32"/><circle cx="34" cy="-84" r="34"/></g>`;

  return `<svg viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
  <defs>
    <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" class="sky1"/><stop offset=".72" class="sky2"/><stop offset="1" class="sky3"/></linearGradient>
    <linearGradient id="glass" x1="0" y1="0" x2="1" y2="1"><stop offset="0" class="g1"/><stop offset=".45" class="g2"/><stop offset="1" class="g3"/></linearGradient>
    <radialGradient id="lampglow"><stop offset="0" stop-color="#FFD9A0" stop-opacity=".7"/><stop offset="1" stop-color="#FFD9A0" stop-opacity="0"/></radialGradient>
    <radialGradient id="pool"><stop offset="0" stop-color="#FFC98A" stop-opacity=".5"/><stop offset="1" stop-color="#FFC98A" stop-opacity="0"/></radialGradient>
    <linearGradient id="facadeshade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".35"/></linearGradient>
  </defs>
  <rect width="1600" height="900" fill="url(#sky)"/>
  <g class="stars">${stars}</g>
  <circle cx="1390" cy="120" r="24" class="moon"/>
  <circle cx="1290" cy="190" r="46" class="sun"/>
  <g class="city">${city}</g><g class="citylights">${cityLights}</g>
  ${tree(150, 800, 1.15)}${tree(1460, 800, 1.25)}${tree(235, 800, .8)}
  <rect y="790" width="1600" height="110" class="ground"/>
  <rect y="800" width="1600" height="26" class="pavement"/>
  <rect y="850" width="1600" height="3" class="kerb"/>

  <!-- the building -->
  <rect x="250" y="138" width="1100" height="24" class="facade2"/>
  <rect x="260" y="160" width="1080" height="640" class="facade"/>
  <rect x="260" y="160" width="1080" height="640" fill="url(#facadeshade)"/>
  <rect x="260" y="458" width="1080" height="98" class="facade2"/>
  <rect x="260" y="766" width="1080" height="34" class="facade2"/>
  <rect x="790" y="160" width="20" height="298" class="fin"/>
  <rect x="260" y="160" width="12" height="640" class="fin"/><rect x="1328" y="160" width="12" height="640" class="fin"/>
  ${win('atdp', atdp)}${win('originals', originals)}${win('stage', stage)}${win('unmute', unmute)}

  <!-- the entrance -->
  <rect x="690" y="572" width="220" height="194" class="frame"/>
  <rect x="700" y="582" width="200" height="184" class="door"/>
  <path d="M800 582 V766" class="mull2"/>
  <rect x="672" y="560" width="256" height="14" class="canopy"/>
  <rect x="680" y="766" width="240" height="12" class="step"/><rect x="664" y="778" width="272" height="12" class="step"/>

  <!-- the rooftop sign's frame -->
  <path d="M660 138 V96 M940 138 V96 M660 112 L700 138 M940 112 L900 138" class="truss"/>

  <!-- light falling on the pavement -->
  <g class="pools"><ellipse cx="470" cy="816" rx="230" ry="26" fill="url(#pool)"/><ellipse cx="1130" cy="816" rx="230" ry="26" fill="url(#pool)"/><ellipse cx="800" cy="812" rx="170" ry="22" fill="url(#pool)"/></g>
  ${lamp(170)}${lamp(1390)}
</svg>`;
}

/* ---------------- inside ---------------- */
const SHELL = (k, props) => `<svg viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" class="room-art r-${k}">
  <defs>
    <linearGradient id="rf-${k}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" class="fl1"/><stop offset="1" class="fl2"/></linearGradient>
    <radialGradient id="rw-${k}" cx=".5" cy=".3" r=".8"><stop offset="0" class="wl1"/><stop offset="1" class="wl2"/></radialGradient>
    <linearGradient id="beam-${k}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".16"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
  </defs>
  <path d="M0 0 H1600 L1180 150 H420 Z" class="ceil"/>
  <path d="M0 0 L420 150 V640 L0 900 Z" class="wall side"/>
  <path d="M1600 0 L1180 150 V640 L1600 900 Z" class="wall side"/>
  <rect x="420" y="150" width="760" height="490" fill="url(#rw-${k})"/>
  <path d="M420 640 H1180 L1600 900 H0 Z" fill="url(#rf-${k})"/>
  <path d="M420 640 H1180" class="edge"/><path d="M420 150 V640 M1180 150 V640" class="edge"/>
  <path d="M640 150 L560 0 H1040 L960 150 Z" class="lightstrip"/>
  <path d="M700 150 L520 900 H1080 L900 150 Z" fill="url(#beam-${k})"/>
  ${props}
</svg>`;

export function roomSVG(k) {
  if (k === 'atdp') return SHELL(k, `
    <g class="acoustic">${Array.from({ length: 8 }, (_, i) => `<rect x="${448 + i * 90}" y="560" width="74" height="60" rx="4"/>`).join('')}</g>
    <path d="M120 640 L330 600 V760 L120 830 Z" class="prop"/><path d="M130 650 L320 614 V640 L130 678 Z" class="keys"/>
    <path d="M1240 900 V700 M1210 694 h60" class="stand"/><circle cx="1240" cy="688" r="14" class="prop"/>
    <path d="M1380 900 l40 -120 h90 l30 120 z" class="prop"/><rect x="1400" y="740" width="140" height="18" class="prop"/>`);
  if (k === 'unmute') return SHELL(k, `
    <path d="M420 560 H1180 L1260 650 H340 Z" class="deck"/>
    <path d="M520 150 L430 600 H690 Z" class="cone"/><path d="M1080 150 L910 600 H1170 Z" class="cone"/>
    <path d="M800 650 V470 M770 466 h60" class="stand"/><circle cx="800" cy="460" r="12" class="prop"/>
    ${Array.from({ length: 30 }, (_, i) => `<circle cx="${440 + i * 25}" cy="${170 + Math.sin(i * .8) * 10}" r="4" class="bulb"/>`).join('')}
    ${Array.from({ length: 12 }, (_, i) => `<circle cx="${80 + i * 130}" cy="${880 - (i % 2) * 14}" r="${46 + (i % 3) * 6}" class="crowd"/>`).join('')}`);
  if (k === 'originals') return SHELL(k, `
    <rect x="460" y="330" width="80" height="230" class="booth"/>
    <path d="M300 900 L420 700 H1180 L1300 900 Z" class="prop"/>
    <path d="M440 712 H1160 L1200 760 H400 Z" class="desk"/>
    ${Array.from({ length: 28 }, (_, i) => `<rect x="${450 + i * 25}" y="${726 + (i % 4) * 6}" width="10" height="4" class="led"/>`).join('')}
    <rect x="470" y="620" width="120" height="80" class="prop"/><rect x="1010" y="620" width="120" height="80" class="prop"/>
    <rect x="700" y="608" width="200" height="96" rx="6" class="screen"/>
    <path d="M1180 640 L1600 900" class="ledline"/><path d="M420 640 L0 900" class="ledline"/>`);
  return SHELL(k, `
    ${Array.from({ length: 5 }, (_, row) => {
      const y0 = 110 + row * 130, y1 = 190 + row * 100;
      return `<path d="M20 ${y0 + 110} L400 ${y1 + 80}" class="shelf"/>` +
        Array.from({ length: 14 }, (_, i) => { const x = 30 + i * 26, t = (x / 420); const top = y0 + 110 + (y1 + 80 - y0 - 110) * t; const hh = 70 - t * 30 - (i % 3) * 8;
          return `<rect x="${x}" y="${(top - hh).toFixed(0)}" width="${18 - t * 6}" height="${hh.toFixed(0)}" class="book b${i % 4}"/>`; }).join('');
    }).join('')}
    <path d="M1220 900 L1260 720 H1470 L1520 900 Z" class="prop"/><path d="M1250 720 q100 -70 220 0" class="chair"/>
    <path d="M1100 900 V760 M1070 760 h60" class="stand"/><path d="M1070 700 l30 -40 l30 40 z" class="lamp"/>
    <g class="rack">${Array.from({ length: 6 }, (_, i) => `<rect x="${470 + i * 118}" y="560" width="96" height="70" rx="2" class="paper"/>`).join('')}</g>`);
}
