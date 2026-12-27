import { D, S, $, $$, esc, month, period, chrome, lightbox, copyButton, viewerBlock, MARK_SAT, ICON, share, openDialog, nameForTransition, Sound, publicUrl, pageUrl, siteLink } from "./common.js";

chrome("home");
const main = $("#main");

if (!D) {
  main.innerHTML = `<div class="wrap section"><p class="empty">The site data is missing. Run <code>python3 scripts/build.py</code> once, then reload.</p></div>`;
} else {
  hero();
  main.innerHTML = [about(), keyWork(), thesis(), studio(), work(), record(), field(), credentials(), contact()].join("");
  wireThesis();
  wireWork();
  wireStudio();
  wireField();
  wireContact();
}

/* ------------------------------------------------------------------ hero */
function hero() {
  $("#hero-name").textContent = S.name;
  $("#hero-role").textContent = S.headline;
  $("#hero-statement").textContent = S.statement;
  const cv = $("#hero-cv");
  if (cv && D.cv_pdf) cv.href = D.cv_pdf;
  heroMap().catch(() => {});
}

async function heroMap() {
  const sheet = $(".sheet");
  const res = await fetch("assets/data/ayazaga-map.json");
  if (!res.ok) return;
  const M = await res.json();
  const [VW, VH] = M.viewBox;
  const [L, B, R, T] = M.bounds;
  const NS = "http://www.w3.org/2000/svg";

  // control points as small triangles, the way they are drawn on survey sheets
  const svg = document.createElementNS(NS, "svg");
  svg.setAttribute("viewBox", `0 0 ${VW} ${VH}`);
  svg.setAttribute("preserveAspectRatio", "xMidYMid slice");
  svg.setAttribute("class", "gcp-layer");
  svg.setAttribute("aria-hidden", "true");
  const pts = M.gcps.map(([name, E, N, h]) => ({ name, E, N, h, x: ((E - L) / (R - L)) * VW, y: ((T - N) / (T - B)) * VH }));
  svg.innerHTML = pts.map((p) => `<path d="M${p.x.toFixed(1)} ${(p.y - 3.4).toFixed(1)}l3 5.2h-6z"/>`).join("");
  sheet.insertBefore(svg, sheet.querySelector(".map").nextSibling);

  const cross = document.createElement("div");
  cross.className = "crosshair";
  sheet.appendChild(cross);

  const geom = () => {
    const r = sheet.getBoundingClientRect();
    const s = Math.max(r.width / VW, r.height / VH);
    return { r, s, ox: (r.width - VW * s) / 2, oy: (r.height - VH * s) / 2 };
  };
  const world = (px, py, g) => {
    const vx = (px - g.ox) / g.s, vy = (py - g.oy) / g.s;
    return { vx, vy, E: L + (vx / VW) * (R - L), N: T - (vy / VH) * (T - B) };
  };
  const C = M.corners;
  const latlon = (E, N) => {
    const u = (E - L) / (R - L), v = (N - B) / (T - B);
    const mix = (k) => (C.sw[k] * (1 - u) + C.se[k] * u) * (1 - v) + (C.nw[k] * (1 - u) + C.ne[k] * u) * v;
    return [mix(0), mix(1)];
  };
  const dms = (deg, hemi) => {
    const d = Math.floor(deg), mf = (deg - d) * 60, m = Math.floor(mf), s = (mf - m) * 60;
    return `${d}°${String(m).padStart(2, "0")}′${s.toFixed(1).padStart(4, "0")}″${hemi}`;
  };
  const fmt = (n) => n.toFixed(1).replace(/\B(?=(\d{3})+(?!\d))/g, "\u2009");

  const corners = () => {
    const g = geom();
    const tl = world(0, 0, g), br = world(g.r.width, g.r.height, g);
    const set = (k, E, N) => {
      const el = $(`.corner.${k}`);
      if (!el) return;
      const [la, lo] = latlon(E, N);
      el.innerHTML = `${dms(la, "N")}<br>${dms(lo, "E")}`;
    };
    set("nw", tl.E, tl.N); set("ne", br.E, tl.N); set("sw", tl.E, br.N); set("se", br.E, br.N);
    // scale bar ~ 110 px
    const mpp = (R - L) / (VW * g.s);
    const nice = [50, 100, 200, 250, 500, 1000].find((m) => m / mpp >= 90) || 1000;
    const bar = $(".title-block .scale i");
    if (bar) { bar.style.width = `${Math.round(nice / mpp)}px`; $(".title-block .scale b").textContent = `${nice} m`; }
  };
  corners();
  new ResizeObserver(corners).observe(sheet);

  const grid = M.grid;
  const heightAt = (vx, vy) => {
    const i = Math.floor((vx / VW) * grid.w), j = Math.floor((vy / VH) * grid.h);
    if (i < 0 || j < 0 || i >= grid.w || j >= grid.h) return null;
    return grid.z[j * grid.w + i];
  };
  const out = $(".title-block .readout");
  const idle = out ? out.innerHTML : "";
  let lastNear = null;
  const point = (clientX, clientY, target) => {
    if (target && target.closest(".hero-title, .title-block")) { leave(); return; }
    const g = geom();
    const px = clientX - g.r.left, py = clientY - g.r.top;
    const w = world(px, py, g);
    cross.style.left = `${px}px`;
    cross.style.top = `${py}px`;
    sheet.classList.add("pointing");
    if (!out) return;
    const h = heightAt(w.vx, w.vy);
    let near = null;
    for (const p of pts) {
      const d = Math.hypot((p.x - w.vx) * g.s, (p.y - w.vy) * g.s);
      if (d < 12 && (!near || d < near.d)) near = { ...p, d };
    }
    if (near) {
      if (lastNear !== near.name) Sound.play("tap");
      lastNear = near.name;
      out.innerHTML = `<span>Control point</span> ${esc(near.name)}<br>E ${fmt(near.E)}  N ${fmt(near.N)}  h ${near.h.toFixed(2)} m`;
      return;
    }
    lastNear = null;
    const [la, lo] = latlon(w.E, w.N);
    out.innerHTML = `<span>E</span> ${fmt(w.E)} <span>N</span> ${fmt(w.N)}<br>${dms(la, "N")} ${dms(lo, "E")}${h == null ? "" : `<br><span>Surface height</span> ${h} m`}`;
  };
  const leave = () => { sheet.classList.remove("pointing"); if (out) out.innerHTML = idle; };
  sheet.addEventListener("pointermove", (e) => point(e.clientX, e.clientY, e.target));
  sheet.addEventListener("pointerdown", (e) => { if (e.pointerType !== "mouse") point(e.clientX, e.clientY, e.target); });
  sheet.addEventListener("pointerleave", leave);
}

