// Como cada peça da pista aparece: a mesma medida da física, com cara de massinha. Aqui só se desenha; nada muda a regra.
// Desenho local: x = direita da peça, -z = para a frente, y = 0 no lado de cima do piso (ou no meio do que bate).
import { NADA } from "./motor.js?v=4dcc2e86f7";

const PI = Math.PI;
const nums = new Map(); const rgb = (c) => { let r = nums.get(c); if (!r) { const k = parseInt(c.slice(1), 16); nums.set(c, (r = [(k >> 16) & 255, (k >> 8) & 255, k & 255])); } return r; };
/** Escurece (k < 1) ou clareia (k > 1) uma cor. */
export const tom = (c, k) => "#" + rgb(c).map((v) => Math.max(0, Math.min(255, Math.round(k > 1 ? v + (255 - v) * (k - 1) : v * k))).toString(16).padStart(2, "0")).join("");
export { rgb };

/** Um bloco de piso: corpo mais escuro, tampa clara e o acabamento do mundo na beirada. */
function piso(m, w, h, l, cor, T, o = {}) {
  const terra = T.acab === "grama" && !o.liso ? "#9a6b42" : tom(cor, 0.74), alto = Math.max(0.12, h - 0.16);
  m.cx(0, -h, 0, w - 0.14, alto, l - 0.14, terra, { b: 0.1, ...o.t }); m.cx(0, -0.26, 0, w, 0.26, l, cor, { b: 0.08, ...o.t });
  if (o.liso || w * l < 7 || h < 0.55) return; const leve = m.leve; m.leve = true; const borda = (passo, f) => { for (const s of [-1, 1]) { const n = Math.max(1, Math.round(w / passo)), q = Math.max(1, Math.round(l / passo)); for (let i = 0; i < n; i++) f(((i + 0.5) / n - 0.5) * w, (s * l) / 2, 0, i); for (let i = 0; i < q; i++) f((s * w) / 2, ((i + 0.5) / q - 0.5) * l, 1, i); } };
  if (T.acab === "calda" || T.acab === "neve") borda(0.95, (x, z, _r, i) => m.bo(x, -0.2 - ((i * 7) % 3) * 0.1, z, 0.3, T.acab === "neve" ? "#ffffff" : tom(cor, 1.45), { sy: 1.1, n: 6, m: 3 }));
  else if (T.acab === "tijolo") borda(1.5, (x, z, r, i) => m.cx(x + (r ? 0 : (i % 2) * 0.3), -0.62 - (i % 2) * 0.12, z, r ? 0.12 : 0.8, 0.24, r ? 0.8 : 0.12, tom(cor, 0.88)));
  else if (T.acab === "grama") borda(0.7, (x, z, _r, i) => m.co(x, -0.42, z, 0.2, 0.5 + (i % 3) * 0.08, tom(cor, i % 2 ? 0.82 : 1.2), { n: 4 }));
  else if (T.acab === "tabua") for (let z = -l / 2 + 1; z < l / 2 - 0.3; z += 1) m.cx(0, -0.02, z, w - 0.1, 0.03, 0.07, tom(cor, 0.72));
  m.leve = leve;
}
const prato = (m, r, h, cor, o = {}) => { m.to(0, -h, 0, [[0, 0], [r * 0.8, 0], [r * 0.94, h * 0.3], [r, h - 0.16], [r - 0.06, h], [0, h]], cor, { n: o.n ?? Math.max(12, Math.min(28, Math.round(r * 6))), ...o }); };
const tabuas = (m, w, h, l, cor, passo = 0.8) => { const n = Math.max(1, Math.round(l / passo)), q = l / n; for (let i = 0; i < n; i++) m.cx(0, -h, -l / 2 + q * (i + 0.5), w, h, q - 0.07, i % 2 ? cor : tom(cor, 0.9), { b: 0.06 }); };
const vara = (m, len, r, cor, c2, n = 8) => { const k = Math.max(3, Math.round(len / 0.8)); for (let i = 0; i < k; i++) m.ci(0, (i * len) / k, 0, r, len / k + 0.02, i % 2 ? c2 : cor, { n, b: 0.02 }); m.bo(0, len, 0, r * 1.25, c2, { m: 4, n }); };

