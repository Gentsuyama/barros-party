// A cara dos oito temas (cores, céu, enfeites em volta) e os bonecos de massinha. Tudo por código.
import { Massa } from "./massa.js?v=4ee0696329";

/** piso: os tons das peças; lado: o tom da parte de baixo; ceu: [alto, horizonte]; mar: [cor, transparência]; luz: [de cima, de baixo]. */
export const TEMAS = [
  { piso: ["#f7c98b", "#ffd9e4", "#c98a5a"], lado: "#b0683f", ceu: ["#ff9ec4", "#ffe6d2"], mar: ["#ffb3d1", 1], luz: ["#fff4ea", "#e79ab4"] },
  { piso: ["#d8f3ff", "#a9ddf7", "#c4ecff"], lado: "#5fa9d6", ceu: ["#4f8fe0", "#d5f1ff"], mar: ["#3f86cf", 1], luz: ["#f4fbff", "#7fa9e0"] },
  { piso: ["#f6dfa0", "#efd08a", "#fbe8b8"], lado: "#c79a55", ceu: ["#39a7e8", "#d8f6ee"], mar: ["#2fb7c9", 0.86], luz: ["#fffbe8", "#7cc5cf"] },
  { piso: ["#ff6f61", "#fff1d8", "#ffc94d"], lado: "#9c3446", ceu: ["#7a3bb8", "#ffb36b"], mar: ["#5b2a86", 1], luz: ["#fff2dd", "#b77ad0"] },
  { piso: ["#ffd45c", "#7fd6c2", "#ff9d7a"], lado: "#c77f3c", ceu: ["#59b8e8", "#fff0c9"], mar: ["#6fc7a5", 1], luz: ["#fffaf0", "#9fbfd8"] },
  { piso: ["#ffffff", "#eaf4ff", "#fff0f7"], lado: "#a9c4ea", ceu: ["#4aa3f0", "#e9f7ff"], mar: ["#86bdf2", 1], luz: ["#ffffff", "#9fc0ee"] },
  { piso: ["#b7a4f5", "#8f7fe0", "#cbbcff"], lado: "#51429e", ceu: ["#161243", "#5b3f9e"], mar: ["#231a5c", 1], luz: ["#e9e4ff", "#5d4fae"] },
  { piso: ["#9fb4c7", "#ffb84d", "#7f97ad"], lado: "#56677a", ceu: ["#f08a4b", "#ffe2b0"], mar: ["#2f7f86", 1], luz: ["#fff3df", "#b08a7a"] },
];
export const COR_SIMBOLO = ["#ffd23d", "#8fb6ff", "#ff7f92", "#4fcfe0", "#7ddb6a"];

