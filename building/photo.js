/* =====================================================================
   The outside photo, alive. One WebGL quad draws the photo of the current
   time of day and crossfades to the next; the lake (below OUTSIDE.lake)
   ripples and catches moving glints, mist drifts along the hills, and the
   stars in the night sky twinkle. Without WebGL (or with reduced motion)
   the plain photos crossfade as <img> elements instead.
   ===================================================================== */

const VERT = `attribute vec2 p; varying vec2 v; void main(){ v = vec2(p.x * .5 + .5, .5 - p.y * .5); gl_Position = vec4(p, 0., 1.); }`;
const FRAG = `precision highp float;
varying vec2 v;
uniform sampler2D tA, tB, tM;
uniform float uMix, uT, uFog, uStar;
uniform vec3 uFogCol;
float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(h(i), h(i + vec2(1., 0.)), f.x), mix(h(i + vec2(0., 1.)), h(i + vec2(1., 1.)), f.x), f.y); }
float fbm(vec2 p){ float s = 0., a = .5; for (int i = 0; i < 4; i++) { s += a * n(p); p *= 2.03; a *= .5; } return s; }
void main(){
  vec2 uv = v;
  float m = texture2D(tM, uv).r;
  vec2 off = vec2(0.);
  if (m > .01) {                       // the lake: slow ripples, stronger nearer the camera
    float near = clamp((uv.y - .72) / .28, 0., 1.);
    float w = n(vec2(uv.x * 9., uv.y * 46. - uT * .35));
    off = vec2(sin(uv.y * 240. + uT * 1.4 + w * 6.) * .0014, sin(uv.x * 70. + uT * .9 + w * 3.) * .0008) * (.35 + near) * m;
  }
  vec3 a = texture2D(tA, uv + off).rgb, b = texture2D(tB, uv + off).rgb;
  vec3 c = mix(a, b, uMix);
  if (m > .01) {                       // moving glints on the water
    float g = pow(n(vec2(uv.x * 80. + uT * .05, uv.y * 420. - uT * .9)), 14.);
    c += m * g * (.06 + .25 * dot(c, vec3(.33)));
  }
  if (uv.y > .2 && uv.y < .4) {        // mist drifting along the hills (above the roofs)
    float band = smoothstep(.22, .28, uv.y) * (1. - smoothstep(.32, .38, uv.y));
    float f = fbm(vec2(uv.x * 2.6 - uT * .012, uv.y * 7. + uT * .004));
    f = smoothstep(.42, .85, f) * band * uFog;
    c = mix(c, uFogCol, f * .42);
  }
  if (uStar > 0. && uv.y < .3) {       // stars twinkle: only points brighter than the sky around them
    float l = dot(c, vec3(.33));
    vec2 e = vec2(.004, 0.);
    vec3 bg = mix(texture2D(tA, uv + e).rgb + texture2D(tA, uv - e).rgb + texture2D(tA, uv + e.yx * 1.8).rgb + texture2D(tA, uv - e.yx * 1.8).rgb,
                  texture2D(tB, uv + e).rgb + texture2D(tB, uv - e).rgb + texture2D(tB, uv + e.yx * 1.8).rgb + texture2D(tB, uv - e.yx * 1.8).rgb, uMix) * .25;
    float pt = smoothstep(.03, .1, l - dot(bg, vec3(.33)));
    float tw = .55 + .9 * n(uv * 1400. + uT * 1.7);
    c *= mix(1., tw, uStar * pt * (1. - smoothstep(.2, .3, uv.y)));
  }
  gl_FragColor = vec4(c, 1.);
}`;

// per time of day: how much mist, its colour, and how much the stars twinkle
const MOOD = {
  morning:   { fog: 1.0,  col: [0.86, 0.89, 0.9],  star: 0 },
  afternoon: { fog: 0.2,  col: [0.9, 0.93, 0.95],  star: 0 },
  evening:   { fog: 0.65, col: [0.55, 0.62, 0.74], star: 0.35 },
  night:     { fog: 0.5,  col: [0.32, 0.38, 0.5],  star: 1 }
};

