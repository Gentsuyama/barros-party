// A massinha das Cobrinhas: bolas, cabeças, chapéus e arenas, tudo desenhado aqui. O corpo é uma fila de bolas prontas (carimbos), que o celular pinta depressa.
import { ENFEITES } from "./enfeites.js?v=54c78d4f9d";
import { ARENAS } from "./arenas.js?v=54c78d4f9d";
import { fechado, U } from "./motor.js?v=54c78d4f9d";

const TAU = Math.PI * 2, rgb = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
export const mistura = (a, b, k) => { const p = rgb(a), q = rgb(b); return "#" + p.map((v, i) => Math.round(v + (q[i] - v) * k).toString(16).padStart(2, "0")).join(""); };
/** Letra escura some em cima desta cor? */
export const ehEscura = (c) => { const [r, g, b] = rgb(c); return r * 0.3 + g * 0.59 + b * 0.11 < 112; };
const claro = (c, k = 0.35) => mistura(c, "#ffffff", k), escuro = (c, k = 0.35) => mistura(c, "#1a1030", k);
const folha = (w, h = w) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; };
export const limpar = () => { bolas.clear(); chapeus.clear(); chaos.clear(); graos.clear(); }; // solta a memória ao sair

// ---------- bolas de massinha ----------
const bolas = new Map(), T = 72;
/** Uma bola de massinha: `marca` põe um enfeite no meio dela. */
export function bola(cor, marca = "") {
  const chave = cor + marca; let c = bolas.get(chave); if (c) return c;
  if (bolas.size > 400) bolas.clear();
  c = folha(T); const x = c.getContext("2d"), m = T / 2, r = m - 2;
  let g = x.createRadialGradient(m - r * 0.35, m - r * 0.45, r * 0.1, m, m, r); g.addColorStop(0, claro(cor, 0.34)); g.addColorStop(0.45, cor); g.addColorStop(0.82, escuro(cor, 0.14)); g.addColorStop(1, escuro(cor, 0.42));
  x.fillStyle = g; x.beginPath(); x.arc(m, m, r, 0, TAU); x.fill(); x.save(); x.clip();
  if (marca === "ponto" || marca === "preto") { x.fillStyle = marca === "ponto" ? claro(cor, 0.8) : "#33202c"; for (const [a, b, q] of [[-0.42, -0.2, 0.2], [0.36, 0.3, 0.23], [0.3, -0.5, 0.13]]) { x.beginPath(); x.arc(m + a * r, m + b * r, q * r, 0, TAU); x.fill(); } }
  if (marca === "semente") { x.fillStyle = "#3a1a22"; for (const [a, b] of [[-0.35, 0], [0.35, 0.15]]) { x.beginPath(); x.ellipse(m + a * r, m + b * r, r * 0.1, r * 0.18, 0.4, 0, TAU); x.fill(); } }
  if (marca === "estrela") estrela(x, m, m, r * 0.55, "#ffe27a");
  if (marca === "risco") { x.strokeStyle = claro(cor, 0.75); x.lineWidth = r * 0.24; x.beginPath(); x.arc(m, m + r * 0.9, r, Math.PI * 1.1, Math.PI * 1.9); x.stroke(); }
  x.strokeStyle = "#ffffff30"; x.lineWidth = 1.5; for (const q of [0.34, 0.5]) { x.beginPath(); x.arc(m + r * 0.3, m + r * 0.35, r * q, 0.2, 1.7); x.stroke(); } // a marca do dedo
  x.restore(); x.fillStyle = "#ffffff70"; x.beginPath(); x.ellipse(m - r * 0.34, m - r * 0.5, r * 0.26, r * 0.15, -0.6, 0, TAU); x.fill();
  bolas.set(chave, c); return c;
}
function estrela(x, a, b, r, cor) { x.fillStyle = cor; x.beginPath(); for (let i = 0; i < 10; i++) { const g = (i * Math.PI) / 5 - Math.PI / 2, q = i % 2 ? r * 0.48 : r; x.lineTo(a + Math.cos(g) * q, b + Math.sin(g) * q); } x.closePath(); x.fill(); }
const ARCO = ["#f0533f", "#ff8f2e", "#ffc531", "#6cc24a", "#3fa9f5", "#5a62d8", "#b061dc"];
/** A cor de base, trocada pela da equipe quando há equipe. */
export const corBase = (vis, time) => time ?? ENFEITES.cores[vis[0]][1];
/** A bola do corpo na posição `k` (0 = logo atrás da cabeça). */
function pedaco(vis, k, time) {
  const cor = corBase(vis, time);
  switch (vis[1]) {
    case 1: return bola(k % 6 < 3 ? cor : claro(cor, 0.68));
    case 2: return bola(cor, k % 3 === 1 ? "ponto" : "");
    case 3: return bola(ARCO[Math.floor(k / 3) % 7]);
    case 4: return bola(k % 8 < 4 ? (time ?? "#ffc531") : "#3b2c2a");
    case 5: return k % 14 < 2 ? bola("#3f9b45") : k % 14 < 3 || k % 14 > 12 ? bola("#eaf5d8") : bola("#ef4d57", k % 3 === 0 ? "semente" : "");
    case 6: return bola(k % 6 < 3 ? "#f7f3ec" : "#35303a");
    case 7: return bola(mistura(cor, "#ffffff", Math.round((0.5 - 0.5 * Math.cos(k / 7)) * 8) / 11));
    case 8: return bola(time ?? (vis[0] ? cor : "#e8432e"), k % 3 === 0 ? "preto" : "");
    case 9: return bola(["#e8432e", "#e8432e", "#e8432e", "#35303a", "#f7f3ec", "#35303a"][k % 6]);
    case 10: return bola(["#ff9ecb", "#fff3f8", "#9fe6d3", "#fff3f8"][Math.floor(k / 2) % 4]);
    case 11: return bola(escuro(cor, 0.3), k % 4 === 0 ? "estrela" : "");
    default: return bola(cor);
  }
}
const corDaCabeca = (vis, time) => time ?? ({ 4: "#ffc531", 5: "#3f9b45", 6: "#f7f3ec", 9: "#e8432e", 10: "#ff9ecb", 11: escuro(corBase(vis), 0.3) }[vis[1]] ?? corBase(vis));