const giro = (n, f) => { for (let i = 0; i < n; i++) f((i / n) * 6.2832, i); };
const pirulito = (m, x, y, z, c, e = 1) => m.g(x, y, z, { e }, (q) => { q.ci(0, 0, 0, 0.16, 4, "#fff7ec"); q.bo(0, 5, 0, 1.5, c, { sz: 0.45 }); q.an(0, 5, 0.52, 0.85, 0.16, "#ffffff"); q.an(0, 5, 0.62, 0.35, 0.14, "#ffffff"); });
const pinheiro = (m, x, y, z, e = 1) => m.g(x, y, z, { e }, (q) => { q.ci(0, 0, 0, 0.35, 1.2, "#8a5a3c"); q.co(0, 0.9, 0, 1.7, 2, "#3fa28c"); q.co(0, 2.1, 0, 1.3, 1.8, "#54b89f"); q.co(0, 3.2, 0, 0.9, 1.6, "#f3fbff"); });
const palmeira = (m, x, y, z, e = 1) => m.g(x, y, z, { e }, (q) => { q.tu([[0, 0, 0], [0.3, 1.6, 0], [0.9, 3.2, 0], [1.7, 4.6, 0]], 0.26, "#b07a48", { n: 7 }); giro(6, (a) => q.g(1.7, 4.8, 0, { ry: a }, (f) => { f.bo(1.1, 0.15, 0, 0.9, "#3fae62", { sy: 0.22, sz: 0.4, sx: 1.3 }); f.bo(2.1, -0.3, 0, 0.6, "#56c274", { sy: 0.2, sz: 0.4, sx: 1.2 }); })); q.bo(1.5, 4.5, 0.3, 0.28, "#7a4a2a"); q.bo(1.9, 4.45, -0.25, 0.28, "#7a4a2a"); });
const nuvem = (m, x, y, z, e, c = "#ffffff") => m.g(x, y, z, { e }, (q) => { q.bo(0, 0, 0, 1.4, c, { sy: 0.75 }); q.bo(1.4, -0.15, 0.2, 1, c, { sy: 0.75 }); q.bo(-1.4, -0.2, 0.1, 1.05, c, { sy: 0.7 }); q.bo(0.5, 0.5, -0.3, 0.95, c); });
const ENFEITES = [
  (m, r) => { giro(9, (a, i) => { const d = r + 7 + (i % 3) * 4; pirulito(m, Math.sin(a) * d, -6, Math.cos(a) * d, ["#ff5f8f", "#7fd6c2", "#ffd45c"][i % 3], 1 + (i % 2) * 0.4); }); giro(6, (a, i) => { const d = r + 10; m.g(Math.sin(a + 0.5) * d, -6, Math.cos(a + 0.5) * d, { e: 1.3 }, (q) => { q.ci(0, 0, 0, 2.2, 1.6, i % 2 ? "#a8623c" : "#fff0d8"); q.ci(0, 1.6, 0, 1.6, 1.3, "#ff9ec4"); q.bo(0, 3.3, 0, 0.45, "#e63950"); }); }); },
  (m, r) => { giro(10, (a, i) => { const d = r + 7 + (i % 3) * 4; pinheiro(m, Math.sin(a) * d, -5, Math.cos(a) * d, 1.1 + (i % 2) * 0.5); }); giro(5, (a) => { const d = r + 15; m.g(Math.sin(a + 0.3) * d, -6, Math.cos(a + 0.3) * d, {}, (q) => { q.co(0, 0, 0, 5, 8, "#a8d5f2", { n: 7 }); q.co(0, 5, 0, 2, 3.6, "#ffffff", { n: 7 }); }); }); m.g(r + 8, -4, 4, { e: 1.5, ry: -1 }, (q) => { q.bo(0, 1, 0, 1.2, "#ffffff"); q.bo(0, 2.6, 0, 0.85, "#ffffff"); q.co(0, 2.6, 0.7, 0.16, 0.8, "#ff8f3d", { rx: 1.57 }); q.bo(-0.3, 2.85, 0.7, 0.1, "#1d2440"); q.bo(0.3, 2.85, 0.7, 0.1, "#1d2440"); }); },
  (m, r) => { giro(5, (a, i) => { const d = r + 9 + (i % 2) * 4, x = Math.sin(a + 0.4) * d, z = Math.cos(a + 0.4) * d; m.do(x, -4.6, z, 3, "#f1d696", { sy: 0.45 }); palmeira(m, x, -3.4, z, 1.2); }); giro(4, (a, i) => { const d = r + 7; m.g(Math.sin(a) * d, -3.6, Math.cos(a) * d, { ry: a }, (q) => { q.cx(0, 0, 0, 1.6, 0.7, 3, ["#ff6f61", "#ffd45c"][i % 2], { topo: 1.15 }); q.ci(0, 0.6, 0, 0.09, 3, "#8a5a3c"); q.pi(0.05, 1.1, 0.6, 0.12, 2.3, 1.6, "#ffffff"); }); }); },
  (m, r) => { giro(4, (a, i) => { const d = r + 13; m.g(Math.sin(a + 0.6) * d, -6, Math.cos(a + 0.6) * d, {}, (q) => { q.ci(0, 0, 0, 4, 3.4, i % 2 ? "#ff6f61" : "#fff1d8", { n: 12 }); q.co(0, 3.4, 0, 4.8, 4.2, i % 2 ? "#fff1d8" : "#ff6f61", { n: 12 }); q.bo(0, 7.8, 0, 0.4, "#ffc94d"); }); }); giro(10, (a, i) => { const d = r + 6 + (i % 2) * 3; m.g(Math.sin(a) * d, -2 + (i % 3) * 1.6, Math.cos(a) * d, {}, (q) => { q.bo(0, 3, 0, 0.8, ["#ffd45c", "#5fc8e8", "#ff7fa0"][i % 3], { sy: 1.2 }); q.tu([[0, 2, 0], [0.1, 0, 0]], 0.03, "#ffffff"); }); }); },
  (m, r) => { giro(9, (a, i) => { const d = r + 7 + (i % 3) * 3, c = ["#ff6f61", "#5fa8ff", "#ffd45c", "#7ddb6a"][i % 4]; m.g(Math.sin(a) * d, -5, Math.cos(a) * d, { ry: a * 3 }, (q) => { if (i % 3 === 0) { q.cx(0, 0, 0, 2.6, 2.6, 2.6, c, { b: 0.25 }); q.cx(0.2, 2.6, 0, 1.8, 1.8, 1.8, "#fff4dc", { b: 0.2, ry: 0.4 }); } else if (i % 3 === 1) { q.bo(0, 1.8, 0, 1.8, c); q.an(0, 1.8, 0, 1.75, 0.18, "#ffffff"); } else { q.cx(0, 0, 0, 2, 4.4, 1, c, { b: 0.2 }); for (const y of [0.9, 2.2, 3.5]) q.ci(-0.5, y, 0.4, 0.34, 0.4, "#ffffff", { rx: 1.57 }); } }); }); },
  (m, r) => { giro(14, (a, i) => { const d = r + 6 + (i % 4) * 4; nuvem(m, Math.sin(a) * d, -5 + (i % 5) * 1.3, Math.cos(a) * d, 1.1 + (i % 3) * 0.5, i % 4 ? "#ffffff" : "#ffe3f0"); }); m.g(0, -7, -r - 16, {}, (q) => { ["#ff7f7f", "#ffb84d", "#ffe45c", "#7ddb6a", "#5fc8e8", "#a88bff"].forEach((c, i) => q.an(0, 0, 0, 13 - i * 0.8, 0.42, c, { arco: Math.PI, n: 22 })); }); },
  (m, r) => { giro(26, (a, i) => { const d = r + 9 + (i * 7) % 13; m.bo(Math.sin(a * 5 + i) * d, -3 + (i * 5) % 13, Math.cos(a * 5 + i) * d, 0.16 + (i % 3) * 0.08, "#fff6c9", { l: 1, m: 3, n: 5 }); }); m.bo(-r - 6, 7, -r - 10, 3.2, "#fff0b8", { l: 1 }); m.g(r + 9, 1, -r - 5, { rz: 0.35 }, (q) => { q.bo(0, 0, 0, 2.2, "#ff9ec4"); q.an(0, 0, 0, 3.3, 0.24, "#ffd9a0", { rx: 1.45, n: 24 }); }); giro(7, (a, i) => { const d = r + 7 + (i % 2) * 4; m.co(Math.sin(a) * d, -6, Math.cos(a) * d, 2.4, 3.6, "#4a3b93", { n: 7 }); }); },
  (m, r) => { giro(7, (a, i) => { const d = r + 8 + (i % 2) * 4; m.g(Math.sin(a) * d, -5, Math.cos(a) * d, { ry: a }, (q) => { if (i % 2) { q.an(0, 2.6, 0, 1.7, 0.5, "#ffb84d", { n: 16 }); giro(8, (b) => q.cx(Math.cos(b) * 2.3, 2.3 + Math.sin(b) * 2.3, 0, 0.6, 0.6, 0.8, "#ffb84d", { rz: b })); } else { q.cx(0, 0, 0, 3.2, 3, 2.6, "#c05a48", { b: 0.2 }); q.ci(0.8, 3, 0, 0.5, 3.4, "#8f4438"); nuvem(q, 0.8, 7.4, 0, 0.7, "#fff1e0"); q.ja(0, 0, 3.2, 2.6, 0.6, 2.6, 3, 1, "#ffe9a8", { l: 1 }); } }); }); },
];
/** Uma malha só com tudo que fica em volta da arena. */
export function enfeites(tema, raio) { const m = new Massa(); ENFEITES[tema](m, raio); return crua(m); }

