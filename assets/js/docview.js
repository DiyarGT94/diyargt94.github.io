// docview.js: one viewer for a project's original files, opened in the page.
// PDF: pdf.js (Apache 2.0, assets/vendor/pdfjs). Spreadsheets: SheetJS (assets/vendor). CAD drawings: the
// SVG drawn from the DWG, with pan, zoom and the site's grid coordinates under the cursor. Pictures: same pan/zoom.
import { $$, esc, bytes, ICON, Sound } from "./common.js";

const VENDOR = new URL("../vendor/", import.meta.url).href;
const SHEET_EXT = /^(XLSX|XLSM|XLS|CSV|ODS)$/;
const NOTE = {
  DOCX: "Word document. Download it to open it in Word or Pages.",
  DOC: "Word document. Download it to open it in Word or Pages.",
  NCZ: "Netcad drawing. Download it to open it in Netcad.",
  DWG: "AutoCAD drawing. Download it to open it in AutoCAD or Netcad.",
  ZIP: "Archive. Download it and unzip it.",
  DXF: "CAD drawing (DXF). Download it to open it in AutoCAD, Netcad or QGIS.",
  TIF: "GeoTIFF. Download it to open it in QGIS, ArcGIS or SNAP.",
  TIFF: "GeoTIFF. Download it to open it in QGIS, ArcGIS or SNAP.",
  PPTX: "PowerPoint file. Download it to open it in PowerPoint or Keynote.",
};

/** How a file opens here: "pdf", "sheet", "drawing", "image" or null (download only). */
export function viewMode(d) {
  if (!d) return null;
  if (d.ext === "PDF") return "pdf";
  if (SHEET_EXT.test(d.ext)) return "sheet";
  if (d.preview && /\.svg(\?|$)/i.test(d.preview)) return "drawing";
  if (d.preview || d.preview_img) return "image";
  return null;
}
export const fileNote = (d) => NOTE[d.ext] || "Download the file to open it.";

let dlg, state = {};
function ensure() {
  if (dlg) return dlg;
  dlg = document.createElement("dialog");
  dlg.className = "doc-viewer";
  dlg.setAttribute("aria-label", "File viewer");
  dlg.innerHTML = `<header class="dv-head">
      <span class="dv-badge"></span>
      <div class="dv-name"><strong></strong><span></span></div>
      <div class="dv-tools" role="toolbar" aria-label="View"></div>
      <div class="dv-actions">
        <button type="button" class="btn line dv-prev" aria-label="Previous file">‹</button>
        <button type="button" class="btn line dv-next" aria-label="Next file">›</button>
        <a class="btn line dv-tab" target="_blank" rel="noopener">New tab</a>
        <a class="btn green dv-dl" download>${ICON.download}<span>Download</span></a>
        <button type="button" class="btn line dv-x">Close</button>
      </div>
    </header>
    <div class="dv-tabs" role="tablist" hidden></div>
    <div class="dv-body" tabindex="0"></div>
    <footer class="dv-foot"></footer>`;
  document.body.appendChild(dlg);
  dlg.querySelector(".dv-x").addEventListener("click", close);
  dlg.addEventListener("close", cleanup);
  dlg.addEventListener("click", (e) => { if (e.target === dlg) close(); });
  dlg.querySelector(".dv-prev").addEventListener("click", () => step(-1));
  dlg.querySelector(".dv-next").addEventListener("click", () => step(1));
  dlg.addEventListener("keydown", (e) => {
    if (e.target.closest("input,select,textarea")) return;
    if (e.key === "ArrowRight" && state.list && state.list.length > 1 && !state.cad) { e.preventDefault(); step(1); }
    if (e.key === "ArrowLeft" && state.list && state.list.length > 1 && !state.cad) { e.preventDefault(); step(-1); }
    if (state.keys) state.keys(e);
  });
  return dlg;
}
function close() { if (dlg && dlg.open) { Sound.play("close"); dlg.close(); } }
function cleanup() {
  if (state.dispose) try { state.dispose(); } catch {}
  state = {};
  if (dlg) { dlg.querySelector(".dv-body").innerHTML = ""; dlg.querySelector(".dv-foot").textContent = ""; }
}
function step(k) {
  const L = state.list;
  if (!L || L.length < 2) return;
  const i = (L.indexOf(state.doc) + k + L.length) % L.length;
  openDoc(L[i], L);
}