/** O corpo, da cabeça (0) para o rabo. `xs`, `ys`: posições na tela; `quebra(i)`: ali há um portal no meio. */
export function corpo(x, xs, ys, k, r, vis, { time = null, passo = 1, sombra = true, brilho = 0, quebra = null, desde = 0 } = {}) {
  if (k > 1 && sombra) {
    x.lineCap = x.lineJoin = "round"; x.beginPath(); x.moveTo(xs[0], ys[0]); for (let i = 2; i < k; i += 2) quebra?.(i) ? x.moveTo(xs[i], ys[i]) : x.lineTo(xs[i], ys[i]);
    x.save(); x.translate(r * 0.12, r * 0.34); x.strokeStyle = "#1a103038"; x.lineWidth = r * 1.95; x.stroke(); x.restore();
    if (time || brilho) { x.strokeStyle = brilho ? `rgba(255,255,255,${brilho})` : claro(time, 0.55); x.lineWidth = r * (brilho ? 2.7 : 2.36); x.stroke(); }
  }
  for (let i = k - 1; i > 0; i--) { const fim = k - i, q = r * (fim < 9 ? 0.45 + fim * 0.061 : 1); x.drawImage(pedaco(vis, (i + desde) * passo, time), xs[i] - q, ys[i] - q, q * 2, q * 2); }
}

