/* =====================================================================
   The cosmos. Artium's star (the one above the "a" in the crest) blooms,
   and its light settles into three bodies on one path:
     ATDP       a star nursery: matter drawn inward and shaped
     unMute     a cluster that beats like a live room, its tempo never quite fixed
     Originals  a record turning with a little wow and flutter, lit like vinyl
   Nothing here runs on rails: each body keeps its own clock, drifts a little,
   and the camera breathes.
   ===================================================================== */
import * as THREE from 'three';
import { PHOTOS, KEYS } from './world.js';

const EASE = {
  linear: t => t,
  out3: t => 1 - Math.pow(1 - t, 3),
  outExpo: t => (t >= 1 ? 1 : 1 - Math.pow(2, -10 * t)),
  inOut3: t => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
  inOutSine: t => -(Math.cos(Math.PI * t) - 1) / 2,
  in3: t => t * t * t
};

const COMMON = /* glsl */`
  float hash(float n){ return fract(sin(n) * 43758.5453123); }
  mat3 rotX(float a){ float c=cos(a), s=sin(a); return mat3(1.,0.,0., 0.,c,s, 0.,-s,c); }
  mat3 rotZ(float a){ float c=cos(a), s=sin(a); return mat3(c,s,0., -s,c,0., 0.,0.,1.); }
`;