/** Open file d. list (optional): the files that prev/next walk through. */
export function openDoc(d, list) {
  const mode = viewMode(d);
  if (!mode) { location.href = d.src; return; }
  ensure();
  if (state.dispose) try { state.dispose(); } catch {}
  state = { doc: d, list: (list || []).filter((x) => viewMode(x)) };
  const body = dlg.querySelector(".dv-body"), tools = dlg.querySelector(".dv-tools"), tabs = dlg.querySelector(".dv-tabs"), foot = dlg.querySelector(".dv-foot");
  dlg.dataset.mode = mode;
  dlg.querySelector(".dv-badge").textContent = d.ext;
  dlg.querySelector(".dv-badge").className = `dv-badge ext-${d.ext.toLowerCase()}`;
  dlg.querySelector(".dv-name strong").textContent = d.title;
  dlg.querySelector(".dv-name span").textContent = [d.pages ? `${d.pages} pages` : "", bytes(d.bytes)].filter(Boolean).join(", ");
  const dl = dlg.querySelector(".dv-dl"); dl.href = d.src; dl.setAttribute("download", d.name);
  const tab = dlg.querySelector(".dv-tab"); tab.href = d.src; tab.hidden = mode !== "pdf";
  const many = state.list.length > 1;
  dlg.querySelector(".dv-prev").hidden = !many; dlg.querySelector(".dv-next").hidden = !many;
  tools.innerHTML = ""; tabs.hidden = true; tabs.innerHTML = ""; foot.textContent = "";
  body.innerHTML = `<p class="dv-wait">Opening ${esc(d.name)}…</p>`;
  if (!dlg.open) { dlg.showModal(); Sound.play("open"); }
  body.focus({ preventScroll: true });
  const run = { pdf: showPdf, sheet: showSheet, drawing: showDrawing, image: showImage }[mode];
  run(d, body, tools, tabs, foot).catch((err) => {
    console.warn(err);
    body.innerHTML = `<p class="dv-wait">This file could not be shown here. <a href="${esc(d.src)}" download="${esc(d.name)}">Download it</a>${mode === "pdf" ? ` or <a href="${esc(d.src)}" target="_blank" rel="noopener">open it in a new tab</a>` : ""}.</p>`;
  });
}