/** Nome da figura -> desenho. `cor` é a cor de verdade nas peças paradas, ou branco nas que são pintadas uma a uma (t: 1). */
export const PISOS = {
  bloco: (m, p, cor, T) => piso(m, p.hw * 2, p.h, p.hl * 2, cor, T),
  largada(m, p, cor, T) { piso(m, p.hw * 2, p.h, p.hl * 2, cor, T); }, chegada(m, p, cor, T) { piso(m, p.hw * 2, p.h, p.hl * 2, cor, T); },
  campo(m, p, cor, T) { const w = p.hw * 2, l = p.hl * 2; piso(m, w, p.h, l, cor, T, { liso: 1 }); for (let i = 0; i * 4 < l; i++) if (i % 2) m.cx(0, -0.02, -l / 2 + i * 4 + 2, w - 0.2, 0.035, Math.min(4, l - i * 4), tom(cor, 0.93), { b: 0.01 }); m.cx(0, 0, 0, w - 0.2, 0.03, 0.18, "#ffffff", { b: 0.01 }); m.an(0, 0.02, 0, 2, 0.07, "#ffffff", { rx: PI / 2, n: 24, k: 4 }); },
  gol(m, p, cor, T) { piso(m, p.hw * 2, p.h, p.hl * 2, ["#ffd66e", "#ff8a80"][p.time], T, { liso: 1 }); },
  rede(m, p) { const w = p.hw * 2, l = p.hl * 2, h = p.h; m.cx(0, -0.16, 0, w, 0.16, l, "#ffffff"); for (let i = 0; i <= 6; i++) { if (w > l) m.cx((i / 6 - 0.5) * (w - 0.2), -h, 0, 0.09, h, 0.09, "#f0f4ff", { b: 0.02 }); else m.cx(0, -h, (i / 6 - 0.5) * (l - 0.2), 0.09, h, 0.09, "#f0f4ff", { b: 0.02 }); } for (let y = 0.4; y < h; y += 0.5) m.cx(0, -h + y, 0, w > l ? w : 0.07, 0.07, w > l ? 0.07 : l, "#dfe6fa", { b: 0.02 }); },
  muro(m, p, cor, T, t) { const w = p.hw * 2, l = p.hl * 2; m.cx(0, -p.h, 0, w, p.h - 0.1, l, cor, { b: 0.1, ...t }); m.cx(0, -0.2, 0, w + 0.1, 0.24, l + 0.1, tom(cor, 1.35), { b: 0.1, ...t }); void T; },
  porta(m, p, cor, _T, t) { const w = p.hw * 2; m.cx(0, -p.h, 0, w, p.h, p.hl * 2, cor, { b: 0.12, ...t }); m.cx(0, -p.h + 0.3, p.hl, w * 0.7, p.h - 0.6, 0.08, tom(cor, 0.82), t); m.bo(0, -p.h * 0.45, p.hl + 0.1, 0.24, "#fff6e0", { m: 4, n: 7 }); m.bo(0, -p.h * 0.45, -p.hl - 0.1, 0.24, "#fff6e0", { m: 4, n: 7 }); },
  gangorra(m, p, cor, _T, t) { const w = p.hw * 2, l = p.hl * 2; m.cx(0, -p.h, 0, w, p.h, l, cor, { b: 0.12, ...t }); for (const s of [-1, 1]) { m.cx(0, 0, s * (l / 2 - 0.6), w - 0.3, 0.04, 0.5, tom(cor, 0.75), { b: 0.01, ...t }); m.cx(s * (w / 2 - 0.12), -0.02, 0, 0.24, 0.12, l - 0.1, tom(cor, 0.8), t); } m.ci(-w / 2 - 0.1, -p.h - 0.25, 0, 0.34, w + 0.2, "#fff0d8", { rz: -PI / 2, n: 10 }); },
  esteira(m, p, cor) { const w = p.hw * 2, l = p.hl * 2; m.cx(0, -p.h, 0, w - 0.1, p.h, l, "#4a5170", { b: 0.05 }); for (const s of [-1, 1]) m.cx(s * (w / 2 - 0.11), -p.h * 0.7, 0, 0.22, p.h * 0.7 + 0.05, l, cor, { b: 0.05 }); },
  pisca(m, p, cor, _T, t) { m.cx(0, -p.h, 0, p.hw * 2 - 0.06, p.h, p.hl * 2 - 0.06, cor, { b: 0.16, ...t }); m.cx(0, 0, 0, p.hw * 1.5, 0.035, p.hl * 1.4, tom(cor, 0.9), { b: 0.01, ...t }); },
  ponte(m, p, cor) { tabuas(m, p.hw * 2, p.h, p.hl * 2, cor, 1); for (const s of [-1, 1]) m.ci(s * (p.hw - 0.14), -p.h - 0.1, p.hl, 0.13, p.hl * 2, tom(cor, 0.6), { rx: -PI / 2, n: 6 }); },
  tabua(m, p, cor) { m.cx(0, -p.h, 0, p.hw * 2, p.h, p.hl * 2, cor, { b: 0.09 }); for (const s of [-1, 1]) m.bo(s * (p.hw - 0.35), 0, 0, 0.12, "#e8d8b8", { m: 3, n: 6, sy: 0.5 }); },
  lama(m, p, cor) { m.cx(0, -p.h, 0, p.hw * 2, p.h, p.hl * 2, cor, { b: 0.05 }); for (let i = 0; i < 14; i++) m.do(((i * 0.618) % 1 - 0.5) * (p.hw * 2 - 1.2), -0.03, ((i * 0.377) % 1 - 0.5) * (p.hl * 2 - 1.2), 0.22 + (i % 3) * 0.14, tom(cor, 1.18), { n: 8, sy: 0.4 }); },
  elevador(m, p, cor) { const w = p.hw * 2, l = p.hl * 2; m.cx(0, -p.h, 0, w, p.h, l, cor, { b: 0.14 }); m.ci(0, -p.h - 5, 0, 0.42, 5, "#aab2cc", { n: 9 }); for (const s of [-1, 1]) m.cx(s * 0.32, 0, -0.1, 0.28, 0.05, 1.1, "#ffffff", { ry: s * 0.7, b: 0.01 }); },
  gaveta(m, p, cor) { const w = p.hw * 2, l = p.hl * 2; m.cx(0, -p.h, 0, w, p.h, l, cor, { b: 0.14 }); m.cx(0, -0.06, 0, w - 0.3, 0.1, l > 1 ? l - 0.3 : l + 0.06, tom(cor, 1.3)); if (l > 1) { m.bo(w / 2, -p.h / 2, 0, 0.26, "#fff6e0", { m: 5, n: 8 }); } else { const n = Math.max(1, Math.round(w / 1.6)); for (let i = 0; i < n; i++) for (const s of [-1, 1]) m.cx(((i + 0.5) / n - 0.5) * w, -p.h + 0.4, s * p.hl, 0.7, p.h - 0.9, 0.08, tom(cor, i % 2 ? 1.35 : 0.8)); } },
  gelo(m, p, cor) { const w = p.hw * 2, l = p.hl * 2; m.cx(0, -p.h, 0, w, p.h, l, cor, { b: 0.1 }); for (let i = 0; i < Math.min(26, w * l * 0.12); i++) m.cx(((i * 0.618) % 1 - 0.5) * (w - 1.6), 0, ((i * 0.733) % 1 - 0.5) * (l - 1.6), 0.09, 0.02, 0.9, tom(cor, 1.65), { ry: 0.6, b: 0.005 }); },
  portao(m, p, cor) { const w = p.hw * 2; for (let i = 0; i < 5; i++) m.cx((i / 4 - 0.5) * (w - 0.3), -p.h, 0, 0.28, p.h, p.hl * 2, i % 2 ? "#fff0d8" : cor, { b: 0.09 }); for (const y of [0.35, p.h - 0.5]) m.cx(0, -p.h + y, 0, w, 0.24, p.hl * 2 + 0.12, tom(cor, 0.8)); },
  pa(m, p, cor) { m.cx(0, -p.h + 0.15, 0, p.hw * 2, p.h - 0.4, p.hl * 2, cor, { b: 0.13 }); for (const s of [-1, 1]) m.ci(s * p.hw, -p.h + 0.1, 0, 0.22, p.h - 0.2, "#fff0d8", { n: 8 }); },
  balsa(m, p, cor) { const w = p.hw * 2, l = p.hl * 2, n = Math.max(3, Math.round(w / 0.62)), q = w / n; for (let i = 0; i < n; i++) m.ci(-w / 2 + q * (i + 0.5), -q / 2, l / 2, q / 2, l, i % 2 ? cor : tom(cor, 0.88), { rx: -PI / 2, n: 7 }); for (const s of [-1, 1]) m.cx(0, -0.06, s * l * 0.3, w, 0.12, 0.26, "#fff0d8"); },
  tora(m, p, cor) { const r = p.cu, l = p.hl * 2, n = 5; for (let i = 0; i < n; i++) m.ci(0, 0, l / 2 - (i * l) / n, r, l / n + 0.01, i % 2 ? cor : tom(cor, 1.4), { rx: -PI / 2, n: 16, b: 0.02 }); for (let i = 0; i < 6; i++) { const a = (i * PI) / 3; m.cx(Math.sin(a) * (r - 0.02), Math.cos(a) * (r - 0.02) - 0.05, 0, 0.3, 0.1, l * 0.8, tom(cor, 0.75), { rz: -a, b: 0.02 }); } },
  rolao(m, p, cor) { const r = p.cv, w = p.hw * 2, n = 7; for (let i = 0; i < n; i++) m.ci(-w / 2 + (i * w) / n, 0, 0, r, w / n + 0.01, i % 2 ? cor : tom(cor, 1.4), { rz: -PI / 2, n: 20, b: 0.02 }); for (let i = 0; i < 8; i++) { const a = (i * PI) / 4; m.cx(0, Math.cos(a) * (r - 0.02), Math.sin(a) * (r - 0.02), w * 0.96, 0.1, 0.3, tom(cor, 0.75), { rx: a, b: 0.02 }); } },
  trem(m, p, cor) { const l = p.hw * 2, w = p.hl * 2, s = p.vira; m.cx(0, -p.h + 0.3, 0, l, 0.5, w, "#4a5170"); m.cx(-s * l * 0.32, -p.h + 0.7, 0, l * 0.3, 1.25, w, cor, { b: 0.16 }); m.ci(-s * l * 0.17, -p.h + 1.25, 0, 0.62, l * 0.62, cor, { rz: (-s * PI) / 2, n: 12 }); m.cx(-s * l * 0.32, 0, 0, l * 0.36, 0.2, w + 0.2, "#fff0d8"); m.ci(s * l * 0.32, -0.3, 0, 0.24, 0.75, "#ffd23d", { n: 8, r2: 0.36 }); m.bo(s * l * 0.46, -p.h + 1.3, 0, 0.3, "#fff6b0", { m: 5, n: 8, l: 0.6 }); for (const z of [-1, 1]) for (let i = 0; i < 4; i++) m.ci(-l * 0.36 + i * l * 0.24, -p.h + 0.4, z * (w / 2 + 0.05), 0.4, 0.14, "#ffd23d", { rx: (z * PI) / 2, n: 10 }); },
  coluna(m, p, cor) { const w = p.hw * 2, l = p.hl * 2; m.cx(0, -0.4, 0, w, 0.4, l, cor, { b: 0.14 }); m.cx(0, -p.h - 5, 0, w * 0.82, p.h + 4.7, l * 0.82, tom(cor, 0.78), { b: 0.1 }); },
  carimbo(m, p, cor) { const w = p.hw * 2, l = p.hl * 2; m.cx(0, -p.h, 0, w, 0.5, l, "#4a5170", { b: 0.1 }); m.cx(0, -p.h + 0.4, 0, w * 0.92, p.h - 0.4, l * 0.92, cor, { b: 0.2 }); m.ci(0, 0, 0, 0.5, 5, "#fff0d8", { n: 10, r2: 0.36 }); m.bo(0, -p.h * 0.45, l * 0.46, 0.3, "#fff0d8", { m: 4, n: 7, sz: 0.4 }); },
  ladrilho(m, p, cor, _T, t) { m.cx(0, -p.h, 0, p.hw * 2, p.h, p.hl * 2, cor, { b: 0.12, ...t }); m.cx(0, 0, 0, p.hw * 1.55, 0.03, p.hl * 1.55, tom(cor, 0.93), { b: 0.01, ...t }); },
  memoria(m, p, cor, _T, t) { m.cx(0, -p.h, 0, p.hw * 2, p.h, p.hl * 2, cor, { b: 0.18, ...t }); },
  pinta(m, p, cor, _T, t) { m.cx(0, -p.h, 0, p.hw * 2, p.h, p.hl * 2, cor, { b: 0.14, ...t }); },
  espuma(m, p, cor, _T, t) { m.cx(0, -p.h, 0, p.hw * 2, p.h, p.hl * 2, cor, { b: 0.26, ...t }); m.bo(0, -p.h * 0.4, p.hl, 0.2, tom(cor, 0.85), { m: 4, n: 6, sz: 0.4, ...t }); },
  // redondos
  disco(m, p, cor, T) { prato(m, p.r, p.h, cor); if (T.acab === "calda" || T.acab === "neve") { const n = Math.round(p.r * 6), l = m.leve; m.leve = true; for (let i = 0; i < n; i++) { const a = (i / n) * 2 * PI; m.bo(Math.cos(a) * p.r * 0.98, -0.2 - (i % 3) * 0.09, Math.sin(a) * p.r * 0.98, 0.28, T.acab === "neve" ? "#ffffff" : tom(cor, 1.45), { n: 6 }); } m.leve = l; } },
  prato(m, p, cor) { prato(m, p.r, p.h, tom(cor, 0.85)); const n = Math.max(6, Math.round(p.r * 1.6) * 2); for (let i = 0; i < n; i += 2) m.to(0, 0, 0, [[p.r - 0.12, 0], [p.r - 0.12, 0.015], [0, 0.03]], tom(cor, 1.3), { a0: (i / n) * 2 * PI, n: 1, arco: (2 * PI) / n }); m.an(0, 0, 0, p.r - 0.12, 0.1, tom(cor, 1.45), { rx: PI / 2, n: 28, k: 5 }); },
  pedra(m, p, cor, _T, t) { m.to(0, -p.h, 0, [[0, 0], [p.r * 0.55, 0], [p.r * 0.86, p.h * 0.4], [p.r, p.h - 0.22], [p.r - 0.1, p.h], [0, p.h]], tom(cor, 0.86), { n: Math.min(20, Math.max(10, Math.round(p.r * 7))), ...t }); m.ci(0, -0.02, 0, p.r * 0.84, 0.05, cor, { n: Math.min(20, Math.max(10, Math.round(p.r * 7))), ...t }); },
  hex(m, p, cor, _T, t) { m.ci(0, -p.h, 0, p.r * 1.12, p.h, cor, { n: 6, a0: PI / 6, b: 0.14, ...t }); m.ci(0, 0, 0, p.r * 0.78, 0.03, tom(cor, 0.9), { n: 6, a0: PI / 6, ...t }); },
  mola(m, p, cor) { const r = p.r; m.ci(0, -p.h - 0.15, 0, r, p.h + 0.1, "#4a5170", { n: 18 }); m.ci(0, -0.12, 0, r * 0.82, 0.12, cor, { n: 18 }); m.an(0, -0.05, 0, r * 0.88, 0.14, "#ffffff", { rx: PI / 2, n: 20 }); m.ci(0, 0, 0, r * 0.4, 0.03, "#ffffff", { n: 12 }); },
  boca(m, p, cor) { m.ci(0, -p.h - 0.6, 0, p.r * 1.05, p.h + 0.6, "#4a5fd0", { n: 18 }); m.an(0, 0, 0, p.r * 0.95, 0.18, "#ffd23d", { rx: PI / 2, n: 20 }); m.ci(0, -0.05, 0, p.r * 0.8, 0.06, cor, { n: 16, l: 0.5 }); },
  botao(m, p) { m.ci(0, -p.h, 0, p.r, p.h - 0.1, "#8089a8", { n: 16 }); m.do(0, -0.14, 0, p.r * 0.72, "#ffffff", { n: 14, sy: 0.35, t: 1 }); },
};