/** A cabeça: vista de cima e um pouco de frente. `a`: para onde vai; `b`: para onde olha; boca de 0 a 1. */
export function cabeca(x, X, Y, r, a, vis, { olha = a, boca = 0, time = null, tonta = false, em = 0, pisca = false } = {}) {
  const R = r * 1.24, cor = corDaCabeca(vis, time), ca = Math.cos(a), sa = Math.sin(a), rosto = vis[3];
  x.drawImage(bola(cor), X - R, Y - R, R * 2, R * 2);
  const bx = X + ca * R * 0.62, by = Y + sa * R * 0.56; // boca, na ponta
  x.fillStyle = "#5b1f33"; x.beginPath(); x.ellipse(bx, by, R * (0.12 + boca * 0.2), R * (0.24 + boca * 0.2), a, 0, TAU); if (boca > 0.05 || rosto === 1) x.fill();
  if (rosto === 1 && boca < 0.3) { x.fillStyle = "#ff7b9c"; x.beginPath(); x.ellipse(bx + ca * R * 0.3, by + sa * R * 0.3, R * 0.26, R * 0.14, a, 0, TAU); x.fill(); }
  chapeu(x, vis[2], X - ca * R * 0.3, Y - sa * R * 0.22 - R * 0.12, R, ca * 0.2, cor);
  const olhos = [-1, 1].map((l) => [X + ca * R * 0.34 - sa * l * R * 0.5, Y + sa * R * 0.3 + ca * l * R * 0.46]).sort((p, q) => p[1] - q[1]);
  if (rosto === 5 || rosto === 4) { x.strokeStyle = "#2b2230"; x.lineWidth = R * 0.12; x.beginPath(); x.moveTo(...olhos[0]); x.lineTo(...olhos[1]); x.stroke(); }
  for (const [n, [ox, oy]] of olhos.entries()) {
    const q = R * 0.38;
    if (rosto === 4) { x.fillStyle = "#2b2230"; x.beginPath(); x.arc(ox, oy, q * 1.08, 0, TAU); x.fill(); x.fillStyle = "#ffffff80"; x.beginPath(); x.ellipse(ox - q * 0.35, oy - q * 0.4, q * 0.3, q * 0.16, -0.6, 0, TAU); x.fill(); continue; }
    x.fillStyle = "#1a103040"; x.beginPath(); x.arc(ox + q * 0.08, oy + q * 0.16, q * 1.04, 0, TAU); x.fill(); x.fillStyle = "#fffdf8"; x.beginPath(); x.arc(ox, oy, q, 0, TAU); x.fill();
    if (tonta) { x.strokeStyle = "#2b2230"; x.lineWidth = q * 0.2; x.beginPath(); for (let k = 0; k < 14; k++) { const g = k * 0.8 + em / 120, u = (k / 14) * q * 0.8; x.lineTo(ox + Math.cos(g) * u, oy + Math.sin(g) * u); } x.stroke(); continue; }
    const px = ox + Math.cos(olha) * q * 0.36, py = oy + Math.sin(olha) * q * 0.36;
    if (rosto === 7) { x.fillStyle = "#f0487a"; coracao(x, px, py, q * 0.72); } else { x.fillStyle = "#2b2230"; x.beginPath(); x.arc(px, py, q * 0.56, 0, TAU); x.fill(); x.fillStyle = "#fff"; x.beginPath(); x.arc(px - q * 0.18, py - q * 0.22, q * 0.18, 0, TAU); x.fill(); }
    const tampa = pisca ? 1 : rosto === 3 ? 0.5 : 0; if (tampa) { x.fillStyle = escuro(cor, 0.12); x.beginPath(); x.arc(ox, oy, q * 1.05, Math.PI + 0.0 - (tampa === 1 ? 1.57 : 0), TAU + (tampa === 1 ? 1.57 : 0)); x.fill(); }
    if (rosto === 2) { x.strokeStyle = "#2b2230"; x.lineWidth = q * 0.34; x.lineCap = "round"; const l = n ? 1 : -1, cx = X + ca * R * 0.5, cy = Y + sa * R * 0.45, vx = cx - ox, vy = cy - oy; x.beginPath(); x.moveTo(ox - vx * 0.5 - ca * q * 0.7, oy - vy * 0.5 - sa * q * 0.7); x.lineTo(ox + vx * 0.5 + ca * q * 0.1 * l * l, oy + vy * 0.5 + sa * q * 0.1); x.stroke(); }
    if (rosto === 5) { x.strokeStyle = "#2b2230"; x.lineWidth = R * 0.1; x.beginPath(); x.arc(ox, oy, q * 1.12, 0, TAU); x.stroke(); }
  }
  if (rosto === 6) { x.save(); x.translate(bx - ca * R * 0.1, by - sa * R * 0.1); x.rotate(a + Math.PI / 2); x.fillStyle = "#3b2622"; for (const l of [-1, 1]) { x.beginPath(); x.ellipse(l * R * 0.26, 0, R * 0.3, R * 0.13, l * 0.35, 0, TAU); x.fill(); } x.restore(); }
}
function coracao(x, a, b, r) { x.beginPath(); x.moveTo(a, b + r * 0.8); x.bezierCurveTo(a - r * 1.5, b - r * 0.3, a - r * 0.6, b - r * 1.2, a, b - r * 0.35); x.bezierCurveTo(a + r * 0.6, b - r * 1.2, a + r * 1.5, b - r * 0.3, a, b + r * 0.8); x.fill(); }