const PARTICLE_VS = /* glsl */`
  uniform float uTime, uBloom, uFade, uPx, uSize, uPulse, uWarp, uMouseOn, uDpr, uBeat, uGhost, uSpin, uTilt;
  uniform vec4 uForm;
  uniform vec3 uC0, uC1, uC2, uR, uHover, uMouse, uOrigin;
  uniform vec2 uField;
  uniform vec3 uPath[48];
  attribute vec3 aCloud;
  attribute vec4 aSeed;
  attribute float aKind;
  varying vec3 vColor;
  varying float vAlpha;
  varying float vSoft;
  ${COMMON}
  const vec3 CA = vec3(0.95, 0.66, 0.26);
  const vec3 CU = vec3(0.95, 0.12, 0.52);
  const vec3 CO = vec3(0.34, 0.47, 1.0);

  void main(){
    vec4 s = aSeed;
    float h1 = hash(dot(s, vec4(12.9898, 78.233, 37.719, 4.581)));
    float h2 = hash(h1 * 91.7 + 3.1);
    float h3 = hash(h2 * 57.3 + 1.7);
    int kind = int(aKind + 0.5);
    float t = uTime;
    vec3 col = vec3(1.0); float a = 1.0; float size = 1.0; float soft = 0.0;
    vec3 pB; float fk; float hov = 0.0;
    // every point wanders a little on its own
    vec3 wander = vec3(sin(t * (0.31 + h1 * 0.5) + h2 * 40.0), cos(t * (0.27 + h2 * 0.5) + h3 * 40.0), sin(t * (0.23 + h3 * 0.4) + h1 * 40.0));

    if (kind == 0) {
      /* ATDP: a star nursery. Matter spirals in along uneven arms and is gathered into a core. */
      float arm = floor(s.w * 3.0);
      float ph = fract(s.z + t * (0.018 + 0.008 * h3));
      float r = pow(1.0 - ph, 0.8);
      float ang = arm * 2.0944 + arm * arm * 0.21 + (s.y - 0.5) * (1.1 + 0.5 * h2) + ph * 2.8;
      vec3 p = vec3(cos(ang) * r, sin(ang) * r * 0.8, (s.x - 0.5) * 0.5 * (0.25 + r));
      p += 0.16 * r * vec3(sin(ang * 3.0 + s.x * 6.0 + t * 0.1), cos(ang * 2.0 + s.y * 5.0 + t * 0.07), sin(r * 8.0 + s.w * 6.0));
      p += wander * 0.03;
      a = smoothstep(0.0, 0.18, ph) * smoothstep(1.0, 0.8, ph);
      col = mix(vec3(1.0, 0.88, 0.62), vec3(0.80, 0.38, 0.10), smoothstep(0.1, 0.95, r));
      if (h1 < 0.1) {
        vec3 d = normalize(vec3(s.y - 0.5, s.z - 0.5, s.w - 0.5) + 0.0001);
        p = d * pow(h2, 2.0) * 0.28 + wander * 0.02;
        a = 1.0; size = 1.25; col = vec3(1.0, 0.93, 0.80);
      } else if (h2 > 0.74) {
        soft = 1.0; size = 5.0 + h3 * 7.0; a *= 0.05; col = mix(col, vec3(0.85, 0.40, 0.12), 0.5);
      }
      p = rotZ(0.25) * rotX(0.42) * p;
      pB = uC0 + p * uR.x; fk = uForm.x; hov = uHover.x;
    } else if (kind == 1) {
      /* unMute: a cluster that beats. Each beat leaves the core and travels outward like sound
         from a speaker; the tempo drifts like a real room, and now and then a phone flash goes off. */
      float u = s.y * 2.0 - 1.0; float th = s.z * 6.2831853 + t * 0.06;
      float q = sqrt(1.0 - u * u);
      vec3 dir = vec3(q * cos(th), u, q * sin(th));
      float r = pow(s.x, 0.6);
      bool shell = h1 < 0.24;
      if (shell) r = (floor(s.w * 3.0) + 1.0) / 3.0 * (0.9 + 0.1 * h2);
      float lt = uBeat - r * 0.45;
      float env = exp(-fract(lt) * 6.5) + uGhost * exp(-fract(lt - 0.5) * 9.0) + uPulse * 0.5;
      r *= 1.0 + 0.11 * env * (0.3 + r);
      vec3 p = dir * r + wander * 0.035;
      col = mix(vec3(1.0, 0.80, 0.90), CU, smoothstep(0.0, 0.6, r));
      col = mix(col, vec3(0.55, 0.0, 0.30), smoothstep(0.6, 1.05, r));
      a = (0.5 + 0.85 * env) * (shell ? 0.75 : 1.0);
      float flash = step(0.9986, hash(floor(t * 4.0) * 1.31 + h3 * 977.0));
      if (r > 0.45 && flash > 0.0) { col = vec3(1.0); a = 2.4; size = 1.7; }
      if (h2 > 0.8) { soft = 1.0; size = 5.0 + h3 * 5.0; a *= 0.045; }
      pB = uC1 + p * uR.y; fk = uForm.y; hov = uHover.y;
    } else if (kind == 2) {
      /* Originals: a record. Grooves in bands, a label, and a highlight that stays still while
         the disc turns under it, as on real vinyl. */
      float rr; float b;
      float ang = s.w * 6.2831853 + uSpin;
      if (h1 < 0.15) {
        rr = mix(0.09, 0.29, sqrt(s.y));
        col = vec3(0.70, 0.76, 1.0);
        float mark = smoothstep(0.06, 0.0, abs(s.w - 0.25)) * step(0.2, rr);
        b = 0.55 + 1.2 * mark;
      } else {
        float g = floor(s.y * 44.0);
        rr = mix(0.34, 1.0, (g + 0.5 + (s.z - 0.5) * 0.3) / 44.0);
        float gap = mod(g, 8.0) < 0.5 ? 0.12 : 1.0;
        float sheen = pow(abs(cos(ang - 0.7)), 12.0);
        col = mix(vec3(0.17, 0.25, 0.95), vec3(0.84, 0.89, 1.0), sheen);
        b = gap * (0.32 + 1.5 * sheen) * (0.75 + 0.5 * h2);
      }
      vec3 p = vec3(cos(ang) * rr, (s.x - 0.5) * 0.02, sin(ang) * rr);
      p = rotZ(-0.2) * rotX(1.02 + uTilt) * p;
      a = b; size = 0.9;
      if (h2 > 0.9 && h1 >= 0.15) { soft = 1.0; size = 5.0; a *= 0.05; }
      pB = uC2 + p * uR.z; fk = uForm.z; hov = uHover.z;
    } else if (kind == 3) {
      /* the path: one continuous thread of light that stitches train, perform and release together.
         Most of it is a fine, bright core; the rest is a loose haze around it. Light flows along it
         from left to right, glints travel with the flow, and the whole thread sways a little. */
      float sp = fract(s.x + t * 0.007);
      float fi = sp * 47.0; int i0 = int(floor(fi)); float ff = fract(fi);
      vec3 p = mix(uPath[i0], uPath[min(i0 + 1, 47)], ff);
      bool core = h1 < 0.6;
      vec3 off = (vec3(s.y, s.z, s.w) - 0.5) * (core ? 0.05 : 0.34 * (0.35 + h2));
      vec3 sway = vec3(0.0, 0.12 * sin(sp * 19.0 - t * 0.35) + 0.05 * sin(sp * 53.0 + t * 0.6), 0.1 * cos(sp * 13.0 - t * 0.27));
      pB = p + off + sway + wander * (core ? 0.012 : 0.06);
      col = sp < 0.5 ? mix(CA, CU, smoothstep(0.2, 0.5, sp)) : mix(CU, CO, smoothstep(0.5, 0.8, sp));
      float glint = pow(0.5 + 0.5 * sin(sp * 70.0 - t * 1.1 + h3 * 0.8), 14.0);
      float shimmer = 0.8 + 0.2 * sin(t * (1.0 + 2.0 * h3) + h2 * 30.0);
      a = (core ? 0.72 : 0.2) * shimmer * (1.0 + 1.6 * glint);
      col = mix(col, vec3(1.0, 0.95, 0.9), glint * 0.5);
      a *= smoothstep(0.0, 0.025, sp) * smoothstep(1.0, 0.975, sp); // only fades where it is already off screen
      size = core ? 0.85 + glint * 0.6 : 1.1;
      fk = uForm.w;
    } else {
      /* deep field */
      pB = vec3((s.x - 0.5) * uField.x, (s.y - 0.5) * uField.y, -46.0 + s.z * 50.0);
      float tw = 0.65 + 0.35 * sin(t * (0.4 + h1 * 1.6) + h2 * 40.0);
      col = h3 < 0.82 ? vec3(1.0, 0.95, 0.88) : (h3 < 0.88 ? CA : (h3 < 0.94 ? CU : CO));
      a = (0.22 + 0.78 * pow(h1, 3.0)) * tw;
      size = 0.8 + pow(h2, 12.0) * 2.8;
      fk = uForm.w;
    }

    /* the bloom: light pours out of the star in uneven streams, turning as it goes */
    float bi = clamp(uBloom * (1.1 + 0.5 * h3) - h2 * 0.25, 0.0, 1.0); bi = 1.0 - pow(1.0 - bi, 3.0);
    float tw2 = bi * (h3 - 0.5) * 1.4;
    vec3 cl = vec3(aCloud.x * cos(tw2) - aCloud.y * sin(tw2), aCloud.x * sin(tw2) + aCloud.y * cos(tw2), aCloud.z);
    vec3 pT = uOrigin + cl * bi + wander * 0.08 * bi;

    /* and gathers into the bodies along arcs, each point in its own time */
    float f = clamp(fk * (1.3 + 0.4 * h3) - h1 * 0.45, 0.0, 1.0); f = f * f * (3.0 - 2.0 * f);
    vec3 dd = pB - pT;
    float L = length(dd);
    vec3 side = normalize(cross(dd + vec3(0.0001), vec3(0.0, 0.0, 1.0)) + vec3(0.00001));
    float arc = sin(3.14159 * f);
    vec3 p = mix(pT, pB, f) + side * arc * L * 0.3 * (h3 - 0.5) * 2.0 + vec3(0.0, 0.0, arc * L * 0.2 * (h2 - 0.5));

    float spark = pow(h3, 6.0);
    vec3 tcol = vec3(1.0, 0.9, 0.74);
    float ta = (0.38 + 1.1 * spark) * (1.0 - 0.4 * bi);
    col = mix(tcol, col, f);
    a = mix(ta, a, f);
    size = mix(0.85 + spark, size, f);
    soft *= f;

    /* focus: the chosen body leans in, the others step back */
    float hmax = max(max(uHover.x, uHover.y), uHover.z);
    float focus = kind < 3 ? mix(1.0, 0.32, clamp(hmax - hov, 0.0, 1.0)) * (1.0 + 0.45 * hov) : 1.0 - (kind == 3 ? 0.25 : 0.4) * hmax;

    /* the cursor parts the light a little */
    vec2 md = p.xy - uMouse.xy;
    float mf = exp(-dot(md, md) * 1.6) * uMouseOn * (kind < 4 ? 1.0 : 0.0);
    p.xy += normalize(md + 0.0001) * mf * 0.2;
    p.z += mf * 0.3;
    a *= 1.0 + mf * 0.7;

    a *= 1.0 + uPulse * 0.25 + uWarp * 0.35;
    a *= 1.0 - uWarp * soft;
    a *= 1.0 - 0.7 * smoothstep(0.5, 1.0, uWarp); // as the colour takes over, the light steps back

    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    // nothing blooms in the lens; during the dive, points clear the lens much earlier, so they can never pile up into white
    a *= smoothstep(mix(0.4, 1.2, uWarp), mix(2.6, 4.2, uWarp), -mv.z);
    float px = uSize * size * uPx / max(0.2, -mv.z);
    gl_PointSize = clamp(px, 1.0, 72.0 * uDpr);
    a *= clamp(px, 0.15, 1.0);
    vAlpha = a * focus * uFade;
    vColor = col;
    vSoft = soft;
    gl_Position = projectionMatrix * mv;
  }
`;

