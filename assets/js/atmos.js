// GT94 viewport atmosphere — shared by the public pages.
//  1. Background layers: sky gradient, perspective ground grid, turning colour at the edges.
//  2. A point cloud behind the content that changes shape with the section you are reading:
//     the ITU Ayazağa campus (sampled from our 3D-print STL of the photogrammetric model),
//     a GNSS-style Earth with orbits (illustrative), and the campus orthophoto draped on the
//     photogrammetric surface model.
//  3. "Leaves on water": cards drift a little as you scroll and settle when you stop.
// Everything respects prefers-reduced-motion and pauses in background tabs.

const RM = matchMedia("(prefers-reduced-motion: reduce)").matches;
const SMALL = matchMedia("(max-width: 760px)").matches;
const COARSE = matchMedia("(pointer: coarse)").matches;
const base = new URL("..", import.meta.url).href.replace(/assets\/$/, ""); // site root, works on any sub-path

const SHAPES = {
  campus: { label: "ITU Ayazağa campus", note: "Point cloud sampled from our 3D-print model of the photogrammetric surface", scale: 1.32, tilt: 0.62, file: "assets/3d/campus.bin" },
  earth: { label: "GNSS orbits and a geoid-like Earth", note: "Illustrative: three orbital planes at 55° inclination", scale: 1.18, tilt: 0.32 },
  ortho: { label: "ITU Ayazağa, orthophoto on the surface model", note: "From my photogrammetric DSM and orthomosaic: 40,000 coloured points, heights exaggerated 2.2 times", scale: 1.3, tilt: 0.5, file: "assets/3d/ortho.bin" },
};
const ORDER = ["campus", "earth", "ortho"];

// which shape belongs to which part of the page
function shapeFor(el) {
  const id = el.id || "";
  const map = { top: "campus", about: "campus", key: "ortho", thesis: "campus", studio: "earth", work: "ortho", record: "earth", field: "campus", credentials: "campus", contact: "campus" };
  if (map[id]) return map[id];
  return document.body.dataset.shape || "campus";
}

function layers() {
  let a = document.querySelector(".atmos");
  if (a) return a;
  a = document.createElement("div");
  a.className = "atmos";
  a.setAttribute("aria-hidden", "true");
  a.innerHTML = '<div class="atmos-sky"></div><div class="atmos-horizon"></div><div class="atmos-grid"></div><div class="atmos-edge"><i></i></div><canvas class="atmos-3d"></canvas><div class="atmos-label"></div>';
  document.body.prepend(a);
  return a;
}

/* ------------------------------------------------------------ point data */
async function loadBin(url, N) {
  let buf;
  // the private preview only carries the base64 copy, so it skips the binary request
  const r = window.GT94 && window.GT94.preview ? null : await fetch(base + url).catch(() => null);
  if (r && r.ok) buf = await r.arrayBuffer();
  else {
    // hosts that do not serve .bin get the same bytes as base64 text
    const t = await fetch(base + url.replace(/\.bin$/, ".b64.txt"));
    if (!t.ok) throw new Error(url);
    const s = atob((await t.text()).trim()), u = new Uint8Array(s.length);
    for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i);
    buf = u.buffer;
  }
  const n = new Uint32Array(buf, 0, 1)[0];
  const q = new Int16Array(buf, 4, n * 3);
  const c = new Uint8Array(buf, 4 + n * 6, n * 3);
  const pos = new Float32Array(N * 3), col = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) {
    const j = i % n;
    for (let k = 0; k < 3; k++) { pos[3 * i + k] = q[3 * j + k] / 32767; col[3 * i + k] = c[3 * j + k] / 255; }
  }
  return { pos, col };
}

