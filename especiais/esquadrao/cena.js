// O desenho em 3D: o mapa numa malha só, os bonecos em peças repetidas (InstancedMesh), a arma na mão, fumaça, fogo, faíscas e marcas. Tudo feito por código.
import * as T from "../../comum/tres/three.min.js?v=4dcc2e86f7";
import { ARMAS } from "./armas.js?v=4dcc2e86f7";
import { BAIXO, ALTO } from "./fisica.js?v=4dcc2e86f7";
import { C, MAPAS, MURO } from "./mapas.js?v=4dcc2e86f7";
import { armaPronta, clarear, Massa, pecas, soltarArmas, texturaMassa } from "./modelos.js?v=4dcc2e86f7";

/** Cada clima: céu (alto, baixo), sol [direção, cor, força], sombra do céu, névoa, chão, paredes, topo da parede, caixotes, enfeite. */
const TEMAS = {
  feira: { ceu: ["#4aa3e8", "#ffe3b0"], sol: [[0.55, 1, 0.35], "#fff0cf", 2.5], ar: ["#cfe6ff", "#d9a86a", 1.35], nevoa: ["#fbe0b4", 45, 130], chao: ["#dcb27a", "#c99a60", "#e8c48e"], muro: ["#e8a25f", "#f0c27a", "#d98a6a", "#e9d3a6"], topo: "#b5563c", piso: "#cf9a62", caixa: ["#b9783f", "#c98a4c"], mureta: "#e0b483", enfeite: "vila", barril: "#4f86c6", folha: "#5fae57", tronco: "#9a6a3e" },
  porto: { ceu: ["#7fb0d8", "#e9f3fb"], sol: [[-0.5, 0.9, 0.45], "#fdf6ff", 2.1], ar: ["#e4f1ff", "#8aa3bd", 1.6], nevoa: ["#dbe9f5", 35, 110], chao: ["#e8f1f9", "#cfdfec", "#f7fbff"], muro: ["#4d7fae", "#c2574f", "#3f9187", "#d8a545"], topo: "#ffffff", piso: "#8fa3b8", caixa: ["#a5764e", "#7d93a8"], mureta: "#a9bccd", enfeite: "porto", barril: "#d9574a", folha: "#e9f5ff", tronco: "#7a6352" },
  sitio: { ceu: ["#5f8fe0", "#ffc98a"], sol: [[0.75, 0.62, -0.3], "#ffdca8", 2.7], ar: ["#ffe9d2", "#7f9a55", 1.3], nevoa: ["#ffd9a6", 50, 140], chao: ["#8fbf5a", "#7bab4a", "#a9cf6d"], muro: ["#b5493c", "#a7713f", "#c25a45", "#8f5f36"], topo: "#e9d9b8", piso: "#a98a5a", caixa: ["#e3b94f", "#d3a63d"], mureta: "#e8c55e", enfeite: "sitio", barril: "#8a5a34", folha: "#4f9b46", tronco: "#7d5633" },
  doces: { ceu: ["#ff9ecb", "#ffe6f2"], sol: [[0.3, 1, -0.45], "#fff5e8", 2.2], ar: ["#ffe3f3", "#b79be0", 1.6], nevoa: ["#ffdcec", 45, 120], chao: ["#f6cfe0", "#fbe5ee", "#eab4cf"], muro: ["#ff9ac1", "#9fd8f0", "#fff0c4", "#b9a4ee"], topo: "#ffffff", piso: "#8fd6c0", caixa: ["#8a5236", "#6f3f2a"], mureta: "#ffd86b", enfeite: "doces", barril: "#ff6f8d", folha: "#ff8fcf", tronco: "#fff4f8" },
  templo: { ceu: ["#2f6f78", "#bfe3b8"], sol: [[-0.35, 1, -0.5], "#fff3c4", 2.1], ar: ["#c9f0d8", "#4f6b45", 1.35], nevoa: ["#a9d3b0", 22, 85], chao: ["#6f9a56", "#5d8748", "#86ad66"], muro: ["#8f9a86", "#7f8b7c", "#a3a78c", "#77897f"], topo: "#5f9a4a", piso: "#b3ab86", caixa: ["#8d7a58", "#a08c66"], mureta: "#99a08a", enfeite: "templo", barril: "#c98f3f", folha: "#3f8f4a", tronco: "#6e5a40" },
};
const NIVEIS = [{ dpr: 2, sombra: 1 }, { dpr: 1.5, sombra: 1 }, { dpr: 1.1, sombra: 1 }, { dpr: 0.9, sombra: 0 }, { dpr: 0.7, sombra: 0 }, { dpr: 0.5, sombra: 0 }]; // do bonito ao leve
const sorte = (a, b = 0) => { let h = Math.imul(a + 1, 0x9e3779b1) ^ Math.imul(b + 7, 0x85ebca6b); h ^= h >>> 13; h = Math.imul(h, 0xc2b2ae35); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const ZERO = new T.Matrix4().makeScale(0, 0, 0), m4 = new T.Matrix4(), q4 = new T.Quaternion(), v3 = new T.Vector3(), u3 = new T.Vector3(1, 1, 1), eu3 = new T.Euler(), c3 = new T.Color(), base4 = new T.Matrix4(), eixoY = new T.Vector3(0, 1, 0);

/** O chão, pintado visto de cima: manchas, sombra no pé das paredes, as letras A e B. */
function pintarChao(mapa, tm) {
  const px = 28, W = mapa.larg / C, H = mapa.fundo / C, c = document.createElement("canvas"); c.width = W * px; c.height = H * px; const x = c.getContext("2d"), g = MAPAS[mapa.k].chao;
  x.fillStyle = tm.chao[0]; x.fillRect(0, 0, c.width, c.height);
  for (let i = 0; i < 260; i++) { x.fillStyle = tm.chao[1 + (i % 2)]; x.globalAlpha = 0.16 + sorte(i, 1) * 0.2; x.beginPath(); x.ellipse(sorte(i, 2) * c.width, sorte(i, 3) * c.height, px * (0.3 + sorte(i, 4) * 1.6), px * (0.2 + sorte(i, 5) * 0.9), sorte(i, 6) * 3, 0, 7); x.fill(); }
  x.globalAlpha = 1;
  if (tm.enfeite === "doces" || tm.enfeite === "feira") { x.globalAlpha = tm.enfeite === "doces" ? 0.35 : 0.12; x.fillStyle = tm.chao[1]; for (let r = 0; r < H * 2; r++) for (let q = r % 2; q < W * 2; q += 2) x.fillRect(q * px / 2, r * px / 2, px / 2, px / 2); x.globalAlpha = 1; }
  for (const [s, l] of [[0, "A"], [1, "B"]]) {
    const p = mapa.sitios[s]; if (!p.length) continue; const xs = p.map((q) => q[0]), zs = p.map((q) => q[2]), x0 = (Math.min(...xs) - 1) / C * px, x1 = (Math.max(...xs) + 1) / C * px, y0 = (Math.min(...zs) - 1) / C * px, y1 = (Math.max(...zs) + 1) / C * px;
    x.strokeStyle = s ? "#4aa8ff" : "#ff5a4f"; x.lineWidth = px * 0.16; x.setLineDash([px * 0.5, px * 0.28]); x.strokeRect(x0 + 4, y0 + 4, x1 - x0 - 8, y1 - y0 - 8); x.setLineDash([]);
    x.globalAlpha = 0.85; x.fillStyle = x.strokeStyle; x.font = `900 ${Math.min(x1 - x0, y1 - y0) * 0.75}px Baloo, sans-serif`; x.textAlign = "center"; x.textBaseline = "middle"; x.fillText(l, (x0 + x1) / 2, (y0 + y1) / 2 + 3); x.globalAlpha = 1;
  }
  x.save(); x.filter = "blur(7px)"; x.fillStyle = "rgba(40,20,40,.5)"; for (const b of mapa.caixas) if (b[7] !== 8 && b[1] < 0.6) x.fillRect((b[0] / C) * px - 5, (b[2] / C) * px - 5, ((b[3] - b[0]) / C) * px + 10, ((b[5] - b[2]) / C) * px + 10); x.restore(); void g;
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t;
}

function malhaDoMapa(mapa, tm) {
  const m = new Massa(), g = MAPAS[mapa.k].chao, H = g.length, W = g[0].length, anda = (r, c) => r >= 0 && c >= 0 && r < H && c < W && g[r][c] !== "#";
  for (const [i, b] of mapa.caixas.entries()) {
    const [x0, y0, z0, x1, y1, z1, , t] = b, h = sorte(Math.round(x0 * 7 + z0 * 131), 3);
    if (t === 8) continue;
    if (t === 0) { const c = tm.muro[Math.floor(h * tm.muro.length)]; m.canto(x0, -0.2, z0, x1, y1, z1, c, { r: 0.13, sombra: 0.68, topo: tm.topo, semFundo: true }); if (x1 - x0 < 40 && z1 - z0 < 40) m.canto(x0 - 0.1, y1 - 0.22, z0 - 0.1, x1 + 0.1, y1 + 0.14, z1 + 0.1, tm.topo, { r: 0.12 }); }
    else if (t === 1) m.canto(x0, -0.2, z0, x1, y1, z1, tm.piso, { r: 0.06, sombra: 0.7, topo: clarear(tm.piso, 1.13), semFundo: true });
    else if (t === 2) m.canto(x0, -0.1, z0, x1, y1, z1, clarear(tm.piso, i % 2 ? 1.02 : 0.93), { r: 0.05, sombra: 0.8, semFundo: true });
    else if (t === 3) caixote(m, b, tm, h);
    else if (t === 4) { const x = (x0 + x1) / 2, z = (z0 + z1) / 2; m.rolo(x, y0 + 0.57, z, 0.45, 1.14, tm.barril, { eixo: "y", a: 14 }).rolo(x, y0 + 0.3, z, 0.47, 0.08, clarear(tm.barril, 0.7), { eixo: "y", a: 14 }).rolo(x, y0 + 0.85, z, 0.47, 0.08, clarear(tm.barril, 0.7), { eixo: "y", a: 14 }); }
    else if (t === 5) arvore(m, (x0 + x1) / 2, y0, (z0 + z1) / 2, tm, h);
    else if (t === 6) { m.canto(x0, y0, z0, x1, y1, z1, tm.mureta, { r: 0.12, sombra: 0.75 }); if (tm.enfeite === "sitio") for (const q of [0.25, 0.5, 0.75]) m.canto(x0 + (x1 - x0) * q - 0.03, y0, z0 - 0.02, x0 + (x1 - x0) * q + 0.03, y1 + 0.02, z1 + 0.02, "#b98a2e", { r: 0.02 }); }
    else if (t === 7) { m.canto(x0, y0, z0, x1, y1, z1, clarear(tm.topo, 0.95), { r: 0.1, topo: tm.topo }); m.canto(x0 - 0.04, y0 - 0.12, z0 - 0.04, x1 + 0.04, y0 + 0.1, z1 + 0.04, clarear(tm.piso, 0.8), { r: 0.05 }); }
  }
  enfeitar(m, g, H, W, anda, tm); return m.geo();
}
function caixote(m, [x0, y0, z0, x1, y1, z1], tm, h) {
  const alto = y1 - y0 > 1.5, c = tm.caixa[h < 0.5 ? 0 : 1], e = clarear(c, 0.72);
  if (tm.enfeite === "sitio") { for (let y = y0; y < y1 - 0.1; y += 1) { m.canto(x0, y, z0, x1, y + 0.98, z1, clarear(c, y === y0 ? 1 : 1.07), { r: 0.16, sombra: 0.82 }); for (const q of [0.3, 0.7]) m.canto(x0 - 0.015, y, z0 + (z1 - z0) * q - 0.05, x1 + 0.015, y + 0.99, z0 + (z1 - z0) * q + 0.05, e, { r: 0.04 }); } return; }
  if (alto && tm.enfeite === "porto") { const k = ["#c2574f", "#3f9187", "#d8a545", "#4d7fae"][Math.floor(h * 4)]; m.canto(x0, y0, z0, x1, y1, z1, k, { r: 0.05, sombra: 0.75, topo: "#ffffff" }); for (let q = x0 + 0.2; q < x1; q += 0.36) m.canto(q, y0 + 0.1, z0 - 0.03, q + 0.12, y1 - 0.15, z1 + 0.03, clarear(k, 0.86), { r: 0.02 }); return; }
  m.canto(x0 + 0.03, y0, z0 + 0.03, x1 - 0.03, y1 - 0.02, z1 - 0.03, c, { r: 0.05, sombra: 0.8 });
  for (const y of alto ? [y0, y0 + 0.93, y1 - 0.16] : [y0, y1 - 0.16]) m.canto(x0, y, z0, x1, y + 0.16, z1, e, { r: 0.05 });
  for (const [x, z] of [[x0, z0], [x1 - 0.16, z0], [x0, z1 - 0.16], [x1 - 0.16, z1 - 0.16]]) m.canto(x, y0, z, x + 0.16, y1, z + 0.16, e, { r: 0.05 });
  if (tm.enfeite === "doces") for (let q = 0; q < 5; q++) m.bola(x0 + 0.25 + sorte(q, x0) * 1.3, y1, z0 + 0.25 + sorte(q, z0) * 1.3, 0.09, ["#ff8fcf", "#ffd86b", "#7fd6ff", "#a6e87a"][q % 4], { ry: 0.04, a: 8, b: 6 });
}
function arvore(m, x, y, z, tm, h) {
  if (tm.enfeite === "vila" || tm.enfeite === "porto") { m.rolo(x, y + 2, z, 0.42, 4, clarear(tm.muro[3], 1.05), { eixo: "y", a: 14, r2: 0.36 }).canto(x - 0.5, y - 0.05, z - 0.5, x + 0.5, y + 0.3, z + 0.5, tm.topo === "#ffffff" ? "#9fb3c6" : tm.topo, { r: 0.08 }).bola(x, y + 4.25, z, 0.4, "#fff1b8", { a: 12, b: 8 }); return; }
  if (tm.enfeite === "doces") { m.rolo(x, y + 2, z, 0.2, 4, "#ffffff", { eixo: "y", a: 12 }); for (let q = 0; q < 7; q++) m.rolo(x, y + 0.35 + q * 0.55, z, 0.22, 0.2, "#ff5a7a", { eixo: "y", a: 12 }); m.bola(x, y + 4.4, z, 0.85, ["#ff8fcf", "#8fd6ff", "#ffe08a"][Math.floor(h * 3)], { rz: 0.3, a: 16, b: 12 }).bola(x, y + 4.4, z, 0.5, "#ffffff", { rz: 0.34, a: 14, b: 10 }); return; }
  m.rolo(x, y + 1.9, z, 0.42, 3.8, tm.tronco, { eixo: "y", a: 10, r2: 0.3 });
  if (tm.enfeite === "templo") { for (let q = 0; q < 7; q++) m.em({ x, y: y + 3.9, z, ry: q * 0.9 + h * 3, rx: 0.35 }).bola(0, 0, -1.1, 0.34, clarear(tm.folha, 0.9 + (q % 3) * 0.12), { ry: 0.08, rz: 1.25, a: 8, b: 6 }); m.em().bola(x + 0.2, y + 3.7, z, 0.16, "#8a5a34", { a: 8, b: 6 }).bola(x - 0.18, y + 3.65, z + 0.12, 0.16, "#8a5a34", { a: 8, b: 6 }); return; }
  for (let q = 0; q < 5; q++) m.bola(x + Math.cos(q * 1.26 + h * 6) * (q ? 0.8 : 0), y + 4.3 + (q ? sorte(q, x) * 0.5 : 0.8), z + Math.sin(q * 1.26 + h * 6) * (q ? 0.8 : 0), 0.95 + sorte(q, z) * 0.35, clarear(tm.folha, 0.88 + sorte(q, 9) * 0.3), { a: 10, b: 8 });
}
/** Janelas, toldos, trepadeiras, neve, bandeirinhas: só enfeite, rente à parede (ninguém bate nele). */
function enfeitar(m, g, H, W, anda, tm) {
  const viz = [[0, 1], [1, 0], [0, -1], [-1, 0]];
  for (let r = 0; r < H; r++) for (let c = 0; c < W; c++) if (g[r][c] === "#") for (const [k, [dr, dc]] of viz.entries()) {
    if (!anda(r + dr, c + dc) || /[n=<>^v]/.test(g[r + dr][c + dc])) continue; const h = sorte(r * 97 + c * 13, k), x = c * C + 1 + dc, z = r * C + 1 + dr; if (h > 0.34) continue;
    m.em({ x, z, ry: [Math.PI / 2, 0, -Math.PI / 2, Math.PI][k] }); const tom = sorte(r * 31 + c, k + 5), cores = ["#ff5a4f", "#ffc83d", "#4aa8ff", "#48c774", "#ff8fcf"], cc = cores[Math.floor(tom * 5)]; // aqui a parede olha para +z
    if (tm.enfeite === "vila") { if (h < 0.17) { m.canto(-0.5, 1.45, -0.04, 0.5, 2.6, 0.07, "#fff3da", { r: 0.05 }).canto(-0.38, 1.57, 0, 0.38, 2.48, 0.09, "#5b8fc0", { r: 0.03 }).canto(-0.04, 1.57, 0.02, 0.04, 2.48, 0.11, "#fff3da", { r: 0.02 }); for (const s of [-0.62, 0.62]) m.canto(s - 0.12, 1.45, 0, s + 0.12, 2.6, 0.08, cc, { r: 0.03 }); } else { m.em({ x, y: 2.75, z, ry: [Math.PI / 2, 0, -Math.PI / 2, Math.PI][k], rx: 0.45 }); for (let q = -2; q < 3; q++) m.canto(q * 0.36 - 0.18, -0.03, 0, q * 0.36 + 0.18, 0.05, 0.75, q % 2 ? "#fff8ec" : cc, { r: 0.03 }); } }
    else if (tm.enfeite === "porto") { if (h < 0.14) for (let q = -3; q < 4; q++) m.rolo(q * 0.27, 3.72 - sorte(q + 5, r) * 0.25, 0.02, 0.05, 0.5 + sorte(q + 5, c) * 0.4, "#dff2ff", { eixo: "y", a: 6, r2: 0.09 }); else if (h < 0.24) m.rolo(0, 1.9, 0.03, 0.42, 0.14, "#ff6b4f", { a: 16 }).rolo(0, 1.9, 0.06, 0.26, 0.12, "#33506e", { a: 14 }); else m.canto(-0.95, 0, -0.02, 0.95, 0.35, 0.28, "#ffffff", { r: 0.14 }); }
    else if (tm.enfeite === "sitio") { if (h < 0.12) m.canto(-0.55, 1.3, 0, 0.55, 2.4, 0.07, "#fff3da", { r: 0.04 }).canto(-0.42, 1.42, 0.01, 0.42, 2.28, 0.09, "#6b3a2c", { r: 0.03 }); else if (h < 0.24) { for (let q = 0; q < 3; q++) { const a = (q - 1) * 0.55; m.rolo(a, 0.5, 0.18, 0.025, 1, "#4f8f3c", { eixo: "y", a: 6 }).bola(a, 1.1, 0.22, 0.17, "#ffc83d", { rz: 0.05, a: 12, b: 6 }).bola(a, 1.1, 0.26, 0.08, "#6b3f22", { rz: 0.04, a: 8, b: 6 }); } } else m.canto(-1, 0, 0, 1, 0.2, 0.2, "#6fae45", { r: 0.09 }); }
    else if (tm.enfeite === "doces") { if (h < 0.15) m.rolo(0, 2.1, 0.03, 0.5, 0.12, cc, { a: 18 }).rolo(0, 2.1, 0.07, 0.33, 0.1, "#ffffff", { a: 16 }).rolo(0, 2.1, 0.1, 0.17, 0.1, cc, { a: 12 }); else for (let q = -3; q < 4; q++) m.bola(q * 0.29, 3.6 - (q % 2 ? 0.18 : 0), 0.02, 0.17, "#fff4fa", { ry: 0.36, rz: 0.1, a: 8, b: 8 }); }
    else { if (h < 0.2) for (let q = 0; q < 5; q++) m.bola(-0.7 + q * 0.35, 3.5 - sorte(q, r * 3 + c) * 1.3, 0.05, 0.22, clarear("#4f9a45", 0.8 + sorte(q, c) * 0.4), { ry: 0.5, rz: 0.09, a: 8, b: 6 }); else m.rolo(0, 2.0, 0.03, 0.42, 0.12, "#c9c2a0", { a: 14 }).bola(-0.13, 2.08, 0.1, 0.06, "#4a5548", { a: 8, b: 6 }).bola(0.13, 2.08, 0.1, 0.06, "#4a5548", { a: 8, b: 6 }).canto(-0.16, 1.78, 0.06, 0.16, 1.85, 0.12, "#4a5548", { r: 0.02 }); }
    m.em();
  }
  // Em volta de tudo, morros de massinha para o horizonte não ficar vazio.
  const cx = (W * C) / 2, cz = (H * C) / 2; for (let i = 0; i < 22; i++) { const a = (i / 22) * 6.283, d = 1 + sorte(i, 8) * 0.25, R = 8 + sorte(i, 9) * 9; m.bola(cx + Math.cos(a) * (cx + 24) * d, -2, cz + Math.sin(a) * (cz + 24) * d, R * 1.3, clarear(tm.folha, 0.85 + sorte(i, 4) * 0.25), { ry: R, a: 14, b: 8 }); }
  m.canto(cx - 90, -0.9, cz - 90, cx + 90, -0.25, cz + 90, tm.chao[1], { r: 0.1 });
}

export class Cena {
  /** gente: [{ nome, cor (time), propria (da pessoa) }] ; eu: índice de quem joga aqui, ou -1. */
  constructor(tela, mapa, gente, { nivel = 0, aoPerder, aoVoltar } = {}) {
    this.tela = tela; this.mapa = mapa; this.gente = gente; const tm = this.tm = TEMAS[mapa.tema]; this.descarte = []; const guarda = (o) => (this.descarte.push(o), o); this.guarda = guarda;
    const r = this.r = new T.WebGLRenderer({ canvas: tela, antialias: nivel < 2, powerPreference: "high-performance", stencil: false }); r.autoClear = false; r.shadowMap.enabled = true; r.shadowMap.type = T.PCFShadowMap; r.shadowMap.autoUpdate = false; r.toneMapping = T.NoToneMapping; r.info.autoReset = false;
    this.perdeu = (e) => { e.preventDefault(); this.morta = true; aoPerder?.(); }; this.voltou = () => { this.morta = false; r.shadowMap.needsUpdate = true; aoVoltar?.(); }; tela.addEventListener("webglcontextlost", this.perdeu); tela.addEventListener("webglcontextrestored", this.voltou);
    const s = this.s = new T.Scene(); this.cam = new T.PerspectiveCamera(70, 1, 0.08, 220); this.cam.rotation.order = "YXZ"; s.fog = new T.Fog(tm.nevoa[0], tm.nevoa[1], tm.nevoa[2]);
    const cv = document.createElement("canvas"); cv.width = 4; cv.height = 256; const x = cv.getContext("2d"), gr = x.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, tm.ceu[0]); gr.addColorStop(0.5, tm.ceu[1]); gr.addColorStop(1, tm.ceu[1]); x.fillStyle = gr; x.fillRect(0, 0, 4, 256); const ct = guarda(new T.CanvasTexture(cv)); ct.colorSpace = T.SRGBColorSpace;
    this.ceu = new T.Mesh(guarda(new T.SphereGeometry(200, 16, 12)), guarda(new T.MeshBasicMaterial({ map: ct, side: T.BackSide, fog: false, depthWrite: false }))); this.ceu.renderOrder = -1; s.add(this.ceu);
    const sol = this.sol = new T.DirectionalLight(tm.sol[1], tm.sol[2]), cx = mapa.larg / 2, cz = mapa.fundo / 2; sol.position.set(cx + tm.sol[0][0] * 60, tm.sol[0][1] * 60, cz + tm.sol[0][2] * 60); sol.target.position.set(cx, 0, cz); sol.castShadow = true; const L = Math.hypot(cx, cz) + 2, k = sol.shadow.camera; k.left = -L; k.right = L; k.top = L; k.bottom = -L; k.near = 5; k.far = 140; sol.shadow.mapSize.set(2048, 2048); sol.shadow.bias = -0.0006; sol.shadow.normalBias = 0.06; s.add(sol, sol.target); s.add(new T.HemisphereLight(tm.ar[0], tm.ar[1], tm.ar[2]));
    this.tex = guarda(texturaMassa()); const mat = this.mat = guarda(new T.MeshLambertMaterial({ vertexColors: true, map: this.tex })), liso = this.liso = guarda(new T.MeshLambertMaterial({ vertexColors: true }));
    const casa = new T.Mesh(guarda(malhaDoMapa(mapa, tm)), mat); casa.castShadow = casa.receiveShadow = true; casa.matrixAutoUpdate = false; s.add(casa);
    const chao = new T.Mesh(guarda(new T.PlaneGeometry(mapa.larg, mapa.fundo)), guarda(new T.MeshLambertMaterial({ map: guarda(pintarChao(mapa, tm)) }))); chao.rotation.x = -Math.PI / 2; chao.position.set(cx, 0, cz); chao.receiveShadow = true; s.add(chao);
    for (const [q, l] of mapa.sitios.entries()) if (l.length && l[0][1] > 0) this.letra(q, l);
    this.bonecos(gente); this.enfeites(); this.maos();
    this.nivel = -1; this.qualidade(nivel); this.quadros = []; r.shadowMap.needsUpdate = true;
  }
  /** Lugar de bomba no alto: a letra vai num plano por cima do piso. */
  letra(q, l) { const c = document.createElement("canvas"); c.width = c.height = 256; const x = c.getContext("2d"); x.fillStyle = q ? "#4aa8ff" : "#ff5a4f"; x.font = "900 210px Baloo, sans-serif"; x.textAlign = "center"; x.textBaseline = "middle"; x.fillText(q ? "B" : "A", 128, 140); x.lineWidth = 12; x.strokeStyle = x.fillStyle; x.setLineDash([34, 20]); x.strokeRect(8, 8, 240, 240); const t = this.guarda(new T.CanvasTexture(c)); t.colorSpace = T.SRGBColorSpace; const xs = l.map((p) => p[0]), zs = l.map((p) => p[2]), w = Math.max(...xs) - Math.min(...xs) + 2, d = Math.max(...zs) - Math.min(...zs) + 2, m = new T.Mesh(this.guarda(new T.PlaneGeometry(w, d)), this.guarda(new T.MeshLambertMaterial({ map: t, transparent: true, polygonOffset: true, polygonOffsetFactor: -2 }))); m.rotation.x = -Math.PI / 2; m.position.set((Math.max(...xs) + Math.min(...xs)) / 2, l[0][1] + 0.015, (Math.max(...zs) + Math.min(...zs)) / 2); this.s.add(m); }
  inst(geo, mat, n, sombra = false) { const m = new T.InstancedMesh(geo, mat, n); m.instanceMatrix.setUsage(T.DynamicDrawUsage); m.frustumCulled = false; m.count = 0; m.receiveShadow = sombra; this.s.add(m); this.descarte.push(m); return m; }
  bonecos(gente) {
    const n = gente.length, g = pecas(); for (const k of Object.keys(g)) this.guarda(g[k]); this.pec = {}; for (const k of ["tronco", "cabeca", "rosto", "chapeu"]) this.pec[k] = this.inst(g[k], this.liso, n); for (const k of ["perna", "braco"]) this.pec[k] = this.inst(g[k], this.liso, n * 2);
    for (const m of Object.values(this.pec)) if (m !== this.pec.rosto) m.setColorAt(0, c3.set("#fff"));
    const sc = document.createElement("canvas"); sc.width = sc.height = 64; const x = sc.getContext("2d"), gr = x.createRadialGradient(32, 32, 4, 32, 32, 31); gr.addColorStop(0, "rgba(20,15,35,.55)"); gr.addColorStop(1, "rgba(20,15,35,0)"); x.fillStyle = gr; x.fillRect(0, 0, 64, 64); this.texSombra = this.guarda(new T.CanvasTexture(sc)); const pl = this.guarda(new T.PlaneGeometry(1, 1)); this.sombra = this.inst(pl.clone().rotateX(-Math.PI / 2), this.guarda(new T.MeshBasicMaterial({ map: this.texSombra, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1 })), n); this.plano = pl;
    this.armas = gente.map(() => { const m = new T.Mesh(armaPronta(1).tudo, this.liso); m.visible = false; m.matrixAutoUpdate = false; this.s.add(m); return m; }); this.anda = gente.map(() => ({ f: 0, x: 0, z: 0, v: 0, coice: 0, golpe: 0 }));
    this.placas = gente.map((p) => { const c = document.createElement("canvas"); c.width = 256; c.height = 64; const z = c.getContext("2d"); z.font = "800 38px Baloo, sans-serif"; z.textAlign = "center"; z.textBaseline = "middle"; z.lineWidth = 9; z.strokeStyle = "#141d3acc"; z.lineJoin = "round"; z.strokeText(p.nome, 128, 34); z.fillStyle = p.cor; z.fillText(p.nome, 128, 34); const t = this.guarda(new T.CanvasTexture(c)); t.colorSpace = T.SRGBColorSpace; const s = new T.Sprite(this.guarda(new T.SpriteMaterial({ map: t, transparent: true, depthTest: false, depthWrite: false, fog: false, sizeAttenuation: false }))); s.visible = false; s.scale.set(0.16, 0.04, 1); this.s.add(s); return s; });
  }
  enfeites() {
    const redondo = (f) => { const c = document.createElement("canvas"); c.width = c.height = 64; f(c.getContext("2d")); const t = this.guarda(new T.CanvasTexture(c)); t.colorSpace = T.SRGBColorSpace; return t; };
    const nuvem = redondo((x) => { const g = x.createRadialGradient(32, 32, 6, 32, 32, 31); g.addColorStop(0, "rgba(255,255,255,1)"); g.addColorStop(0.55, "rgba(255,255,255,.85)"); g.addColorStop(1, "rgba(255,255,255,0)"); x.fillStyle = g; x.fillRect(0, 0, 64, 64); });
    this.fum = this.inst(this.plano, this.guarda(new T.MeshBasicMaterial({ map: nuvem, transparent: true, depthWrite: false, fog: true })), 170); this.fum.setColorAt(0, c3.set("#fff")); this.fum.renderOrder = 5;
    this.brilho = this.inst(this.plano, this.guarda(new T.MeshBasicMaterial({ map: nuvem, transparent: true, depthWrite: false, blending: T.AdditiveBlending, fog: false })), 60); this.brilho.setColorAt(0, c3.set("#fff")); this.brilho.renderOrder = 6;
    const mm = new Massa(); mm.bola(0, 0, 0, 1, "#ffffff", { a: 7, b: 5 }); this.pingos = this.inst(this.guarda(mm.geo()), this.liso, 180); this.pingos.setColorAt(0, c3.set("#fff")); this.lp = []; this.lb = [];
    this.risco = this.inst(this.guarda(new T.BoxGeometry(1, 1, 1)), this.guarda(new T.MeshBasicMaterial({ color: "#fff2b0", transparent: true, opacity: 0.75, fog: false, depthWrite: false, blending: T.AdditiveBlending })), 40); this.lr = [];
    const furo = redondo((x) => { x.fillStyle = "rgba(30,22,40,.75)"; x.beginPath(); x.arc(32, 32, 13, 0, 7); x.fill(); x.strokeStyle = "rgba(30,22,40,.3)"; x.lineWidth = 9; x.beginPath(); x.arc(32, 32, 20, 0, 7); x.stroke(); }); this.furos = this.inst(this.plano, this.guarda(new T.MeshBasicMaterial({ map: furo, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3 })), 90); this.nf = 0;
    this.soltas = new Map(); this.voando = new Map(); this.bomba = new T.Mesh(armaPronta(19).tudo, this.liso); this.bomba.scale.setScalar(2.1); this.bomba.visible = false; this.s.add(this.bomba);
    this.tremor = 0;
  }
  // ---------- a arma na mão ----------
  maos() {
    this.sm = new T.Scene(); this.cm = new T.PerspectiveCamera(55, 1, 0.01, 10); const l = new T.DirectionalLight(this.tm.sol[1], this.tm.sol[2] * 0.9); l.position.set(0.6, 1.4, 0.8); this.sm.add(l, new T.HemisphereLight(this.tm.ar[0], this.tm.ar[1], this.tm.ar[2] * 1.1));
    const g = this.gm = new T.Group(); this.sm.add(g); this.pm = {}; for (const k of ["corpo", "pente", "ferro"]) { const m = (this.pm[k] = new T.Mesh(armaPronta(1).corpo, this.liso)); m.frustumCulled = false; g.add(m); }
    const mao = new Massa(); mao.bola(0, 0, 0, 0.042, "#ffffff", { ry: 0.038, rz: 0.05, a: 12, b: 10 }); for (let q = 0; q < 3; q++) mao.bola(-0.018 + q * 0.018, 0.012, -0.036, 0.014, "#f4f4f4", { rz: 0.024, a: 8, b: 6 }); const manga = new Massa(); manga.em({ y: -0.02, z: 0.16, rx: -0.15 }).rolo(0, 0, 0, 0.05, 0.28, "#ffffff", { a: 12, r2: 0.062 }).em();
    const gm = this.guarda(mao.geo()), gg = this.guarda(manga.geo()); this.pele = this.guarda(new T.MeshLambertMaterial({ vertexColors: true, color: "#ffe0bd" })); this.pano = this.guarda(new T.MeshLambertMaterial({ vertexColors: true, color: "#ff9f1c" })); this.md = new T.Group(); this.me = new T.Group(); for (const q of [this.md, this.me]) { q.add(new T.Mesh(gm, this.pele), new T.Mesh(gg, this.pano)); for (const o of q.children) o.frustumCulled = false; g.add(q); }
    this.clarao = new T.Mesh(this.plano, this.guarda(new T.MeshBasicMaterial({ map: this.brilho.material.map, color: "#ffd76a", transparent: true, blending: T.AdditiveBlending, depthTest: false, depthWrite: false }))); this.clarao.visible = false; g.add(this.clarao); this.mm = { arma: -1, coice: 0, bal: 0, sway: [0, 0], troca: 0, luz: 0, yaw: 0, pit: 0, golpe: 0 };
  }
  corDaMao(pele, pano) { this.pele.color.set(pele); this.pano.color.set(pano); }
  /** Desenha a arma de quem se vê. `e`: { arma, rec (0 a 1, quanto falta), troca (0 a 1), anda, ar, lun, yaw, pit, umPorUm }. */
  mao(e, dt) {
    const h = this.mm, a = armaPronta(e.arma), A = ARMAS[e.arma]; if (h.arma !== e.arma) { h.arma = e.arma; for (const k of ["corpo", "pente", "ferro"]) { this.pm[k].visible = !!a[k]; if (a[k]) this.pm[k].geometry = a[k]; } h.troca = 1; }
    h.troca = Math.max(0, h.troca - dt / 260); h.coice *= Math.exp(-dt / 70); h.luz -= dt; h.golpe = Math.max(0, h.golpe - dt / 330); h.bal += dt * 0.0105 * e.anda; const dy = Math.atan2(Math.sin(e.yaw - h.yaw), Math.cos(e.yaw - h.yaw)), dp = e.pit - h.pit; h.yaw = e.yaw; h.pit = e.pit; const f = Math.exp(-dt / 90); h.sway[0] = (h.sway[0] + Math.max(-0.05, Math.min(0.05, dy)) * 0.5) * f; h.sway[1] = (h.sway[1] + Math.max(-0.05, Math.min(0.05, dp)) * 0.5) * f;
    const g = this.gm, pe = this.cam.aspect < 1, bx = Math.sin(h.bal) * 0.008 * e.anda, by = -Math.abs(Math.cos(h.bal)) * 0.008 * e.anda, granada = A.classe === "granada" || A.classe === "bomba", c = h.coice, r = e.rec > 0 ? Math.sin(Math.min(1, e.rec * 1.0) * Math.PI) : 0, longa = Math.max(0, -a.boca[2] - 0.45);
    const curta = A.classe === "pistola" || granada || A.classe === "faca" ? 1 : 0; g.position.set((pe ? 0.1 : 0.17) - curta * 0.03 + bx + h.sway[0], -0.17 + curta * 0.045 + by - h.sway[1] - h.troca * 0.22 - r * 0.05 + (e.ar ? 0.012 : 0), -0.36 - curta * 0.06 - (pe ? 0.2 : 0) - longa * 0.12 + c * 0.055); g.scale.setScalar(pe ? 0.78 : 1); g.rotation.set(c * 0.09 - h.troca * 0.7 + r * 0.25, 0.05 + h.sway[0] * 1.6 + r * 0.25, r * 0.5);
    if (A.classe === "faca") { const q = Math.sin(h.golpe * Math.PI); g.rotation.x += 0.45 - q * 0.9; g.rotation.y += q * 0.9 + 0.2; g.position.z -= q * 0.16; g.position.x -= q * 0.1; } else if (granada) { const q = Math.sin(h.golpe * Math.PI); g.position.y += q * 0.12; g.rotation.x += q * 0.8; }
    const p = this.pm.pente, fr = this.pm.ferro; p.position.set(0, 0, 0); if (e.rec > 0 && !A.umPorUm) { const t = 1 - e.rec; p.position.y = -Math.max(0, Math.sin(Math.min(1, t * 1.35) * Math.PI)) * 0.26; } p.visible = !!a.pente && !(A.umPorUm && !(e.rec > 0)); if (A.umPorUm && e.rec > 0) { p.position.y = -0.06 + (1 - e.rec) * 0.06; p.position.z = -0.02; }
    fr.position.z = c * (A.classe === "escopeta" && !A.auto ? 0.11 : A.classe === "precisao" ? 0.07 : 0.045); this.md.position.set(0, -0.055, 0.015); const q = a.esq; this.me.visible = !!q; if (q) { this.me.position.set(q[0], q[1] - 0.015, q[2]); if (e.rec > 0) { const t = Math.sin((1 - e.rec) * Math.PI); this.me.position.lerp(v3.set(0, -0.12 - t * 0.1, 0), A.umPorUm ? 0.7 : t); } if (A.classe === "escopeta" && !A.auto) this.me.position.z += fr.position.z; this.me.rotation.set(0.25, 0.5, 0); }
    this.clarao.visible = h.luz > 0; if (h.luz > 0) { this.clarao.position.set(a.boca[0], a.boca[1], a.boca[2] - 0.04); const s = (A.classe === "escopeta" || A.classe === "precisao" ? 0.42 : 0.26) * (0.8 + Math.random() * 0.4); this.clarao.scale.set(s, s, 1); this.clarao.rotation.z = Math.random() * 6; }
    this.gm.visible = !(A.zoom && e.lun);
  }
  atirou(arma) { this.mm.coice = Math.min(1.6, this.mm.coice + ({ escopeta: 1.5, precisao: 1.5, pistola: 0.8, pesada: 0.5 }[ARMAS[arma].classe] ?? 0.55)); this.mm.luz = 45; }
  golpeou() { this.mm.golpe = 1; }

  // ---------- efeitos ----------
  risca(de, ate) { this.lr.push({ a: new T.Vector3(...de), b: new T.Vector3(...ate), t: 0 }); if (this.lr.length > 40) this.lr.shift(); }
  marca(x, y, z, eixo, dx, dy, dz) { // eixo: 0 x, 1 y, 2 z; a marca olha para quem atirou
    if (eixo > 2) return; const n = [0, 0, 0]; n[eixo] = [dx, dy, dz][eixo] > 0 ? -1 : 1; v3.set(...n); q4.setFromUnitVectors(new T.Vector3(0, 0, 1), v3); m4.compose(new T.Vector3(x + n[0] * 0.012, y + n[1] * 0.012, z + n[2] * 0.012), q4, u3.setScalar(0.11)); u3.setScalar(1); this.furos.setMatrixAt(this.nf % 90, m4); this.nf++; this.furos.count = Math.min(90, this.nf); this.furos.instanceMatrix.needsUpdate = true;
    this.espalha(x + n[0] * 0.05, y + n[1] * 0.05, z + n[2] * 0.05, this.tm.muro[0], 3, 1.6, 0.03);
  }
  espalha(x, y, z, cor, n, forca, tam, vida = 600) { for (let i = 0; i < n; i++) { if (this.lp.length > 175) this.lp.shift(); const a = Math.random() * 6.28, b = Math.random() * 1.6 - 0.3; this.lp.push({ x, y, z, vx: Math.cos(a) * Math.cos(b) * forca * (0.4 + Math.random()), vy: Math.sin(b) * forca + forca * 0.6, vz: Math.sin(a) * Math.cos(b) * forca * (0.4 + Math.random()), c: Array.isArray(cor) ? cor[i % cor.length] : cor, r: tam * (0.6 + Math.random() * 0.8), t: 0, v: vida * (0.7 + Math.random() * 0.6) }); } }
  luzir(x, y, z, cor, tam, vida) { this.lb.push({ x, y, z, c: cor, r: tam, t: 0, v: vida }); if (this.lb.length > 55) this.lb.shift(); }
  /** Quem saiu desmancha em bolinhas de massinha e confete. */
  desmancha(x, y, z, cor, cor2) { this.espalha(x, y + 1, z, [cor, cor2, cor], 16, 2.8, 0.1, 1500); this.espalha(x, y + 1.2, z, ["#ffc83d", "#ff5a4f", "#4aa8ff", "#48c774", "#ff8fcf"], 14, 4, 0.045, 1700); }
  estoura(tipo, x, y, z) {
    const d = Math.hypot(this.cam.position.x - x, this.cam.position.z - z); if (tipo === 15) { this.luzir(x, y + 0.5, z, "#ffd27a", 6, 260); this.espalha(x, y + 0.2, z, ["#ffb347", "#ff7a3c", "#fff0b0", "#6b5560"], 26, 6, 0.1, 900); this.tremor = Math.max(this.tremor, Math.max(0, 1 - d / 18)); }
    else if (tipo === 17) this.luzir(x, y + 0.3, z, "#ffffff", 9, 300); else if (tipo === 19) { this.luzir(x, y + 1, z, "#ff9ad5", 26, 700); this.espalha(x, y + 0.5, z, ["#ffc83d", "#ff5a4f", "#4aa8ff", "#48c774", "#ff8fcf"], 120, 11, 0.13, 2600); this.tremor = 1.4; }
  }
  anotaTiro(i, arma) { const a = this.anda[i]; if (a) a.coice = 1; void arma; }
  bocaDe(i) { const m = this.armas[i], b = armaPronta(m.userData.id ?? 1).boca; return v3.set(b[0], b[1], b[2]).applyMatrix4(m.matrix).toArray(); }

  /** Põe cada boneco no lugar. `l`: [{ i, x, y, z, yaw, pit, ag, a, lun, rec, bomba, nome }]. */
  povoar(l, dt, mostrarNome) {
    const P = this.pec; let n = 0, k = 0; for (const m of this.armas) m.visible = false; for (const s of this.placas) s.visible = false;
    for (const p of l) {
      const g = this.gente[p.i], a = this.anda[p.i], d = Math.hypot(p.x - a.x, p.z - a.z); a.v += ((d < 1 ? (d / Math.max(1, dt)) * 1000 : 0) - a.v) * Math.min(1, dt / 90); a.x = p.x; a.z = p.z; a.f += a.v * dt * 0.0046; a.coice *= Math.exp(-dt / 80);
      const ag = p.ag ? BAIXO / ALTO : 1, balanco = Math.min(1, a.v / 4), sobe = Math.abs(Math.sin(a.f)) * 0.04 * balanco;
      base4.compose(v3.set(p.x, p.y + sobe, p.z), q4.setFromAxisAngle(eixoY, p.yaw), u3.set(ag > 0.9 ? 1 : 1.08, ag, ag > 0.9 ? 1 : 1.08)); u3.setScalar(1);
      const poe = (m, i, cor) => { m.setMatrixAt(i, m4); if (cor) m.setColorAt(i, c3.set(cor)); }, peca = (x, y, z, rx, ry, rz) => { eu3.set(rx, ry, rz); m4.compose(v3.set(x, y, z), q4.setFromEuler(eu3), u3).premultiply(base4); };
      m4.copy(base4); poe(P.tronco, n, g.cor); peca(0, 1.32 * (1 - Math.cos(p.pit * 0.6)), 1.32 * Math.sin(-p.pit * 0.6) * 0.12, p.pit * 0.6, 0, 0); poe(P.cabeca, n, g.propria); poe(P.rosto, n); poe(P.chapeu, n, g.cor);
      for (const s of [0, 1]) { peca(s ? 0.12 : -0.12, 0.72, 0, Math.sin(a.f + s * Math.PI) * 0.75 * balanco, 0, 0); poe(P.perna, k + s, g.propria); peca(s ? 0.25 : -0.25, 1.17, -0.02, p.pit * 0.85 + (s ? 0 : 0.02), s ? 0.42 : -0.62, 0); poe(P.braco, k + s, g.cor); }
      const m = this.armas[p.i], ar = armaPronta(p.a); if (m.userData.id !== p.a) { m.geometry = ar.tudo; m.userData.id = p.a; } eu3.set(p.pit * 0.9 + a.coice * 0.12 - (p.rec ? 0.5 : 0), 0, 0); m.matrix.compose(v3.set(0.09, 1.2 + Math.sin(p.pit) * 0.25, -0.4 + a.coice * 0.05), q4.setFromEuler(eu3), u3.setScalar(1.25)).premultiply(base4); u3.setScalar(1); m.matrixWorldNeedsUpdate = true; m.visible = true;
      m4.compose(v3.set(p.x, p.chao ?? p.y + 0.02, p.z), q4.identity(), u3.set(1.05, 1, 1.05)); u3.setScalar(1); this.sombra.setMatrixAt(n, m4);
      if (p.nome || mostrarNome) { const s = this.placas[p.i]; s.position.set(p.x, p.y + (p.ag ? 1.55 : 2.1), p.z); s.visible = true; }
      n++; k += 2;
    }
    for (const q of ["tronco", "cabeca", "rosto", "chapeu"]) P[q].count = n; P.perna.count = P.braco.count = k; this.sombra.count = n; for (const m of [...Object.values(P), this.sombra]) { m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; }
  }
  /** Coisas soltas: { armas: [[n, arma, x, y, z]], granadas: [[n, tipo, x, y, z]], nuvens: [...], bomba, k } (centímetros). */
  coisas(o, em) {
    const casa = (mapa, lista, esc, gira) => { const vivos = new Set(); for (const [n, a, x, y, z] of lista) { vivos.add(n); let m = mapa.get(n); if (!m) { m = new T.Mesh(armaPronta(a).tudo, this.liso); m.scale.setScalar(esc); this.s.add(m); mapa.set(n, m); m.position.set(x / 100, y / 100, z / 100); } m.position.lerp(v3.set(x / 100, y / 100 + (gira ? 0 : 0.12), z / 100), 0.5); if (gira) m.rotation.set(em * 0.012, em * 0.009, 0); else m.rotation.set(0, n * 1.7, 1.45); } for (const [n, m] of mapa) if (!vivos.has(n)) { this.s.remove(m); mapa.delete(n); } };
    casa(this.soltas, o.armas, 1.25, false); casa(this.voando, o.granadas, 1.5, true);
    const b = o.bomba; this.bomba.visible = !!b && b[0] >= 1 && b[0] < 4; if (this.bomba.visible) { this.bomba.position.set(b[1] / 100, b[2] / 100 + 0.13, b[3] / 100); if (b[0] === 2 && em % 900 < 90) this.luzir(b[1] / 100, b[2] / 100 + 0.4, b[3] / 100, "#ff5a4f", 0.5, 130); }
    let n = 0, cam = this.cam; q4.copy(cam.quaternion);
    for (const [id, tipo, x, y, z, ini, fim] of o.nuvens) {
      const X = x / 100, Y = y / 100, Z = z / 100;
      if (tipo === 0) { const cresce = Math.min(1, Math.max(0.15, (o.tk - ini) / 26)) * Math.min(1, Math.max(0, (fim - o.tk) / 60)); for (let i = 0; i < 24 && n < 170; i++) { const a = i * 2.4 + em * 0.00006, r = Math.sqrt(sorte(i, id)) * 2.5 * cresce, alt = 0.4 + sorte(i, id + 3) * 2.3 * cresce, t = (2.5 + sorte(i, id + 5) * 1.2) * cresce; m4.compose(v3.set(X + Math.cos(a) * r, Y + alt, Z + Math.sin(a) * r), q4, u3.set(t, t, 1)); this.fum.setMatrixAt(n, m4); this.fum.setColorAt(n, c3.set("#e9eef6").multiplyScalar(0.82 + sorte(i, 4) * 0.18)); n++; } }
      else { for (let i = 0; i < 16; i++) { if (n >= 170) break; const f = (em / 520 + sorte(i, id)) % 1, a = i * 2.4, r = Math.sqrt(sorte(i, id + 1)) * 2.4, t = 0.9 * (1 - f) + 0.2; m4.compose(v3.set(X + Math.cos(a) * r, Y + 0.15 + f * 1.1, Z + Math.sin(a) * r), q4, u3.set(t, t * 1.4, 1)); this.fum.setMatrixAt(n, m4); this.fum.setColorAt(n, c3.set(f < 0.3 ? "#ffe27a" : f < 0.65 ? "#ff9a3c" : "#e2553f")); n++; } }
    }
    u3.setScalar(1); this.fum.count = n; this.fum.instanceMatrix.needsUpdate = true; this.fum.instanceColor.needsUpdate = true;
  }
  faiscas(dt) {
    const s = dt / 1000; let n = 0;
    this.lp = this.lp.filter((p) => (p.t += dt) < p.v); for (const p of this.lp) { p.vy -= 11 * s; p.x += p.vx * s; p.y += p.vy * s; p.z += p.vz * s; if (p.y < p.r + 0.01) { p.y = p.r + 0.01; p.vy *= -0.35; p.vx *= 0.7; p.vz *= 0.7; } const r = p.r * Math.min(1, (p.v - p.t) / 250); m4.makeScale(r, r, r).setPosition(p.x, p.y, p.z); this.pingos.setMatrixAt(n, m4); this.pingos.setColorAt(n++, c3.set(p.c)); }
    this.pingos.count = n; this.pingos.instanceMatrix.needsUpdate = true; this.pingos.instanceColor.needsUpdate = true;
    n = 0; this.lb = this.lb.filter((p) => (p.t += dt) < p.v); for (const p of this.lb) { const f = p.t / p.v, r = p.r * (0.5 + f * 0.6); m4.compose(v3.set(p.x, p.y, p.z), this.cam.quaternion, u3.set(r, r, 1)); this.brilho.setMatrixAt(n, m4); this.brilho.setColorAt(n++, c3.set(p.c).multiplyScalar(1 - f)); } u3.setScalar(1); this.brilho.count = n; this.brilho.instanceMatrix.needsUpdate = true; this.brilho.instanceColor.needsUpdate = true;
    n = 0; this.lr = this.lr.filter((p) => (p.t += dt) < 90); for (const p of this.lr) { const d = p.a.distanceTo(p.b), a = Math.min(1, p.t / 90), c = Math.min(d, 7), ini = Math.max(0, (d - c) * a); v3.copy(p.b).sub(p.a).normalize(); q4.setFromUnitVectors(new T.Vector3(0, 0, 1), v3); m4.compose(p.a.clone().addScaledVector(v3, ini + c / 2), q4, u3.set(0.018, 0.018, c)); this.risco.setMatrixAt(n++, m4); } u3.setScalar(1); this.risco.count = n; this.risco.instanceMatrix.needsUpdate = true;
  }
  /** Um ponto do mapa na tela, em px a partir do canto; null se está atrás. */
  naTela(x, y, z) { v3.set(x, y, z).project(this.cam); return v3.z > 1 ? null : [(v3.x * 0.5 + 0.5) * this.w, (0.5 - v3.y * 0.5) * this.a]; }
  /** A foto de uma arma, de lado, para a loja e as listas. */
  retrato(id) {
    const W = 176, H = 88, rt = new T.WebGLRenderTarget(W, H, { samples: 4 }), s = new T.Scene(), g = armaPronta(id).tudo, m = new T.Mesh(g, this.liso), c = new T.OrthographicCamera(-1, 1, 0.5, -0.5, 0.1, 10), l = new T.DirectionalLight("#fff", 2.4), px = new Uint8Array(W * H * 4), r = this.r, tela = document.createElement("canvas"); tela.width = W; tela.height = H; if (this.morta) return tela;
    g.computeBoundingBox(); const b = g.boundingBox, tam = b.getSize(new T.Vector3()), meio = b.getCenter(new T.Vector3()), k = Math.max(tam.z / 1.85, tam.y / 0.88, 0.09); m.position.copy(meio).multiplyScalar(-1); const gr = new T.Group(); gr.add(m); gr.rotation.y = -Math.PI / 2 + 0.12; gr.scale.setScalar(1 / k); s.add(gr, l, new T.HemisphereLight("#fff", "#99a", 1.6)); l.position.set(1, 2, 3); c.position.z = 5;
    const cor = r.getClearColor(new T.Color()), al = r.getClearAlpha(); r.setRenderTarget(rt); r.setClearColor(0, 0); r.clear(); r.render(s, c); r.readRenderTargetPixels(rt, 0, 0, W, H, px); r.setRenderTarget(null); r.setClearColor(cor, al); rt.dispose();
    const x = tela.getContext("2d"), d = x.createImageData(W, H); for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const p = ((H - 1 - j) * W + i) * 4, q = (j * W + i) * 4; for (let e = 0; e < 3; e++) { const v = px[p + e] / 255; d.data[q + e] = 255 * (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055); } d.data[q + 3] = px[p + 3]; } x.putImageData(d, 0, 0); return tela;
  }
  qualidade(n) { n = Math.max(0, Math.min(NIVEIS.length - 1, n)); if (n === this.nivel) return; const q = NIVEIS[n], s = !!q.sombra; this.nivel = n; if (this.sol.castShadow !== s) { this.sol.castShadow = s; if (s) this.r.shadowMap.needsUpdate = true; } this.tamanho(this.w, this.a); }
  /** Não dá conta? Desce um nível. Sobra tempo por vários segundos? Tenta subir (uma vez só por nível). */
  medir(dt, em) {
    this.quadros.push(dt); if (this.quadros.length < 80) return; const m = this.quadros.sort((a, b) => a - b)[48]; this.quadros = []; if (document.visibilityState !== "visible") return;
    if (m > 24 && this.nivel < NIVEIS.length - 1) { this.teto = this.nivel + 1; this.qualidade(this.nivel + 1); this.bom = 0; } else if (m < 17.5 && this.nivel > (this.teto ?? 0)) { this.bom = (this.bom ?? 0) + 1; if (this.bom > 4) { this.bom = 0; this.qualidade(this.nivel - 1); } } void em;
  }
  tamanho(w, a) { if (!w || !a) return; this.w = w; this.a = a; this.r.setPixelRatio(Math.min(devicePixelRatio || 1, NIVEIS[this.nivel].dpr)); this.r.setSize(w, a, false); this.cam.aspect = this.cm.aspect = w / a; this.cm.fov = w > a ? 50 : 62; this.cm.updateProjectionMatrix(); this.cam.updateProjectionMatrix(); }
  /** Campo de visão pedido na horizontal de tela deitada; em pé abre mais. `zoom` 0 = normal, ou graus. */
  olhar(x, y, z, yaw, pit, zoom, dt) { const c = this.cam, f = zoom || (c.aspect > 1.2 ? 64 : c.aspect > 0.8 ? 72 : 86); if (Math.abs(c.fov - f) > 0.05) { c.fov = Math.abs(c.fov - f) > 40 ? f : c.fov + (f - c.fov) * Math.min(1, dt / 55); c.updateProjectionMatrix(); } this.tremor *= Math.exp(-dt / 220); const t = this.tremor * 0.05; c.position.set(x + (Math.random() - 0.5) * t, y + (Math.random() - 0.5) * t, z); c.rotation.set(pit + (Math.random() - 0.5) * t * 0.4, yaw, 0); this.ceu.position.copy(c.position); c.updateMatrixWorld(); }
  desenhar(mao) { if (this.morta) return; this.r.info.reset(); this.r.clear(); this.r.render(this.s, this.cam); if (mao && this.gm.visible) { this.r.clearDepth(); this.r.render(this.sm, this.cm); } this.chamadas = this.r.info.render.calls; this.tris = this.r.info.render.triangles; }
  soltar() {
    this.tela.removeEventListener("webglcontextlost", this.perdeu); this.tela.removeEventListener("webglcontextrestored", this.voltou); for (const o of this.descarte) o.dispose?.(); soltarArmas(); this.sol.shadow.map?.dispose(); this.s.clear(); this.sm.clear(); this.r.dispose(); this.r.forceContextLoss(); // o navegador só aguenta uns 16 desenhos 3D abertos
  }
}
void MURO;
