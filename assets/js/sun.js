// Sun and shadow at the pilot building of the thesis (section 3.5): NOAA solar position equations,
// elevation without refraction, shadow of a vertical edge on level ground L = h / tan(elevation).
const LAT = 41.10, LON = 29.02, H = 14.176, YEAR = 2027, TZ = 3; // Türkiye keeps UTC+3 all year
const R = Math.PI / 180;

export function sunAt(day, hour) {
  const ms = Date.UTC(YEAR, 0, 1) + (day - 1) * 864e5 + (hour - TZ) * 36e5;
  const T = (ms / 864e5 + 2440587.5 - 2451545) / 36525;
  const L0 = (280.46646 + T * (36000.76983 + T * 0.0003032)) % 360;
  const M = 357.52911 + T * (35999.05029 - 0.0001537 * T);
  const e = 0.016708634 - T * (0.000042037 + 0.0000001267 * T);
  const C = Math.sin(M * R) * (1.914602 - T * (0.004817 + 0.000014 * T)) + Math.sin(2 * M * R) * (0.019993 - 0.000101 * T) + Math.sin(3 * M * R) * 0.000289;
  const om = 125.04 - 1934.136 * T;
  const lam = L0 + C - 0.00569 - 0.00478 * Math.sin(om * R);
  const eps = 23 + (26 + (21.448 - T * (46.815 + T * (0.00059 - T * 0.001813))) / 60) / 60 + 0.00256 * Math.cos(om * R);
  const dec = Math.asin(Math.sin(eps * R) * Math.sin(lam * R));
  const y = Math.tan((eps / 2) * R) ** 2;
  const eot = (4 / R) * (y * Math.sin(2 * L0 * R) - 2 * e * Math.sin(M * R) + 4 * e * y * Math.sin(M * R) * Math.cos(2 * L0 * R) - 0.5 * y * y * Math.sin(4 * L0 * R) - 1.25 * e * e * Math.sin(2 * M * R));
  const tst = (hour - TZ) * 60 + eot + 4 * LON;
  const ha = (tst / 4 - 180) * R, la = LAT * R;
  const el = Math.asin(Math.sin(la) * Math.sin(dec) + Math.cos(la) * Math.cos(dec) * Math.cos(ha));
  const az = Math.atan2(-Math.sin(ha), Math.tan(dec) * Math.cos(la) - Math.sin(la) * Math.cos(ha));
  return { el: el / R, az: (az / R + 360) % 360, noon: TZ + (720 - 4 * LON - eot) / 60 };
}
const dayDate = (d) => new Date(Date.UTC(YEAR, 0, 1) + (d - 1) * 864e5);
const fmtDay = (d) => dayDate(d).toLocaleDateString("en-GB", { day: "numeric", month: "long", timeZone: "UTC" });
const fmtH = (h) => { const m = Math.round(h * 60); return `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`; };
const COMPASS = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"];

