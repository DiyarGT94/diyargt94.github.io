import { D, S, $, esc, month, period, chrome } from "./common.js";

// The CV is generated from the same data as the website.
// Add ?phone=+90... to the address when you print the version you send privately;
// the phone number is never stored in the public files. ?photo=<address> adds a photograph in the same way.
chrome("cv");
const main = $("#main");
const params = new URLSearchParams(location.search);
const own = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname);   // only on the owner's computer: a link cannot put words on the public page
const phone = own && params.get("phone"), photo = own && params.get("photo");

if (!D) {
  main.innerHTML = `<p class="wrap empty">The site data is missing. Run <code>python3 scripts/build.py</code>.</p>`;
} else {
  render();
}

function siteUrl() {
  const live = location.protocol.startsWith("http") && !/^(localhost|127\.|0\.0\.0\.0|\[::1\])/.test(location.hostname);
  return live ? location.origin + location.pathname.replace(/cv\.html$/, "") : S.site_url || "";
}

function render() {
  const cv = S.cv || {};
  const url = siteUrl();
  const shortUrl = url.replace(/^https?:\/\//, "").replace(/\/$/, "");
  const projects = D.projects.filter((p) => p.cv && p.cv.length);
  const sec = (key) => projects.filter((p) => (p.cv_section || "projects") === key)
    .sort((a, b) => (a.cv_order || 99) - (b.cv_order || 99));
  const item = (p) => `<div class="cv-item"><div class="d">${period(p.date, p.end)}</div><div>
      <h3>${esc(p.cv_title || p.title)}</h3>
      <div class="sub">${esc(p.cv_sub || [p.course, p.team && !/^individual/i.test(p.team) ? p.team.split("—")[0].trim() : "", p.role].filter(Boolean).join(", "))}</div>
      <ul>${p.cv.map((b) => `<li>${esc(b)}</li>`).join("")}</ul></div></div>`;

  // one line per credential group; long single-issuer groups are condensed
  const groups = [...new Set((D.certificates || []).map((c) => c.group))];
  const certs = groups.map((g) => {
    const list = D.certificates.filter((c) => c.group === g);
    const issuers = [...new Set(list.map((c) => c.issuer))];
    const years = [...new Set(list.map((c) => (c.date || "").slice(0, 4)).filter(Boolean))].sort();
    const body = list.length > 3 && issuers.length === 1
      ? `${esc(issuers[0])} — ${list.length} training programmes${years.length ? ` (${years.length > 1 ? `${years[0]}–${years[years.length - 1]}` : years[0]})` : ""}`
      : issuers.map((iss) => {
          const cs = list.filter((c) => c.issuer === iss);
          const ds = [...new Set(cs.map((c) => c.date).filter(Boolean))].sort();
          return `${cs.map((c) => esc(c.title)).join(", ")}${iss ? `, ${esc(iss.split(",")[0])}` : ""}${ds.length ? ` (${ds.map(month).join(", ")})` : ""}`;
        }).join("; ");
    return `<dt>${esc(list[0].group_title)}</dt><dd>${body}</dd>`;
  }).join("");
  const skills = ((cv.skills && cv.skills.length ? cv.skills : S.skills) || []).map((s) => `<dt>${esc(s.area)}</dt><dd>${esc(s.text)}</dd>`).join("");
  const langs = (Array.isArray(cv.languages) ? cv.languages : S.languages || []).map(([l, v]) => `<dt>${esc(l)}</dt><dd>${esc(v)}</dd>`).join("");
  const part = (title, body) => (body ? `<section class="cv-sec"><h2>${title}</h2>${body}</section>` : "");
  const list = (key) => sec(key).map(item).join("");
  const text = (t) => (t ? `<p>${esc(t)}</p>` : "");
  const line = [
    `<a href="mailto:${esc(S.email)}">${esc(S.email)}</a>`,
    S.email_personal ? `<a href="mailto:${esc(S.email_personal)}">${esc(S.email_personal)}</a>` : "",
    phone ? esc(phone) : "",
    shortUrl ? `<a href="${esc(url)}">${esc(shortUrl)}</a>` : "",
    S.github ? `<a href="https://github.com/${esc(S.github)}">github.com/${esc(S.github)}</a>` : "",
    esc(S.location || ""),
  ].filter(Boolean).map((x) => `<li>${x}</li>`).join("");

  main.innerHTML = `
  <div class="cv-toolbar">
    ${D.cv_pdf ? `<a class="btn green" href="${esc(D.cv_pdf)}">Download PDF</a>` : ""}
    <button class="btn line cv-print" type="button">Print</button>
  </div>
  <article class="cv-sheet" aria-label="Curriculum vitae">
    <header class="cv-head${photo ? " has-photo" : ""}">
      ${photo ? `<img class="cv-photo" src="${esc(photo)}" alt="">` : ""}
      <div>
        <h1>${esc(S.name)}</h1>
        <p class="tag">${esc(cv.tagline || S.headline)}</p>
        <ul class="contact-line">${line}</ul>
      </div>
      <div class="cv-qr" id="cv-qr"></div>
    </header>
    <div class="cv-body">
      <div class="cv-main">
        ${part("Profile", text(cv.profile))}
        ${part("Experience", list("experience"))}
        ${part("Field projects led", list("leadership"))}
        ${part("Presentations and recognition", list("recognition"))}
        ${part("Graduation thesis", list("thesis"))}
        ${part("Selected projects", list("projects"))}
      </div>
      <aside class="cv-side">
        ${part("Education", (S.education || []).map((e) => `<dl><dt>${esc(e.degree)}</dt><dd>${esc(e.school)}<br>${esc(e.period)}</dd></dl>`).join(""))}
        ${part("Skills and tools", skills && `<dl>${skills}</dl>`)}
        ${part("Languages", langs && `<dl>${langs}</dl>`)}
        ${part("Certificates and licences", certs && `<dl>${certs}</dl>`)}
        ${part("Volunteering", text(cv.volunteering))}
        ${part("Interests", text(cv.interests || S.beyond))}
        ${part("Mobility", text(cv.mobility))}
        ${part("References", text(cv.references))}
      </aside>
    </div>
  </article>`;

  $(".cv-print").addEventListener("click", () => window.print());

  // QR code that points to the live site
  if (window.qrcode && url) {
    const qr = window.qrcode(0, "M");
    qr.addData(url);
    qr.make();
    $("#cv-qr").innerHTML = qr.createSvgTag({ cellSize: 3, margin: 0, scalable: true }) + `<div>Portfolio with all files</div>`;
    const svg = $("#cv-qr svg");
    if (svg) { svg.querySelectorAll("path,rect").forEach((n) => { if ((n.getAttribute("fill") || "").toLowerCase() === "black") n.setAttribute("fill", "#0d2226"); }); }
  }
}