/* ----------------------------------------------------------------- about */
function about() {
  const ints = (S.interests || []).map((i) => `<li><strong>${esc(i.title)}</strong><span>${esc(i.text)}</span></li>`).join("");
  return `<section id="about" class="section"><div class="wrap about-grid">
    <div class="intro">${(S.about || []).map((p) => `<p>${esc(p)}</p>`).join("")}
      ${S.seeking ? `<p class="seeking">${esc(S.seeking)}</p>` : ""}</div>
    <div class="interests"><h3>Research interests</h3><ol>${ints}</ol></div>
  </div></section>`;
}

/* ---------------------------------------------------------------- thesis */
function thesisProject() { return D.projects.find((p) => p.thesis); }
function thesis() {
  const p = thesisProject();
  if (!p) return "";
  const facts = (p.facts || []).map(([k, v]) => `<li><span>${esc(k)}</span><b>${esc(v)}</b></li>`).join("");
  const shots = p.images.filter((i) => /\.(jpe?g)$/i.test(i.src)).slice(0, 3);
  return `<section id="thesis" class="section thesis"><div class="wrap">
    <div class="section-head"><h2>Graduation thesis</h2><p>${esc(p.subtitle)}</p></div>
    <div class="thesis-grid">
      <div class="thesis-text">
        <p class="course">${esc([p.course, p.term].filter(Boolean).join(", "))}</p>
        <h3>${esc(p.title)}</h3>
        ${p.summary ? `<p>${esc(p.summary)}</p>` : ""}
        <ul class="facts">${facts}</ul>
        <p class="team">${p.team ? `${esc(p.team)}. ` : ""}${p.supervisor ? `Advisor: ${esc(p.supervisor)}.` : ""}</p>
        <div class="actions"><a class="btn" href="${pageUrl(p.slug)}">Read the thesis page</a>${(p.documents || []).some((d) => d.ext === "PDF") ? `<a class="btn line" href="${pageUrl(p.slug)}#report">Read the report</a>` : ""}<button class="btn line share-thesis" type="button">${ICON.share}<span>Share</span></button></div>
      </div>
      <div>
        <div id="thesis-viewer-slot"></div>
        <div class="shots">${shots.map((s, i) => `<button type="button" data-i="${i}" aria-label="Open screenshot: ${esc(s.caption)}"><img src="${esc(s.thumb || s.src)}" alt="${esc(s.caption)}" loading="lazy"></button>`).join("")}</div>
      </div>
    </div>
  </div></section>`;
}
function wireThesis() {
  const p = thesisProject();
  if (!p) return;
  const slot = $("#thesis-viewer-slot");
  if (p.terrain && slot) {
    slot.replaceWith(viewerBlock(p.terrain, { poster: p.terrain.poster, label: "Explore the campus in 3D", note: "Photogrammetric surface model with orthophoto, ITU Ayazağa, June 2026." }));
  } else if (slot && p.cover) {
    slot.outerHTML = `<div class="viewer"><img class="poster" src="${esc(p.cover.src)}" alt=""></div>`;
  }
  const shots = p.images.filter((i) => /\.(jpe?g)$/i.test(i.src)).slice(0, 3);
  $$("#thesis .shots button").forEach((b) => b.addEventListener("click", () => lightbox(shots, +b.dataset.i)));
  const sb = $("#thesis .share-thesis");
  if (sb) sb.addEventListener("click", () => share({ url: publicUrl(`p/${encodeURIComponent(p.slug)}/`), title: p.title, text: p.subtitle }));
}