function makeEarth(N) {
  const pos = new Float32Array(N * 3), col = new Float32Array(N * 3);
  const nS = Math.floor(N * 0.62), R = 0.6, golden = Math.PI * (3 - Math.sqrt(5));
  const set = (i, x, y, z, r, g, b) => { pos[3 * i] = x; pos[3 * i + 1] = y; pos[3 * i + 2] = z; col[3 * i] = r; col[3 * i + 1] = g; col[3 * i + 2] = b; };
  for (let i = 0; i < nS; i++) {
    const y = 1 - (i / (nS - 1)) * 2, rr = Math.sqrt(1 - y * y), th = golden * i;
    const lat = Math.asin(y), lon = th % (2 * Math.PI);
    // a geoid-like ripple (exaggerated), then a graticule every 30 degrees
    const und = 1 + 0.045 * Math.sin(3 * lat) * Math.cos(2 * lon) + 0.025 * Math.cos(5 * lon + lat);
    const x = Math.cos(th) * rr * R * und, z = Math.sin(th) * rr * R * und, yy = y * R * und;
    const latd = (lat * 180) / Math.PI, lond = ((lon * 180) / Math.PI) % 30;
    const grid = Math.abs(latd % 30) < 1.1 || lond < 1.1 || lond > 28.9;
    const h = (und - 0.94) / 0.12;
    if (grid) set(i, x, yy, z, 0.62, 0.5, 0.27);
    else set(i, x, yy, z, 0.16 + 0.12 * h, 0.36 + 0.12 * h, 0.4 + 0.08 * h);
  }
  const planes = 3, per = Math.floor((N - nS) / planes), inc = (55 * Math.PI) / 180;
  for (let p = 0; p < planes; p++) {
    const raan = (p * 2 * Math.PI) / planes;
    for (let k = 0; k < per; k++) {
      const i = nS + p * per + k;
      if (i >= N) break;
      const sat = k % 9 === 0;
      let u = (k / per) * 2 * Math.PI, rad = 1.0 + (sat ? 0 : (Math.random() - 0.5) * 0.008);
      if (sat) { const s = Math.floor(k / 9) % 6; u = (s / 6) * 2 * Math.PI + (Math.random() - 0.5) * 0.05; rad += (Math.random() - 0.5) * 0.03; }
      const xo = Math.cos(u) * rad, yo = Math.sin(u) * rad;
      const x1 = xo, y1 = yo * Math.cos(inc), z1 = yo * Math.sin(inc);
      const x = x1 * Math.cos(raan) - z1 * Math.sin(raan), z = x1 * Math.sin(raan) + z1 * Math.cos(raan);
      if (sat) set(i, x * 0.92, z1 * 0 + y1 * 0.92, z * 0.92, 0.0, 0.38, 0.22);
      else set(i, x * 0.92, y1 * 0.92, z * 0.92, 0.55, 0.62, 0.62);
    }
  }
  for (let i = nS + planes * per; i < N; i++) set(i, 0, 0, 0, 0.5, 0.5, 0.5);
  return { pos, col };
}

/* ---------------------------------------------------------------- WebGL */
const VS = `
attribute vec3 a0; attribute vec3 a1; attribute vec3 a2;
attribute vec3 c0; attribute vec3 c1; attribute vec3 c2; attribute float rnd;
uniform vec3 w; uniform float t; uniform float ang; uniform float tilt; uniform float aspect; uniform float scale; uniform float psize; uniform vec2 off;
varying vec3 vc; varying float va;
void main() {
  vec3 p = a0 * w.x + a1 * w.y + a2 * w.z;
  vec3 c = c0 * w.x + c1 * w.y + c2 * w.z;
  float m = 1.0 - max(w.x, max(w.y, w.z));
  p += (0.55 * m) * vec3(sin(rnd * 91.0 + t * 1.3), cos(rnd * 57.0 + t * 1.1), sin(rnd * 33.0 - t * 0.9));
  p += 0.005 * vec3(sin(t * 0.7 + rnd * 20.0), sin(t * 0.9 + rnd * 13.0), cos(t * 0.8 + rnd * 17.0));
  float ca = cos(ang), sa = sin(ang);
  p = vec3(ca * p.x + sa * p.z, p.y, -sa * p.x + ca * p.z);
  float ct = cos(tilt), st = sin(tilt);
  p = vec3(p.x, ct * p.y - st * p.z, st * p.y + ct * p.z);
  float z = 3.0 + p.z;
  vec2 sp = p.xy * scale * 3.0 / z;
  gl_Position = vec4(sp.x / aspect + off.x, sp.y + off.y, 0.0, 1.0);
  gl_PointSize = psize * 3.0 / z;
  vc = c; va = 0.28 + 0.72 * clamp(1.0 - (p.z + 1.0) * 0.5, 0.0, 1.0);
}`;
const FS = `
precision mediump float; varying vec3 vc; varying float va; uniform float alpha;
void main() { vec2 d = gl_PointCoord - 0.5; float r2 = dot(d, d); if (r2 > 0.25) discard; gl_FragColor = vec4(vc, alpha * va * smoothstep(0.25, 0.1, r2)); }`;