export function photoLayer(host, { photos, lake, W, H, reduce, onAny }) {
  const have = {}, tex = {}, imgs = {};
  let gl = null, prog, u = {}, raf = 0, running = false, t0 = performance.now();
  let cur = null, next = null, mixv = 0, fadeStart = 0, target = null;
  const mood = { fog: 0.5, col: [0.4, 0.45, 0.55], star: 0 };
  let moodTo = mood;

  const cv = document.createElement('canvas');
  cv.className = 'glphoto';
  if (!reduce) {
    try { gl = cv.getContext('webgl', { antialias: false, premultipliedAlpha: false, powerPreference: 'high-performance' }); } catch (e) { gl = null; }
  }
  if (gl) {
    const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
    try {
      prog = gl.createProgram();
      gl.attachShader(prog, sh(gl.VERTEX_SHADER, VERT));
      gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FRAG));
      gl.linkProgram(prog);
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error('link');
      gl.useProgram(prog);
      const buf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
      const loc = gl.getAttribLocation(prog, 'p');
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
      ['tA', 'tB', 'tM', 'uMix', 'uT', 'uFog', 'uStar', 'uFogCol'].forEach((k) => { u[k] = gl.getUniformLocation(prog, k); });
      gl.uniform1i(u.tA, 0); gl.uniform1i(u.tB, 1); gl.uniform1i(u.tM, 2);
      // the lake mask, softened at the edge
      const mk = document.createElement('canvas'); mk.width = 512; mk.height = 288;
      const mc = mk.getContext('2d');
      mc.fillStyle = '#000'; mc.fillRect(0, 0, 512, 288);
      mc.filter = 'blur(3px)'; mc.fillStyle = '#fff'; mc.beginPath();
      lake.forEach(([x, y], i) => { const X = (x / W) * 512, Y = (y / H) * 288 + 2; i ? mc.lineTo(X, Y) : mc.moveTo(X, Y); });
      mc.closePath(); mc.fill();
      upload(2, mk);
      host.appendChild(cv);
    } catch (e) { gl = null; }
  }

  function upload(unit, src) {
    const t = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, src);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return t;
  }
  const bind = (unit, t) => { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); };

  // the visitor's own time of day loads first and shows at once; the other three follow quietly
  let readyFn; const ready = new Promise((r) => { readyFn = r; });
  const loadOne = (p) => new Promise((done) => {
    const im = new Image();
    im.decoding = 'async'; im.alt = ''; im.dataset.p = p;
    im.onload = () => {
      have[p] = true;
      if (gl) tex[p] = upload(3, im); else { imgs[p] = im; host.appendChild(im); }
      if (gl && p === target && cur !== p && performance.now() - t0 < 4000) { cur = p; next = null; mixv = 0; Object.assign(mood, { ...moodTo, col: moodTo.col.slice() }); }
      onAny && onAny();
      if (target) show(target);
      if (target && pickFor(target)) readyFn();
      done();
    };
    im.onerror = done;
    im.src = photos[p];
  });
  setTimeout(() => {
    const first = target && photos[target] ? target : Object.keys(photos)[0];
    loadOne(first).then(() => Object.keys(photos).filter((p) => p !== first).forEach(loadOne));
  }, 0);

  function pickFor(phase) {
    const lit = phase === 'evening' || phase === 'night';
    const order = lit ? [phase, 'night', 'evening', 'afternoon', 'morning'] : [phase, 'afternoon', 'morning', 'evening', 'night'];
    return order.find((x) => have[x]) || null;
  }
  function show(phase) {
    target = phase;
    moodTo = MOOD[phase] || MOOD.night;
    const p = pickFor(phase);
    if (!p) return null;
    if (!gl) { Object.entries(imgs).forEach(([k, im]) => im.classList.toggle('on', k === p)); return p; }
    if (!cur) { cur = p; mixv = 0; }
    else if (p === cur && next) {   // turned back mid-fade: run the same fade backwards from where it is
      const done = Math.min(1, (performance.now() - fadeStart) / 2400);
      cur = next; next = p; fadeStart = performance.now() - (1 - done) * 2400;
    }
    else if (p !== cur && p !== next) { if (next) cur = next; next = p; fadeStart = performance.now(); }
    if (!running) frame(performance.now());
    return p;
  }
  function frame(now) {
    const t = (now - t0) / 1000;
    if (next) { mixv = Math.min(1, (now - fadeStart) / 2400); if (mixv >= 1) { cur = next; next = null; mixv = 0; } }
    const k = 0.03;
    mood.fog += (moodTo.fog - mood.fog) * k; mood.star += (moodTo.star - mood.star) * k;
    mood.col = mood.col.map((c, i) => c + (moodTo.col[i] - c) * k);
    bind(0, tex[cur]); bind(1, tex[next || cur]);
    gl.uniform1f(u.uMix, next ? mixv * mixv * (3 - 2 * mixv) : 0);
    gl.uniform1f(u.uT, t);
    gl.uniform1f(u.uFog, mood.fog); gl.uniform1f(u.uStar, mood.star);
    gl.uniform3fv(u.uFogCol, mood.col);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    if (running) raf = requestAnimationFrame(frame);
  }
  return {
    gl: !!gl,
    has: () => Object.keys(have).length > 0,
    ready,
    show,
    size(scale) {   // draw at the size the photo is shown, never larger than the photo
      if (!gl) return;
      const dpr = Math.min(2, devicePixelRatio || 1);
      const w = Math.round(Math.min(2560, W * scale * dpr));
      cv.width = w; cv.height = Math.round((w * H) / W);
      gl.viewport(0, 0, cv.width, cv.height);
      if (cur) frame(performance.now());
    },
    start() { if (!gl || running) return; running = true; raf = requestAnimationFrame(frame); },
    stop() { running = false; cancelAnimationFrame(raf); }
  };
}