/* ------------------------------------------------------------------ PDF */
let pdfjsP;
function pdfjs() {
  if (!pdfjsP) pdfjsP = import(VENDOR + "pdfjs/pdf.min.mjs").then((m) => { m.GlobalWorkerOptions.workerSrc = VENDOR + "pdfjs/pdf.worker.min.mjs"; return m; });
  return pdfjsP;
}
async function showPdf(d, body, tools, tabs, foot) {
  const lib = await pdfjs();
  const task = lib.getDocument({ url: new URL(d.src, document.baseURI).href, standardFontDataUrl: VENDOR + "pdfjs/standard_fonts/", isEvalSupported: false, enableXfa: false });
  const doc = await task.promise;
  if (state.doc !== d) { doc.destroy(); return; }
  let zoom = 1;
  const first = await doc.getPage(1);
  const v1 = first.getViewport({ scale: 1 });
  body.innerHTML = `<div class="dv-pages">${Array.from({ length: doc.numPages }, (_, i) => `<div class="dv-page" data-n="${i + 1}" style="aspect-ratio:${v1.width}/${v1.height}"><canvas></canvas><span class="dv-pno">${i + 1}</span></div>`).join("")}</div>`;
  tools.innerHTML = `<button type="button" class="btn line" data-z="-1" aria-label="Zoom out">−</button><span class="dv-zl">100%</span><button type="button" class="btn line" data-z="1" aria-label="Zoom in">+</button><button type="button" class="btn line" data-z="0">Fit width</button>`;
  const pages = $$(".dv-page", body), wrap = body.querySelector(".dv-pages"), zl = tools.querySelector(".dv-zl");
  const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
  const done = new Map(), busy = new Set();
  async function render(el) {
    const n = +el.dataset.n;
    const w = el.clientWidth;
    if (!w || busy.has(n) || Math.abs((done.get(n) || 0) - w) < w * 0.15) return;
    busy.add(n);
    try {
      const page = n === 1 ? first : await doc.getPage(n);
      const v = page.getViewport({ scale: 1 });
      el.style.aspectRatio = `${v.width}/${v.height}`;
      const scale = Math.min((w * dpr) / v.width, 4096 / v.width);
      const vp = page.getViewport({ scale });
      const c = document.createElement("canvas");
      c.width = Math.round(vp.width); c.height = Math.round(vp.height);
      await page.render({ canvasContext: c.getContext("2d", { alpha: false }), viewport: vp }).promise;
      el.querySelector("canvas").replaceWith(c);
      done.set(n, w);
    } catch (err) {   // closing the viewer stops the pages that are still being drawn; that is not a fault
      if (!/cancelled|destroyed/i.test(`${err && err.name} ${err && err.message}`)) throw err;
    } finally { busy.delete(n); }
  }
  const io = new IntersectionObserver((es) => es.forEach((e) => e.isIntersecting && render(e.target)), { root: body, rootMargin: "900px 0px" });
  pages.forEach((p) => io.observe(p));
  const setZoom = (z) => {
    const anchor = body.scrollTop / Math.max(1, body.scrollHeight);
    zoom = Math.max(0.5, Math.min(3, z));
    wrap.style.setProperty("--z", zoom);
    zl.textContent = Math.round(zoom * 100) + "%";
    body.scrollTop = anchor * body.scrollHeight;
    requestAnimationFrame(() => pages.forEach((p) => { const r = p.getBoundingClientRect(), b = body.getBoundingClientRect(); if (r.bottom > b.top - 900 && r.top < b.bottom + 900) render(p); }));
  };
  tools.addEventListener("click", (e) => { const b = e.target.closest("[data-z]"); if (!b) return; const k = +b.dataset.z; setZoom(k === 0 ? 1 : zoom * (k > 0 ? 1.25 : 0.8)); });
  const counter = () => {
    const top = body.getBoundingClientRect().top + body.clientHeight / 3;
    let cur = 1;
    for (const p of pages) { if (p.getBoundingClientRect().top <= top) cur = +p.dataset.n; else break; }
    foot.textContent = `Page ${cur} of ${doc.numPages}`;
  };
  body.addEventListener("scroll", counter, { passive: true });
  counter();
  state.keys = (e) => { if (e.key === "+" || e.key === "=") setZoom(zoom * 1.25); if (e.key === "-") setZoom(zoom * 0.8); };
  state.dispose = () => { io.disconnect(); body.removeEventListener("scroll", counter); task.destroy(); };
}