// true when nothing but the page's own background lies over an element of the background layer
const LAYOUT = "html, body, main, section, footer, .wrap, .atmos, .atmos *";
function isClear(el) {
  const r = el.getBoundingClientRect();
  if (!r.width || !r.height) return false;
  for (const x of [r.left + 2, (r.left + r.right) / 2, r.right - 2]) for (const y of [r.top + 2, (r.top + r.bottom) / 2, r.bottom - 2]) {
    let hit = document.elementFromPoint(x, y);
    if (hit && !hit.matches(LAYOUT)) return false;
    for (; hit && !hit.matches("html, body"); hit = hit.parentElement) {   // a dark panel is a layout box too, but not see-through
      const c = getComputedStyle(hit);
      if (c.backgroundImage !== "none" || !/, 0\)$|transparent/.test(c.backgroundColor)) return false;
    }
  }
  return true;
}

async function cloud(canvas, labelEl) {
  if (RM && SMALL) return null;
  const gl = canvas.getContext("webgl", { alpha: true, antialias: false, premultipliedAlpha: false, powerPreference: "low-power", preserveDrawingBuffer: false });
  if (!gl) return null;
  const N = SMALL || COARSE ? 16000 : 40000;
  const [campus, ortho] = await Promise.all([loadBin(SHAPES.campus.file, N), loadBin(SHAPES.ortho.file, N)]);
  const earth = makeEarth(N);
  const data = { campus, earth, ortho };

  const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
  const prog = gl.createProgram();
  gl.attachShader(prog, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
  gl.useProgram(prog);
  const attr = (name, arr, size) => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, arr, gl.STATIC_DRAW); const l = gl.getAttribLocation(prog, name); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, size, gl.FLOAT, false, 0, 0); };
  ORDER.forEach((k, i) => { attr("a" + i, data[k].pos, 3); attr("c" + i, data[k].col, 3); });
  const rnd = new Float32Array(N); for (let i = 0; i < N; i++) rnd[i] = Math.random();
  attr("rnd", rnd, 1);
  const U = {}; ["w", "t", "ang", "tilt", "aspect", "scale", "psize", "off", "alpha"].forEach((n) => (U[n] = gl.getUniformLocation(prog, n)));
  gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.disable(gl.DEPTH_TEST);

  const dpr = Math.min(devicePixelRatio || 1, SMALL ? 1.5 : 2);
  let W = 0, H = 0;
  const resize = () => { W = canvas.clientWidth; H = canvas.clientHeight; canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr); gl.viewport(0, 0, canvas.width, canvas.height); };
  resize(); addEventListener("resize", resize);

  const weights = [1, 0, 0];
  let current = "", shown = false, hide = 0, looks = 0;
  return {
    draw(t, target, scrollY) {
      const ti = ORDER.indexOf(target);
      const k = RM || TH.motion === false ? 1 : 0.045;
      for (let i = 0; i < 3; i++) weights[i] += ((i === ti ? 1 : 0) - weights[i]) * k;
      const wide = W > 1080;
      let scale = 0, tilt = 0;
      ORDER.forEach((s, i) => { scale += SHAPES[s].scale * weights[i]; tilt += SHAPES[s].tilt * weights[i]; });
      gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform3f(U.w, weights[0], weights[1], weights[2]);
      gl.uniform1f(U.t, t / 1000);
      gl.uniform1f(U.ang, (RM ? 0.6 : t / 1000 * 0.07) + scrollY * 0.0005);
      gl.uniform1f(U.tilt, tilt);
      gl.uniform1f(U.aspect, W / H);
      gl.uniform1f(U.scale, scale * (wide ? 0.56 : 0.78));
      gl.uniform1f(U.psize, (wide ? 2.1 : 1.7) * dpr);
      gl.uniform2f(U.off, wide ? 0.46 : 0.0, wide ? -0.08 : -0.1);
      gl.uniform1f(U.alpha, (wide ? 0.56 : 0.3) * (document.body.classList.contains("home") ? 1 : 0.62));
      gl.drawArrays(gl.POINTS, 0, N);
      if (target !== current && labelEl) {
        current = target; shown = false; clearTimeout(hide);
        labelEl.classList.remove("on");
        // a caption for the change, not a fixture: it fades once read, and it gives way to any card or text that comes over it
        hide = setTimeout(() => { labelEl.innerHTML = `<b>${SHAPES[target].label}</b>${SHAPES[target].note}`; shown = true;
          labelEl.classList.toggle("on", isClear(labelEl));
          hide = setTimeout(() => { shown = false; labelEl.classList.remove("on"); }, 6500); }, 500);
      } else if (shown && ++looks % 6 === 0) labelEl.classList.toggle("on", isClear(labelEl));
    },
  };
}