// ---------- os bonecos ----------
/** Sem mexer no tamanho nem no pé: `pronta()` da massa ajusta os dois. */
export function crua(m) { const antes = m.p; let r = 0; for (let i = 0; i < antes.length; i += 3) r = Math.max(r, Math.hypot(antes[i], antes[i + 2])); let y0 = 1e9; for (let i = 1; i < antes.length; i += 3) y0 = Math.min(y0, antes[i]); const g = m.pronta(r), p = g.attributes.position.array; for (let i = 1; i < p.length; i += 3) p[i] += y0; g.computeBoundingSphere(); return g; }
export function corpo() { const m = new Massa(); m.to(0, 0.08, 0, [[0, 0], [0.24, 0], [0.37, 0.08], [0.4, 0.26], [0.385, 0.52], [0.33, 0.76], [0.21, 0.93], [0.08, 0.985], [0, 0.99]], "#ffffff", { n: 16 }); return crua(m); }
export function rosto() { const m = new Massa(); for (const s of [-1, 1]) { m.bo(s * 0.135, 0.72, 0.29, 0.115, "#ffffff", { sz: 0.6, m: 7, n: 12 }); m.bo(s * 0.125, 0.715, 0.352, 0.058, "#1b1530", { sz: 0.5 }); m.bo(s * 0.105, 0.742, 0.382, 0.02, "#ffffff"); } m.bo(0, 0.545, 0.372, 0.075, "#7c2336", { sy: 0.55, sz: 0.4 }); m.bo(0, 0.528, 0.392, 0.045, "#ff8f9f", { sy: 0.5, sz: 0.4 }); return crua(m); }
export function membro() { const m = new Massa(); m.bo(0, 0, 0, 0.12, "#ffffff", { m: 5, n: 8 }); return crua(m); }
const olho = 0.72;
const EXTRAS = [
  (m) => { for (const s of [-1, 1]) m.an(s * 0.15, olho, 0.37, 0.13, 0.026, "#3a3f55", { n: 14 }); m.co(0, 1.02, 0, 0.1, 0.28, "#ffe066", { rz: 0.4 }); },
  (m) => { m.do(0, 0.84, 0, 0.35, "#e5483f", { sy: 0.85 }); m.bo(0, 0.86, 0.36, 0.25, "#e5483f", { sy: 0.16 }); },
  (m) => { m.g(0, 1.08, 0.05, {}, (q) => { q.bo(0, 0, 0, 0.07, "#ff5f8f"); for (const s of [-1, 1]) q.bo(s * 0.17, 0.02, 0, 0.14, "#ff7fa8", { sz: 0.6 }); }); },
  (m) => { m.bo(0, 0.4, 0.3, 0.24, "#ffffff", { sz: 0.55, sy: 1.1 }); for (const s of [-1, 1]) { m.bo(s * 0.2, 0.52, 0.28, 0.12, "#ffffff"); m.bo(s * 0.09, 0.585, 0.39, 0.08, "#ffffff", { sy: 0.5 }); } },
  (m) => { m.to(0, 0.98, 0, [[0.21, 0], [0.24, 0.13], [0.2, 0.13], [0.18, 0]], "#ffc21a", { n: 12 }); giro(5, (a) => m.co(Math.sin(a) * 0.21, 1.09, Math.cos(a) * 0.21, 0.07, 0.17, "#ffd94d")); },
  (m) => { m.an(0, 0.72, 0, 0.42, 0.045, "#e5483f", { arco: Math.PI, n: 14 }); for (const s of [-1, 1]) m.bo(s * 0.41, 0.7, 0, 0.13, "#d63a34", { sx: 0.6 }); },
  (m) => { m.g(0.2, 0.98, 0.16, { rx: 0.5 }, (q) => { giro(6, (a) => q.bo(Math.cos(a) * 0.1, Math.sin(a) * 0.1, 0, 0.065, "#ffffff", { sz: 0.5 })); q.bo(0, 0, 0.03, 0.055, "#ffc21a"); }); },
  (m) => { m.do(0, 0.84, 0, 0.36, "#8a5cd6", { sy: 0.95 }); m.an(0, 0.86, 0, 0.35, 0.06, "#a27ae6", { rx: 1.5708, n: 16 }); m.bo(0, 1.25, 0, 0.1, "#c9aefc"); },
  (m) => { m.bo(-0.14, olho, 0.38, 0.12, "#262a3d", { sz: 0.35 }); m.an(0, 0.8, 0, 0.36, 0.022, "#262a3d", { rx: 1.35, n: 18 }); },
  (m) => { m.ci(0, 0.96, 0, 0.22, 0.18, "#ffffff"); m.bo(0, 1.24, 0, 0.27, "#ffffff", { sy: 0.65 }); m.bo(0.17, 1.2, 0.08, 0.15, "#ffffff"); m.bo(-0.17, 1.2, 0.08, 0.15, "#ffffff"); },
  (m) => { m.do(0, 0.8, -0.03, 0.37, "#8a4b2a", { sy: 0.75 }); for (const s of [-1, 1]) { m.bo(s * 0.42, 0.62, 0, 0.1, "#8a4b2a"); m.bo(s * 0.46, 0.48, 0, 0.085, "#8a4b2a"); m.bo(s * 0.48, 0.37, 0, 0.06, "#ff5f8f"); } },
  (m) => { m.bo(0, 1.1, 0, 0.08, "#c9aefc"); },
  (m) => { for (const s of [-1, 1]) m.bo(s * 0.1, 0.6, 0.38, 0.1, "#2b2f45", { sy: 0.5, sz: 0.5, rz: s * -0.3 }); },
  (m) => { m.an(0, 0.36, 0, 0.38, 0.085, "#8a5cd6", { rx: 1.5708, n: 16 }); m.cx(0.18, 0.08, 0.38, 0.15, 0.3, 0.07, "#a27ae6"); },
  (m) => { for (const s of [-1, 1]) { m.co(s * 0.2, 0.92, 0, 0.13, 0.28, "#ffb91a", { rz: s * -0.3 }); m.co(s * 0.2, 0.95, 0.05, 0.07, 0.18, "#ff9fb4", { rz: s * -0.3 }); } },
  (m) => { m.co(0, 1.0, 0, 0.2, 0.42, "#ff7fa0", { n: 12 }); m.an(0, 1.12, 0, 0.14, 0.025, "#ffe45c", { rx: 1.5708 }); m.bo(0, 1.43, 0, 0.07, "#5fc8e8"); },
];
export function extra(boneco) { const m = new Massa(); EXTRAS[boneco % 16](m); return crua(m); }
export function bolinha() { const m = new Massa(); m.bo(0, 0, 0, 1, "#ffffff", { m: 10, n: 16 }); return crua(m); }
export function rolo() { const m = new Massa(); m.g(0, 0, 0, { rz: -Math.PI / 2 }, (q) => q.to(0, -0.5, 0, [[0, 0], [0.92, 0.0], [1, 0.02], [1, 0.98], [0.92, 1], [0, 1]], "#ffffff", { n: 12 })); return crua(m); }
export function cubo() { const m = new Massa(); m.cx(0, -0.5, 0, 1, 1, 1, "#ffffff", { b: 0.06 }); return crua(m); }