/* ------------------------------------------------------------------ work */
/* -------------------------------------------------------------- key work */
// The five pieces shown first, in their own row: thesis, both Geomatics Projects, internship, COP31.
function keyWork() {
  const list = D.projects.filter((p) => p.highlight > 0).sort((a, b) => a.highlight - b.highlight);
  if (!list.length) return "";
  const kick = (p) => p.kicker || String(p.course || p.category).replace(/^GEO\s?\d+E?\s*/, "");
  const counts = (p) => {
    const n = (p.documents || []).length, f = (p.images || []).length, v = (p.videos || []).length;
    return [n ? `${n} file${n > 1 ? "s" : ""}` : "", f ? `${f} figure${f > 1 ? "s" : ""}` : "", v ? `${v} video${v > 1 ? "s" : ""}` : "", p.terrain ? "3D model" : ""].filter(Boolean).join(" · ");
  };
  const card = (p, i) => `<a class="key-card k${i + 1}" href="${pageUrl(p.slug)}" data-cat="${esc(p.category)}">
      <div class="kimg">${p.cover ? `<img src="${esc(p.cover.thumb || p.cover.src)}" alt="" loading="${i ? "lazy" : "eager"}">` : ""}</div>
      <div class="ktxt"><span class="ktag">Major project</span><span class="kicker">${esc(kick(p))}</span><h3>${esc(p.title)}</h3>${p.subtitle ? `<p>${esc(p.subtitle)}</p>` : ""}
        <span class="kfoot"><span>${esc(month(p.date))}</span>${counts(p) ? `<span>${esc(counts(p))}</span>` : ""}</span></div></a>`;
  return `<section id="key" class="section key-section"><div class="wrap">
    <div class="section-head"><h2>${esc(S.key_title || "Key work")}</h2><p>${esc(S.key_text || "The five pieces I would show first: my graduation thesis, both Geomatics Projects, my construction-site internship and the agri-tech project I presented at COP31 with YÖK's support. Every page carries the original files.")}</p></div>
    <div class="key-grid">${list.slice(0, 5).map(card).join("")}</div>
  </div></section>`;
}