/* ------------------------------------------------------- leaves on water */
function leaves() {
  if (RM) return null;
  const SEL = ".key-card, .feature, .index-row, .cred, .venture, .gallery figure, .strip figure, .edu, .skills > div";
  const live = new Set();
  const io = new IntersectionObserver((es) => es.forEach((e) => {
    if (e.isIntersecting) live.add(e.target);
    else { live.delete(e.target); e.target.style.translate = ""; e.target.style.rotate = ""; }
  }), { rootMargin: "12% 0px" });
  let n = 0, queued = false;
  const tag = () => {
    queued = false;
    document.querySelectorAll(SEL).forEach((el) => {
      if (el.dataset.leaf) return;
      el.dataset.leaf = ((n++ * 0.6180339887) % 1).toFixed(3);
      io.observe(el);
    });
  };
  tag();
  new MutationObserver(() => { if (!queued) { queued = true; requestAnimationFrame(tag); } }).observe(document.getElementById("main") || document.body, { childList: true, subtree: true });
  const amp = COARSE ? 0.55 : 1;
  return (t, v) => {
    if (!live.size) return;
    const H = innerHeight, items = [];
    for (const el of live) items.push([el, el.getBoundingClientRect()]);
    for (const [el, r] of items) {
      const f = +el.dataset.leaf, ph = f * 6.2832, dir = f > 0.5 ? 1 : -1;
      const p = Math.max(-1.25, Math.min(1.25, ((r.top + r.height / 2) / H) * 2 - 1));
      const lag = Math.max(-24, Math.min(24, v)) * (0.3 + 0.25 * Math.sin(ph));
      // small, bounded drift: neighbours never touch (grid gaps are 10 px or more)
      const rf = Math.min(1, 320 / Math.max(r.width, 1));
      const x = (Math.sin(t * 0.00042 + ph * 1.7) * 1.2 + p * p * p * 4.5 * dir) * amp;
      const y = (Math.sin(t * 0.00055 + ph) * 1.8 + Math.max(-14, Math.min(14, lag)) + p * p * 4) * amp;
      const rot = Math.max(-0.8, Math.min(0.8, (Math.sin(t * 0.0005 + ph) * 0.22 + p * 0.55 * dir + Math.max(-20, Math.min(20, v)) * 0.008 * dir) * amp * rf));
      el.style.translate = `${x.toFixed(2)}px ${y.toFixed(2)}px`;
      el.style.rotate = `${rot.toFixed(3)}deg`;
    }
  };
}

