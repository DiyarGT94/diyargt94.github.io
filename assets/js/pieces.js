// The piece gallery of the chess app, shown on its project page: the same models the app plays with.
// Nothing is loaded until the section comes near the screen (three.js and the models, about 200 KB compressed).
const BASE = "apps/hamle/";
let ready;
function load() {
  return ready || (ready = new Promise((ok, no) => {
    const css = Object.assign(document.createElement("link"), { rel: "stylesheet", href: BASE + "css/gallery.css" });
    const js = Object.assign(document.createElement("script"), { src: BASE + "dist/pieces.js", onload: () => ok(window.HamlePieces), onerror: no });
    document.head.append(css, js);
  }));
}

export function mount(el) {
  el.innerHTML = `<h2 class="block-title">The pieces</h2><div class="pieces-card" aria-busy="true"></div>`;
  const card = el.querySelector(".pieces-card");
  const go = () => load().then((h) => {
    card.removeAttribute("aria-busy");
    h.mount(card, { lang: "en", set: "landmarks", foot: `<a class="pg-link" href="${BASE}#/gallery">Open in Hamle</a>` });
  }).catch(() => { el.remove(); });
  const io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { io.disconnect(); go(); } }, { rootMargin: "400px" });
  io.observe(card);
}