function where(p) {
  return esc([p.course, p.term || month(p.date)].filter(Boolean).join(", ") || p.category);
}
function work() {
  const list = D.projects.filter((p) => !p.thesis && !p.studio && !(p.highlight > 0));
  const featured = list.filter((p) => p.featured).slice(0, 6);
  const rest = list.filter((p) => !featured.includes(p));
  const cats = [...new Set(list.map((p) => p.category))];
  const card = (p) => `<a class="feature" href="${pageUrl(p.slug)}" data-slug="${esc(p.slug)}" data-cat="${esc(p.category)}">
      <div class="img">${p.cover ? `<img src="${esc(p.cover.thumb || p.cover.src)}" alt="" loading="lazy">` : ""}</div>
      <div class="txt"><span class="where">${where(p)}</span><h3>${esc(p.title)}</h3><p>${esc(p.subtitle)}</p>${more(p)}</div></a>`;
  const more = (p) => { const f = (p.facts || []).slice(0, 3); return `<div class="more"><div>${f.length ? `<ul>${f.map(([k, v]) => `<li><span>${esc(k)}</span><b>${esc(v)}</b></li>`).join("")}</ul>` : ""}<span class="hint"><i aria-hidden="true">&#8599;</i>Quick view &middot; ${p.documents && p.documents.length ? `${p.documents.length} file${p.documents.length > 1 ? "s" : ""}` : "open the page"}</span></div></div>`; };
  const code = (p) => (String(p.course || "").match(/GEO\s?\d+E?/) || [""])[0];
  const row = (p) => `<a class="index-row" href="${pageUrl(p.slug)}" data-slug="${esc(p.slug)}" data-cat="${esc(p.category)}">
      ${p.cover ? `<span class="thumb"><img src="${esc(p.cover.thumb || p.cover.src)}" alt="" loading="lazy"></span>` : `<span class="thumb typo">${code(p) ? esc(code(p)) : MARK_SAT}</span>`}
      <span class="when">${month(p.date)}</span>
      <span class="title">${esc(p.title)}<small>${esc(p.course || p.subtitle)}</small></span>
      <span class="cat">${esc(p.category)}</span><span class="more"><div><p>${esc(p.subtitle)}</p><span class="hint"><i aria-hidden="true">&#8599;</i>Quick view</span></div></span></a>`;
  return `<section id="work" class="section"><div class="wrap">
    <div class="section-head"><h2>${esc(S.work_title || "Projects")}</h2><p>${esc(S.work_text || "Course projects from the degree, with the original reports, spreadsheets, drawings and code on every page.")}</p></div>
    <div class="filters" role="group" aria-label="Show projects by field">
      <button type="button" aria-pressed="true" data-cat="">All</button>
      ${cats.map((c) => `<button type="button" aria-pressed="false" data-cat="${esc(c)}">${esc(c)}</button>`).join("")}
    </div>
    <div class="featured">${featured.map(card).join("")}</div>
    <h3 class="block-title">More projects</h3>
    <div class="index">${rest.map(row).join("")}</div>
    <p class="empty" id="work-empty" hidden>No projects in this field yet.</p>
    ${repositories()}
  </div></section>`;
}
// The public repositories (content/site.json, "repositories"); each one links to its page here and back.
function repositories() {
  const list = D.repositories || [];
  if (!list.length || !S.github) return "";
  const pages = new Set(D.projects.map((p) => p.slug));
  return `<div class="repos" id="code"><div class="repos-head"><h3>Code on GitHub</h3><a href="https://github.com/${esc(S.github)}" rel="me noopener">github.com/${esc(S.github)}</a></div>
    <ul>${list.map((r) => { const u = `https://github.com/${S.github}/${r.name}`; return `<li><div><a class="repo-name" href="${esc(u)}" rel="noopener">${esc(r.name)}</a><p>${esc(r.text)}</p></div>
      <span class="repo-facts">${esc(r.facts || "")}</span><span class="repo-links">${r.page && pages.has(r.page) ? `<a href="${pageUrl(r.page)}">Project page</a>` : ""}<a href="${esc(u)}" rel="noopener">Repository</a></span></li>`; }).join("")}</ul></div>`;
}
function wireWork() {
  const btns = $$("#work .filters button");
  btns.forEach((b) => b.addEventListener("click", () => {
    btns.forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
    const c = b.dataset.cat;
    const apply = () => {
      let shown = 0;
      $$("#work a[data-cat]").forEach((el) => {
        const ok = !c || el.dataset.cat === c;
        el.hidden = !ok;
        if (ok) shown++;
      });
      $("#work-empty").hidden = shown > 0;
    };
    if (document.startViewTransition && !matchMedia("(prefers-reduced-motion: reduce)").matches) { const vt = document.startViewTransition(apply); vt.ready.catch(() => {}); vt.finished.catch(() => {}); }
    else apply();
  }));
  $$("#work a[data-slug]").forEach((a) => a.addEventListener("click", (e) => openQuick(e, a)));
}

