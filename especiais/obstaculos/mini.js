// A miniatura de um percurso: 100 fotos em quatro folhas de 5 por 5, feitas por `ferramentas/provar-obstaculos.ts minis`.
import { h } from "../../comum/h.js?v=54c78d4f9d";
export function mini(id) { const n = id - 1, f = (n / 25) | 0, q = n % 25; const e = h("i", { class: "obs-mini", "aria-hidden": "true" }); e.style.backgroundImage = `url("${new URL(`./minis${f + 1}.webp`, import.meta.url).href}")`; e.style.backgroundPosition = `${(q % 5) * 25}% ${((q / 5) | 0) * 25}%`; return e; }