// ---------- chapéus: desenhados uma vez, num quadrado em que a cabeça tem raio 1 ----------
const chapeus = new Map(), HT = 168, HE = HT / 4.4;
const massa = (x, cor, f) => { x.save(); x.beginPath(); f(); x.fillStyle = cor; x.fill(); x.clip(); x.shadowColor = "transparent"; const g = x.createLinearGradient(-0.8, -1.8, 0.8, 0.4); g.addColorStop(0, "#ffffff66"); g.addColorStop(0.45, "#ffffff00"); g.addColorStop(1, "#1a103055"); x.fillStyle = g; x.fillRect(-2.2, -2.8, 4.4, 4.4); x.restore(); };
const PECAS = [null,
  (x, c) => { const k = c === "#3fa9f5" ? "#f0533f" : "#3f7fe0"; massa(x, k, () => x.ellipse(0, -0.35, 0.86, 0.62, 0, 0, TAU)); massa(x, escuro(k, 0.2), () => x.ellipse(0.62, -0.12, 0.66, 0.2, 0.08, 0, TAU)); massa(x, "#fff", () => x.arc(0, -0.92, 0.12, 0, TAU)); },
  (x) => { massa(x, "#ffc531", () => { x.moveTo(-0.75, 0); x.lineTo(-0.9, -0.95); x.lineTo(-0.42, -0.5); x.lineTo(0, -1.15); x.lineTo(0.42, -0.5); x.lineTo(0.9, -0.95); x.lineTo(0.75, 0); x.quadraticCurveTo(0, 0.22, -0.75, 0); }); for (const [a, b, c] of [[-0.45, -0.12, "#f0533f"], [0, -0.06, "#3fa9f5"], [0.45, -0.12, "#4fd1b0"]]) massa(x, c, () => x.arc(a, b, 0.14, 0, TAU)); },
  (x) => { massa(x, "#3a3346", () => x.ellipse(0, -0.05, 1.05, 0.3, 0, 0, TAU)); massa(x, "#3a3346", () => x.roundRect(-0.62, -1.35, 1.24, 1.32, 0.16)); massa(x, "#e8432e", () => x.rect(-0.62, -0.46, 1.24, 0.26)); },
  (x) => { for (const l of [-1, 1]) massa(x, "#ff5d8f", () => { x.moveTo(0, -0.42); x.bezierCurveTo(l * 0.5, -1.15, l * 1.2, -1, l * 0.98, -0.4); x.bezierCurveTo(l * 1.1, 0.15, l * 0.5, 0.2, 0, -0.42); }); massa(x, "#ffa3c1", () => x.arc(0, -0.42, 0.22, 0, TAU)); },
  (x) => { massa(x, "#4fd1b0", () => { x.moveTo(-0.62, 0); x.lineTo(0, -1.6); x.lineTo(0.62, 0); x.quadraticCurveTo(0, 0.2, -0.62, 0); }); for (const [a, b, c] of [[-0.16, -0.3, "#ffc531"], [0.22, -0.55, "#f0533f"], [-0.05, -0.9, "#fff"], [0.3, -0.12, "#fff"]]) massa(x, c, () => x.arc(a, b, 0.1, 0, TAU)); massa(x, "#ffc531", () => x.arc(0, -1.62, 0.2, 0, TAU)); },
  (x) => { massa(x, "#e8432e", () => { x.moveTo(-0.85, -0.1); x.bezierCurveTo(-0.8, -1.3, 0.8, -1.3, 0.85, -0.1); }); massa(x, "#fff6e9", () => x.roundRect(-0.98, -0.3, 1.96, 0.4, 0.2)); massa(x, "#fff6e9", () => x.arc(0, -1.12, 0.26, 0, TAU)); },
  (x) => { for (let i = 0; i < 6; i++) { const g = (i * TAU) / 6; massa(x, "#fff", () => x.ellipse(Math.cos(g) * 0.42, -0.5 + Math.sin(g) * 0.42, 0.32, 0.22, g, 0, TAU)); } massa(x, "#ffc531", () => x.arc(0, -0.5, 0.26, 0, TAU)); },
  (x, c) => { for (const l of [-1, 1]) { massa(x, c, () => { x.moveTo(l * 0.95, -0.1); x.lineTo(l * 0.92, -1.15); x.lineTo(l * 0.18, -0.62); }); massa(x, "#ffb3c8", () => { x.moveTo(l * 0.8, -0.35); x.lineTo(l * 0.8, -0.9); x.lineTo(l * 0.4, -0.6); }); } },
  (x, c) => { x.lineWidth = 0.13; x.strokeStyle = escuro(c, 0.3); x.lineCap = "round"; for (const l of [-1, 1]) { x.beginPath(); x.moveTo(l * 0.2, -0.3); x.quadraticCurveTo(l * 0.3, -1, l * 0.66, -1.2); x.stroke(); massa(x, "#ffc531", () => x.arc(l * 0.68, -1.26, 0.23, 0, TAU)); } },
  (x) => { massa(x, "#e9bd62", () => x.ellipse(0, -0.05, 1.28, 0.4, 0, 0, TAU)); massa(x, "#f2cd78", () => { x.moveTo(-0.62, -0.12); x.bezierCurveTo(-0.6, -1.1, 0.6, -1.1, 0.62, -0.12); }); massa(x, "#e8432e", () => x.rect(-0.62, -0.38, 1.24, 0.2)); },
  (x) => { x.lineWidth = 0.2; x.strokeStyle = "#4a4470"; x.beginPath(); x.arc(0, -0.05, 0.95, Math.PI, TAU); x.stroke(); for (const l of [-1, 1]) massa(x, "#4fd1b0", () => x.roundRect(l * 0.98 - 0.2, -0.34, 0.4, 0.66, 0.18)); },
  (x) => { massa(x, "#ffe9a8", () => { x.moveTo(-0.26, -0.35); x.lineTo(0.06, -1.65); x.lineTo(0.3, -0.35); }); x.strokeStyle = "#e0a83a"; x.lineWidth = 0.07; for (const b of [-0.65, -0.95, -1.22]) { x.beginPath(); x.moveTo(-0.2, b + 0.1); x.lineTo(0.22, b); x.stroke(); } for (const [a, b, c] of [[-0.5, -0.4, "#ff9ecb"], [-0.68, -0.05, "#9a62e0"], [0.5, -0.35, "#3fa9f5"]]) massa(x, c, () => x.arc(a, b, 0.26, 0, TAU)); },
  (x) => { for (const [a, b, r] of [[-0.48, -0.95, 0.42], [0.48, -0.95, 0.42], [0, -1.18, 0.5]]) massa(x, "#fffaf2", () => x.arc(a, b, r, 0, TAU)); massa(x, "#fffaf2", () => x.roundRect(-0.64, -0.75, 1.28, 0.78, 0.12)); },
];
function chapeu(x, qual, X, Y, R, inclina, cor) {
  if (!PECAS[qual]) return; const chave = qual + cor; let c = chapeus.get(chave);
  if (!c) { if (chapeus.size > 60) chapeus.clear(); c = folha(HT); const z = c.getContext("2d"); z.translate(HT / 2, HT * 0.64); z.scale(HE, HE); PECAS[qual](z, cor); chapeus.set(chave, c); }
  const t = R * 4.4; x.save(); x.translate(X, Y); x.rotate(inclina); x.drawImage(c, -t / 2, -t * 0.64, t, t); x.restore();
}
/** Uma cobrinha inteira num quadro, ondulando: a prévia do enfeite e a foto do fim. */
export function retrato(x, X, Y, comp, r, vis, em, op = {}) {
  const e = r * 0.62, k = Math.max(3, Math.floor(comp / e)), xs = [], ys = [];
  for (let i = 0; i < k; i++) { xs.push(X - i * e); ys.push(Y + Math.sin(i * 0.32 - em / 260) * r * 0.75 * Math.min(1, i / 6)); }
  corpo(x, xs, ys, k, r, vis, op); cabeca(x, xs[0], ys[0], r, Math.sin(-em / 260) * 0.15, vis, { ...op, em, pisca: em % 3400 < 130, olha: Math.sin(em / 900) * 0.5 });
}