const PARTICLE_FS = /* glsl */`
  varying vec3 vColor; varying float vAlpha; varying float vSoft;
  void main(){
    float d = length(gl_PointCoord - 0.5) * 2.0;
    if (d > 1.0) discard;
    float g = mix(exp(-d * d * 5.5), exp(-d * d * 2.4) * (1.0 - d), vSoft);
    float al = vAlpha * g;
    gl_FragColor = vec4(vColor * al, al);
  }
`;

const GLOW_VS = /* glsl */`
  uniform float uPx;
  attribute vec3 aColor; attribute float aSize; attribute float aAlpha; attribute float aSpike;
  varying vec3 vColor; varying float vAlpha; varying float vSpike;
  void main(){
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    gl_PointSize = clamp(aSize * uPx / max(0.2, -mv.z), 0.0, 1400.0);
    vColor = aColor; vAlpha = aAlpha; vSpike = aSpike;
    gl_Position = projectionMatrix * mv;
  }
`;
const GLOW_FS = /* glsl */`
  varying vec3 vColor; varying float vAlpha; varying float vSpike;
  void main(){
    vec2 q = gl_PointCoord - 0.5;
    float d = length(q) * 2.0;
    if (d > 1.0) discard;
    float core = exp(-d * d * 60.0) * 1.4;
    float halo = exp(-d * d * 7.0) * 0.38 + exp(-d * 4.0) * 0.16;
    float spikes = vSpike * (exp(-abs(q.x) * 140.0) * exp(-abs(q.y) * 7.0) + exp(-abs(q.y) * 140.0) * exp(-abs(q.x) * 7.0));
    float al = (core * vSpike + halo + spikes * 0.7) * vAlpha * (1.0 - smoothstep(0.7, 1.0, d));
    gl_FragColor = vec4(vColor * al, al);
  }
`;

const PHOTO_VS = /* glsl */`
  varying vec2 vUv;
  void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
`;
const PHOTO_FS = /* glsl */`
  uniform sampler2D map; uniform float uTexAR, uAR, uBright, uColor, uAlpha, uReady; uniform vec3 uTint;
  varying vec2 vUv;
  void main(){
    vec2 uv = vUv;
    if (uAR > uTexAR) uv.y = (uv.y - 0.5) * (uTexAR / uAR) + 0.5;
    else uv.x = (uv.x - 0.5) * (uAR / uTexAR) + 0.5;
    vec3 c = texture2D(map, uv).rgb;
    float g = dot(c, vec3(0.299, 0.587, 0.114));
    vec3 mono = mix(vec3(g), uTint * g * 1.25, 0.16);
    vec3 col = mix(mono, c, uColor) * uBright;
    vec2 e = abs(vUv - 0.5) * 2.0;
    col *= 1.0 - 0.28 * pow(max(e.x, e.y), 3.0);
    vec2 sz = vec2(uAR, 1.0);
    float rad = 0.035;
    vec2 qq = abs(vUv - 0.5) * sz - (sz * 0.5 - rad);
    float dist = length(max(qq, 0.0)) + min(max(qq.x, qq.y), 0.0) - rad;
    float aa = max(fwidth(dist), 0.0005) * 1.2;
    float m = 1.0 - smoothstep(-aa, aa, dist);
    col = mix(col, vec3(1.0, 0.96, 0.9) * (0.35 + 0.4 * uBright), smoothstep(-0.01, -0.002, dist) * 0.55);
    float al = m * uAlpha * uReady;
    gl_FragColor = vec4(col * al, al);
  }
`;

