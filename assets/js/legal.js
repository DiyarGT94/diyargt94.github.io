// The privacy page only needs the header, the footer and the contact address.
import { chrome, S, $$ } from "./common.js";
chrome("legal");
$$("[data-email]").forEach((e) => { if (S.email) { e.innerHTML = `<a href="mailto:${S.email}">${S.email}</a>`; } });
