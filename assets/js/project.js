import { D, S, $, $$, esc, month, period, bytes, md, chrome, lightbox, viewerBlock, ICON, share, publicUrl, pageUrl, siteLink } from "./common.js";
import { openDoc, viewMode, fileNote } from "./docview.js";

chrome("project");
const main = $("#main");
const slug = new URLSearchParams(location.search).get("p") || document.documentElement.dataset.slug;
const list = D ? D.projects : [];
const idx = list.findIndex((p) => p.slug === slug);

// ![Caption](file.png) in the text shows one of the project's own figures where it belongs;
// two or more on one line stand side by side. Figures used in the text are not repeated in the gallery.
const inText = new Set();
function withFigures(p, html) {
  return html.replace(/<p>\s*((?:<img [^>]*>\s*)+)<\/p>/g, (m) => {
    const figs = (m.match(/<img [^>]*>/g) || []).map((t) => {
      const file = decodeURIComponent((t.match(/src="([^"]*)"/) || ["", ""])[1]).split("/").pop();
      const i = p.images.findIndex((im) => decodeURIComponent(im.src).split("/").pop() === file);
      if (i < 0) return "";
      const im = p.images[i], cap = (t.match(/alt="([^"]*)"/) || ["", ""])[1] || esc(im.caption || "");
      inText.add(i);
      return `<figure class="infig"><button type="button" data-i="${i}" aria-label="Enlarge${cap ? ": " + cap : ""}"><img src="${esc(im.src)}" alt="${cap}" loading="lazy"${im.size ? ` width="${im.size[0]}" height="${im.size[1]}"` : ""}></button>${cap ? `<figcaption>${cap}</figcaption>` : ""}</figure>`;
    }).filter(Boolean);
    return figs.length > 1 ? `<div class="infigs">${figs.join("")}</div>` : figs.join("");
  });
}


function render(p) {
  document.title = `${p.title} — Diyar Öztürk`;
  if (S.site_url) {
    let c = document.querySelector('link[rel="canonical"]');
    if (!c) { c = document.createElement("link"); c.rel = "canonical"; document.head.appendChild(c); }
    c.href = `${S.site_url.replace(/\/?$/, "/")}p/${encodeURIComponent(p.slug)}/`;
  }
  const desc = document.querySelector('meta[name="description"]');
  if (desc) desc.setAttribute("content", p.subtitle || p.title);

  const rows = [
    ["Course", p.course],
    ["Programme", p.programme],
    ["Term", p.term || period(p.date, p.end)],
    ["Team", p.team],
    ["My role", p.role],
    ["Advisor", p.supervisor],
    ["Instructor", p.instructor],
    ["Field", p.category],
  ].filter(([, v]) => v);

  const facts = (p.facts || []).length
    ? `<table><tbody>${p.facts.map(([k, v]) => `<tr><th scope="row">${esc(k)}</th><td>${esc(v)}</td></tr>`).join("")}</tbody></table>` : "";

  const docs = filesPanel(p);

  const links = p.links.length ? `<div class="aside-block"><h2 class="block-title">Links</h2><ul class="links">${p.links.map(([l, u]) => `<li><a href="${esc(siteLink(u))}" rel="noopener">${esc(l)}</a></li>`).join("")}</ul></div>` : "";

  const credit = p.credit ? `<p class="honesty">${esc(p.credit)}</p>` : "";
  document.body.dataset.shape = /geodesy|gnss/i.test(p.category) ? "earth" : /photogrammetry|3d|digital-twin|geomatics-project/i.test(p.category + " " + p.slug) ? "ortho" : "campus";

  const videos = (p.videos || []).length ? `<div class="wrap video-wrap"><h2 class="block-title">Video</h2><div class="videos">${p.videos.map((v) => `
      <figure class="video-card"><video controls preload="none" playsinline${v.poster ? ` poster="${esc(v.poster)}"` : ""} src="${esc(v.src)}"></video>
      <figcaption>${esc(v.title)} <span>${bytes(v.bytes)}</span></figcaption></figure>`).join("")}</div></div>` : "";

  const code = (p.code || []).length ? `<div class="wrap code-wrap" id="code"><h2 class="block-title">Code</h2>
      <div class="code-viewer">
        <div class="code-side" role="tablist" aria-label="Files">${p.code.map((c, i) => `<button type="button" role="tab" class="code-file" aria-selected="${i === 0}" data-i="${i}"><span>${esc(c.path)}</span><small>${c.lines} lines</small></button>`).join("")}</div>
        <div class="code-main" role="tabpanel">
          <div class="code-bar"><b class="code-name"></b><span class="code-tools"><button type="button" class="btn line code-copy">Copy</button><a class="btn line code-raw" target="_blank" rel="noopener">Raw file</a>${p.repo ? `<a class="btn line" href="${esc(p.repo)}" rel="noopener">GitHub</a>` : ""}</span></div>
          <div class="code-body"></div>
        </div>
      </div>
      <p class="note-small">${p.code.length} ${p.code.length === 1 ? "file" : "files"}, ${p.code.reduce((s, c) => s + c.lines, 0).toLocaleString("en-GB")} lines${p.code_note ? `. ${esc(p.code_note)}` : ", shown as submitted."}</p></div>` : "";

  const imgs = p.images;
  const text = withFigures(p, md(p.body)).replace(/href="(project\.html\?p=[\w-]+)"/g, (_, u) => `href="${siteLink(u)}"`);
  const rest = imgs.map((im, i) => [im, i]).filter(([, i]) => !inText.has(i));
  const gallery = rest.length ? `<div class="wrap"><h2 class="block-title">${inText.size ? "More figures" : "Figures"}</h2><div class="gallery">${rest.map(([im, i]) => {
    const wide = im.size && im.size[0] / im.size[1] > 1.6 && rest.length > 1;
    return `<figure class="${wide ? "wide" : ""}"><button type="button" data-i="${i}" aria-label="Enlarge${im.caption ? ": " + esc(im.caption) : ""}"><img src="${esc(im.thumb || im.src)}" alt="${esc(im.caption)}" loading="lazy"></button>${im.caption ? `<figcaption>${esc(im.caption)}</figcaption>` : ""}</figure>`;
  }).join("")}</div></div>` : "";

  // studio ventures are listed apart from course work, so the pager stays inside its own group
  const group = list.filter((x) => !!x.studio === !!p.studio);
  const gi = group.indexOf(p);
  const prev = group[gi - 1], next = group[gi + 1];
  const primary = p.links[0];
  const report = p.thesis ? (p.documents || []).find((d) => d.ext === "PDF") : null;   // the thesis report has a button and an address (#report) of its own
  main.innerHTML = `
    <div class="wrap page-top">
      <nav class="crumbs" aria-label="Breadcrumb"><a href="index.html#${p.studio ? "studio" : p.thesis ? "thesis" : "work"}">${p.studio ? "Studio" : p.thesis ? "Graduation thesis" : "All projects"}</a></nav>
      <header class="project-head">
        ${p.highlight > 0 ? `<span class="ktag">Major project${p.kicker ? ` · ${esc(p.kicker)}` : ""}</span>` : ""}
        ${p.status ? `<span class="chip status">${esc(p.status)}</span>` : ""}
        <h1>${esc(p.title)}</h1>
        ${p.subtitle ? `<p class="subtitle">${esc(p.subtitle)}</p>` : ""}
        <div class="head-actions">
          ${primary ? `<a class="btn green" href="${esc(siteLink(primary[1]))}">${esc(primary[0])}</a>` : ""}
          ${report ? `<button class="btn line open-report" type="button">Read the report</button>` : ""}
          <button class="btn line share-page" type="button">${ICON.share}<span>Share</span></button>
        </div>
        <dl class="meta-table">${rows.map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join("")}</dl>
      </header>
    </div>
    ${p.cover ? `<div class="wrap"><figure class="hero-figure"><img src="${esc(p.cover.src)}" alt="" style="view-transition-name: project-cover" ${p.cover.size ? `width="${p.cover.size[0]}" height="${p.cover.size[1]}"` : ""}></figure></div>` : ""}
    <div class="wrap project-body">
      <article class="prose">${p.summary ? `<p><strong>${esc(p.summary)}</strong></p>` : ""}${facts}${text}${p.note ? `<p class="honesty">${esc(p.note)}</p>` : ""}</article>
      <aside>${docs}${links}${credit}</aside>
    </div>
    ${p.widget ? `<div class="wrap" id="widget"></div>` : ""}
    <div id="models"></div>
    ${drawingsGallery(p)}
    ${p.automation ? `<div class="wrap line-wrap" id="automation"></div>` : ""}
    ${videos}
    ${code}
    ${gallery}
    <div class="wrap"><nav class="pager" aria-label="More projects">
      <span>${prev ? `<a href="${pageUrl(prev.slug)}"><small>Previous</small><strong>${esc(prev.title)}</strong></a>` : ""}</span>
      <span class="next">${next ? `<a href="${pageUrl(next.slug)}"><small>Next</small><strong>${esc(next.title)}</strong></a>` : ""}</span>
    </nav></div>`;

  // 3D: terrain (DSM + orthophoto) and any STL/GLB files in the folder
  const slot = $("#models");
  const specs = [];
  if (p.terrain) specs.push({ spec: p.terrain, poster: p.terrain.poster, label: "Explore the campus in 3D", note: p.terrain.note || "" });
  for (const m of p.models) if (m.type === "stl") specs.push({ spec: { type: "stl", src: m.src }, poster: m.poster, label: `Open the 3D model (${bytes(m.bytes)})`, note: m.title, light: true });
  if (specs.length) {
    const wrap = document.createElement("div");
    wrap.className = "wrap";
    wrap.style.marginBottom = "clamp(40px,5vw,72px)";
    wrap.innerHTML = `<h2 class="block-title">3D model</h2>`;
    specs.forEach((s) => wrap.appendChild(viewerBlock(s.spec, s)));
    slot.replaceWith(wrap);
  } else slot.remove();

  $$(".gallery button, .infig button").forEach((b) => b.addEventListener("click", () => lightbox(imgs, +b.dataset.i)));
  if ((p.code || []).length) wireCode(p.code, p.repo || (p.links.find(([, u]) => /^https:\/\/github\.com\/[^/]+\/[^/]+\/?$/.test(u)) || [])[1]);
  $(".share-page").addEventListener("click", () => share({ url: publicUrl(`p/${encodeURIComponent(p.slug)}/`), title: p.title, text: p.subtitle }));
  wireFiles(p);
  if (report) {
    const read = () => openDoc(report, p.documents.filter((x) => !galleryDocs(p).includes(x)));
    $(".open-report").addEventListener("click", read);
    if (location.hash === "#report") read();
  }
  // small interactive pieces that belong to one project; each lives in its own module
  if (p.automation) import("./line.js").then((m) => m.mount($("#automation"), p)).catch(() => $("#automation").remove());
  const widget = { "sun-shadow": "./sun.js", "chess-pieces": "./pieces.js" }[p.widget];
  if (widget) import(widget).then((m) => m.mount($("#widget"))).catch(() => $("#widget").remove());
}


/* ------------------------------------------------------------ files */
// Every original file sits in the Files panel; PDFs, spreadsheets, drawings and previews open in the page
// (docview.js), and everything can be downloaded. A project with many drawings also gets a Drawings gallery.
const KIND = { report: "Reports", sheet: "Spreadsheets", drawing: "Drawings", raster: "Rasters (GeoTIFF)", slides: "Slides", data: "Data", other: "Other files" };
const KIND_ORDER = ["report", "sheet", "drawing", "raster", "slides", "data", "other"];
const SHOW = 6;
function galleryDocs(p) {
  const g = (p.documents || []).filter((d) => d.kind === "drawing" && d.preview);
  return g.length >= 4 ? g : [];
}
function fileItem(d, i) {
  const mode = viewMode(d);
  const meta = [d.ext, d.pages ? `${d.pages} ${d.pages === 1 ? "page" : "pages"}` : "", bytes(d.bytes)].filter(Boolean).join(", ");
  const face = `<span class="ficon ext-${esc(d.ext.toLowerCase())}">${d.thumb ? `<img src="${esc(d.thumb)}" alt="" loading="lazy">` : ""}<b>${esc(d.ext)}</b></span>
      <span class="fmeta"><strong>${esc(d.title)}</strong><span>${mode ? meta : `${meta}. ${esc(fileNote(d))}`}</span></span>`;
  const main = mode
    ? `<button type="button" class="fmain" data-file="${i}">${face}<span class="fgo">${d.ext === "PDF" ? "Open" : "View"}</span></button>`
    : `<a class="fmain" href="${esc(d.src)}" download="${esc(d.name)}">${face}<span class="fgo">Download</span></a>`;
  const dl = mode ? `<a class="fdl" href="${esc(d.src)}" download="${esc(d.name)}" aria-label="Download ${esc(d.title)}" title="Download">${ICON.download}</a>` : "";
  return `<li class="file k-${d.kind || "other"}">${main}${dl}</li>`;
}
function filesPanel(p) {
  const docs = p.documents || [];
  if (!docs.length) return "";
  const inGallery = new Set(galleryDocs(p));
  const groups = KIND_ORDER.map((k) => [k, docs.map((d, i) => [d, i]).filter(([d]) => (d.kind || "other") === k && !inGallery.has(d))]).filter(([, l]) => l.length);
  const viewable = docs.filter((d) => viewMode(d)).length;
  const group = ([k, l]) => `<div class="fgroup"><h3>${KIND[k]} <span>${l.length}</span></h3><ul class="files">${l.map(([d, i], n) => fileItem(d, i).replace('<li class="file', n >= SHOW && l.length > SHOW + 1 ? '<li hidden class="file more' : '<li class="file')).join("")}</ul>${l.length > SHOW + 1 ? `<button type="button" class="fmore">Show all ${l.length}</button>` : ""}</div>`;
  const link = inGallery.size ? `<a class="fgallery" href="#drawings"><span class="ficon ext-dwg"><b>${esc([...inGallery][0].ext)}</b></span><span class="fmeta"><strong>${inGallery.size} drawings</strong><span>Open them in the Drawings section below</span></span></a>` : "";
  return `<div class="aside-block files-block"><h2 class="block-title">Files <span class="fcount">${docs.length}</span></h2>
    <p class="files-note">The original files${viewable ? ". Reports, spreadsheets, drawings and rasters open here, and every file can be downloaded" : ", ready to download"}.</p>
    ${link}${groups.map(group).join("")}</div>`;
}
function drawingsGallery(p) {
  const g = galleryDocs(p);
  if (!g.length) return "";
  const all = p.documents;
  const type = (t) => /as-built|readings|levels/i.test(t) ? "asbuilt" : /core-drill/i.test(t) ? "core" : "stakeout";
  const counts = g.reduce((c, d) => ((c[type(d.title)] = (c[type(d.title)] || 0) + 1), c), {});
  const chips = [["all", "All", g.length], ["stakeout", "Stake-out", counts.stakeout], ["asbuilt", "As-built", counts.asbuilt], ["core", "Core drilling", counts.core]].filter(([, , n]) => n);
  const card = (d) => {
    const m = /^(.*?)\s*\(([^()]+)\)\s*$/.exec(d.title);
    const [t, when] = m ? [m[1], m[2]] : [d.title, ""];
    return `<button type="button" class="dw-card" data-file="${all.indexOf(d)}" data-type="${type(d.title)}">
      <span class="dw-img">${d.thumb ? `<img src="${esc(d.thumb)}" alt="" loading="lazy">` : ""}</span>
      <span class="dw-t">${esc(t)}</span><span class="dw-m">${[when, `${d.ext}, ${bytes(d.bytes)}`].filter(Boolean).map(esc).join("<br>")}</span></button>`;
  };
  return `<div class="wrap drawings-wrap" id="drawings">
    <div class="dw-head"><h2 class="block-title">Drawings <span class="fcount">${g.length}</span></h2>
      ${chips.length > 2 ? `<div class="dw-chips" role="group" aria-label="Show">${chips.map(([k, l, n], i) => `<button type="button" class="chip" data-type="${k}" aria-pressed="${i === 0}">${l} <span>${n}</span></button>`).join("")}</div>` : ""}</div>
    ${p.drawings_note ? `<p class="dw-note">${esc(p.drawings_note)}</p>` : ""}
    <div class="dw-grid">${g.map(card).join("")}</div></div>`;
}
function wireFiles(p) {
  const docs = p.documents || [];
  const order = [...galleryDocs(p), ...docs.filter((d) => !galleryDocs(p).includes(d))];
  $$("[data-file]").forEach((b) => b.addEventListener("click", () => {
    const d = docs[+b.dataset.file];
    const inG = galleryDocs(p).includes(d);
    openDoc(d, inG ? galleryDocs(p) : order.filter((x) => !galleryDocs(p).includes(x)));
  }));
  $$(".fmore").forEach((b) => b.addEventListener("click", () => {
    const ul = b.previousElementSibling;
    const open = b.getAttribute("aria-expanded") === "true";
    $$("li.more", ul).forEach((li) => (li.hidden = open));
    b.setAttribute("aria-expanded", String(!open));
    b.textContent = open ? `Show all ${$$("li", ul).length}` : "Show fewer";
  }));
  $$(".dw-chips .chip").forEach((c) => c.addEventListener("click", () => {
    $$(".dw-chips .chip").forEach((x) => x.setAttribute("aria-pressed", String(x === c)));
    $$(".dw-card").forEach((card) => (card.hidden = c.dataset.type !== "all" && card.dataset.type !== c.dataset.type));
  }));
}

/* ------------------------------------------------------------ code viewer */
const PY_KW = new Set("False None True and as assert async await break class continue def del elif else except finally for from global if import in is lambda nonlocal not or pass raise return try while with yield".split(" "));
const PY_BI = new Set("print len range enumerate zip map filter sorted sum min max abs round open int float str list dict set tuple bool isinstance super object type Exception ValueError KeyError RuntimeError np pd gpd plt os sys json math Path".split(" "));
const TOKEN = new RegExp([
  String.raw`("""[\s\S]*?"""|'''[\s\S]*?'''|[rbfuRBFU]{0,2}"(?:\\.|[^"\\\n])*"|[rbfuRBFU]{0,2}'(?:\\.|[^'\\\n])*')`,
  String.raw`(#[^\n]*)`,
  String.raw`(@[A-Za-z_][\w.]*)`,
  String.raw`\b(\d+(?:\.\d+)?(?:e[+-]?\d+)?)\b`,
  String.raw`\b([A-Za-z_]\w*)\b`,
].join("|"), "g");
function highlight(src, lang) {
  if (!["python", "r", "shell", "yaml", "toml"].includes(lang)) return esc(src);
  const out = [];
  const re = new RegExp(TOKEN.source, "g");
  let last = 0, m, prev = "";
  while ((m = re.exec(src))) {
    out.push(esc(src.slice(last, m.index)));
    const [, s, c, d, n, w] = m;
    if (s) { out.push(`<span class="t-s">${esc(s)}</span>`); prev = ""; }
    else if (c) { out.push(`<span class="t-c">${esc(c)}</span>`); prev = ""; }
    else if (d) { out.push(`<span class="t-d">${esc(d)}</span>`); prev = ""; }
    else if (n) { out.push(`<span class="t-n">${esc(n)}</span>`); prev = ""; }
    else if (w) {
      if (lang === "python" && PY_KW.has(w)) out.push(`<span class="t-k">${w}</span>`);
      else if (prev === "def" || prev === "class") out.push(`<span class="t-f">${w}</span>`);
      else if (lang === "python" && PY_BI.has(w)) out.push(`<span class="t-b">${w}</span>`);
      else out.push(esc(w));
      prev = w;
    }
    last = re.lastIndex;
  }
  out.push(esc(src.slice(last)));
  return out.join("");
}
// one span per line so CSS can number the lines; spans never cross a line break
function numbered(html) {
  const lines = html.split("\n"), open = [];
  return lines.map((l) => {
    const pre = open.join("");
    const tags = l.match(/<span class="[^"]+">|<\/span>/g) || [];
    for (const tg of tags) { if (tg === "</span>") open.pop(); else open.push(tg); }
    return `<span class="ln">${pre}${l || " "}${"</span>".repeat(open.length)}</span>`;
  }).join("\n");
}
// A README is written for GitHub. Here its pictures come from this site; a badge or a picture from elsewhere
// becomes its own words, so that opening the page never asks another company for anything.
function readme(text, src, files, repo) {
  const t = document.createElement("template");
  t.innerHTML = md(text);
  const dir = src.replace(/[^/]*$/, "");
  t.content.querySelectorAll("img").forEach((im) => {
    const u = im.getAttribute("src") || "";
    if (/^(https?:)?\/\//i.test(u)) {
      const a = im.closest("a");
      if (a && /badge/i.test(u)) { const p = a.parentElement; a.remove(); if (p && p.tagName === "P" && !p.textContent.trim()) p.remove(); } else im.replaceWith(im.alt || "");
    } else { im.src = dir + u; im.loading = "lazy"; }
  });
  t.content.querySelectorAll("a[href]").forEach((a) => {
    const u = a.getAttribute("href");
    if (/^([a-z]+:|#|\/)/i.test(u)) return;
    const f = files.find((x) => x.path === u);   // a file of the same repository: opened here when it is on this page, on GitHub when not
    if (f) { a.dataset.code = u; a.setAttribute("href", f.src); } else if (repo) a.setAttribute("href", `${repo.includes("/tree/") ? repo.replace("/tree/", "/blob/") : repo + "/blob/main"}/${u}`); else a.replaceWith(...a.childNodes);
  });
  return t.innerHTML;
}
async function wireCode(files, repo) {
  const body = $(".code-body"), name = $(".code-name"), raw = $(".code-raw"), copyB = $(".code-copy");
  const cache = new Map();
  let text = "";
  async function show(i) {
    const f = files[i];
    $$(".code-file").forEach((b) => b.setAttribute("aria-selected", String(+b.dataset.i === i)));
    name.textContent = f.path; raw.href = f.src;
    body.innerHTML = `<p class="note-small" style="padding:18px">Loading…</p>`;
    try {
      if (!cache.has(f.src)) { const r = await fetch(f.src); if (!r.ok) throw new Error(); cache.set(f.src, await r.text()); }
      text = cache.get(f.src);
    } catch { body.innerHTML = `<p class="note-small" style="padding:18px">This file could not be loaded. <a href="${esc(f.src)}">Open it directly</a>.</p>`; return; }
    if (f.lang === "markdown") {
      body.innerHTML = `<div class="prose code-md">${readme(text, f.src, files, repo)}</div>`;
    } else if (f.lang === "notebook") {
      let nb = null; try { nb = JSON.parse(text); } catch {}
      body.innerHTML = nb ? (nb.cells || []).map((c) => {
        const s = Array.isArray(c.source) ? c.source.join("") : String(c.source || "");
        return c.cell_type === "markdown" ? `<div class="prose code-md nb-md">${md(s)}</div>` : `<pre class="code-pre nb-cell"><code>${numbered(highlight(s, "python"))}</code></pre>`;
      }).join("") : `<pre class="code-pre"><code>${esc(text)}</code></pre>`;
    } else {
      body.innerHTML = `<pre class="code-pre"><code>${numbered(highlight(text, f.lang))}</code></pre>`;
    }
    body.scrollTop = 0;
  }
  $$(".code-file").forEach((b) => b.addEventListener("click", () => show(+b.dataset.i)));
  document.addEventListener("gt94:code", (e) => {   // a topic of the automation opens its file here
    const i = files.findIndex((f) => f.path === e.detail);
    if (i >= 0) { show(i); $("#code").scrollIntoView({ block: "start" }); $$(".code-file")[i].scrollIntoView({ block: "nearest" }); }
  });
  body.addEventListener("click", (e) => {
    const a = e.target.closest("a[data-code]"); if (!a) return;
    const i = files.findIndex((f) => f.path === a.dataset.code);
    e.preventDefault(); if (i >= 0) show(i);
  });
  copyB.addEventListener("click", async () => { try { await navigator.clipboard.writeText(text); copyB.textContent = "Copied"; setTimeout(() => (copyB.textContent = "Copy"), 1400); } catch {} });
  show(0);
}

// start once every declaration above exists
if (idx < 0) {
  main.innerHTML = `<div class="notfound"><div><h1 style="font-stretch:116%;font-size:44px">This project is not here</h1>
    <p style="margin-top:14px">It may have been renamed. <a href="index.html#work">See all projects</a>.</p></div></div>`;
  document.title = "Project not found — Diyar Öztürk";
} else {
  render(list[idx]);
}