/** O que bate. `len`: o tamanho da vara, quando tem dois pontos; ela é desenhada de baixo para cima. */
export const BATES = {
  bola: (m, p, cor) => m.bo(0, 0, 0, p.R, cor, { m: 7, n: 12 }),
  barra: (m, p, cor, _T, len) => vara(m, len, p.R, cor, "#fff6e0"),
  tronco: (m, p, _c, T, len) => { const c = T.cores.m; m.ci(0, 0, 0, p.R, len, c, { n: 10 }); for (const y of [0.15, len / 2, len - 0.4]) m.an(0, y + 0.1, 0, p.R, 0.08, tom(c, 0.7), { rx: PI / 2, n: 12, k: 4 }); m.ci(0, len, 0, p.R * 0.7, 0.03, tom(c, 1.4), { n: 9 }); for (let i = 0; i < 3; i++) m.cx(p.R * 0.9, len * (0.2 + i * 0.3), 0, 0.12, 0.5, 0.2, tom(c, 0.75)); },
  martelo: (m, p, cor) => { const R = p.R; m.ci(0, 0, R * 1.15, R * 0.82, R * 2.3, cor, { rx: -PI / 2, n: 14 }); for (const s of [-1, 1]) m.an(0, 0, s * R * 0.95, R * 0.8, 0.13, "#fff6e0", { n: 16, k: 5 }); m.ci(0, R * 0.6, 0, 0.17, (p.m?.L ?? 5) - R * 0.6, "#c98a4b", { n: 7 }); m.bo(0, p.m?.L ?? 5, 0, 0.36, "#4a5170", { m: 5, n: 8 }); },
  bolona: (m, p, cor) => { m.bo(0, 0, 0, p.R, cor, { m: 8, n: 14 }); for (let i = 0; i < 9; i++) { const y = 1 - ((i + 0.5) / 9) * 2, r = Math.sqrt(1 - y * y), a = i * 2.4; m.bo(Math.cos(a) * r * p.R * 0.93, y * p.R * 0.93, Math.sin(a) * r * p.R * 0.93, p.R * 0.24, tom(cor, i % 2 ? 1.5 : 0.75), { m: 4, n: 7 }); } },
  fruta: (m, p) => { m.bo(0, 0, 0, p.R, "#4fae5a", { m: 7, n: 12, sy: 1.1 }); for (let i = 0; i < 6; i++) m.g(0, 0, 0, { ry: (i * PI) / 3 }, () => m.an(0, 0, 0, p.R * 1.02, 0.07, "#2f7f42", { arco: PI, a0: -PI / 2, n: 10, k: 4 })); m.ci(0, p.R, 0, 0.08, 0.3, "#8a5a3a", { n: 5 }); },
  balinha: (m, p, cor) => { m.bo(0, 0, 0, p.R, cor, { m: 7, n: 12 }); m.an(0, 0, 0, p.R, 0.09, "#fff6e0", { n: 16, k: 5 }); },
  piao: (m, p, cor) => { const R = p.R; m.to(0, -0.75, 0, [[0, 0], [0.12, 0.05], [R * 0.7, 0.45], [R, 0.8], [R * 0.85, 1.1], [0.2, 1.3], [0.16, 1.8], [0, 1.84]], cor, { n: 16 }); m.an(0, 0.04, 0, R * 0.98, 0.12, "#ffd23d", { rx: PI / 2, n: 18, k: 5 }); m.bo(R * 0.6, 0.35, 0, 0.16, "#ffffff", { m: 4, n: 6 }); m.bo(-R * 0.6, 0.35, 0, 0.16, "#ffffff", { m: 4, n: 6 }); },
  pino: (m, p, cor) => { const R = p.R; m.ci(0, -0.7, 0, R * 0.62, 0.9, "#fff6e0", { n: 12 }); m.to(0, -0.2, 0, [[R * 0.7, 0], [R, 0.18], [R, 0.5], [R * 0.6, 0.78], [0, 0.86]], cor, { n: 16 }); m.an(0, 0.12, 0, R * 1.0, 0.1, "#ffffff", { rx: PI / 2, n: 18, k: 5 }); },
  cavalinho: (m) => { m.ci(0, -0.8, 0, 0.08, 3.2, "#ffd23d", { n: 6 }); m.bo(0, 0.1, 0, 0.42, "#fff6f0", { sz: 1.5, m: 6, n: 10 }); m.g(0, 0.45, -0.55, { rx: 0.5 }, () => { m.ci(0, -0.2, 0, 0.2, 0.6, "#fff6f0", { n: 8 }); m.bo(0, 0.5, -0.12, 0.22, "#fff6f0", { sz: 1.5, m: 5, n: 8 }); m.cx(0, 0, 0.18, 0.1, 0.7, 0.14, "#ff7fae"); }); for (const x of [-1, 1]) for (const z of [-1, 1]) m.ci(x * 0.2, -0.65, z * 0.4, 0.09, 0.5, "#ff7fae", { n: 6 }); m.cx(0, 0.4, 0.05, 0.5, 0.12, 0.5, "#8a5cf0"); },
  luva: (m, p, cor) => { const R = p.R, s = p.vira; m.bo(s * 0.1, 0, 0, R, cor, { m: 7, n: 12, sx: 1.05 }); m.bo(s * 0.05, 0.2, R * 0.75, R * 0.42, tom(cor, 0.85), { m: 5, n: 8 }); m.ci(-s * R * 0.6, 0, 0, R * 0.62, 0.42, "#fff6e0", { rz: (s * PI) / 2, n: 12 }); },
  corrente: (m, p) => { m.bo(0, 0, 0, p.R, "#5b6484", { m: 8, n: 14 }); m.an(0, 0, 0, p.R, 0.12, "#ffd23d", { rx: PI / 2, n: 20 }); m.an(0, p.R + 0.1, 0, 0.26, 0.1, "#ffd23d"); },
  cipo: (m, p) => { const L = p.m.L; m.ci(0, 0, 0, 0.1, L, "#6faf4a", { n: 6 }); m.bo(0, 0, 0, 0.34, "#ffd23d", { m: 5, n: 9 }); for (let i = 1; i < 6; i++) m.bo(i % 2 ? 0.24 : -0.24, (i * L) / 6.2, 0, 0.22, "#5a9a3f", { sy: 0.35, m: 3, n: 6 }); },
};