// ---------- comida e poderes ----------
const graos = new Map(), DOCES = ["#ff6f91", "#ffc531", "#6fd3ff", "#8ee06b", "#c99bff", "#ff9d4d"];
export function grao(t, i, visual) {
  const chave = t >= 4 ? "r" + (visual[t - 4]?.[0] ?? 0) : t === 0 ? "b" + (i % 6) : "t" + t; let c = graos.get(chave); if (c) return c;
  if (t === 0) c = bola(DOCES[i % 6]); else if (t >= 4) c = bola(ENFEITES.cores[visual[t - 4]?.[0] ?? 0][1], "ponto"); else if (t === 3) c = bola("#f3e3c3");
  else { c = folha(96); const x = c.getContext("2d"); x.translate(48, 50); x.scale(40, 40);
    if (t === 1) { for (const l of [-1, 1]) massa(x, "#ff9ecb", () => { x.moveTo(l * 0.4, 0); x.lineTo(l * 1.05, -0.5); x.lineTo(l * 1.05, 0.5); }); massa(x, "#ff5d8f", () => x.arc(0, 0, 0.62, 0, TAU)); x.strokeStyle = "#fff"; x.lineWidth = 0.14; x.beginPath(); x.arc(0.1, 0, 0.34, 2, 5.4); x.stroke(); }
    else { massa(x, "#8a5638", () => x.roundRect(-0.85, -0.2, 1.7, 1, 0.2)); massa(x, "#ffe9f2", () => { x.moveTo(-0.9, 0); x.bezierCurveTo(-0.9, -0.7, 0.9, -0.7, 0.9, 0); x.bezierCurveTo(0.6, 0.4, 0.4, 0, 0.2, 0.2); x.bezierCurveTo(0, 0.5, -0.3, 0, -0.5, 0.2); x.bezierCurveTo(-0.7, 0.3, -0.9, 0.2, -0.9, 0); }); massa(x, "#e8432e", () => x.arc(0, -0.65, 0.27, 0, TAU)); } }
  graos.set(chave, c); return c;
}
export const TAM_GRAO = [0.29, 0.45, 0.68, 0.22];

