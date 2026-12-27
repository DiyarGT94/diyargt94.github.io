// GT94 — small three.js viewer used on the site.
// Bundled by esbuild into assets/js/viewer3d.bundle.js (see scripts/README.md).
// Two kinds of model:
//   { type: "terrain", heightmap, texture, width_m, height_m, zmin, zmax }  (DSM + orthophoto)
//   { type: "stl", src }                                                     (any binary/ASCII STL)
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { STLLoader } from "three/examples/jsm/loaders/STLLoader.js";

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Could not load " + src));
    img.src = src;
  });
}

function lowPower() {
  const mem = navigator.deviceMemory || 8;
  return matchMedia("(pointer: coarse)").matches || innerWidth < 760 || mem < 4;
}
async function terrainMesh(spec, onStatus) {
  const hi = !!(spec.heightmap_hi && spec.texture_hi && !lowPower());
  onStatus(hi ? "Loading the detailed elevation model…" : "Loading elevation model…");
  const [hm, tex] = await Promise.all([loadImage(hi ? spec.heightmap_hi : spec.heightmap), new THREE.TextureLoader().loadAsync(hi ? spec.texture_hi : spec.texture)]);
  const W = hm.naturalWidth, H = hm.naturalHeight;
  const cv = document.createElement("canvas");
  cv.width = W; cv.height = H;
  const ctx = cv.getContext("2d", { willReadFrequently: true });
  ctx.drawImage(hm, 0, 0);
  const px = ctx.getImageData(0, 0, W, H).data;
  const zr = spec.zmax - spec.zmin;
  const exag = spec.exaggeration || 1;
  const pos = new Float32Array(W * H * 3);
  const uv = new Float32Array(W * H * 2);
  const valid = new Uint8Array(W * H);
  for (let j = 0; j < H; j++) {
    for (let i = 0; i < W; i++) {
      const k = j * W + i, p = k * 4;
      const ok = px[p + 2] > 127;
      valid[k] = ok ? 1 : 0;
      const z = ok ? ((px[p] * 256 + px[p + 1]) / 65535) * zr : 0;
      pos[k * 3] = (i / (W - 1) - 0.5) * spec.width_m;
      pos[k * 3 + 1] = z * exag;
      pos[k * 3 + 2] = (j / (H - 1) - 0.5) * spec.height_m;
      uv[k * 2] = i / (W - 1);
      uv[k * 2 + 1] = 1 - j / (H - 1);
    }
  }
  const idx = [];
  for (let j = 0; j < H - 1; j++) {
    for (let i = 0; i < W - 1; i++) {
      const a = j * W + i, b = a + 1, c = a + W, d = c + 1;
      if (valid[a] && valid[c] && valid[b]) idx.push(a, c, b);
      if (valid[b] && valid[c] && valid[d]) idx.push(b, c, d);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  const m = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.95, metalness: 0 });
  const mesh = new THREE.Mesh(g, m);
  mesh.userData.label = `${(spec.width_m / (W - 1)).toFixed(1)} m grid, ${Math.round(idx.length / 3).toLocaleString("en")} triangles`;
  mesh.userData.exag = exag;
  return mesh;
}

async function stlMesh(spec, onStatus) {
  onStatus("Loading mesh…");
  const g = await new STLLoader().loadAsync(spec.src);
  g.computeVertexNormals();
  g.computeBoundingBox();
  const bb = g.boundingBox, c = new THREE.Vector3();
  bb.getCenter(c);
  g.translate(-c.x, -c.y, -bb.min.z);
  g.rotateX(-Math.PI / 2); // STL files are usually Z-up
  const m = new THREE.MeshStandardMaterial({ color: 0xf1ede2, roughness: 0.75, metalness: 0.02 });
  const mesh = new THREE.Mesh(g, m);
  mesh.userData.label = `${(g.index ? g.index.count : g.attributes.position.count) / 3 | 0} triangles`;
  return mesh;
}