/** Enfeites da pista e coisas para pegar. */
export const COISAS = {
  faixa(m, p) { const w = p.w ?? 9, n = Math.round(w / 0.75); for (let i = 0; i < n; i++) for (let j = 0; j < 2; j++) m.cx(((i + 0.5) / n - 0.5) * w, 0, j * 0.7 - 0.35, w / n, 0.03, 0.7, (i + j) % 2 ? "#2f3654" : "#ffffff", { b: 0.005 }); },
  arco(m, p, T) { for (const s of [-1, 1]) for (let i = 0; i < 5; i++) m.bo(s * 4.6, 0.45 + i * 0.85, 0, 0.55, i % 2 ? "#ffffff" : T.cores.p, { m: 5, n: 9 }); for (let i = 0; i < 11; i++) { const a = (i / 10) * PI; m.bo(Math.cos(a) * 4.6, 4.5 + Math.sin(a) * 1.7, 0, 0.55, i % 2 ? "#ffffff" : T.cores.p, { m: 5, n: 9 }); } m.cx(0, 4.8, 0, 5.4, 1, 0.3, "#2f3654"); for (let i = 0; i < 9; i++) for (let j = 0; j < 2; j++) if ((i + j) % 2) m.cx(-2.4 + i * 0.6, 4.86 + j * 0.44, 0.1, 0.6, 0.44, 0.16, "#ffffff", { b: 0.02 }); },
  ventilador(m, p) { m.g(0, 0, 0, { ry: p.rumo !== undefined ? -p.rumo : (-p.vira * PI) / 2 }, () => { m.cx(0, -1.6, 0.25, 0.7, 1.4, 0.5, "#8089a8"); m.an(0, 0.6, 0, 1.15, 0.17, "#fff6e0", { n: 20 }); m.bo(0, 0.6, 0.1, 0.32, "#ffd23d"); }); },
  canhao(m, p) { m.g(0, 0, 0, { ry: p.rumo !== undefined ? -p.rumo : (-p.vira * PI) / 2 }, () => { m.g(0, 1.1, 0, { rx: -PI / 2 + 0.12 }, () => { m.ci(0, -0.7, 0, 0.8, 2, "#4a5fd0", { n: 14, r2: 0.92 }); m.an(0, 1.3, 0, 0.85, 0.16, "#ffd23d", { rx: PI / 2, n: 16 }); m.bo(0, -0.7, 0, 0.8, "#4a5fd0", { m: 5, n: 12 }); }); for (const s of [-1, 1]) m.ci(s * 0.95, 0.55, 0.2, 0.75, 0.2, "#ffd23d", { rz: (s * -PI) / 2, n: 12 }); m.cx(0, -0.6, 0.2, 2, 0.6, 2, "#8089a8"); }); },
  ventilao(m) { m.an(0, 0, 0, 2.4, 0.25, "#fff6e0", { rx: PI / 2, n: 24 }); m.ci(0, -0.4, 0, 2.3, 0.3, "#5b6484", { n: 20 }); m.bo(0, 0, 0, 0.5, "#ffd23d", { sy: 0.6 }); },
  trilho(m) { for (const s of [-1, 1]) m.cx(0, 0, s * 0.6, 15, 0.09, 0.14, "#8089a8", { b: 0.02 }); for (let i = 0; i < 18; i++) m.cx(-7.2 + i * 0.85, -0.01, 0, 0.3, 0.06, 1.7, "#a8713d", { b: 0.02 }); },
  eixo(m, p) { for (const s of [-1, 1]) { m.g(s * 2.65, 0, 0, { ry: PI / 2 }, () => { m.an(0, 0, 0, p.R, 0.17, "#ff6b5e", { n: 28, k: 5 }); m.an(0, 0, 0, p.R * 0.45, 0.12, "#ffd23d", { n: 18, k: 5 }); m.bo(0, 0, 0, 0.42, "#ffd23d"); }); m.cx(s * 3, -8, 0, 0.35, 8.2, 0.5, "#8089a8"); } },
  cubo(m) { m.bo(0, 0, 0, 0.46, "#ffd23d"); m.ci(0, 0, 0, 0.14, 3, "#8089a8", { n: 6 }); },
  tenda(m, p) { for (let i = 0; i < 12; i++) m.g(0, 4.4, 0, { ry: (i * PI) / 6 }, () => m.pi(p.R * 0.5, 0, 0, p.R, 1.7, p.R * 0.54, i % 2 ? "#ff7f9a" : "#fff6e0", { topo: 0.04 })); m.ci(0, 2, 0, 0.5, 4, "#ffd23d", { n: 10 }); m.bo(0, 6.3, 0, 0.4, "#ffd23d"); },
  roda(m, p) { m.an(0, 0.06, 0, p.R, 0.16, "#ffd23d", { rx: PI / 2, n: 32, k: 5, l: 0.5 }); m.ci(0, 0, 0, p.R - 0.1, 0.05, "#ffe98a", { n: 28, l: 0.25 }); m.an(0, 0.06, 0, p.R * 0.4, 0.08, "#ffffff", { rx: PI / 2, n: 20, k: 4, l: 0.4 }); },
  ninho(m, p) { const c = ["#ffc83d", "#ff5a4f"][p.time]; m.an(0, 0.2, 0, p.R, 0.32, c, { rx: PI / 2, n: 24 }); m.an(0, 0.5, 0, p.R * 0.96, 0.22, tom(c, 1.4), { rx: PI / 2, n: 24 }); m.ci(0, 0, 0, p.R - 0.1, 0.08, tom(c, 0.75), { n: 22 }); },
  moeda(m) { m.ci(0, 0, -0.08, 0.42, 0.16, "#ffd23d", { rx: PI / 2, n: 16, l: 0.25 }); m.an(0, 0, 0, 0.4, 0.09, "#ffb52e", { n: 18, k: 5 }); m.cx(0, -0.2, 0, 0.12, 0.4, 0.24, "#ffb52e"); },
  estrela(m) { for (let i = 0; i < 5; i++) m.g(0, 0, 0, { rz: (i * 2 * PI) / 5 }, () => m.pi(0, 0.15, 0, 0.44, 0.52, 0.28, "#ff8fe0", { topo: 0.05, l: 0.35 })); m.bo(0, 0, 0, 0.3, "#ff8fe0", { sz: 0.55, l: 0.35 }); },
  borboleta(m) { m.ci(0, -0.3, 0, 0.09, 0.6, "#5a3f4f", { n: 6 }); for (const s of [-1, 1]) { m.bo(s * 0.32, 0.14, 0, 0.3, "#b48aff", { sz: 0.25, l: 0.2 }); m.bo(s * 0.25, -0.2, 0, 0.21, "#ffd23d", { sz: 0.25, l: 0.2 }); } },
  peixe(m) { m.bo(0, 0, 0, 0.34, "#ff9f3d", { sx: 1.4, sz: 0.6, l: 0.15 }); m.pi(-0.6, -0.2, 0, 0.36, 0.44, 0.12, "#ff6b3d", { topo: 0.3 }); m.bo(0.28, 0.1, 0.17, 0.07, "#2a2f45", { m: 3, n: 5 }); },
  biscoito(m) { m.ci(0, 0, -0.1, 0.44, 0.2, "#d99a52", { rx: PI / 2, n: 14 }); for (let i = 0; i < 6; i++) { const a = i * 2.4, r = 0.12 + (i % 3) * 0.1; m.bo(Math.cos(a) * r, Math.sin(a) * r, 0.1, 0.07, "#5a3a28", { m: 3, n: 5 }); m.bo(Math.cos(a) * r, Math.sin(a) * r, -0.1, 0.07, "#5a3a28", { m: 3, n: 5 }); } },
  ovo(m) { m.bo(0, 0, 0, 0.36, "#fff6e0", { sy: 1.3, m: 7, n: 12, l: 0.15 }); for (let i = 0; i < 5; i++) m.bo(Math.cos(i * 1.25) * 0.3, (i % 3) * 0.14 - 0.14, Math.sin(i * 1.25) * 0.3, 0.08, "#ff8fae", { m: 3, n: 5 }); },
  rosquinha(m) { m.an(0, 0, 0, 0.32, 0.18, "#e0a35c", { n: 16 }); m.an(0, 0.01, 0.05, 0.32, 0.17, "#ff8fc0", { n: 16, l: 0.15 }); },
  rabo(m) { m.g(0, 0, 0, { rx: 0.9 }, () => { m.bo(0, 0.28, 0, 0.17, "#ff8a3d", { sy: 1.7, m: 6, n: 9 }); m.bo(0, 0.68, 0, 0.26, "#ff9f4d", { sy: 1.4, m: 6, n: 9 }); m.bo(0, 1.04, 0, 0.17, "#ffffff", { sy: 1.3, m: 6, n: 9 }); }); },
  pipoca(m, p) { m.ci(0, 0, 0, Math.min(p.hw, p.hl) * 0.9, 0.05, "#ff8f8f", { n: 14 }); for (let i = 0; i < 7; i++) m.bo(Math.cos(i * 2.4) * p.hw * 0.17 * (i % 4), 0.1, Math.sin(i * 2.4) * p.hl * 0.17 * (i % 4), 0.17, "#fff6d0", { m: 4, n: 6 }); },
  poca(m, p) { m.ci(0, 0.01, 0, p.hw, 0.03, "#5fb8d8", { n: 26 }); m.ci(0.6, 0.02, 0.4, p.hw * 0.6, 0.03, "#7fd0ea", { n: 20 }); },
  ralo(m, p) { const R = Math.min(5.4, p.hw * 0.62); for (let i = 0; i < 3; i++) m.an(0, 0.03, 0, R * (0.3 + i * 0.3), 0.07, "#dff4ff", { rx: PI / 2, n: 18, k: 4, arco: 4.4, a0: i * 2 }); m.ci(0, 0.01, 0, 0.8, 0.04, "#2f3654", { n: 16 }); },
};
export const ehCoisa = (p) => p.k === NADA && COISAS[p.vis];