// A click on a card opens a quick view; cmd/ctrl-click still opens the full page.
function openQuick(e, a) {
  if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
  const p = D.projects.find((x) => x.slug === a.dataset.slug);
  if (!p) return;
  e.preventDefault();
  quickView(p);
}

function quickView(p) {
  const dlg = document.createElement("dialog");
  dlg.className = "sheet-modal glass-light";
  dlg.setAttribute("aria-label", p.title);
  const facts = (p.facts || []).slice(0, 4);
  const docs = p.documents.length, figs = p.images.length;
  const tags = [p.course, p.term || month(p.date), p.status, p.category].filter(Boolean);
  const meta = [docs ? `${docs} file${docs > 1 ? "s" : ""}` : "", figs ? `${figs} figure${figs > 1 ? "s" : ""}` : ""].filter(Boolean).join(", ");
  dlg.innerHTML = `<button class="icon-btn modal-close" type="button" data-close aria-label="Close">${ICON.close}</button>
    <div class="qv-grid${p.cover ? "" : " no-cover"}">
    ${p.cover ? `<img class="qv-cover" src="${esc(p.cover.src)}" alt="">` : ""}
    <div class="qv-body">
      <div class="qv-meta">${tags.map((t) => `<span class="chip">${esc(t)}</span>`).join("")}</div>
      <h2>${esc(p.title)}</h2>
      ${p.subtitle ? `<p class="sub">${esc(p.subtitle)}</p>` : ""}
      ${p.summary ? `<p>${esc(p.summary)}</p>` : ""}
      ${facts.length ? `<ul class="qv-facts">${facts.map(([k, v]) => `<li><span>${esc(k)}</span><b>${esc(v)}</b></li>`).join("")}</ul>` : ""}
      <div class="qv-actions">
        <a class="btn green open-full" href="${pageUrl(p.slug)}">Open the full page</a>
        ${p.links && p.links.length ? `<a class="btn line" href="${esc(siteLink(p.links[0][1]))}">${esc(p.links[0][0])}</a>` : ""}
        <button class="btn line share-p" type="button">${ICON.share}<span>Share</span></button>
        ${meta ? `<span class="note-small">${esc(meta)}</span>` : ""}
      </div>
    </div>
    </div>`;
  openDialog(dlg);
  dlg.addEventListener("close", () => dlg.remove());
  $(".share-p", dlg).addEventListener("click", () => share({ url: publicUrl(`p/${encodeURIComponent(p.slug)}/`), title: p.title, text: p.subtitle }));
  $(".open-full", dlg).addEventListener("click", () => nameForTransition($(".qv-cover", dlg), "project-cover"));
}

/* ---------------------------------------------------------------- studio */
function studio() {
  const items = D.projects.filter((p) => p.studio);
  if (!items.length) return "";
  const bg = S.studio_bg || "assets/img/studio-aerial.jpg";
  const card = (p) => {
    const open = p.body || p.documents.length || p.images.length || (p.links && p.links.length);
    const inner = `<span class="chip on-dark">${esc(p.status || "In development")}</span><h3>${esc(p.title)}</h3><p>${esc(p.subtitle)}</p>${open ? `<span class="more">Open</span>` : ""}`;
    return open ? `<a class="venture glass" href="${pageUrl(p.slug)}" data-slug="${esc(p.slug)}">${inner}</a>` : `<div class="venture glass">${inner}</div>`;
  };
  return `<section id="studio" class="studio-band"><img class="bg" src="${esc(bg)}" alt="" loading="lazy"><div class="wrap">
    <div class="section-head"><h2>${esc(S.studio_title || "Studio")}</h2><p>${esc(S.studio_text || "Things I am building outside the curriculum. Some are early, some are running; each card says which.")}</p></div>
    <div class="ventures">${items.map(card).join("")}</div>
  </div></section>`;
}
function wireStudio() {
  $$("#studio a[data-slug]").forEach((a) => a.addEventListener("click", (e) => openQuick(e, a)));
}

