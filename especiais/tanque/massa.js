// Massinha de verdade em 2D: cada peça é um relevo (altura por ponto) iluminado uma vez e guardado como figura. Desenhar depois é só colar.
import { CANHOES } from "./canhoes.js?v=e68027fb61";
import { BLOCOS } from "./motor.js?v=e68027fb61";

export const novaTela = (w, a = w) => { const c = document.createElement("canvas"); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(a)); return c; };
const rgb = (c) => { const n = parseInt(c.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };
export const clarear = (c, f) => { const [r, g, b] = rgb(c).map((v) => Math.round(f > 0 ? v + (255 - v) * f : v * (1 + f))); return `rgb(${r},${g},${b})`; };
// Ruído liso, para a mão de quem amassou.
const GR = new Float32Array(64 * 64); { let s = 7; for (let i = 0; i < GR.length; i++) { s = Math.imul(s ^ (s >>> 13), 0x5bd1e995) + 0x6d2b79f5; GR[i] = ((s >>> 8) & 65535) / 65535; } }
export function ruido(x, y) { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v), g = (p, q) => GR[(p & 63) + (q & 63) * 64]; return (g(i, j) * (1 - a) + g(i + 1, j) * a) * (1 - b) + (g(i, j + 1) * (1 - a) + g(i + 1, j + 1) * a) * b; }

/** Assa uma peça. forma(x, y): distância até a borda, negativa dentro, em unidades do jogo. borda: quão gordinho é o canto. gira: a luz vem de cima, para a peça poder girar sem a luz girar junto. */
function assar(meia, escala, cor, forma, { borda = 9, gira = false, digital = 1, semente = 1, alto = 1 } = {}) {
  const n = Math.ceil(meia * 2 * escala), c = novaTela(n), x = c.getContext("2d"), im = x.createImageData(n, n), d = im.data, H = new Float32Array(n * n), D = new Float32Array(n * n), base = rgb(cor);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const u = (i + 0.5) / escala - meia, v = (j + 0.5) / escala - meia, k = j * n + i, q = forma(u, v) + (ruido(u * 0.09 + semente * 3.7, v * 0.09 + semente) - 0.5) * 1.6; D[k] = q; if (q > 0) continue;
    const t = Math.min(1, -q / borda); H[k] = Math.sqrt(1 - (1 - t) * (1 - t)) * borda * alto + (ruido(u * 0.17 + semente, v * 0.17) - 0.5) * 2.1 * digital;
    if (digital) { const fx = u - meia * 0.12, fy = v + meia * 0.1, r = Math.sqrt(fx * fx * 1.5 + fy * fy + fx * fy * 0.5), z = meia * 0.42; if (r < z) H[k] += Math.sin(r * 2.1 + ruido(u * 0.12, v * 0.12) * 5) * 0.22 * digital * (1 - r / z); } // a digital de um dedo
  }
  const [lx, ly, lz] = gira ? [0, 0, 1] : [-0.46, -0.58, 0.67];
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const k = j * n + i, q = D[k]; if (q > 1 / escala) continue; const h = H[k], dx = ((i + 1 < n ? H[k + 1] : 0) - (i ? H[k - 1] : 0)) * 0.5 * escala, dy = ((j + 1 < n ? H[k + n] : 0) - (j ? H[k - n] : 0)) * 0.5 * escala, m = 1 / Math.sqrt(dx * dx + dy * dy + 1);
    const luz = Math.max(0, (-dx * lx - dy * ly + lz) * m), brilho = Math.max(0, luz - 0.93) * (gira ? 1.2 : 4.5), f = gira ? 0.42 + 0.62 * luz : 0.5 + 0.66 * luz; for (let t = 0; t < 3; t++) d[k * 4 + t] = Math.min(255, base[t] * f + brilho * 150 + (1 - luz) * [10, 4, 26][t]); d[k * 4 + 3] = 255 * Math.max(0, Math.min(1, 0.5 - q * escala)); void h;
  }
  x.putImageData(im, 0, 0); return c;
}
const disco = (r) => (x, y) => Math.sqrt(x * x + y * y) - r;
const caixa = (cx, cy, a, b, r) => (x, y) => { const dx = Math.abs(x - cx) - a + r, dy = Math.abs(y - cy) - b + r; return Math.sqrt(Math.max(dx, 0) ** 2 + Math.max(dy, 0) ** 2) + Math.min(Math.max(dx, dy), 0) - r; };
const poli = (n, r, canto, g0 = 0) => (x, y) => { const p = Math.PI / n; let a = Math.atan2(y, x) - g0; a = ((a % (2 * p)) + 2 * p) % (2 * p) - p; const d = Math.sqrt(x * x + y * y), ap = (r - canto) * Math.cos(p), qx = d * Math.cos(a) - ap, qy = Math.max(0, Math.abs(d * Math.sin(a)) - (r - canto) * Math.sin(p)); return qx > 0 ? Math.sqrt(qx * qx + qy * qy) - canto : qx - canto + (qy > 0 ? qy : 0); };
const flor = (r) => (x, y) => { const a = Math.atan2(y, x), d = Math.sqrt(x * x + y * y); return (d - r * (0.83 + 0.15 * Math.cos(a * 6))) * 0.85; };
const estrela = (n, r, f) => (x, y) => { const a = Math.atan2(y, x), d = Math.sqrt(x * x + y * y); return (d - r * (1 - f + f * Math.cos(a * n))) * 0.7; };

