// The automation of a project, drawn as a transit line: one station per topic, in the order the code runs them.
// Content comes from the project's front matter (automation, automation_text, automation_command).
import { esc, $, $$ } from "./common.js";

const PLAY = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5.5v13l10.5-6.5z"/></svg>';
const STOP = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="7" y="7" width="10" height="10" rx="1.5"/></svg>';

export function mount(el, p) {
  const A = p.automation, items = A.items, n = items.length;
  let at = -1, timer = 0;
  const has = new Set((p.code || []).map((c) => c.path));
  el.innerHTML = `<h2 class="block-title" id="tl-h">Automation</h2>
    <section class="tl-card" aria-labelledby="tl-h" style="--n:${n}">
      <div class="tl-head"><p>${esc(A.text)}</p>
        <div class="tl-cmd">${A.command ? `<code>${esc(A.command)}</code>` : ""}<button type="button" class="btn green tl-play">${PLAY}<span>Play<em> the run</em></span></button></div></div>
      <div class="tl-map"><span class="tl-rail" aria-hidden="true"><i></i></span><span class="tl-car" aria-hidden="true"></span>
        <div class="tl-stops" role="tablist" aria-labelledby="tl-h">${items.map((t, i) => `<button type="button" role="tab" id="tl-t${i}" aria-controls="tl-p" aria-selected="false" tabindex="-1"><b>${i + 1}</b><span>${esc(t.title)}</span></button>`).join("")}</div></div>
      <div class="tl-panel" id="tl-p" role="tabpanel" aria-live="polite"></div>
    </section>`;
  const card = $(".tl-card", el), tabs = $$(".tl-stops button", el), panel = $(".tl-panel", el), play = $(".tl-play", el);

  function show(i, focus) {
    if (i === at) return;
    at = i;
    const t = items[i], cut = t.result.indexOf(": "), big = cut > 0 ? t.result.slice(0, cut) : t.result, small = cut > 0 ? t.result.slice(cut + 2) : "";
    card.style.setProperty("--at", i);
    tabs.forEach((b, k) => { b.setAttribute("aria-selected", String(k === i)); b.tabIndex = k === i ? 0 : -1; b.classList.toggle("done", k < i); });
    panel.setAttribute("aria-labelledby", "tl-t" + i);
    panel.innerHTML = `<div class="tl-text"><h3>${esc(t.title)}</h3><p>${esc(t.text)}</p>
        ${big ? `<p class="tl-result"><strong>${esc(big)}</strong>${small ? `<span>${esc(small)}</span>` : ""}</p>` : ""}
        ${has.has(t.file) ? `<button type="button" class="tl-file">${esc(t.file)}</button>` : t.file ? `<code class="tl-file">${esc(t.file)}</code>` : ""}</div>
      ${t.image ? `<figure><img src="${esc(t.image)}" alt="${esc(t.title)}: ${esc(t.result.replace(": ", " "))}"></figure>` : ""}`;
    panel.classList.toggle("noimg", !t.image);
    $("button.tl-file", panel)?.addEventListener("click", () => document.dispatchEvent(new CustomEvent("gt94:code", { detail: t.file })));
    if (focus) tabs[i].focus();
  }
  function stop() {
    clearTimeout(timer); timer = 0;
    play.innerHTML = `${PLAY}<span>Play<em> the run</em></span>`; card.classList.remove("running");
  }
  function run() {
    items.forEach((t) => { if (t.image) new Image().src = t.image; });
    play.innerHTML = `${STOP}<span>Stop</span>`; card.classList.add("running");
    let i = 0; at = -1; show(0);
    const next = () => { if (++i >= n) return stop(); show(i); timer = setTimeout(next, i === n - 1 ? 900 : 2100); };
    timer = setTimeout(next, 2100);
  }
  tabs.forEach((b, i) => b.addEventListener("click", () => { stop(); show(i); }));
  $(".tl-stops", el).addEventListener("keydown", (e) => {
    const to = { ArrowRight: at + 1, ArrowDown: at + 1, ArrowLeft: at - 1, ArrowUp: at - 1, Home: 0, End: n - 1 }[e.key];
    if (to === undefined) return;
    e.preventDefault(); stop(); show(Math.max(0, Math.min(n - 1, to)), true);
  });
  play.addEventListener("click", () => (timer ? stop() : run()));
  show(0);
}