// ---------- a arena ----------
const chaos = new Map();
function ladrilho(id) { // 8 x 8 casas, com os detalhes do tema; repete sem emenda
  let c = chaos.get(id); if (c) return c;
  const a = ARENAS.find((q) => q.id === id), S = 384, k = S / 8; c = folha(S); const x = c.getContext("2d"); x.fillStyle = a.chao; x.fillRect(0, 0, S, S);
  let s = 7; const sorte = () => ((s = (s * 48271) % 2147483647) / 2147483647), em = (n, f) => { for (let i = 0; i < n; i++) { const X = sorte() * S, Y = sorte() * S, q = sorte(); for (const dx of [-S, 0, S]) for (const dy of [-S, 0, S]) if (X + dx > -k * 3 && X + dx < S + k * 3 && Y + dy > -k * 3 && Y + dy < S + k * 3) { x.save(); x.translate(X + dx, Y + dy); f(q, i); x.restore(); } } };
  em(9, (q) => { x.fillStyle = a.chao2; x.beginPath(); x.ellipse(0, 0, k * (0.8 + q), k * (0.6 + q * 0.7), q * 6, 0, TAU); x.fill(); });
  const D = {
    quintal: () => { em(16, (q) => { x.strokeStyle = "#5aa53b"; x.lineWidth = 3; x.lineCap = "round"; for (const l of [-1, 0, 1]) { x.beginPath(); x.moveTo(l * 4, 0); x.lineTo(l * 8, -10 - q * 5); x.stroke(); } }); em(6, () => { for (let g = 0; g < 3; g++) { x.fillStyle = "#93d46c"; x.beginPath(); x.arc(Math.cos(g * 2.094) * 7, Math.sin(g * 2.094) * 7, 6.5, 0, TAU); x.fill(); } }); },
    portais: () => em(22, (q) => estrela(x, 0, 0, 2 + q * 6, "#ffffff" + (q > 0.6 ? "90" : "45"))),
    gelo: () => em(9, (q) => { x.strokeStyle = "#ffffffc0"; x.lineWidth = 3; x.lineCap = "round"; x.rotate(q * 3); for (let g = 0; g < 3; g++) { x.rotate(1.047); x.beginPath(); x.moveTo(-9, 0); x.lineTo(9, 0); x.stroke(); } }),
    rio: () => { em(14, (q) => { x.strokeStyle = "#69ad48"; x.lineWidth = 3; x.lineCap = "round"; for (const l of [-1, 1]) { x.beginPath(); x.moveTo(0, 0); x.lineTo(l * 6, -11 - q * 4); x.stroke(); } }); em(4, (q) => { x.fillStyle = "#c9c2b0"; x.beginPath(); x.ellipse(0, 0, 9 + q * 6, 7 + q * 3, q, 0, TAU); x.fill(); }); },
    biscoito: () => em(26, (q) => { x.fillStyle = q > 0.5 ? "#a86f43" : "#dcb47e"; x.beginPath(); x.arc(0, 0, 2 + q * 5, 0, TAU); x.fill(); }),
    noite: () => em(16, (q) => { x.strokeStyle = "#3b6a50"; x.lineWidth = 3; x.lineCap = "round"; for (const l of [-1, 0, 1]) { x.beginPath(); x.moveTo(l * 4, 0); x.lineTo(l * 8, -10 - q * 5); x.stroke(); } }),
    areia: () => em(8, (q) => { x.strokeStyle = "#e3bd62"; x.lineWidth = 4; x.lineCap = "round"; x.beginPath(); x.arc(0, 16, 20 + q * 10, 3.8, 5.6); x.stroke(); }),
    redemoinho: () => em(10, (q) => { x.strokeStyle = "#ffffff50"; x.lineWidth = 3.5; x.lineCap = "round"; x.beginPath(); x.arc(-9, 0, 9, 0.3, 2.8); x.arc(9, 0, 9, 2.8, 0.3, true); x.stroke(); }),
    doces: () => em(26, (q, i) => { x.rotate(q * 6); x.fillStyle = ["#fff", "#ff7eb6", "#9fe6d3", "#ffe27a"][i % 4]; x.beginPath(); x.roundRect(-8, -2.5, 16, 5, 2.5); x.fill(); }),
    carrossel: () => em(12, (q, i) => estrela(x, 0, 0, 7 + q * 6, i % 2 ? "#ffffffa0" : "#ff8b6b60")),
    porteiras: () => em(12, (q) => { x.fillStyle = "#d9ed9f"; x.beginPath(); x.ellipse(0, 0, 9, 3, q * 6, 0, TAU); x.ellipse(0, 0, 3, 9, q * 6, 0, TAU); x.fill(); }),
    fliperama: () => em(14, (q, i) => { x.fillStyle = ["#ff5d8f50", "#4fd1b050", "#ffc53150"][i % 3]; x.beginPath(); x.arc(0, 0, 4 + q * 8, 0, TAU); x.fill(); }),
    pista: () => em(12, (q) => { x.strokeStyle = "#ffffff60"; x.lineWidth = 4; x.lineCap = "round"; x.beginPath(); x.moveTo(-8, -7); x.lineTo(0, 0); x.lineTo(-8, 7); x.stroke(); }),
  }; D[id]?.();
  chaos.set(id, c); return c;
}
/** O chão, as zonas, os muros e a beirada. O desenho já está em casas: x.scale(z) foi feito. `v` é o jogo, `w` a arena, `R` o raio de agora, tudo em pedacinhos. */
export function arena(x, w, R, passo, { fases = 0, bases = null, times = null, frutas = null } = {}) {
  const a = w.a, u = 1 / U, c = w.R * u, r = R * u, t = passo;
  x.fillStyle = "#1a103040"; x.beginPath(); x.arc(c, c + 0.35, r + 0.95, 0, TAU); x.fill();
  x.fillStyle = a.borda; x.beginPath(); x.arc(c, c, r + 0.85, 0, TAU); x.fill();
  x.strokeStyle = "#ffffff55"; x.lineWidth = 0.2; x.beginPath(); x.arc(c, c, r + 0.6, 0, TAU); x.stroke(); x.strokeStyle = "#1a103030"; x.beginPath(); x.arc(c, c, r + 0.1, 0, TAU); x.stroke();
  x.save(); x.beginPath(); x.arc(c, c, r, 0, TAU); x.clip();
  const lad = x.createPattern(ladrilho(a.id), "repeat"); lad.setTransform(new DOMMatrix([8 / 384, 0, 0, 8 / 384, 0, 0])); x.fillStyle = lad; x.fillRect(c - r, c - r, 2 * r, 2 * r);
  for (const z of w.zonas) zona(x, z, u, t);
  if (bases) for (const [i, b] of w.bases.entries()) { x.fillStyle = times[i].cor + "88"; x.beginPath(); x.arc(b.x * u, b.y * u, b.r * u, 0, TAU); x.fill(); x.strokeStyle = times[i].cor; x.lineWidth = 0.35; x.setLineDash([1, 0.6]); x.stroke(); x.setLineDash([]); cesta(x, b.x * u, b.y * u, frutas?.[i] === -1 ? i : -1, t); }
  x.restore();
  for (const [i, par] of w.portas.entries()) for (const p of par) portal(x, p[0] * u, p[1] * u, ["#ff7eb6", "#ffc531", "#4fd1b0"][i % 3], t);
}
function zona(x, z, u, t) {
  const X = z.x * u, Y = z.y * u, r = (z.r ?? 0) * u, l = (z.w ?? 0) * u, h = (z.h ?? 0) * u;
  const disco = (cor) => { x.fillStyle = cor; x.beginPath(); x.arc(X, Y, r, 0, TAU); if (z.dentro) x.arc(X, Y, z.dentro * u, 0, TAU, true); x.fill(); };
  if (z.t === "gelo") { disco("#a9dbf2"); x.strokeStyle = "#ffffffcc"; x.lineWidth = 0.22; x.beginPath(); x.arc(X, Y, r - 0.15, 0, TAU); x.stroke(); x.lineWidth = 0.16; x.lineCap = "round"; for (let i = 0; i < 5; i++) { const g = i * 1.3 + z.x, q = r * (0.25 + 0.13 * i); x.beginPath(); x.arc(X + Math.cos(g) * r * 0.2, Y + Math.sin(g) * r * 0.2, q, g, g + 0.8); x.stroke(); } }
  else if (z.t === "areia") { disco("#d9a955"); x.strokeStyle = "#c08f40"; x.lineWidth = 0.18; for (let q = r * 0.3; q < r; q += r * 0.25) { x.beginPath(); x.arc(X, Y, q, 0, TAU); x.stroke(); } }
  else if (z.t === "corrente") { x.fillStyle = "#4db3e6"; x.fillRect(X, Y, l, h); x.fillStyle = "#e6d3a0"; x.fillRect(X, Y - 0.25, l, 0.5); x.fillRect(X, Y + h - 0.25, l, 0.5); x.strokeStyle = "#ffffff90"; x.lineWidth = 0.18; x.lineCap = "round"; const s = Math.sign(z.dx); for (let f = 0; f < 3; f++) for (let q = -2; q < l / 5 + 2; q++) { const a = X + ((((q * 5 + f * 1.7 + s * t * 0.07) % (l + 5)) + l + 5) % (l + 5)) - 2.5, b = Y + (h * (f + 0.5)) / 3; x.beginPath(); x.moveTo(a - s * 0.5, b - 0.45); x.lineTo(a, b); x.lineTo(a - s * 0.5, b + 0.45); x.stroke(); } }
  else if (z.t === "turbo") { const cor = "#ff9f1c"; if (z.r) { disco(cor); x.strokeStyle = "#fff"; x.lineWidth = 0.22; x.lineCap = "round"; const k = Math.round(r * 1.6), m = (r + z.dentro * u) / 2; for (let i = 0; i < k; i++) { const g = (i * TAU) / k + t * 0.004; x.save(); x.translate(X + Math.cos(g) * m, Y + Math.sin(g) * m); x.rotate(g); x.beginPath(); x.moveTo(-0.5, -0.3); x.lineTo(0, 0.3); x.lineTo(0.5, -0.3); x.stroke(); x.restore(); } } else { x.fillStyle = cor; x.beginPath(); x.roundRect(X, Y, l, h, 0.6); x.fill(); x.strokeStyle = "#ffffffd0"; x.lineWidth = 0.22; x.lineCap = "round"; const de = l > h; for (let q = 1; q < (de ? l : h) - 0.5; q += 2) { const a = de ? X + q : X + l / 2, b = de ? Y + h / 2 : Y + q; x.beginPath(); if (de) { x.moveTo(a, b - 0.5); x.lineTo(a + 0.4, b); x.lineTo(a, b + 0.5); } else { x.moveTo(a - 0.5, b); x.lineTo(a, b + 0.4); x.lineTo(a + 0.5, b); } x.stroke(); } } }
  else if (z.t === "anel") { disco("#ff9d80"); const k = 16, m = z.dentro * u; for (let i = 0; i < k; i += 2) { const g = (i * TAU) / k + t * 0.0094; x.fillStyle = "#fff0d8"; x.beginPath(); x.arc(X, Y, r, g, g + TAU / k); x.arc(X, Y, m, g + TAU / k, g, true); x.fill(); } }
  else { disco("#2f9fc4"); x.strokeStyle = "#ffffff80"; x.lineCap = "round"; for (let i = 0; i < 4; i++) { x.lineWidth = 0.26; x.beginPath(); for (let k = 0; k < 14; k++) { const q = (k / 14) * r * 0.95, g = i * 1.57 + t * 0.03 - k * 0.22; x.lineTo(X + Math.cos(g) * q, Y + Math.sin(g) * q); } x.stroke(); } }
}
function portal(x, X, Y, cor, t) { for (let i = 0; i < 4; i++) { x.fillStyle = i % 2 ? claro(cor, 0.5) : cor; x.beginPath(); x.ellipse(X, Y, 1.45 - i * 0.33, 1.3 - i * 0.33, t * 0.06 + i, 0, TAU); x.fill(); } x.fillStyle = "#fff"; x.beginPath(); x.arc(X, Y, 0.22, 0, TAU); x.fill(); }
function cesta(x, X, Y, fruta, t) { x.fillStyle = "#1a103030"; x.beginPath(); x.ellipse(X, Y + 0.75, 1.5, 0.5, 0, 0, TAU); x.fill(); if (fruta >= 0) desenharFruta(x, X, Y - 0.5 + Math.sin(t / 8) * 0.08, 1, fruta); x.fillStyle = "#b9793f"; x.beginPath(); x.moveTo(-1.3 + X, Y); x.lineTo(1.3 + X, Y); x.lineTo(1 + X, Y + 1); x.lineTo(-1 + X, Y + 1); x.fill(); x.fillStyle = "#d99a5b"; x.beginPath(); x.roundRect(X - 1.45, Y - 0.2, 2.9, 0.45, 0.2); x.fill(); }
/** 0: abacaxi, da primeira equipe. 1: morangão, da segunda. */
export function desenharFruta(x, X, Y, r, qual) {
  x.fillStyle = "#4f9a4a"; for (const g of [-0.6, 0, 0.6]) { x.beginPath(); x.ellipse(X + g * r * 0.6, Y - r * 0.95, r * 0.2, r * 0.5, g, 0, TAU); x.fill(); }
  if (qual === 0) { x.drawImage(bola("#ffc531"), X - r * 0.8, Y - r, r * 1.6, r * 2); x.strokeStyle = "#c98718"; x.lineWidth = r * 0.09; for (const l of [-0.45, 0, 0.45]) { x.beginPath(); x.moveTo(X + (l - 0.25) * r, Y - r * 0.55); x.lineTo(X + (l + 0.25) * r, Y + r * 0.6); x.moveTo(X + (l + 0.25) * r, Y - r * 0.55); x.lineTo(X + (l - 0.25) * r, Y + r * 0.6); x.stroke(); } }
  else { x.drawImage(bola("#f0533f", "ponto"), X - r * 0.95, Y - r * 0.9, r * 1.9, r * 1.95); }
}
/** Muros, porteiras e botões: por cima do chão, com altura de massinha. */
export function obstaculos(x, w, passo, em) {
  const u = 1 / U;
  for (const m of w.muros) {
    const f = fechado(m, passo), X = m.x * u, Y = m.y * u, l = m.w * u, h = m.h * u, r = Math.min(l, h) * 0.42, logo = m.t && !f && fechado(m, passo + 20);
    if (!f) { x.strokeStyle = logo && em % 300 < 150 ? "#f0533f" : "#8a5530aa"; x.lineWidth = 0.18; x.setLineDash([0.6, 0.6]); x.beginPath(); x.roundRect(X, Y, l, h, r); x.stroke(); x.setLineDash([]); continue; }
    const cor = m.t ? "#f0785a" : w.a.id === "biscoito" ? "#b87843" : "#a87446";
    x.fillStyle = "#1a103045"; x.beginPath(); x.roundRect(X + 0.12, Y + 0.4, l, h, r); x.fill(); x.fillStyle = escuro(cor, 0.3); x.beginPath(); x.roundRect(X, Y + 0.18, l, h, r); x.fill(); x.fillStyle = cor; x.beginPath(); x.roundRect(X, Y - 0.1, l, h, r); x.fill();
    x.fillStyle = m.t ? "#ffe0d2" : "#5d3820"; const k = Math.max(1, Math.round(Math.max(l, h) / 1.4)); for (let i = 0; i < k; i++) { const a = l > h ? X + ((i + 0.5) * l) / k : X + l / 2, b = l > h ? Y + h / 2 - 0.1 : Y + ((i + 0.5) * h) / k - 0.1; x.beginPath(); x.arc(a, b, 0.15, 0, TAU); x.fill(); }
  }
  for (const [i, b] of w.bolas.entries()) { const X = b.x * u, Y = b.y * u, r = b.r * u, cor = ["#ff5d8f", "#ffc531", "#4fd1b0"][i % 3]; x.fillStyle = "#1a103050"; x.beginPath(); x.arc(X + 0.1, Y + 0.35, r, 0, TAU); x.fill(); x.drawImage(bola(escuro(cor, 0.25)), X - r, Y - r, r * 2, r * 2); const q = r * (0.7 + 0.04 * Math.sin(em / 200 + i)); x.drawImage(bola(cor, "estrela"), X - q, Y - q - 0.12, q * 2, q * 2); }
}