export const CORES_BLOCO = ["#ffc93d", "#ff7d6b", "#8a7bff"];
/** O armário de figuras: cada uma nasce na primeira vez que é pedida. `escala`: pontos por unidade do jogo. */
export class Massa {
  constructor(escala) { this.escala = Math.max(0.6, Math.min(2.4, escala)); this.guarda = new Map(); }
  pega(chave, faz) { let f = this.guarda.get(chave); if (!f) this.guarda.set(chave, (f = faz())); return f; }
  corpo(cor) { return this.pega("c" + cor, () => ({ m: 40, c: assar(40, this.escala * 1.1, cor, disco(36), { borda: 25, semente: cor.charCodeAt(2) }) })); } // raio 36
  chefe(cor) { return this.pega("g" + cor, () => ({ m: 120, c: assar(120, Math.min(1.4, this.escala), cor, estrela(9, 112, 0.05), { borda: 70, semente: 5 }) })); }
  canos(cl) { return this.pega("k" + cl, () => { const fs = CANHOES[cl].canos.map(([g, lado, comp, larg]) => { const a = (g * Math.PI) / 128, co = Math.cos(a), se = Math.sin(a), q = caixa(comp / 2, lado, comp / 2 + 1, larg / 2, 5), b = caixa(comp - 5, lado, 6, larg / 2 + 2.5, 4); return (x, y) => { const u = x * co + y * se, v = -x * se + y * co; return Math.min(q(u, v), b(u, v)); }; }); const m = Math.max(...CANHOES[cl].canos.map((c) => c[2] + c[3] / 2 + 6), 10); return { m, c: assar(m, this.escala, "#8f8aa6", (x, y) => { let d = 1e9; for (const f of fs) d = Math.min(d, f(x, y)); return d; }, { borda: 7, gira: true, digital: 0.5, semente: cl + 2 }) }; }); }
  rolo(cl) { return this.pega("r" + cl, () => ({ m: 44, c: assar(44, this.escala, "#77728f", cl === 30 ? estrela(12, 42, 0.09) : estrela(10, 40, 0.07), { borda: 8, gira: true, digital: 0.6, semente: cl }) })); }
  bloco(k, v) { return this.pega("b" + k + v, () => { const r = BLOCOS[k].r, m = r + 6; return { m, c: assar(m, this.escala, CORES_BLOCO[k], k === 0 ? poli(4, r * 1.22, 6, 0.3 + v * 0.45) : k === 1 ? poli(3, r * 1.32, 7, 0.2 + v * 0.9) : flor(r), { borda: k === 2 ? 20 : 10, semente: k * 7 + v }) }; }); }
  tiro(t, cor) { return this.pega("t" + t + cor, () => { const m = 34, r = 30; return { m, r, c: assar(m, this.escala * (t === 2 ? 0.9 : 0.6), cor, t === 1 ? estrela(7, r, 0.13) : t === 3 ? poli(3, r * 1.15, 9) : disco(r), { borda: t === 2 ? 11 : 24, gira: t === 3, semente: 9 + t, digital: t === 2 ? 0.4 : 1 }) }; }); }
  monte(r, cor) { return this.pega("m" + Math.round(r) + cor, () => ({ m: r + 8, c: assar(r + 8, Math.min(1.3, this.escala), cor, disco(r), { borda: r * 0.75, alto: 0.75, semente: r, digital: 1.5 }) })); }
  olho() { return this.pega("olho", () => ({ m: 11, c: assar(11, this.escala * 1.3, "#ffffff", disco(9.5), { borda: 8, digital: 0 }) })); }
  sombra() { return this.pega("s", () => { const c = novaTela(64), x = c.getContext("2d"), g = x.createRadialGradient(32, 32, 18, 32, 32, 32); g.addColorStop(0, "rgba(30,14,50,.34)"); g.addColorStop(1, "rgba(30,14,50,0)"); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return { m: 1, c }; }); }
  /** Mancha de massinha amassada no chão. */
  mancha(cor, v) { return this.pega("a" + cor + v, () => ({ m: 40, c: assar(40, this.escala * 0.6, cor, (x, y) => { const a = Math.atan2(y, x), d = Math.sqrt(x * x + y * y), r = 19 + 6 * Math.sin(a * 3 + v * 2) + 5 * Math.sin(a * 5 + v * 4.1); let q = d - r; for (let k = 0; k < 4; k++) { const g = v * 1.3 + k * 1.7, e = 29 + ((k * 5 + v * 3) % 6); q = Math.min(q, Math.hypot(x - Math.cos(g) * e, y - Math.sin(g) * e) - 3 - ((k + v) % 3)); } return q; }, { borda: 5, alto: 0.5, semente: v }) })); }
}
export const TEMAS = [
  { chao: "#f3e6cf", dois: "#f08a8a", fora: "#c95f63", corda: "#fff3df", monte: "#7fc78a" }, { chao: "#e9f1f4", dois: "#a9cfe2", fora: "#6fa3bd", corda: "#ffd27a", monte: "#f0a463" }, { chao: "#4a4780", dois: "#5d59a0", fora: "#2c2a55", corda: "#b9a4ff", monte: "#6f7fd6" },
];
/** O chão, um azulejo que se repete: 200 x 200 unidades. */
export function azulejo(tema, escala) {
  const T = TEMAS[tema], n = Math.round(200 * escala), c = novaTela(n), x = c.getContext("2d"), im = x.createImageData(n, n), a = rgb(T.chao), b = rgb(T.dois);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const u = (i / n) * 200, v = (j / n) * 200, k = (j * n + i) * 4; let f; if (tema === 0) f = ((u < 100 ? 1 : 0) + (v < 100 ? 1 : 0)) * 0.2; else if (tema === 1) { const l = Math.min(u % 50, 50 - (u % 50), v % 50, 50 - (v % 50)); f = l < 1.3 ? 0.75 : 0; } else { const e = Math.hypot(u - 60, v - 70), g = Math.hypot(u - 150, v - 150); f = e < 7 || g < 4 ? 1 : 0; }
    const z = 1 + (ruido((u * 64) / 200, (v * 64) / 200) - 0.5) * 0.07; for (let t = 0; t < 3; t++) im.data[k + t] = Math.min(255, (a[t] + (b[t] - a[t]) * f) * z); im.data[k + 3] = 255;
  } x.putImageData(im, 0, 0); return c;
}