/* ------------------------------------------------------------------ spreadsheets */
let xlsxP;
function loadXLSX() {
  if (window.XLSX) return Promise.resolve();
  if (!xlsxP) xlsxP = new Promise((res, rej) => { const s = document.createElement("script"); s.src = VENDOR + "xlsx.full.min.js"; s.onload = res; s.onerror = rej; document.head.appendChild(s); });
  return xlsxP;
}
async function showSheet(d, body, tools, tabs, foot) {
  await loadXLSX();
  const r = await fetch(d.src);
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  const X = window.XLSX;
  const wb = d.ext === "CSV" ? X.read(await r.text(), { type: "string", raw: true }) : X.read(await r.arrayBuffer(), { type: "array", cellDates: true });
  if (state.doc !== d) return;
  const show = (name) => {
    $$("button", tabs).forEach((t) => t.setAttribute("aria-selected", String(t.dataset.n === name)));
    const ws = wb.Sheets[name];
    const ref = ws["!ref"] ? X.utils.decode_range(ws["!ref"]) : null;
    let cut = "";
    if (ref) {
      const rows = ref.e.r - ref.s.r + 1, cols = ref.e.c - ref.s.c + 1;
      if (rows > 1500 || cols > 60) cut = `Showing the first ${Math.min(rows, 1500)} rows and ${Math.min(cols, 60)} columns of ${rows} × ${cols}. Download the file for all of it.`;
      ref.e.r = Math.min(ref.e.r, ref.s.r + 1499); ref.e.c = Math.min(ref.e.c, ref.s.c + 59);
    }
    const html = ref ? X.utils.sheet_to_html({ ...ws, "!ref": X.utils.encode_range(ref) }, { header: "", footer: "" }) : `<p class="dv-wait">This sheet is empty.</p>`;
    body.innerHTML = html.replace(/<table/, '<table class="sv-table"');
    body.scrollTop = 0; body.scrollLeft = 0;
    foot.textContent = cut || `${wb.SheetNames.length} ${wb.SheetNames.length === 1 ? "sheet" : "sheets"}. Formulas show their saved results.`;
  };
  if (wb.SheetNames.length > 1) {
    tabs.hidden = false;
    tabs.innerHTML = wb.SheetNames.map((n) => `<button type="button" role="tab" data-n="${esc(n)}">${esc(n)}</button>`).join("");
    tabs.onclick = (e) => { const t = e.target.closest("button"); if (t) show(t.dataset.n); };
  }
  show(wb.SheetNames[0]);
}

