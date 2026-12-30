// O lugar de cada mundo: o fundo inteiro pintado uma vez, e as figurinhas de pedra, toca, moita e comida.
import { acaso } from "./conta.js?v=f77ef1637f";
import { bola, claro, escuro, folha, forma, massa, mistura, rolo } from "./arte.js?v=f77ef1637f";

const TAU = Math.PI * 2;
export const BEIRA = 22; // o quanto o fundo passa da borda do mundo, em unidades
export const TINTAS = [{ borda: "#0f4f8a", vento: "#d8f6ff", po: "#c9f2ff" }, { borda: "#2f6b35", vento: "#ffd98a", po: "#e8d9a0" }, { borda: "#4a86d8", vento: "#ffffff", po: "#ffffff" }];

/** O mundo inteiro numa folha. Devolve a folha e quantos pontos por unidade. */
export function fundo(mundo, cfg) {
  const L = cfg.larg + BEIRA * 2, A = cfg.alto + BEIRA * 2, e = Math.min(14, 2000 / L), c = folha(L * e, A * e), x = c.getContext("2d"), s = cfg.semente, r = (a, b) => acaso(s, 900 + a, b); x.scale(e, e); const W = cfg.larg, H = cfg.alto, B = BEIRA;
  const g = x.createLinearGradient(0, 0, 0, A); (mundo === 0 ? [[0, "#8fe6f5"], [0.16, "#45c3e8"], [0.55, "#2389c9"], [1, "#155a9c"]] : mundo === 1 ? [[0, "#8ccf62"], [0.5, "#79c257"], [1, "#66b04c"]] : [[0, "#5a8fe8"], [0.45, "#86c3f7"], [0.8, "#c9e9ff"], [1, "#ffe9d2"]]).forEach((q) => g.addColorStop(...q)); x.fillStyle = g; x.fillRect(0, 0, L, A);
  if (mundo === 0) {
    x.globalAlpha = 0.1; x.fillStyle = "#fff"; for (let i = 0; i < 9; i++) { const a = r(1, i) * L; x.beginPath(); x.moveTo(a, 0); x.lineTo(a + 3 + r(2, i) * 4, 0); x.lineTo(a - 8 + r(3, i) * 4, A); x.lineTo(a - 14, A); x.fill(); } x.globalAlpha = 1;
    for (let i = 0; i < 16; i++) { x.fillStyle = "#0f4f8a30"; x.beginPath(); x.ellipse(r(4, i) * L, B + H * (0.45 + r(5, i) * 0.6), 6 + r(6, i) * 9, 3 + r(7, i) * 5, 0, 0, TAU); x.fill(); }
    ondas(x, "#e2c48d", L, B + H - 0.5, A, s); ondas(x, "#cfa86c", L, B + H + 4.5, A, s + 1); x.fillStyle = "#eafcff"; x.fillRect(0, 0, L, B - 1.2); ondas(x, "#bff0fa", L, B - 2.4, B + 0.2, s + 2);
    for (let i = 0; i < W / 3; i++) { const a = r(8, i) * L, k = ["#ff7f92", "#ff9f4a", "#b77bf0", "#4fc98a", "#ffd45c"][Math.floor(r(9, i) * 5)], y = B + H + 0.4 + r(10, i) * 2; if (r(11, i) < 0.5) for (const d of [-0.5, 0, 0.5]) rolo(x, k, [[a, y], [a + d, y - 0.8], [a + d * 2.1, y - 1.5 - r(12, i)]], 0.42, 0.26); else for (const d of [-0.4, 0.1, 0.5]) rolo(x, "#2fa86a", [[a + d, y], [a + d + 0.6, y - 1.5], [a + d - 0.3, y - 2.6 - r(12, i)]], 0.34, 0.12); }
  } else if (mundo === 1) {
    for (let i = 0; i < 46; i++) { x.fillStyle = i % 2 ? "#5fa84638" : "#a6dd7c40"; x.beginPath(); x.ellipse(r(1, i) * L, r(2, i) * A, 4 + r(3, i) * 7, 3 + r(4, i) * 4, r(5, i) * 3, 0, TAU); x.fill(); }
    for (let i = 0; i < 9; i++) { x.fillStyle = "#c99a5f48"; x.beginPath(); x.ellipse(B + r(6, i) * W, B + r(7, i) * H, 4 + r(8, i) * 5, 2 + r(9, i) * 2, r(10, i) * 3, 0, TAU); x.fill(); }
    for (let i = 0; i < W * H / 9; i++) { const a = r(11, i) * L, b = r(12, i) * A, q = r(13, i); if (q < 0.72) { x.strokeStyle = q < 0.36 ? "#4f963c90" : "#b3e58890"; x.lineWidth = 0.13; x.lineCap = "round"; for (const d of [-0.28, 0, 0.28]) { x.beginPath(); x.moveTo(a + d * 0.5, b); x.quadraticCurveTo(a + d * 0.6, b - 0.3, a + d, b - 0.55); x.stroke(); } } else if (q < 0.9) { const k = ["#fff", "#ffd23d", "#ff8fc0", "#c79bff"][Math.floor(r(14, i) * 4)]; x.fillStyle = k; for (let p = 0; p < 5; p++) { x.beginPath(); x.arc(a + Math.cos(p * 1.257) * 0.17, b + Math.sin(p * 1.257) * 0.17, 0.12, 0, TAU); x.fill(); } x.fillStyle = "#f59a23"; x.beginPath(); x.arc(a, b, 0.1, 0, TAU); x.fill(); } else { x.fillStyle = "#8a6a4570"; x.beginPath(); x.ellipse(a, b, 0.22, 0.15, 0, 0, TAU); x.fill(); } }
    const copas = []; for (let i = 0; i < (L + A) * 1.5; i++) { const q = r(15, i) * 2 * (L + A), f = r(16, i) * (B - 4.2); copas.push(q < L ? [q, f] : q < 2 * L ? [q - L, A - f] : q < 2 * L + A ? [f, q - 2 * L] : [L - f, q - 2 * L - A]); } copas.sort((a, b) => a[1] - b[1]); for (const [i, [a, b]] of copas.entries()) { const R = 2.2 + r(17, i) * 1.3; x.fillStyle = "#1a40203c"; x.beginPath(); x.ellipse(a, b + R * 0.75, R, R * 0.45, 0, 0, TAU); x.fill(); bola(x, ["#2f8f4a", "#3da357", "#27793f"][i % 3], a, b, R, R * 0.9, 0, 0.12); }
  } else {
    const nuvem = (a, b, R, cor, alfa) => { x.globalAlpha = alfa; x.fillStyle = cor; for (const [p, q, k] of [[0, 0, 1], [-1.1, 0.25, 0.7], [1.1, 0.2, 0.75], [0.5, -0.4, 0.7], [-0.5, -0.35, 0.65]]) { x.beginPath(); x.arc(a + p * R, b + q * R, R * k, 0, TAU); x.fill(); } x.globalAlpha = 1; };
    for (let i = 0; i < 26; i++) nuvem(r(1, i) * L, r(2, i) * A, 1.6 + r(3, i) * 3, "#ffffff", 0.16 + r(4, i) * 0.14);
    x.fillStyle = "#ffe27a"; x.beginPath(); x.arc(L * 0.8, B * 0.75, 3.2, 0, TAU); x.fill(); x.fillStyle = "#ffe27a40"; x.beginPath(); x.arc(L * 0.8, B * 0.75, 4.6, 0, TAU); x.fill();
    for (let i = 0; i < 7; i++) { x.strokeStyle = ["#ff6b6b", "#ff9f43", "#ffd93d", "#6bcb77", "#4d96ff", "#6a5acd", "#b061dc"][i] + "60"; x.lineWidth = 0.75; x.beginPath(); x.arc(L * 0.3, A * 0.86, L * 0.25 - i * 0.75, Math.PI, TAU); x.stroke(); }
    ondas(x, "#8fcf8a", L, B + H + 3.5, A, s, 2.2); ondas(x, "#64b06f", L, B + H + 6.5, A, s + 1, 1.8); for (let i = 0; i < 40; i++) nuvem(r(5, i) * L, B + H + 1.4 + r(6, i) * 1.8, 1.2 + r(7, i), "#ffffff", 0.75);
  }
  return { c, e };
}
function ondas(x, cor, L, y, ate, s, alto = 0.8) { const p = new Path2D(); p.moveTo(-1, ate + 1); p.lineTo(-1, y); for (let a = 0; a <= L + 4; a += 4) p.quadraticCurveTo(a - 2, y + (acaso(s, 60, a) - 0.5) * alto * 2.4, a, y + (acaso(s, 61, a) - 0.5) * alto); p.lineTo(L + 4, ate + 1); p.closePath(); massa(x, cor, p, [0, y - 1, L, ate + 1], 0.12); }

