// O lugar: transforma o mapa de letras numa cidade à noite, com neve. Só desenho; o que barra e o que não barra está em mapas.js.
import * as T from "../../comum/tres/three.min.js?v=4ee0696329";
import { FOLGA } from "./luzes.js?v=4ee0696329";

const semente = (a, b) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };
const TIJOLO = [[0.36, 0.13, 0.08], [0.3, 0.11, 0.09], [0.42, 0.2, 0.11], [0.24, 0.1, 0.09]], CONCRETO = [[0.13, 0.16, 0.25], [0.17, 0.19, 0.27], [0.1, 0.13, 0.21]], CARRO = [[0.75, 0.05, 0.07], [0.06, 0.22, 0.62], [0.85, 0.5, 0.05], [0.08, 0.45, 0.3], [0.7, 0.2, 0.45]];
export const ALTO = 3.1; // altura dos muros do mapa

/** Os postes: encostados nas paredes, longe uns dos outros e sem ficar no meio do caminho. */
export function postes(L) {
  const eh = (x, z, s) => x >= 0 && z >= 0 && x < L.W && z < L.H && s.includes(L.g[z * L.W + x]), l = [], longe = (x, z, d) => l.every((p) => Math.hypot(p[0] - x, p[1] - z) > d) && Math.hypot(L.bx - x, L.bz - z) > 5;
  for (const d of [11, 8]) for (let k = 0; k < L.W * L.H; k++) { const c = (k * 197) % (L.W * L.H), x = c % L.W, z = (c / L.W) | 0; if (!eh(x, z, ".,") || l.length >= 20) continue; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (eh(x + a, z + b, "#")) { const X = x * 2 + 1 + a * 0.86, Z = z * 2 + 1 + b * 0.86; if (longe(X, Z, d)) l.push([X, Z]); break; } }
  for (const [x, z] of [[0.3, 0.3], [L.larg - 0.3, 0.3], [0.3, L.fundo - 0.3], [L.larg - 0.3, L.fundo - 0.3], [L.larg / 2, 0.3], [L.larg / 2, L.fundo - 0.3], [0.3, L.fundo / 2], [L.larg - 0.3, L.fundo / 2]]) if (longe(x, z, 8)) l.push([x, z]);
  return l;
}
export function mapaDeLuz(L, l) {
  const n = 160, d = new Uint8Array(n * n * 4), w = (L.larg + FOLGA * 2) / n, a = (L.fundo + FOLGA * 2) / n, todos = [...l.map((p) => [...p, 1]), [L.bx, L.bz, 0.9]]; // o bolo também ilumina
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const x = (i + 0.5) * w - FOLGA, z = (j + 0.5) * a - FOLGA; let s = 0; for (const [p, q, f] of todos) { const r = (x - p) ** 2 + (z - q) ** 2, k = Math.max(0, 1 - r / 121); s += (f * k * k * 9) / (r + 9); } d[(j * n + i) * 4] = Math.min(255, s * 235); d[(j * n + i) * 4 + 3] = 255; }
  const t = new T.DataTexture(d, n, n); t.minFilter = t.magFilter = T.LinearFilter; t.needsUpdate = true; return t;
}
/** As caixas da cidade: [x0, y0, z0, x1, y1, z1, material, r, g, b, extra]. */
export function caixas(L, luz, tv) {
  const { W, H, g } = L, b = [], ja = new Set(), eh = (x, z, ch) => x >= 0 && z >= 0 && x < W && z < H && g[z * W + x] === ch, livre = (x, z, ch) => eh(x, z, ch) && !ja.has(z * W + x), poe = (x0, y0, z0, x1, y1, z1, m, c, e = 0) => b.push([x0, y0, z0, x1, y1, z1, m, ...c, e]);
  for (let z = 0; z < H; z++) for (let x = 0; x < W; x++) if (livre(x, z, "#")) { let n = 1, d = 1; while (livre(x + n, z, "#")) n++; if (n === 1) while (livre(x, z + d, "#") && !eh(x + 1, z + d, "#")) d++; for (let p = 0; p < n; p++) for (let q = 0; q < d; q++) ja.add((z + q) * W + x + p); const s = semente(x, z), c = s < 0.72 ? TIJOLO[(s * 5.5) | 0] : CONCRETO[(s * 30) % 3 | 0]; poe(x * 2, 0, z * 2, (x + n) * 2, ALTO, (z + d) * 2, 2, c, ((s * 900) | 0) + 0.4); }
  const carro = (x, z, dx, dz, s) => { const c = CARRO[(s * 5) | 0], a = dx > dz, f = (p0, y0, q0, p1, y1, q1, m, k) => (a ? poe(x + p0 * dx, y0, z + q0 * dz, x + p1 * dx, y1, z + q1 * dz, m, k) : poe(x + q0 * dx, y0, z + p0 * dz, x + q1 * dx, y1, z + p1 * dz, m, k)); f(0.02, 0.28, 0.08, 0.98, 0.8, 0.92, 4, c); f(0.24, 0.8, 0.14, 0.8, 1.28, 0.86, 9, [0.03, 0.04, 0.06]); f(0.27, 1.28, 0.12, 0.77, 1.36, 0.88, 4, c); for (const p of [0.14, 0.74]) f(p, 0, 0.05, p + 0.12, 0.42, 0.95, 5, [0.03, 0.03, 0.035]); for (const q of [0.14, 0.72]) { f(0, 0.5, q, 0.025, 0.66, q + 0.14, 5, [0.9, 0.85, 0.6]); f(0.975, 0.5, q, 1, 0.66, q + 0.14, 5, [0.6, 0.03, 0.03]); } };
  for (let z = 0; z < H; z++) for (let x = 0; x < W; x++) if (livre(x, z, "o")) { const s = semente(x, z + 9), usa = (...l) => l.forEach(([p, q]) => ja.add((z + q) * W + x + p)); if (livre(x + 1, z, "o") && livre(x, z + 1, "o") && livre(x + 1, z + 1, "o")) { usa([0, 0], [1, 0], [0, 1], [1, 1]); carro(x * 2 + 0.1, z * 2 + 0.05, 3.8, 1.85, s); carro(x * 2 + 0.1, z * 2 + 2.1, 3.8, 1.85, semente(z, x)); } else if (livre(x + 1, z, "o")) { usa([0, 0], [1, 0]); carro(x * 2 + 0.05, z * 2 + 0.08, 3.9, 1.84, s); } else if (livre(x, z + 1, "o")) { usa([0, 0], [0, 1]); carro(x * 2 + 0.08, z * 2 + 0.05, 1.84, 3.9, s); } else { usa([0, 0]); const m = [0.42, 0.25, 0.12]; poe(x * 2 + 0.1, 0, z * 2 + 0.15, x * 2 + 1.25, 1.15, z * 2 + 1.3, 14, m); poe(x * 2 + 0.95, 0, z * 2 + 0.95, x * 2 + 1.9, 0.9, z * 2 + 1.9, 14, [0.36, 0.2, 0.1]); if (s > 0.5) poe(x * 2 + 0.3, 1.15, z * 2 + 0.35, x * 2 + 1, 1.75, z * 2 + 1, 14, [0.5, 0.3, 0.14]); } }
  for (const [x, z] of luz) { poe(x - 0.055, 0, z - 0.055, x + 0.055, 4, z + 0.055, 10, [1, 1, 1]); poe(x - 0.14, 0, z - 0.14, x + 0.14, 0.35, z + 0.14, 10, [1, 1, 1]); poe(x - 0.17, 4, z - 0.17, x + 0.17, 4.3, z + 0.17, 12, [1, 1, 1]); poe(x - 0.23, 4.3, z - 0.23, x + 0.23, 4.4, z + 0.23, 10, [1, 1, 1]); }
  // os prédios em volta: uma rua, a primeira fileira e outra mais alta atrás
  for (const [fora, min, vai] of [[4, 9, 15], [18, 18, 30]]) for (const lado of [0, 1, 2, 3]) { if (tv && lado === 1) continue; const comp = (lado < 2 ? L.larg : L.fundo) + fora * 2; let p = -fora; for (let k = 0; p < comp - fora; k++) { const s = semente(k + lado * 31, fora), w = 8 + Math.floor(s * 4) * 2, h = (tv ? 0.5 : 1) * Math.round((min + semente(k, lado + fora) * vai) / 3) * 3 + 0.02, c = s < 0.5 ? TIJOLO[(s * 8) | 0] : CONCRETO[(s * 30) % 3 | 0], e = ((s * 900) | 0) + 0.25 + semente(k, fora + 5) * 0.3, a = lado === 0 || lado === 2 ? -fora - 12 : (lado === 1 ? L.fundo : L.larg) + fora, o = a + 12; if (lado < 2) poe(p, 0, a, p + w, h, o, 1, c, e); else poe(a, 0, p, o, h, p + w, 1, c, e); p += w + (k % 3 === 2 ? 3 : 0); } }
  return b;
}
export function malhaDeCaixas(b) {
  const g = new T.InstancedBufferGeometry(), c = new T.BoxGeometry(1, 1, 1); g.index = c.index; g.setAttribute("position", c.attributes.position); g.setAttribute("normal", c.attributes.normal); const de = (i, n) => new T.InstancedBufferAttribute(Float32Array.from(b.flatMap((q) => q.slice(i, i + n))), n);
  g.setAttribute("iMin", de(0, 3)); g.setAttribute("iMax", de(3, 4)); g.setAttribute("iCor", de(7, 4)); g.instanceCount = b.length; return g;
}
/** Duas texturas do chão: o que é cada casa (rua, praça, gelo) e a proximidade das paredes. */
export function texturasDoChao(L) {
  const q = 8, w = L.W * q, a = L.H * q, d = new Uint8Array(w * a * 4), s = new Uint8Array(L.W * L.H * 4), tipo = (x, z) => { const ch = L.g[z * L.W + x]; if (ch === "~") return 2; if (".BJ".includes(ch)) return 1; if (ch === ",") return 0; let p = 0, r = 0; for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const k = x + i < 0 || x + i >= L.W ? "" : L.g[(z + j) * L.W + x + i] ?? ""; if (k && ".BJ".includes(k)) p++; else if (k === ",") r++; } return p > r ? 1 : 0; };
  for (let z = 0; z < a; z++) for (let x = 0; x < w; x++) { const t = tipo((x / q) | 0, (z / q) | 0), k = (z * w + x) * 4; d[k + t] = 255; d[k + 3] = 255; } for (let c = 0; c < L.W * L.H; c++) { s[c * 4] = "#o".includes(L.g[c]) ? 255 : 0; s[c * 4 + 3] = 255; }
  const faz = (v, x, z) => { const t = new T.DataTexture(v, x, z); t.minFilter = t.magFilter = T.LinearFilter; t.needsUpdate = true; return t; }; return [faz(d, w, a), faz(s, L.W, L.H)];
}