/* ------------------------------------------------------------------ drawings and pictures */
function sanitizeSvg(text) {
  // our own files, but nothing executable gets into the page regardless
  return text
    .replace(/<\?xml[^>]*>/g, "")
    .replace(/<script[\s\S]*?<\/script>/gi, "")
    .replace(/<foreignObject[\s\S]*?<\/foreignObject>/gi, "")
    .replace(/\son[a-z]+\s*=\s*("[^"]*"|'[^']*')/gi, "")
    .replace(/(href\s*=\s*["'])\s*javascript:[^"']*/gi, "$1#");
}
async function showDrawing(d, body, tools, tabs, foot) {
  if (d.preview_img) body.innerHTML = `<div class="dv-cad"><img class="dv-ph" src="${esc(d.preview_img)}" alt=""></div><p class="dv-wait dv-float">Loading the drawing…</p>`;
  const r = await fetch(d.preview);
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  const text = sanitizeSvg(await r.text());
  if (state.doc !== d) return;
  body.innerHTML = `<div class="dv-cad">${text.slice(text.indexOf("<svg"))}</div>`;
  const svg = body.querySelector("svg");
  const origin = (svg.dataset.origin || "0 0").split(/\s+/).map(Number);
  const hasSurvey = !!svg.querySelector(".sv");
  tools.innerHTML = `<button type="button" class="btn line" data-z="-1" aria-label="Zoom out">−</button><button type="button" class="btn line" data-z="1" aria-label="Zoom in">+</button><button type="button" class="btn line" data-z="0">Fit</button>${hasSurvey ? `<label class="dv-check"><input type="checkbox" class="dv-hl"> Highlight my survey layers</label>` : ""}`;
  if (hasSurvey) tools.querySelector(".dv-hl").addEventListener("change", (e) => svg.classList.toggle("hl", e.target.checked));
  const fmt = (v) => v.toLocaleString("en-GB", { minimumFractionDigits: 3, maximumFractionDigits: 3 });
  panZoom(svg, body, tools, foot, (p) => `E ${fmt(origin[0] + p.x)}   N ${fmt(origin[1] - p.y)}   (site grid, metres)`,
    "Drag to move, scroll or pinch to zoom, double-click to zoom in.");
}
async function showImage(d, body, tools, tabs, foot) {
  const src = d.preview_img || d.preview;
  const img = new Image();
  img.src = src;
  await img.decode();
  if (state.doc !== d) return;
  const w = img.naturalWidth, h = img.naturalHeight, g = d.geo, classes = g && g.classes;
  body.innerHTML = `<div class="dv-cad dv-pic"><svg viewBox="0 0 ${w} ${h}" preserveAspectRatio="xMidYMid meet"><image href="${esc(src)}" width="${w}" height="${h}"${classes ? ' style="image-rendering:pixelated"' : ""}/></svg>${classes ? `<ul class="dv-legend">${classes.map(([n, c]) => `<li><i style="background:rgb(${c.join()})"></i>${esc(n[0].toUpperCase() + n.slice(1))}</li>`).join("")}</ul>` : ""}</div>`;
  tools.innerHTML = `<button type="button" class="btn line" data-z="-1" aria-label="Zoom out">−</button><button type="button" class="btn line" data-z="1" aria-label="Zoom in">+</button><button type="button" class="btn line" data-z="0">Fit</button>`;
  const hint = g && g.x !== undefined ? `Move the pointer for map coordinates${classes ? " and the class" : ""}. ${fileNote(d)}` : `Preview of the ${d.ext} file. ${fileNote(d)}`;
  panZoom(body.querySelector("svg"), body, tools, foot, g && g.x !== undefined ? rasterReadout(g, img, w, h, hint) : null, hint);
}

// A GeoTIFF knows where it lies (d.geo, written by build.py): coordinates under the pointer, and the
// class name for a classified raster, found by its palette colour.
const CRS = (e) => (e === 4326 ? "WGS 84" : e === 5254 ? "TUREF / TM30" : e > 32600 && e < 32661 ? `UTM ${e - 32600}N` : e ? `EPSG:${e}` : "");
function rasterReadout(g, img, w, h, hint) {
  const m = (v) => Math.round(v).toLocaleString("en-GB").replace(/,/g, "\u2009");
  let ctx = null;
  if (g.classes) { const c = document.createElement("canvas"); c.width = w; c.height = h; ctx = c.getContext("2d", { willReadFrequently: true }); ctx.drawImage(img, 0, 0); }
  return (p) => {
    if (p.x < 0 || p.y < 0 || p.x >= w || p.y >= h) return hint;
    const X = g.x + (p.x / w) * g.w * g.dx, Y = g.y - (p.y / h) * g.h * g.dy;
    let t = g.deg ? `${Math.abs(Y).toFixed(5)}° ${Y < 0 ? "S" : "N"}   ${Math.abs(X).toFixed(5)}° ${X < 0 ? "W" : "E"}` : `E ${m(X)}   N ${m(Y)}`;
    if (CRS(g.epsg)) t += `   (${CRS(g.epsg)})`;
    if (ctx) try {
      const q = ctx.getImageData(Math.floor(p.x), Math.floor(p.y), 1, 1).data;
      const best = g.classes.map(([n, c]) => [n, (c[0] - q[0]) ** 2 + (c[1] - q[1]) ** 2 + (c[2] - q[2]) ** 2]).sort((a, b) => a[1] - b[1])[0];
      if (best[1] < 1500) t += `   ${best[0]}`;
    } catch {}
    return t;
  };
}

// pan and zoom by rewriting the viewBox: vector drawings stay sharp at any zoom
function panZoom(svg, body, tools, foot, readout, hint) {
  svg.removeAttribute("width"); svg.removeAttribute("height");
  const vb0 = svg.getAttribute("viewBox").split(/[\s,]+/).map(Number);
  let vb = vb0.slice(), raf = 0;
  const apply = () => { raf = 0; svg.setAttribute("viewBox", vb.map((v) => +v.toFixed(6)).join(" ")); };
  const set = (n) => { vb = n; if (!raf) raf = requestAnimationFrame(apply); };
  const toSvg = (cx, cy) => { const m = svg.getScreenCTM(); if (!m) return { x: 0, y: 0 }; const p = new DOMPoint(cx, cy).matrixTransform(m.inverse()); return { x: p.x, y: p.y }; };
  const zoomAt = (f, cx, cy) => {
    const p = toSvg(cx, cy);
    const nw = Math.min(vb0[2] * 40, Math.max(vb0[2] / 20000, vb[2] / f));
    const k = nw / vb[2];
    set([p.x - (p.x - vb[0]) * k, p.y - (p.y - vb[1]) * k, vb[2] * k, vb[3] * k]);
  };
  const centre = () => { const b = svg.getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2]; };
  const onWheel = (e) => { e.preventDefault(); zoomAt(Math.exp(-e.deltaY * (e.deltaMode ? 0.05 : 0.0016)), e.clientX, e.clientY); };
  const pts = new Map();
  let last = null;
  const onDown = (e) => { svg.setPointerCapture(e.pointerId); pts.set(e.pointerId, [e.clientX, e.clientY]); last = null; svg.classList.add("grab"); };
  const onMove = (e) => {
    if (readout) { const p = toSvg(e.clientX, e.clientY); foot.textContent = readout(p); }
    if (!pts.has(e.pointerId)) return;
    const prev = pts.get(e.pointerId);
    pts.set(e.pointerId, [e.clientX, e.clientY]);
    if (pts.size === 1) {
      const m = svg.getScreenCTM(); if (!m) return;
      set([vb[0] - (e.clientX - prev[0]) / m.a, vb[1] - (e.clientY - prev[1]) / m.d, vb[2], vb[3]]);
    } else if (pts.size === 2) {
      const [a, b] = [...pts.values()];
      const dist = Math.hypot(a[0] - b[0], a[1] - b[1]);
      if (last) zoomAt(dist / last, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2);
      last = dist;
    }
  };
  const onUp = (e) => { pts.delete(e.pointerId); if (pts.size < 2) last = null; if (!pts.size) svg.classList.remove("grab"); };
  const onDbl = (e) => zoomAt(2, e.clientX, e.clientY);
  svg.addEventListener("wheel", onWheel, { passive: false });
  svg.addEventListener("pointerdown", onDown);
  svg.addEventListener("pointermove", onMove);
  svg.addEventListener("pointerup", onUp);
  svg.addEventListener("pointercancel", onUp);
  svg.addEventListener("dblclick", onDbl);
  const onTool = (e) => { const b = e.target.closest("[data-z]"); if (!b) return; const k = +b.dataset.z; if (k === 0) set(vb0.slice()); else zoomAt(k > 0 ? 1.6 : 1 / 1.6, ...centre()); };
  tools.addEventListener("click", onTool);
  foot.textContent = hint;
  state.cad = true;
  state.keys = (e) => {
    if (e.key === "+" || e.key === "=") zoomAt(1.6, ...centre());
    else if (e.key === "-") zoomAt(1 / 1.6, ...centre());
    else if (e.key === "0") set(vb0.slice());
    else if (e.key.startsWith("Arrow")) {
      e.preventDefault();
      const s = 0.12, dx = e.key === "ArrowLeft" ? -s : e.key === "ArrowRight" ? s : 0, dy = e.key === "ArrowUp" ? -s : e.key === "ArrowDown" ? s : 0;
      set([vb[0] + dx * vb[2], vb[1] + dy * vb[3], vb[2], vb[3]]);
    }
  };
  state.dispose = () => { tools.removeEventListener("click", onTool); if (raf) cancelAnimationFrame(raf); };
}