/* ----------------------------------------------------------------- field */
function field() {
  const f = (D.fieldwork || []).slice(0, 4);
  if (!f.length) return "";
  return `<section id="field" class="field"><div class="wrap">
    <h2>${esc(S.field_title || "From the field")}</h2>${S.field_text ? `<p>${esc(S.field_text)}</p>` : ""}
    <div class="strip">${f.map((x, i) => `<figure><button type="button" data-i="${i}" style="padding:0;border:0;background:none;cursor:zoom-in;display:block;width:100%"><img src="${esc(x.thumb || x.src)}" alt="${esc(x.caption)}" loading="lazy"></button><figcaption>${esc(x.caption)}${x.date ? `, ${month(x.date)}` : ""}</figcaption></figure>`).join("")}</div>
  </div></section>`;
}
function wireField() {
  const f = (D.fieldwork || []).slice(0, 4);
  $$("#field .strip button").forEach((b) => b.addEventListener("click", () => lightbox(f, +b.dataset.i)));
}

/* ---------------------------------------------------------------- record */
function record() {
  const edu = (S.education || []).map((e) => `<div class="edu"><h3>${esc(e.degree)}</h3><p class="school">${esc(e.school)}</p><p class="when">${esc(e.period)}</p>${e.notes ? `<p class="notes">${esc(e.notes)}</p>` : ""}</div>`).join("");
  const tl = (S.milestones || []).map((m) => `<li><span class="when">${period(m.date, m.end)}</span><div><strong>${m.link ? `<a href="${esc(siteLink(m.link))}">${esc(m.title)}</a>` : esc(m.title)}</strong>${m.text ? `<div class="what">${esc(m.text)}</div>` : ""}</div></li>`).join("");
  const courses = (S.coursework || []).map((g, i) => `<details class="acc"${i === 0 ? " open" : ""}><summary>${esc(g.area)}<small>${g.courses.length} course${g.courses.length > 1 ? "s" : ""}</small></summary><div class="course-group"><ul>${g.courses.map(([c, n]) => { const pr = D.projects.find((p) => p.course_code && p.course_code.replace(/\s/g, "").includes(String(c).replace(/\s/g, ""))); return `<li>${pr ? `<a href="${pageUrl(pr.slug)}">${esc(n)}</a><span class="has-proj">Project</span>` : `<span>${esc(n)}</span>`}</li>`; }).join("")}</ul></div></details>`).join("");
  const skills = (S.skills || []).map((s) => `<div><h4>${esc(s.area)}</h4><p>${esc(s.text)}</p></div>`).join("");
  const langs = (S.languages || []).map(([l, v]) => `<div><h4>${esc(l)}</h4><p>${esc(v)}</p></div>`).join("");
  return `<section id="record" class="section"><div class="wrap">
    <div class="section-head"><h2>Academic record</h2><p>Degree, the projects that shaped it, and the courses behind them.</p></div>
    <div class="record-grid">
      <div class="col-7">
        <h3 class="block-title">Education</h3>${edu}
        <h3 class="block-title" style="margin-top:44px">Experience and milestones</h3><ol class="timeline">${tl}</ol>
      </div>
      <div class="col-5">
        <h3 class="block-title">Coursework</h3><div class="courses-acc">${courses}</div>
        ${S.coursework_note ? `<p class="note-small" style="margin-top:14px">${esc(S.coursework_note)}</p>` : ""}
      </div>
      <div class="col-12">
        <h3 class="block-title">Skills and tools</h3><div class="skills">${skills}</div>
        <h3 class="block-title" style="margin-top:36px">Languages</h3><div class="skills">${langs}</div>
        ${S.beyond ? `<h3 class="block-title" style="margin-top:36px">Beyond the coursework</h3><p class="prose" style="font-size:18px;color:var(--stone);max-width:70ch">${esc(S.beyond)}</p>` : ""}
      </div>
    </div>
  </div></section>`;
}