// ---------- figurinhas do lugar: desenhadas numa caixa de -1,3 a 1,3, em que o raio da coisa é 1 ----------
export const CAIXA = 1.3;
const PEDRA = [
  (x, v) => { const k = ["#8b93a8", "#a08f9c", "#7f9aa8"][v]; bola(x, k, 0.35, 0.2, 0.68, 0.62, 0, 0.05); bola(x, claro(k, 0.08), -0.28, 0.02, 0.76, 0.8, 0.2, 0.05); for (const [a, b, c] of [[0.45, -0.4, "#ff8fa8"], [0.72, -0.18, "#ffb35c"], [-0.6, 0.62, "#5fd0a0"]]) for (const d of [-0.14, 0, 0.14]) rolo(x, c, [[a, b + 0.1], [a + d, b - 0.12], [a + d * 1.7, b - 0.3]], 0.11, 0.09); },
  (x, v) => { const k = ["#9a948c", "#8f9a8a", "#a89684"][v]; x.fillStyle = "#1a402050"; x.beginPath(); x.ellipse(0.05, 0.72, 1.05, 0.4, 0, 0, TAU); x.fill(); bola(x, k, 0.38, 0.22, 0.66, 0.6, 0, 0.05); bola(x, claro(k, 0.1), -0.26, 0, 0.78, 0.8, -0.2, 0.05); forma(x, "#63b04a", [[-0.95, -0.25], [-0.5, -0.86], [0.1, -0.82], [0.35, -0.4], [0, -0.5], [-0.3, -0.3], [-0.6, -0.42]], 0.03); },
  (x, v) => { const k = ["#7f86a8", "#8a7fa8", "#7a92b0"][v]; for (const [a, b, r] of [[-0.55, 0.12, 0.52], [0.5, 0.15, 0.55], [0, -0.28, 0.66], [0.02, 0.35, 0.6]]) bola(x, k, a, b, r, r * 0.92, 0, 0.05); forma(x, "#ffd93d", [[0.05, -0.1, 1], [-0.3, 0.42, 1], [-0.04, 0.38, 1], [-0.16, 0.86, 1], [0.32, 0.24, 1], [0.06, 0.26, 1], [0.28, -0.1, 1]], 0.05); },
];
const TOCA = [
  (x) => { for (let i = 0; i < 11; i++) { const a = (i / 11) * TAU, k = ["#ff7f92", "#ff9f5c", "#c97bf0"][i % 3]; for (const d of [-0.18, 0.18]) rolo(x, k, [[Math.cos(a) * 0.72, Math.sin(a) * 0.72], [Math.cos(a + d) * 0.98, Math.sin(a + d) * 0.98], [Math.cos(a + d * 1.3) * 1.2, Math.sin(a + d * 1.3) * 1.2]], 0.24, 0.16); } buraco(x, "#d9607a", "#12355e"); },
  (x) => { x.fillStyle = "#1a402050"; x.beginPath(); x.ellipse(0.05, 0.4, 1.15, 0.85, 0, 0, TAU); x.fill(); for (let i = 0; i < 7; i++) { const a = (i / 7) * TAU + 0.3; rolo(x, "#7a4f2e", [[Math.cos(a) * 0.6, Math.sin(a) * 0.6], [Math.cos(a) * 1.18, Math.sin(a) * 1.12]], 0.42, 0.2); } bola(x, "#8a5a34", 0, 0, 1, 1, 0, 0.05); for (const r of [0.92, 0.82]) { x.strokeStyle = "#5c3a2060"; x.lineWidth = 0.035; x.beginPath(); x.arc(0, 0, r, 0, TAU); x.stroke(); } buraco(x, "#c99a62", "#2c1c18"); },
  (x) => { for (let i = 0; i < 26; i++) { const a = (i / 26) * TAU; rolo(x, ["#b98a55", "#a07343", "#cfa36c"][i % 3], [[Math.cos(a) * 0.95, Math.sin(a) * 0.95], [Math.cos(a + 0.35) * 1.08, Math.sin(a + 0.35) * 1.08], [Math.cos(a + 0.75) * 0.95, Math.sin(a + 0.75) * 0.95]], 0.13, 0.08); } bola(x, "#b98a55", 0, 0, 0.98, 0.98, 0, 0.05); buraco(x, "#d9b27a", "#5a3d2c"); },
];
function buraco(x, aro, dentro) { bola(x, aro, 0, 0, 0.82, 0.82, 0, 0.04); const g = x.createRadialGradient(0, 0.1, 0.1, 0, 0, 0.7); g.addColorStop(0, mistura(dentro, "#ffffff", 0.16)); g.addColorStop(1, dentro); x.fillStyle = g; x.beginPath(); x.arc(0, 0, 0.7, 0, TAU); x.fill(); }
const MOITA = [
  (x, v) => { const k = ["#2fa86a", "#3bb58f", "#7bb83a"][v]; for (let i = 0; i < 15; i++) { const a = -1.02 + i * 0.146, t = 0.75 + ((i * 7) % 5) * 0.11; rolo(x, i % 2 ? k : escuro(k, 0.16), [[a * 0.85, 0.95], [a + 0.22, 0.3], [a - 0.2, -0.2], [a + 0.1, 0.65 - t * 1.6]], 0.2, 0.09); } },
  (x, v) => { const k = ["#2f8f4a", "#4a9a35", "#23805a"][v]; x.fillStyle = "#1a402050"; x.beginPath(); x.ellipse(0, 0.78, 1.1, 0.35, 0, 0, TAU); x.fill(); for (const [a, b, r] of [[-0.6, 0.35, 0.5], [0.62, 0.35, 0.52], [0, 0.45, 0.58], [-0.42, -0.3, 0.55], [0.42, -0.32, 0.56], [0, -0.1, 0.62], [0.02, -0.62, 0.42]]) bola(x, (a + b) % 0.3 > 0.1 ? k : claro(k, 0.08), a, b, r, r * 0.92, 0, 0.04); for (const [a, b] of [[-0.4, -0.35], [0.35, 0.1], [0.05, -0.65], [-0.55, 0.35], [0.7, 0.4]]) bola(x, ["#ff5a5f", "#ffd23d", "#c79bff"][v], a, b, 0.09, 0.09, 0, 0.02); },
  (x) => { for (const [a, b, r] of [[-0.68, 0.18, 0.46], [0.7, 0.2, 0.46], [-0.3, -0.36, 0.56], [0.36, -0.3, 0.56], [0, 0.3, 0.66], [0, -0.05, 0.6]]) bola(x, "#f4f8ff", a, b, r, r * 0.88, 0, 0.001); },
];
const estrela = (x, cor, r) => forma(x, cor, Array.from({ length: 10 }, (_, i) => { const a = (i * Math.PI) / 5 - Math.PI / 2, q = i % 2 ? r * 0.52 : r * 1.12; return [Math.cos(a) * q, Math.sin(a) * q]; }), 0.08);
/** Comida miúda (0 a 2) e a grande (3). */
const COMIDA = [
  [(x) => { bola(x, "#a6e85a", 0, 0, 0.62, 0.62, 0, 0.09); bola(x, "#d8ff9a", -0.15, -0.18, 0.2, 0.2, 0, 0.001); }, (x) => estrela(x, "#ff9ac4", 0.75), (x) => bola(x, "#ffd45c", 0, 0, 0.72, 0.45, 0.5, 0.09), (x) => { for (const a of [-0.5, -0.17, 0.17, 0.5]) rolo(x, a > 0 ? "#38c172" : "#6fdc6a", [[a * 0.7, 0.95], [a + 0.6, 0.1], [a * 2, -1]], 0.36, 0.16); bola(x, "#ff7f5c", 0, 0.75, 0.38, 0.3, 0, 0.06); }],
  [(x) => { bola(x, "#e8352f", 0, 0.1, 0.62, 0.6, 0, 0.09); rolo(x, "#4a8f35", [[0, -0.4], [0.15, -0.8]], 0.14, 0.1); }, (x) => bola(x, "#5a2d7a", 0, 0, 0.66, 0.66, 0, 0.09), (x) => { forma(x, "#ffb03a", [[-0.5, -0.4], [0.5, -0.4], [0.35, 0.5], [0, 0.75], [-0.35, 0.5]], 0.09); bola(x, "#4a8f35", 0, -0.5, 0.3, 0.14, 0, 0.04); }, (x) => { forma(x, "#ffb62e", [[-0.6, -0.25], [0, -0.42], [0.6, -0.25], [0.68, 0.45], [0, 1.05], [-0.68, 0.45]], 0.07); x.strokeStyle = "#b8741a90"; x.lineWidth = 0.07; for (const d of [-0.22, 0.12]) { x.beginPath(); x.moveTo(-0.4, d); x.lineTo(0.3, d + 0.5); x.moveTo(0.4, d); x.lineTo(-0.3, d + 0.5); x.stroke(); } for (const d of [-0.45, 0.45, -0.2, 0.2, 0]) forma(x, "#3fa35a", [[d * 0.3 - 0.14, -0.25], [d * 1.2, -1.15, 1], [d * 0.3 + 0.14, -0.25]], 0.05); }],
  [(x) => { x.strokeStyle = "#ffffff"; x.lineWidth = 0.1; for (let i = 0; i < 7; i++) { const a = -2.8 + i * 0.42; x.beginPath(); x.moveTo(0, 0.35); x.lineTo(Math.cos(a) * 0.85, 0.15 + Math.sin(a) * 0.85); x.stroke(); } bola(x, "#a8703a", 0, 0.5, 0.17, 0.3, 0, 0.05); }, (x) => estrela(x, "#ffe14a", 0.75), (x) => forma(x, "#5cc0ff", [[0, -0.95, 1], [0.6, 0.1], [0.45, 0.7], [-0.45, 0.7], [-0.6, 0.1]], 0.09), (x) => { rolo(x, "#fff2df", [[0, 0.4], [0, 1.15]], 0.14, 0.12); for (const [a, b, r] of [[-0.42, 0.1, 0.45], [0.42, 0.1, 0.45], [0, -0.4, 0.55], [0, 0.2, 0.5]]) bola(x, "#ff9ed2", a, b, r, r, 0, 0.04); }],
];
const TODAS = { pedra: PEDRA, toca: TOCA, moita: MOITA }, cache = new Map();
export function coisa(tipo, mundo, v, tam) { const k = `${tipo}${mundo}${v}/${tam}`; let c = cache.get(k); if (c) return c; c = folha(tam); const x = c.getContext("2d"); x.scale(tam / 2 / CAIXA, tam / 2 / CAIXA); x.translate(CAIXA, CAIXA); x.lineJoin = "round"; (tipo === "comida" ? COMIDA[mundo][v] : TODAS[tipo][mundo])(x, v); cache.set(k, c); return c; }
export const limparCoisas = () => cache.clear();