const WARP_VS = /* glsl */`
  uniform float uTravel, uStretch, uWarp;
  attribute vec4 aLine;
  varying float vA;
  void main(){
    float z = -mod(aLine.z - uTravel, 90.0) - 1.5;
    float len = uStretch * (0.6 + fract(aLine.z * 7.13));
    vec3 p = vec3(aLine.xy, z - aLine.w * len);
    vA = uWarp * smoothstep(-90.0, -45.0, z) * (1.0 - aLine.w * 0.95);
    gl_Position = projectionMatrix * vec4(p, 1.0);
  }
`;
const WARP_FS = /* glsl */`
  uniform vec3 uColor; varying float vA;
  void main(){ gl_FragColor = vec4(uColor * vA, vA); }
`;

function hex(c) { const n = parseInt(c.slice(1), 16); return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; }
const rnd = (a, b) => a + Math.random() * (b - a);

export async function createCosmos(canvas, L, opts) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: true, premultipliedAlpha: true, powerPreference: 'high-performance' });
  renderer.setClearColor(0x000000, 0);
  const small = Math.min(innerWidth, innerHeight) < 600;
  const dpr = Math.min(devicePixelRatio || 1, small ? 2 : 1.6);
  renderer.setPixelRatio(dpr);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(L.fov, innerWidth / innerHeight, 0.1, 200);
  camera.position.set(0, 0, L.camZ);
  scene.add(camera);

  /* ---------- particle budget ---------- */
  const area = innerWidth * innerHeight;
  let N = L.mobile ? 26000 : area > 1.1e6 ? 64000 : area > 6e5 ? 50000 : 34000;
  if ((navigator.hardwareConcurrency || 8) <= 4) N = Math.round(N * 0.65);
  const share = [0.2, 0.17, 0.21, 0.16, 0.26]; // the path gets enough light to read as one thread

  const geo = new THREE.BufferGeometry();
  const aCloud = new Float32Array(N * 3), aSeed = new Float32Array(N * 4), aKind = new Float32Array(N);
  const kinds = [];
  share.forEach((s, k) => { const n = Math.round(N * s); for (let i = 0; i < n && kinds.length < N; i++) kinds.push(k); });
  while (kinds.length < N) kinds.push(4);
  for (let i = N - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [kinds[i], kinds[j]] = [kinds[j], kinds[i]]; }

  // the bloom: mostly loose light, some of it in a few uneven streams
  const streams = Array.from({ length: 7 }, () => { const a = Math.random() * Math.PI * 2, e = rnd(-0.6, 0.6); return [Math.cos(a) * Math.cos(e), Math.sin(e), Math.sin(a) * Math.cos(e) * 0.6]; });
  const spread = L.mobile ? 0.6 : 1;
  for (let i = 0; i < N; i++) {
    let d;
    if (Math.random() < 0.42) {
      const s = streams[(Math.random() * streams.length) | 0];
      d = [s[0] + rnd(-0.22, 0.22), s[1] + rnd(-0.22, 0.22), s[2] + rnd(-0.22, 0.22)];
    } else {
      const u = rnd(-1, 1), th = Math.random() * Math.PI * 2, q = Math.sqrt(1 - u * u);
      d = [q * Math.cos(th), u * 0.7, q * Math.sin(th) * 0.6];
    }
    const r = (0.6 + 3.2 * Math.pow(Math.random(), 0.75)) * spread;
    aCloud[i * 3] = d[0] * r * 1.25; aCloud[i * 3 + 1] = d[1] * r; aCloud[i * 3 + 2] = d[2] * r;
    for (let c = 0; c < 4; c++) aSeed[i * 4 + c] = Math.random();
    aKind[i] = kinds[i];
  }
  geo.setAttribute('position', new THREE.BufferAttribute(aCloud, 3)); // not read by the shader; keeps three.js happy
  geo.setAttribute('aCloud', new THREE.BufferAttribute(aCloud, 3));
  geo.setAttribute('aSeed', new THREE.BufferAttribute(aSeed, 4));
  geo.setAttribute('aKind', new THREE.BufferAttribute(aKind, 1));
  geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1000);

  const V3 = a => new THREE.Vector3(a[0], a[1], a[2]);
  const U = {
    uTime: { value: 0 }, uBloom: { value: 0 }, uFade: { value: 0 },
    uPx: { value: 1 }, uSize: { value: L.mobile ? 0.034 : 0.03 }, uPulse: { value: 0 }, uWarp: { value: 0 }, uMouseOn: { value: 0 }, uDpr: { value: dpr },
    uBeat: { value: 0 }, uGhost: { value: 0.35 }, uSpin: { value: 0 }, uTilt: { value: 0 },
    uForm: { value: new THREE.Vector4() },
    uC0: { value: V3(L.centers[0]) }, uC1: { value: V3(L.centers[1]) }, uC2: { value: V3(L.centers[2]) },
    uR: { value: new THREE.Vector3(...L.radii) }, uHover: { value: new THREE.Vector3() },
    uMouse: { value: new THREE.Vector3(99, 99, 0) }, uOrigin: { value: new THREE.Vector3(0, 0, 0) },
    uField: { value: new THREE.Vector2(...L.field) },
    uPath: { value: L.path.map(V3) }
  };
  const additive = { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneFactor };
  const pmat = new THREE.ShaderMaterial({ uniforms: U, vertexShader: PARTICLE_VS, fragmentShader: PARTICLE_FS, depthTest: true, ...additive });
  const points = new THREE.Points(geo, pmat);
  points.frustumCulled = false; points.renderOrder = 2;
  scene.add(points);

  /* ---------- glows: the star's flare, a soft bloom behind each body, and the voice stars ---------- */
  const NV = 6;
  const NG = 1 + 3 + NV;
  const gPos = new Float32Array(NG * 3), gCol = new Float32Array(NG * 3), gSize = new Float32Array(NG), gAlpha = new Float32Array(NG), gSpike = new Float32Array(NG);
  const ggeo = new THREE.BufferGeometry();
  ggeo.setAttribute('position', new THREE.BufferAttribute(gPos, 3));
  ggeo.setAttribute('aColor', new THREE.BufferAttribute(gCol, 3));
  ggeo.setAttribute('aSize', new THREE.BufferAttribute(gSize, 1));
  ggeo.setAttribute('aAlpha', new THREE.BufferAttribute(gAlpha, 1));
  ggeo.setAttribute('aSpike', new THREE.BufferAttribute(gSpike, 1));
  ggeo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1000);
  const gmat = new THREE.ShaderMaterial({ uniforms: { uPx: U.uPx }, vertexShader: GLOW_VS, fragmentShader: GLOW_FS, depthTest: false, ...additive });
  const glows = new THREE.Points(ggeo, gmat);
  glows.frustumCulled = false; glows.renderOrder = 3;
  scene.add(glows);
  const bodyGlow = [hex('#E8A33D'), hex('#E00073'), hex('#4C6FFF')];
  const voices = Array.from({ length: NV }, () => ({ pos: [0, 0, -50], a: 0, target: 0, phase: Math.random() * 10 }));

  /* ---------- photos: hidden at rest, they come out when their avenue is in focus ---------- */
  const loader = new THREE.TextureLoader();
  const cards = [];
  const cardGeo = new THREE.PlaneGeometry(1, 1);
  KEYS.forEach((key, k) => {
    const list = PHOTOS[key];
    list.forEach((ph, i) => {
      const u = {
        map: { value: null }, uTexAR: { value: ph.ar }, uAR: { value: Math.min(1.6, Math.max(0.72, ph.ar)) },
        uBright: { value: 0.4 }, uColor: { value: 0 }, uAlpha: { value: 0 }, uReady: { value: 0 }, uTint: { value: new THREE.Vector3(...bodyGlow[k]) }
      };
      const m = new THREE.ShaderMaterial({
        uniforms: u, vertexShader: PHOTO_VS, fragmentShader: PHOTO_FS, transparent: true, depthWrite: false, depthTest: true,
        blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
        blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor
      });
      const mesh = new THREE.Mesh(cardGeo, m);
      mesh.renderOrder = 1; mesh.visible = false;
      scene.add(mesh);
      loader.load(ph.src, tex => {
        tex.colorSpace = THREE.NoColorSpace; tex.anisotropy = 4; tex.generateMipmaps = true; tex.minFilter = THREE.LinearMipmapLinearFilter;
        u.map.value = tex; u.uTexAR.value = tex.image.width / tex.image.height; u.uReady.value = 1;
      });
      // each card has its own temperament: where it sits, how fast it drifts, how eagerly it comes out
      cards.push({
        k, i, n: list.length, mesh, u, h: 0,
        ang: (i / list.length) * Math.PI * 2 + rnd(-0.3, 0.3) + k * 1.1,
        speed: rnd(0.6, 1.35), rj: rnd(0.9, 1.12), yj: rnd(-0.12, 0.12),
        bob: rnd(0.35, 0.8), ph: rnd(0, 6.28), eager: rnd(2.2, 5.5), size: rnd(0.9, 1.08)
      });
    });
  });

  /* ---------- warp streaks, carried by the camera ---------- */
  const NW = L.mobile ? 500 : 1000;
  const wl = new Float32Array(NW * 2 * 4);
  for (let i = 0; i < NW; i++) {
    const a = Math.random() * Math.PI * 2, r = 0.8 + Math.pow(Math.random(), 0.7) * 14, z = Math.random() * 90;
    for (let e = 0; e < 2; e++) { const o = (i * 2 + e) * 4; wl[o] = Math.cos(a) * r; wl[o + 1] = Math.sin(a) * r * 0.7; wl[o + 2] = z; wl[o + 3] = e; }
  }
  const wgeo = new THREE.BufferGeometry();
  wgeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(NW * 2 * 3), 3));
  wgeo.setAttribute('aLine', new THREE.BufferAttribute(wl, 4));
  wgeo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1000);
  const WU = { uTravel: { value: 0 }, uStretch: { value: 0 }, uWarp: { value: 0 }, uColor: { value: new THREE.Vector3(1, 1, 1) } };
  const wmat = new THREE.ShaderMaterial({ uniforms: WU, vertexShader: WARP_VS, fragmentShader: WARP_FS, depthTest: false, ...additive });
  const warpLines = new THREE.LineSegments(wgeo, wmat);
  warpLines.frustumCulled = false; warpLines.renderOrder = 4; warpLines.visible = false;
  camera.add(warpLines);

  /* ---------- state and tweens ---------- */
  const S = { bloom: 0, fade: 0, fa: 0, fu: 0, fo: 0, fr: 0, note: 0, noteSize: 0.6, warp: 0 };
  let tweens = [];
  function to(key, value, dur, ease = 'inOut3', delay = 0) {
    return new Promise(res => {
      tweens = tweens.filter(t => t.key !== key);
      tweens.push({ key, from: null, to: value, dur: Math.max(1, dur), ease: EASE[ease] || EASE.inOut3, start: now + delay, res });
    });
  }
  function set(key, v) { tweens = tweens.filter(t => t.key !== key); S[key] = v; }

  const perf = { n: 0, sum: 0, level: 0 };
  const hover = [0, 0, 0], hoverTarget = [0, 0, 0];
  const cen = L.centers.map(c => c.slice());
  const mouse = { nx: 0, ny: 0, on: 0, has: false };
  const cam = { x: 0, y: 0, lx: 0, ly: 0 };
  // each body keeps its own clock
  const life = { beat: 0, spin: 0, ghost: 0.35, seed: [rnd(0, 50), rnd(0, 50), rnd(0, 50)] };
  let warp = null, now = performance.now(), last = performance.now(), raf = 0, running = false, clock = rnd(0, 30), pulse = 0;
  const frameHooks = [];

  function resize() {
    const w = innerWidth, h = innerHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h; camera.updateProjectionMatrix();
    U.uPx.value = (h * renderer.getPixelRatio()) / (2 * Math.tan((camera.fov * Math.PI) / 360));
  }
  resize();

  addEventListener('pointermove', e => {
    mouse.has = true;
    mouse.nx = (e.clientX / innerWidth) * 2 - 1; mouse.ny = -(e.clientY / innerHeight) * 2 + 1;
  }, { passive: true });
  document.addEventListener('pointerleave', () => { mouse.has = false; });

  const tmp = new THREE.Vector3(), tmp2 = new THREE.Vector3(), ray = new THREE.Raycaster(), plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
  const beatEnv = ph => Math.exp(-(((ph % 1) + 1) % 1) * 6.5);

  function frame(t) {
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.05, (t - last) / 1000); last = t;
    now = t; // tweens follow the wall clock, so a slow GPU never falls behind
    clock += dt;
    const T = clock;

    tweens = tweens.filter(tw => {
      if (now < tw.start) return true;
      if (tw.from === null) tw.from = S[tw.key];
      const p = Math.min(1, (now - tw.start) / tw.dur);
      S[tw.key] = tw.from + (tw.to - tw.from) * tw.ease(p);
      if (p >= 1) { tw.res && tw.res(); return false; }
      return true;
    });

    const k = 1 - Math.exp(-dt * 5.0);
    for (let i = 0; i < 3; i++) hover[i] += (hoverTarget[i] - hover[i]) * k;
    pulse *= Math.exp(-dt * 3.2);

    // a live room: the tempo drifts between about 68 and 80, the off-beat comes and goes
    const bpm = 74 + 4 * Math.sin(T * 0.047 + life.seed[1]) + 2 * Math.sin(T * 0.13 + 1.7);
    life.beat += dt * bpm / 60;
    life.ghost = 0.2 + 0.25 * (0.5 + 0.5 * Math.sin(T * 0.09 + life.seed[1]));
    // a record with a little wow and flutter, and a slight wobble
    life.spin += dt * (0.3 + 0.035 * Math.sin(T * 0.31 + life.seed[2]) + 0.01 * Math.sin(T * 2.3));

    // the bodies breathe and drift, each on its own clock
    for (let i = 0; i < 3; i++) {
      const c = L.centers[i], e = EASE.inOut3(Math.min(1, Math.max(0, hover[i]))), sd = life.seed[i];
      cen[i][0] = c[0] * (1 - (L.mobile ? 0 : 0.14) * e) + 0.16 * Math.sin(T * (0.061 + i * 0.013) + sd);
      cen[i][1] = c[1] + 0.13 * Math.sin(T * (0.083 - i * 0.011) + sd * 1.7);
      cen[i][2] = c[2] + (L.mobile ? 0.6 : 1.2) * e + 0.22 * Math.sin(T * 0.047 + sd * 0.6);
    }
    const breath = [
      1 + 0.03 * Math.sin(T * 0.29 + life.seed[0]) + 0.012 * Math.sin(T * 0.83),
      1 + 0.02 * Math.sin(T * 0.21 + life.seed[1]),
      1 + 0.01 * Math.sin(T * 0.17 + life.seed[2])
    ];

    // camera: parallax from the cursor, a slow drift of its own, a lean toward the focused body, the dive on warp
    const hf = hover.indexOf(Math.max(...hover));
    const hm = Math.max(...hover);
    const lk = L.mobile ? 0 : 1;
    const lean = hm > 0.01 ? cen[hf] : [0, 0, 0];
    const mk = mouse.has ? 1 : 0;
    const driftX = 0.26 * Math.sin(T * 0.041) + 0.1 * Math.sin(T * 0.097 + 2), driftY = 0.32 * Math.sin(T * 0.033 + 1) + 0.12 * Math.sin(T * 0.081);
    const tx = mouse.nx * (L.mobile ? 0.25 : 0.7) * mk + lean[0] * 0.12 * hm * lk + driftX * (L.mobile ? 0.4 : 1);
    const ty = mouse.ny * (L.mobile ? 0.2 : 0.45) * mk + lean[1] * 0.12 * hm * lk + driftY;
    const ck = 1 - Math.exp(-dt * 2.0);
    cam.x += (tx - cam.x) * ck; cam.y += (ty - cam.y) * ck;
    cam.lx += (lean[0] * 0.18 * hm * lk - cam.lx) * ck; cam.ly += (lean[1] * 0.18 * hm * lk - cam.ly) * ck;
    camera.position.set(cam.x, cam.y, L.camZ - hm * 0.9 * lk + 0.35 * Math.sin(T * 0.027));
    camera.up.set(Math.sin(T * 0.019) * 0.015, 1, 0);
    camera.lookAt(cam.lx, cam.ly, 0);
    if (warp) {
      const p = Math.min(1, (now - warp.t0) / warp.dur);
      const e = EASE.in3(p);
      const c = cen[warp.k];
      camera.position.lerp(tmp.set(c[0], c[1], c[2] + L.radii[warp.k] * 1.15), e * 0.93);
      camera.lookAt(c[0], c[1], c[2] - 4);
      camera.fov = L.fov + 16 * e;
      camera.updateProjectionMatrix();
      S.warp = Math.min(1, p * 1.6);
      WU.uTravel.value += dt * (8 + 160 * e);
      WU.uStretch.value = 1 + 26 * e;
      WU.uWarp.value = Math.min(1, p * 2.2) * (1 - Math.max(0, (p - 0.92) / 0.08));
      if (!warp.fired && p >= warp.fireAt) { warp.fired = true; warp.cb && warp.cb(); }
    }

    if (mouse.has) {
      ray.setFromCamera({ x: mouse.nx, y: mouse.ny }, camera);
      if (ray.ray.intersectPlane(plane, tmp2)) U.uMouse.value.copy(tmp2);
    }
    mouse.on += ((mouse.has ? 1 : 0) - mouse.on) * k;

    U.uTime.value = T;
    U.uBloom.value = S.bloom; U.uFade.value = S.fade;
    U.uForm.value.set(S.fa, S.fu, S.fo, S.fr);
    U.uHover.value.set(hover[0], hover[1], hover[2]);
    U.uC0.value.set(...cen[0]); U.uC1.value.set(...cen[1]); U.uC2.value.set(...cen[2]);
    U.uR.value.set(L.radii[0] * breath[0] * (1 + 0.14 * hover[0]), L.radii[1] * breath[1] * (1 + 0.14 * hover[1]), L.radii[2] * breath[2] * (1 + 0.14 * hover[2]));
    U.uMouseOn.value = mouse.on;
    U.uPulse.value = pulse;
    U.uWarp.value = S.warp;
    U.uBeat.value = life.beat; U.uGhost.value = life.ghost;
    U.uSpin.value = life.spin; U.uTilt.value = 0.035 * Math.sin(T * 0.23 + life.seed[2]);

    // glows
    const o = U.uOrigin.value;
    gPos[0] = o.x; gPos[1] = o.y; gPos[2] = o.z + 0.2;
    gCol[0] = 1; gCol[1] = 0.93; gCol[2] = 0.82;
    gSize[0] = S.noteSize; gAlpha[0] = S.note; gSpike[0] = 0.55;
    const forms = [S.fa, S.fu, S.fo];
    const beat = beatEnv(life.beat);
    for (let b = 0; b < 3; b++) {
      const c = cen[b], j = 1 + b;
      gPos[j * 3] = c[0]; gPos[j * 3 + 1] = c[1]; gPos[j * 3 + 2] = c[2];
      gCol.set(bodyGlow[b], j * 3);
      const bt = b === 1 ? beat : 0;
      gSize[j] = L.radii[b] * breath[b] * (b === 2 ? 3.4 : 3.8) * (1 + 0.16 * hover[b]) * (1 + bt * 0.06);
      const others = Math.max(0, hm - hover[b]);
      gAlpha[j] = forms[b] * forms[b] * (0.15 + 0.12 * hover[b] + bt * 0.05 + pulse * 0.05) * (1 - 0.6 * others) * (1 + S.warp * 0.5) * (1 - 0.7 * Math.max(0, S.warp - 0.5) * 2);
      gSpike[j] = 0;
    }
    voices.forEach((v, i) => {
      const j = 4 + i;
      v.a += (v.target - v.a) * (1 - Math.exp(-dt * 1.6));
      gPos[j * 3] = v.pos[0]; gPos[j * 3 + 1] = v.pos[1]; gPos[j * 3 + 2] = v.pos[2];
      gCol[j * 3] = 1; gCol[j * 3 + 1] = 0.94; gCol[j * 3 + 2] = 0.84;
      const tw = 0.78 + 0.22 * Math.sin(T * 1.7 + v.phase) * Math.sin(T * 0.63 + v.phase * 2.0);
      gSize[j] = 0.75; gAlpha[j] = v.a * tw * (1 - 0.7 * hm); gSpike[j] = 0.8;
    });
    for (const n of ['position', 'aColor', 'aSize', 'aAlpha', 'aSpike']) ggeo.attributes[n].needsUpdate = true;

    // photo cards: hidden at rest; on focus they come out one by one and drift on a loose, tilted orbit
    cards.forEach(c => {
      const b = c.k, f = forms[b];
      c.h += (hover[b] - c.h) * (1 - Math.exp(-dt * c.eager));
      const hh = EASE.inOutSine(Math.min(1, Math.max(0, c.h)));
      c.mesh.visible = hh > 0.01 && f > 0.6 && c.u.uReady.value > 0;
      if (!c.mesh.visible) return;
      const center = cen[b], R = L.radii[b];
      c.ang += dt * 0.06 * c.speed * (b === 1 ? -1 : 1);
      const ang = c.ang;
      const rx = (L.mobile ? R * 0.86 : R * (1.0 + 0.48 * hh)) * c.rj;
      const rz = R * (0.6 + 0.8 * hh);
      const ry = L.mobile ? R * (0.45 + 0.42 * hh) : R * (0.18 + 0.28 * hh);
      const front = (Math.sin(ang) + 1) / 2;
      c.mesh.position.set(
        center[0] + Math.cos(ang) * rx,
        center[1] - Math.sin(ang) * ry + R * (0.06 + c.yj) + 0.07 * Math.sin(T * c.bob + c.ph),
        center[2] + Math.sin(ang) * rz
      );
      c.mesh.quaternion.copy(camera.quaternion);
      c.mesh.rotateZ(0.035 * Math.sin(T * c.bob * 0.7 + c.ph));
      const H = (L.mobile ? 0.66 : 0.92) * c.size * (0.55 + 0.45 * hh);
      c.mesh.scale.set(H * c.u.uAR.value, H, 1);
      const a = hh * (1 - S.warp);
      c.u.uAlpha.value = a;
      c.u.uBright.value = (0.55 + 0.45 * hh) * (0.55 + 0.45 * front);
      c.u.uColor.value = Math.min(1, hh * 1.3);
      c.mesh.material.depthWrite = a > 0.9;
    });

    // adaptive quality: if frames run long for a couple of seconds, ease off (pixel ratio first, then points)
    if (!warp) {
      perf.n++; perf.sum += dt;
      if (perf.n >= 120) {
        const avg = perf.sum / perf.n;
        if (avg > 1 / 42 && perf.level < 2) {
          perf.level++;
          if (perf.level === 1 && renderer.getPixelRatio() > 1) { renderer.setPixelRatio(1); U.uDpr.value = 1; resize(); }
          else { geo.setDrawRange(0, Math.round(N * 0.6)); perf.level = 2; }
        }
        perf.n = 0; perf.sum = 0;
      }
    }
    frameHooks.forEach(fn => fn(dt));
    renderer.render(scene, camera);
  }

  // compile everything now; if any shader fails on this GPU, let the caller fall back to the still version
  let shaderFailed = false;
  renderer.debug.onShaderError = () => { shaderFailed = true; };
  // three.js only compiles what is visible, so show everything for this one pass: otherwise the warp
  // and photo shaders would compile at the moment of the click or the first hover, and freeze a frame
  warpLines.visible = true; cards.forEach(c => { c.mesh.visible = true; });
  renderer.compile(scene, camera);
  renderer.render(scene, camera);
  warpLines.visible = false; cards.forEach(c => { c.mesh.visible = false; });
  renderer.render(scene, camera);
  if (shaderFailed) { renderer.dispose(); throw new Error('shader compile failed'); }

  function start() { if (running) return; running = true; last = performance.now(); raf = requestAnimationFrame(frame); }
  function stop() { running = false; cancelAnimationFrame(raf); }
  let parked = false;
  document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); else if (!parked) start(); });

  /* ---------- public ---------- */
  const v3 = new THREE.Vector3();
  function project(p) {
    v3.set(p[0], p[1], p[2]).project(camera);
    return { x: (v3.x * 0.5 + 0.5) * innerWidth, y: (-v3.y * 0.5 + 0.5) * innerHeight, z: v3.z };
  }
  function bodyScreen(b) {
    const c = cen[b];
    const R = L.radii[b] * (1 + 0.14 * hover[b]);
    const a = project(c);
    const right = tmp2.set(1, 0, 0).applyQuaternion(camera.quaternion);
    const e = project([c[0] + right.x * R, c[1] + right.y * R, c[2] + right.z * R]);
    return { x: a.x, y: a.y, r: Math.hypot(e.x - a.x, e.y - a.y) };
  }
  function unproject(sx, sy, dist) {
    v3.set((sx / innerWidth) * 2 - 1, -(sy / innerHeight) * 2 + 1, 0.5).unproject(camera);
    v3.sub(camera.position).normalize().multiplyScalar(dist).add(camera.position);
    return [v3.x, v3.y, v3.z];
  }
  function screenToPlane(sx, sy) {
    camera.updateMatrixWorld();
    ray.setFromCamera({ x: (sx / innerWidth) * 2 - 1, y: -(sy / innerHeight) * 2 + 1 }, camera);
    return ray.ray.intersectPlane(plane, tmp) ? [tmp.x, tmp.y, tmp.z] : [0, 0, 0];
  }

  return {
    S, to, set, project, bodyScreen, unproject, resize,
    start() { parked = false; start(); },
    /* stop drawing entirely (used once the flood covers the screen, so the GPU is free for the next page) */
    park() { parked = true; stop(); },
    onFrame(fn) { frameHooks.push(fn); },
    setHover(b) { for (let i = 0; i < 3; i++) hoverTarget[i] = i === b ? 1 : 0; },
    pulse(v) { pulse = Math.min(1.2, pulse + v); },
    /* the unMute cluster's beat, 0..1, for the logo's mic bars */
    beat() { return beatEnv(life.beat); },
    /* where the bloom starts: a point on screen (the star in the crest) */
    setOrigin(sx, sy) { U.uOrigin.value.set(...screenToPlane(sx, sy)); },
    voice(i, pos, on) { const v = voices[i]; if (pos) v.pos = pos; v.target = on ? 1 : 0; },
    voiceCount: NV,
    warp(b, cb, fireAt = 0.5) {
      warp = { k: b, t0: now, dur: 1250, cb, fireAt, fired: false };
      WU.uColor.value.set(...bodyGlow[b]).lerp(new THREE.Vector3(1, 1, 1), 0.35);
      warpLines.visible = true;
      for (let i = 0; i < 3; i++) hoverTarget[i] = i === b ? 1 : 0;
    },
    resetWarp() {
      warp = null; warpLines.visible = false; WU.uWarp.value = 0; S.warp = 0;
      camera.fov = L.fov; camera.updateProjectionMatrix();
    },
    relayout(nextL) {
      Object.assign(L, nextL);
      camera.fov = L.fov; resize();
      L.centers.forEach((c, i) => { cen[i] = c.slice(); });
      U.uPath.value.forEach((v, i) => v.set(...L.path[i]));
      U.uField.value.set(...L.field);
    }
  };
}