/* ----------------------------------------------------------- credentials */
function credentials() {
  const items = D.certificates || [];
  if (!items.length) return "";
  const groups = [...new Set(items.map((c) => c.group))];
  const card = (c) => {
    const inner = `<span class="doc${c.thumb ? "" : " text"}">${c.thumb ? `<img src="${esc(c.thumb)}" alt="" loading="lazy">` : (c.badge ? esc(c.badge) : MARK_SAT)}</span>
      <strong>${esc(c.title)}</strong><span>${esc([c.issuer, c.date ? month(c.date) : ""].filter(Boolean).join(", "))}</span>${c.note ? `<span>${esc(c.note)}</span>` : ""}`;
    return c.src ? `<a class="cred" href="${esc(c.src)}" target="_blank" rel="noopener">${inner}</a>` : `<div class="cred">${inner}</div>`;
  };
  return `<section id="credentials" class="section"><div class="wrap">
    <div class="section-head"><h2>Credentials</h2><p>Certificates and licences. Personal ID numbers are blacked out in the published copies.</p></div>
    ${groups.map((g) => {
      const list = items.filter((c) => c.group === g);
      return `<div class="cred-group"><h3>${esc(list[0].group_title)}</h3><div class="cred-grid">${list.map(card).join("")}</div></div>`;
    }).join("")}
  </div></section>`;
}

/* --------------------------------------------------------------- contact */
function contact() {
  const gh = S.github ? `https://github.com/${S.github}` : "";
  return `<section id="contact" class="section contact"><div class="wrap">
    <div class="section-head"><h2>Contact</h2><p>${esc(S.contact_text || S.seeking || "")}</p></div>
    ${(S.areas || []).length ? `<ul class="areas">${S.areas.map((x) => `<li><a href="#work" data-area="${esc(areaCategory(x))}">${esc(x)}</a></li>`).join("")}</ul>` : ""}
    <div class="contact-grid">
      <div>
        <a class="big-mail" href="mailto:${esc(S.email)}">${esc(S.email)}</a> <button class="copy" type="button" data-copy="${esc(S.email)}">Copy</button>
        <p class="share-line"><button class="btn line share-site" type="button">${ICON.share}<span>Share this portfolio</span></button></p>
      </div>
      <dl>
        ${S.email_personal ? `<dt>Personal</dt><dd><a href="mailto:${esc(S.email_personal)}">${esc(S.email_personal)}</a></dd>` : ""}
        ${gh ? `<dt>Code</dt><dd><a href="${esc(gh)}">github.com/${esc(S.github)}</a></dd>` : ""}
        <dt>CV</dt><dd>${D.cv_pdf ? `<a href="${esc(D.cv_pdf)}">PDF</a> or ` : ""}<a href="cv.html">read online</a></dd>
        <dt>Based in</dt><dd>${esc(S.location || "")}</dd>
      </dl>
    </div>
  </div></section>`;
}
// "Geodesy" and "GNSS" open the projects of "Geodesy and GNSS", "Earth observation" those of "Remote sensing"
function areaCategory(name) {
  const cats = [...new Set(D.projects.map((p) => p.category))], n = name.toLowerCase();
  return cats.find((c) => c.toLowerCase().includes(n)) || (/earth/.test(n) && cats.find((c) => /remote/i.test(c))) || "";
}
function wireContact() {
  $$("#contact [data-area]").forEach((l) => l.addEventListener("click", () => { const b = $$("#work .filters button").find((x) => x.dataset.cat === l.dataset.area); if (b) b.click(); }));
  const b = $("#contact .copy");
  if (b) copyButton(b, b.dataset.copy);
  const s = $("#contact .share-site");
  if (s) s.addEventListener("click", () => share({ url: publicUrl(""), title: `${S.name} — portfolio`, text: S.statement }));
}