/* ------------------------------------------------------------- the loop */
// owner settings from the Studio (content/theme.json) and optional custom CSS/JS
const TH = Object.assign({ motion: true, pointcloud: true, edges: true, grid: true, cards_float: true }, (window.GT94 && window.GT94.theme) || {});
function applyTheme(a) {
  const root = document.documentElement;
  if (TH.accent && /^#[0-9a-f]{6}$/i.test(TH.accent)) { root.style.setProperty("--green", TH.accent); }
  if (!TH.edges) a.querySelector(".atmos-edge").remove();
  if (!TH.grid) { a.querySelector(".atmos-grid").remove(); a.querySelector(".atmos-horizon").remove(); }
  const D = window.GT94 || {};
  if (D.custom_css && !document.querySelector("link[data-custom]")) {
    const l = document.createElement("link"); l.rel = "stylesheet"; l.href = base + D.custom_css; l.dataset.custom = ""; document.head.appendChild(l);
  }
  if (D.custom_js && !document.querySelector("script[data-custom]")) {
    const s = document.createElement("script"); s.src = base + D.custom_js; s.defer = true; s.dataset.custom = ""; document.head.appendChild(s);
  }
}

export async function startAtmos() {
  const a = layers();
  applyTheme(a);
  if (TH.motion === false) document.documentElement.classList.add("no-motion");
  const MOTION = TH.motion !== false && !RM;
  const grid = a.querySelector(".atmos-grid") || document.createElement("div");
  const canvas = a.querySelector(".atmos-3d");
  const label = a.querySelector(".atmos-label");
  const sections = () => Array.from(document.querySelectorAll("#top, main section[id], main > section, .page-top")).filter(Boolean);
  let secs = sections();
  setTimeout(() => (secs = sections()), 1500);
  addEventListener("load", () => (secs = sections()));
  const targetShape = () => {
    const mid = innerHeight * 0.5;
    let pick = null;
    for (const s of secs) { const r = s.getBoundingClientRect(); if (r.top <= mid) pick = s; }
    return pick ? shapeFor(pick) : document.body.dataset.shape || "campus";
  };
  const drift = TH.cards_float !== false && TH.motion !== false ? leaves() : null;
  let pc = null;
  const startCloud = () => cloud(canvas, label).then((c) => { pc = c; if (c) { canvas.classList.add("on"); if (RM) requestAnimationFrame(frame); } }).catch(() => {});
  if (TH.pointcloud !== false) { if ("requestIdleCallback" in window) requestIdleCallback(startCloud, { timeout: 2500 }); else setTimeout(startCloud, 1200); }

  let lastY = scrollY, v = 0, lastT = performance.now(), running = true, frameSkip = false;
  document.addEventListener("visibilitychange", () => { running = !document.hidden; if (running) requestAnimationFrame(frame); });
  function frame(t) {
    if (!running) return;
    const y = scrollY, dt = Math.max(8, t - lastT);
    v += (((y - lastY) / dt) * 16 - v) * 0.12;
    lastY = y; lastT = t;
    grid.style.setProperty("--grid-y", ((y * 0.35) % 96).toFixed(1) + "px");
    if (drift) drift(t, v);
    frameSkip = !frameSkip;
    if (pc && (!COARSE || frameSkip)) pc.draw(t, targetShape(), y);
    if (!MOTION) return;
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  if (!MOTION) addEventListener("scroll", () => requestAnimationFrame(frame), { passive: true });
}

startAtmos();