export function mount(el) {
  if (!el) return;
  el.innerHTML = `<h2 class="block-title">Try it: sun and shadow at the pilot building</h2>
  <div class="sun-card">
    <div class="sun-plots"><svg class="sun-day" viewBox="0 0 460 270" role="img" aria-label="Sun elevation through the day"></svg>
      <svg class="sun-sec" viewBox="0 0 460 270" role="img" aria-label="Section through the facade with its shadow"></svg></div>
    <div class="sun-panel">
      <div class="sun-pre" role="group" aria-label="Dates"><button type="button" data-d="79">20 March</button><button type="button" data-d="172">21 June</button><button type="button" data-d="355">21 December</button></div>
      <label>Date <output class="o-day"></output><input type="range" min="1" max="365" step="1" class="i-day"></label>
      <label>Local time <output class="o-h"></output><input type="range" min="4" max="21.5" step="0.0166667" class="i-h"></label>
      <dl class="sun-read"><div><dt>Sun elevation</dt><dd class="r-el"></dd></div><div><dt>Direction</dt><dd class="r-az"></dd></div><div><dt>Shadow on level ground</dt><dd class="r-sh"></dd></div><div><dt>Solar noon</dt><dd class="r-no"></dd></div></dl>
      <p class="sun-flight"></p>
    </div>
  </div>
  <p class="note-small">Computed in your browser for 41.10° N, 29.02° E with the NOAA solar equations, for the 14.176 m facade measured in the thesis. The ground is taken as level and nothing else casts a shadow.</p>`;
  const $ = (q) => el.querySelector(q);
  const day = $(".i-day"), hour = $(".i-h");
  const X = (h) => 44 + ((h - 4) / 18) * 400, Y = (a) => 228 - (Math.max(-6, a) / 80) * 200;
  const curve = (d) => { let s = ""; for (let h = 4; h <= 22.001; h += 0.125) { const a = sunAt(d, h).el; if (a > -0.8) s += `${s ? "L" : "M"}${X(h).toFixed(1)} ${Y(Math.max(0, a)).toFixed(1)}`; } return s; };
  const ref = [[79, "20 March"], [172, "21 June"], [355, "21 December"]].map(([d]) => `<path d="${curve(d)}" class="ref"/>`).join("");
  const axes = [0, 20, 40, 60, 80].map((a) => `<path d="M44 ${Y(a)}H444" class="grid"/><text x="37" y="${Y(a) + 4}" text-anchor="end">${a}°</text>`).join("") +
    [6, 9, 12, 15, 18, 21].map((h) => `<text x="${X(h)}" y="246" text-anchor="middle">${String(h).padStart(2, "0")}:00</text>`).join("");

  function draw() {
    const d = +day.value, h = +hour.value, s = sunAt(d, h), up = s.el > 0;
    const L = up ? H / Math.tan(s.el * R) : Infinity;
    $(".sun-day").innerHTML = `${axes}<path d="M44 ${Y(30)}H444" class="limit"/><text x="48" y="${Y(30) - 6}" class="lim">30° limit for photo flights</text>${ref}
      <path d="${curve(d)}" class="cur"/>${s.el > -0.8 ? `<circle cx="${X(h)}" cy="${Y(Math.max(0, s.el))}" r="7.5" class="sun"/>` : ""}
      <text x="44" y="264" class="ttl">Elevation through the day, local time</text>`;
    // section: the facade stands on level ground at x = 0 and the shadow runs to the right, 0 to 60 m
    const k = 5.6, x0 = 92, g = 214, top = g - H * k, xs = x0 + Math.min(L, 62) * k;
    const rx = up ? Math.min(L, 62) * k : 0, off = up && L > 62;
    const dx = Math.cos(s.el * R), dy = Math.sin(s.el * R), back = Math.min(86 / Math.max(dx, 0.2), 120 / Math.max(dy, 0.12), 150);
    $(".sun-sec").innerHTML = `<rect x="${x0 - 46}" y="${top}" width="46" height="${H * k}" class="bld"/>
      ${[1, 2, 3].map((i) => `<path d="M${x0 - 46} ${g - (H * k * i) / 4}H${x0}" class="slab"/>`).join("")}
      <path d="M8 ${g}H452" class="ground"/>
      ${up ? `<path d="M${x0} ${top}L${off ? 452 : xs} ${off ? top + (452 - x0) * Math.tan(s.el * R) : g}V${g}H${x0}Z" class="shade"/>
        <path d="M${x0 - dx * back} ${top - dy * back}L${off ? 452 : xs} ${off ? top + (452 - x0) * Math.tan(s.el * R) : g}" class="ray"/>
        <circle cx="${x0 - dx * back}" cy="${top - dy * back}" r="9" class="sun"/>
        <path d="M${x0} ${g + 14}H${off ? 452 : xs}M${x0} ${g + 9}v10${off ? "" : `M${xs} ${g + 9}v10`}" class="dim"/>
        <text x="${Math.max(x0 + 6, Math.min((x0 + (off ? 452 : xs)) / 2, 400))}" y="${g + 32}" text-anchor="${rx < 60 ? "start" : "middle"}" class="val">${off ? `${L > 999 ? "more than 1 km" : L.toFixed(0) + " m, beyond the drawing"}` : L.toFixed(1) + " m"}</text>` : `<text x="${x0 + 30}" y="${top + 30}" class="val">The sun is below the horizon</text>`}
      <text x="${x0 - 52}" y="${(top + g) / 2 + 4}" text-anchor="end" class="val">14.18 m</text>
      <text x="8" y="264" class="ttl">Facade and its shadow, seen along the wall</text>`;
    $(".o-day").textContent = fmtDay(d); $(".o-h").textContent = fmtH(h);
    $(".r-el").textContent = up ? `${s.el.toFixed(1)}°` : "below the horizon";
    $(".r-az").textContent = up ? `${s.az.toFixed(0)}° ${COMPASS[Math.round(s.az / 45) % 8]}` : "—";
    $(".r-sh").textContent = up ? (L > 999 ? "over 1 km" : `${L.toFixed(1)} m`) : "—";
    $(".r-no").textContent = fmtH(s.noon);
    const mo = dayDate(d).getUTCMonth() + 1, season = mo >= 4 && mo <= 10, near = Math.abs(h - s.noon) <= 2, high = s.el > 30;
    const why = [!season && "outside the April–October season", !near && "more than about two hours from noon", !high && "sun not above 30°"].filter(Boolean);
    const f = $(".sun-flight"); f.classList.toggle("ok", !why.length);
    f.textContent = why.length ? `Photo flight: no — ${why.join(", ")}.` : "Photo flight: yes — season, time of day and sun height all fit the regulation.";
    el.querySelectorAll(".sun-pre button").forEach((b) => b.setAttribute("aria-pressed", String(+b.dataset.d === d)));
  }
  day.addEventListener("input", draw); hour.addEventListener("input", draw);
  el.querySelectorAll(".sun-pre button").forEach((b) => b.addEventListener("click", () => { day.value = b.dataset.d; hour.value = sunAt(+b.dataset.d, 12).noon; draw(); }));
  day.value = 172; hour.value = sunAt(172, 12).noon; draw();
}