export async function mountViewer(container, spec, opts = {}) {
  const status = document.createElement("div");
  status.className = "status";
  status.setAttribute("role", "status");
  container.appendChild(status);
  const onStatus = (t) => { status.textContent = t; status.hidden = !t; };

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, preserveDrawingBuffer: !!opts.preserve });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  const bg = new THREE.Color(opts.background || (spec.type === "terrain" ? 0x00241a : 0xe9ece6));
  renderer.setClearColor(bg);
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight(0xfaf6ea, 0x23412f, spec.type === "terrain" ? 1.9 : 1.2));
  const sun = new THREE.DirectionalLight(0xfff3dd, spec.type === "terrain" ? 1.6 : 2.2);
  scene.add(sun);

  let mesh;
  try {
    mesh = spec.type === "terrain" ? await terrainMesh(spec, onStatus) : await stlMesh(spec, onStatus);
  } catch (e) {
    onStatus("The 3D model could not be loaded. " + (e && e.message ? e.message : ""));
    renderer.dispose();
    renderer.domElement.remove();
    throw e;
  }
  scene.add(mesh);
  onStatus("");
  const tools = spec.type === "terrain" ? surveyTools(scene, mesh, spec) : null;

  const box = new THREE.Box3().setFromObject(mesh);
  const size = box.getSize(new THREE.Vector3());
  const center = box.getCenter(new THREE.Vector3());
  const radius = size.length() / 2;
  const camera = new THREE.PerspectiveCamera(spec.type === "terrain" ? 32 : 38, 1, radius / 200, radius * 20);
  const home = () => {
    if (spec.type === "terrain") camera.position.set(center.x - radius * 0.55, center.y + radius * 0.78, center.z + radius * 1.05);
    else camera.position.set(center.x + radius * 1.4, center.y + radius * 0.9, center.z + radius * 1.6);
    controls.target.copy(center);
    controls.update();
  };
  sun.position.set(center.x - radius, center.y + radius * 1.6, center.z + radius * 0.6);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.maxPolarAngle = spec.type === "terrain" ? Math.PI * 0.47 : Math.PI;
  controls.minDistance = radius * 0.08;
  controls.maxDistance = radius * 4;
  controls.screenSpacePanning = false;
  home();

  const resize = () => {
    const w = container.clientWidth, h = container.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / Math.max(h, 1);
    camera.updateProjectionMatrix();
  };
  const ro = new ResizeObserver(resize);
  ro.observe(container);
  resize();

  const reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let spin = !reduce && opts.autorotate !== false;
  controls.autoRotate = spin;
  controls.autoRotateSpeed = 0.35;
  controls.addEventListener("start", () => { controls.autoRotate = false; });

  let raf = 0, visible = true;
  const loop = () => { raf = requestAnimationFrame(loop); controls.update(); renderer.render(scene, camera); };
  const io = new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    if (visible && !raf) loop();
    if (!visible && raf) { cancelAnimationFrame(raf); raf = 0; }
  });
  io.observe(container);
  loop();

  if (tools) tools.attach(renderer.domElement, camera, opts);
  return {
    tools,
    label: mesh.userData.label,
    reset() { home(); },
    renderOnce() { controls.update(); renderer.render(scene, camera); return renderer.domElement; },
    setAutoRotate(v) { controls.autoRotate = !!v; },
    dispose() {
      cancelAnimationFrame(raf); raf = 0; io.disconnect(); ro.disconnect(); controls.dispose();
      mesh.geometry.dispose(); if (mesh.material.map) mesh.material.map.dispose(); mesh.material.dispose();
      renderer.dispose(); renderer.domElement.remove(); status.remove();
    },
  };
}


/* ----------------------------------------------- survey tools on the terrain */
// Coordinates follow terrain.json: TUREF / TM30, heights as in the photogrammetric DSM.
function surveyTools(scene, mesh, spec) {
  const [x0, , , y1] = spec.bounds || [0, 0, 0, 0];
  const exag = mesh.userData.exag || 1;
  const toWorld = (E, N, H) => new THREE.Vector3(E - x0 - spec.width_m / 2, (H - spec.zmin) * exag, y1 - N - spec.height_m / 2);
  const toENH = (p) => ({ E: p.x + x0 + spec.width_m / 2, N: y1 - (p.z + spec.height_m / 2), H: p.y / exag + spec.zmin });
  const group = new THREE.Group();
  scene.add(group);
  // control points as small inverted cones
  let gcp = null;
  const pts = spec.gcps || [];
  if (pts.length) {
    const geo = new THREE.ConeGeometry(7, 24, 4); geo.rotateX(Math.PI); geo.translate(0, 12, 0);
    gcp = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ color: 0xd8bf86, emissive: 0x3a2c08, roughness: 0.5 }), pts.length);
    const m = new THREE.Matrix4();
    pts.forEach((p, i) => { const w = toWorld(p[1], p[2], p[3]); m.makeTranslation(w.x, w.y + 1.5, w.z); gcp.setMatrixAt(i, m); });
    gcp.instanceMatrix.needsUpdate = true;
    group.add(gcp);
  }
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  const dotGeo = new THREE.SphereGeometry(4.5, 16, 12), dotMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const lineMat = new THREE.LineBasicMaterial({ color: 0xffffff });
  let measuring = false, a = null, marks = [];
  const fmt = (v, d = 2) => v.toLocaleString("en-GB", { minimumFractionDigits: d, maximumFractionDigits: d });
  const clear = () => { marks.forEach((o) => { group.remove(o); if (o.geometry && o.geometry !== dotGeo) o.geometry.dispose(); }); marks = []; a = null; };
  const api = {
    onReadout: () => {},
    get measuring() { return measuring; },
    setMeasuring(v) { measuring = !!v; clear(); api.onReadout(measuring ? "Measuring: click a first point on the surface." : ""); },
    setMarkers(v) { if (gcp) gcp.visible = !!v; },
    attach(el, camera) {
      let down = null;
      const pick = (e, objs) => {
        const r = el.getBoundingClientRect();
        ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
        ray.setFromCamera(ndc, camera);
        return ray.intersectObjects(objs, false)[0];
      };
      el.addEventListener("pointerdown", (e) => { down = [e.clientX, e.clientY]; });
      el.addEventListener("pointermove", (e) => {
        if (measuring && !a) return;
        if (e.buttons) return;
        const hitG = gcp && gcp.visible ? pick(e, [gcp]) : null;
        if (hitG && hitG.instanceId != null) {
          const p = pts[hitG.instanceId];
          api.onReadout(`Control point ${p[0]} — E ${fmt(p[1], 3)}, N ${fmt(p[2], 3)}, H ${fmt(p[3], 3)} m`);
          return;
        }
        const hit = pick(e, [mesh]);
        if (!hit) return;
        const c = toENH(hit.point);
        if (measuring && a) {
          const b = toENH(hit.point), dh = b.H - a.c.H, hz = Math.hypot(b.E - a.c.E, b.N - a.c.N);
          api.onReadout(`Horizontal ${fmt(hz)} m · height difference ${dh >= 0 ? "+" : ""}${fmt(dh)} m · slope distance ${fmt(Math.hypot(hz, dh))} m`);
        } else if (!measuring) api.onReadout(`E ${fmt(c.E)}  N ${fmt(c.N)}  H ${fmt(c.H)} m  (TUREF / TM30)`);
      });
      el.addEventListener("pointerup", (e) => {
        if (!measuring || !down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 5) return;
        const hit = pick(e, [mesh]);
        if (!hit) return;
        const dot = new THREE.Mesh(dotGeo, dotMat); dot.position.copy(hit.point); group.add(dot); marks.push(dot);
        if (!a || marks.length > 2) {
          if (marks.length > 2) { clear(); const d2 = new THREE.Mesh(dotGeo, dotMat); d2.position.copy(hit.point); group.add(d2); marks.push(d2); }
          a = { p: hit.point.clone(), c: toENH(hit.point) };
          api.onReadout("Now click a second point.");
        } else {
          const b = toENH(hit.point), dh = b.H - a.c.H, hz = Math.hypot(b.E - a.c.E, b.N - a.c.N);
          const g = new THREE.BufferGeometry().setFromPoints([a.p, hit.point]);
          const line = new THREE.Line(g, lineMat); group.add(line); marks.push(line);
          api.onReadout(`Measured: horizontal ${fmt(hz)} m · height difference ${dh >= 0 ? "+" : ""}${fmt(dh)} m · slope distance ${fmt(Math.hypot(hz, dh))} m. Click again to start over.`);
          a = null;
        }
      });
    },
  };
  return api;
}
