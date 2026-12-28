// Tudo de papel dobrado, recorte e massinha, feito por código. A frente é +z e o alto é +y.
// Cada ponto leva a cor e `tinta`: 1 pega a cor da nave, 0 fica como está (as beiradas brancas do papel).
import * as T from "../../comum/tres/three.min.js?v=4dcc2e86f7";
import { Massa } from "../ultimo/massa.js?v=4dcc2e86f7";

const cor = (c) => new T.Color(c);
/** tris: [a, b, c, tom]. tom: 0 a cor da nave, 1 mais clara, 2 mais escura, ou uma cor. Com `par`, o outro lado sai espelhado. */
export function papel(tris, par = true) {
  const pos = [], nor = [], col = [], tin = [], A = new T.Vector3(), B = new T.Vector3(), C = new T.Vector3();
  const poe = (a, b, c, tom) => { A.set(...a); B.set(...b); C.set(...c); const n = B.clone().sub(A).cross(C.clone().sub(A)).normalize(); if (n.y < 0) { n.negate(); [b, c] = [c, b]; } const [k, t] = tom === 0 ? [[1, 1, 1], 1] : tom === 1 ? [[1, 1, 1], 0.45] : tom === 2 ? [[0.62, 0.62, 0.68], 1] : [cor(tom).toArray(), 0]; for (const v of [a, b, c]) { pos.push(...v); nor.push(n.x, n.y, n.z); col.push(...k); tin.push(t); } };
  for (const [a, b, c, tom] of tris) { poe(a, b, c, tom); if (par) { const e = (v) => [-v[0], v[1], v[2]]; poe(e(a), e(c), e(b), tom); } }
  return feita(pos, nor, col, tin);
}
function feita(pos, nor, col, tin) { const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(pos, 3)); g.setAttribute("normal", new T.Float32BufferAttribute(nor, 3)); g.setAttribute("color", new T.Float32BufferAttribute(col, 3)); g.setAttribute("tinta", new T.Float32BufferAttribute(tin, 1)); return g; }
/** A malha de massinha. O que foi feito com { t: 1 } pega a cor de cada cópia. */
export function massa(f) { const m = new Massa(); f(m); const pos = [], nor = [], col = [], tin = []; for (const i of m.i) { pos.push(m.p[i * 3], m.p[i * 3 + 1], m.p[i * 3 + 2]); nor.push(m.n[i * 3], m.n[i * 3 + 1], m.n[i * 3 + 2]); col.push(m.c[i * 3], m.c[i * 3 + 1], m.c[i * 3 + 2]); tin.push(m.m[i * 2]); } return feita(pos, nor, col, tin); }

const W = "#ffffff";
export const NAVES = [
  () => papel([ // Aviãozinho
    [[0, 0.05, 1.5], [0.12, 0.1, -1], [1.15, 0.24, -1], 0], [[0, 0.06, 1.5], [1.15, 0.25, -1], [0.93, 0.23, -1], W], [[0, 0.05, 1.5], [0, -0.42, -0.9], [0.12, 0.1, -1], 2],
  ]),
  () => papel([ // Dardo
    [[0, 0.02, 1.95], [0.1, 0.08, -1.1], [0.85, 0.12, -1.2], 0], [[0, 0.03, 1.95], [0.85, 0.13, -1.2], [0.66, 0.11, -1.2], W], [[0, 0.02, 1.95], [0, -0.4, -1], [0.1, 0.08, -1.1], 2], [[0.85, 0.12, -1.2], [0.6, 0.1, -0.35], [0.92, 0.6, -1.3], 1], [[0.05, 0.08, -0.2], [0.05, 0.62, -1.2], [0.05, 0.05, -1.1], 1],
  ]),
  () => papel([ // Andorinha
    [[0, 0.06, 1.5], [0, -0.3, 0], [0.3, 0.05, 0.1], 2], [[0, 0.1, 1.5], [0.3, 0.05, 0.1], [0, 0.22, -0.2], 0], [[0, 0.22, -0.2], [0.3, 0.05, 0.1], [0.12, 0.05, -0.8], 0], [[0.2, 0.1, 0.65], [1.75, 0.38, -0.75], [0.15, 0.1, -0.25], 0], [[0.2, 0.11, 0.65], [1.75, 0.39, -0.75], [0.62, 0.21, 0.42], W], [[0.06, 0.08, -0.6], [0.75, 0.12, -1.7], [0.02, 0.08, -1], 1],
  ]),
  () => papel([ // Borboleta
    [[0, 0.1, 1.1], [0, -0.22, 0], [0.16, 0.05, 0], 2], [[0, 0.1, 1.1], [0.16, 0.05, 0], [0, 0.2, -1], 2], [[0.08, 0.1, 0.35], [0.7, 0.5, 1.15], [1.6, 0.75, 0.75], 0], [[0.08, 0.1, 0.35], [1.6, 0.75, 0.75], [1.35, 0.55, -0.1], 0], [[0.08, 0.1, 0.35], [1.35, 0.55, -0.1], [0.08, 0.1, -0.2], 1], [[0.7, 0.51, 1.15], [1.6, 0.76, 0.75], [1.05, 0.58, 0.72], W], [[0.08, 0.1, -0.1], [1.2, 0.45, -0.3], [0.95, 0.4, -1.15], 1], [[0.08, 0.1, -0.1], [0.95, 0.4, -1.15], [0.1, 0.1, -0.7], 0], [[0.05, 0.12, 1], [0.32, 0.5, 1.65], [0.09, 0.12, 1], 2],
  ]),
  () => papel([ // Tsuru
    [[0, 0.02, 0.8], [0, -0.42, 0], [0.42, 0.08, 0], 2], [[0, 0.02, -0.8], [0, -0.42, 0], [0.42, 0.08, 0], 2], [[0, 0.35, 0], [0, 0.02, 0.8], [0.42, 0.08, 0], 0], [[0, 0.35, 0], [0, 0.02, -0.8], [0.42, 0.08, 0], 0], [[0.18, 0.12, 0.6], [2, 0.75, -0.1], [0.18, 0.12, -0.6], 0], [[0.18, 0.13, 0.6], [2, 0.76, -0.1], [1, 0.42, 0.28], W], [[0.13, 0, 0.55], [0, 0.95, 1.5], [0, 0.1, 0.8], 1], [[0, 0.95, 1.5], [0.1, 0.84, 1.42], [0, 0.62, 2], W], [[0.13, 0, -0.55], [0, 0.85, -1.85], [0, 0.1, -0.8], 1],
  ]),
  () => papel([ // Dragão
    [[0, 0.05, 1], [0, -0.4, 0], [0.4, 0.05, 0], 2], [[0, 0.05, -1], [0, -0.4, 0], [0.4, 0.05, 0], 2], [[0, 0.36, 0], [0, 0.05, 1], [0.4, 0.05, 0], 0], [[0, 0.36, 0], [0, 0.05, -1], [0.4, 0.05, 0], 0], [[0.2, 0.12, 0.7], [1.3, 0.72, 0.75], [0.9, 0.35, -0.3], 0], [[1.3, 0.72, 0.75], [2.3, 0.8, -0.35], [0.9, 0.35, -0.3], 1], [[1.3, 0.72, 0.75], [1.65, 0.6, -0.95], [0.9, 0.35, -0.3], 0], [[0.2, 0.12, 0.7], [0.9, 0.35, -0.3], [0.7, 0.2, -1.1], 1], [[0.2, 0.13, 0.7], [1.3, 0.73, 0.75], [0.8, 0.46, 0.55], W],
    [[0.16, 0.03, 0.75], [0, 0.6, 1.5], [0, 0.05, 1], 1], [[0, 0.72, 1.4], [0.24, 0.5, 1.5], [0, 0.42, 2.25], 0], [[0, 0.72, 1.4], [0.24, 0.5, 1.5], [0.3, 0.95, 0.95], W], [[0, 0.42, 2.25], [0.24, 0.5, 1.5], [0, 0.3, 1.55], 2], [[0.16, 0.03, -0.7], [0, 0.3, -2], [0, 0.05, -0.9], 1], [[0, 0.3, -1.9], [0.4, 0.34, -2.3], [0, 0.32, -2.75], W],
  ]),
];
export const pipa = () => papel([[[0, 1.1, 0], [0.8, 0.2, 0], [0, -1.1, 0], 0], [[0, 0.35, 0.02], [0.45, 0.2, 0.02], [0, -0.45, 0.02], W], [[0, -1.1, 0], [0.3, -1.5, -0.3], [0, -1.6, -0.35], 1], [[0, -1.6, -0.4], [0.3, -2, -0.7], [0, -2.1, -0.75], W]]);
/** Bolinha de papel amassado. */
export function bolinha() { const g = new T.IcosahedronGeometry(1, 1), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 1 + 0.16 * Math.sin(x * 9 + z * 5) * Math.cos(y * 8 + x * 3); p.setXYZ(i, x * k, y * k, z * k); } g.computeVertexNormals(); g.deleteAttribute("uv"); const n = p.count, c = new Float32Array(n * 3), t = new Float32Array(n).fill(0.8); for (let i = 0; i < n; i++) { const v = Math.floor(i / 3) % 3 ? 1 : 0.82; c.set([v, v, v], i * 3); } g.setAttribute("color", new T.BufferAttribute(c, 3)); g.setAttribute("tinta", new T.BufferAttribute(t, 1)); return g; }
/** Uma chapa recortada, com a beirada de papel branco atrás. */
function chapa(formas, borda = 1.09) { const pos = [], nor = [], col = [], tin = []; formas.forEach((s) => { for (const [e, z, t] of [[borda, -0.03, 0], [1, 0, 1]]) { const g = new T.ShapeGeometry(s, 8).toNonIndexed(), p = g.attributes.position; for (let i = 0; i < p.count; i++) { pos.push(p.getX(i) * e, p.getY(i) * e, z); nor.push(0, 0.5, 0.86); col.push(1, 1, 1); tin.push(t); } g.dispose(); } }); return feita(pos, nor, col, tin); }
const forma = (ps) => new T.Shape(ps.map(([x, y]) => new T.Vector2(x, y)));
/** Nuvem de recorte: barriguinhas em cima, reta embaixo. */
export function nuvem() { const s = new T.Shape(); s.moveTo(-2, -0.5); s.absarc(-1.45, -0.05, 0.55, Math.PI * 1.25, Math.PI * 0.45, true); s.absarc(-0.45, 0.35, 0.8, Math.PI * 0.95, Math.PI * 0.2, true); s.absarc(0.75, 0.2, 0.65, Math.PI * 0.7, Math.PI * 0.1, true); s.absarc(1.55, -0.1, 0.45, Math.PI * 0.6, -Math.PI * 0.35, true); s.lineTo(-2, -0.5); return chapa([s], 1.07); }
export function estrela() { const g = chapa([forma(Array.from({ length: 10 }, (_, i) => { const a = (i / 10) * 6.2832 + Math.PI / 2, r = i % 2 ? 0.45 : 1; return [Math.cos(a) * r, Math.sin(a) * r]; }))], 1.16); return g; }
export function coracao() { const s = new T.Shape(); s.moveTo(0, -0.95); s.bezierCurveTo(-1.5, 0, -1, 1.1, 0, 0.45); s.bezierCurveTo(1, 1.1, 1.5, 0, 0, -0.95); const g = chapa([s], 1.2); return g; }
export const arco = () => massa((m) => { const N = 16; for (let i = 0; i < N; i++) m.an(0, 0, 0, 4.6, 0.42, i % 2 ? "#ffffff" : "#fff3dc", { t: i % 2, arco: (Math.PI * 2) / N + 0.01, a0: (i / N) * Math.PI * 2, n: 3, k: 6 }); });
export const cometa = () => massa((m) => {
  m.bo(0, 0, 0, 2, "#ff9d5c", { m: 8, n: 14 }); for (const s of [-1, 1]) { m.bo(s * 0.7, 0.45, 1.65, 0.42, "#ffffff", { sz: 0.6 }); m.bo(s * 0.68, 0.42, 1.93, 0.2, "#33204a", { sz: 0.5 }); } m.bo(0, -0.45, 1.85, 0.4, "#8c2f3d", { sy: 0.55, sz: 0.4 });
  for (const [x, y, l, c] of [[0, 0.9, 7, "#ffd45c"], [1.1, 0.1, 6, "#ff6f61"], [-1.1, 0.1, 6, "#ff6f61"], [0, -0.9, 5, "#ffe9a8"], [0.7, -0.6, 5.6, "#ffb347"], [-0.7, -0.6, 5.6, "#ffb347"]]) m.co(x, y, -0.8, 0.62, l, c, { rx: -Math.PI / 2, n: 6 });
});
/** Planetas de massinha, com marcas de dedo, anéis e crateras. */
export function planeta(m, x, y, z, r, v) {
  const [a, b, c] = [["#ff8a6b", "#ffc29e", "#d9553f"], ["#5fc7b4", "#b8f0df", "#2f8f86"], ["#f2c14e", "#fff0b8", "#d08f2a"], ["#a58bf0", "#ddd0ff", "#6f55c9"], ["#6fa8ff", "#cfe4ff", "#3f6fd0"]][v % 5];
  m.g(x, y, z, { rz: 0.3 - v * 0.12, ry: v }, (q) => {
    q.bo(0, 0, 0, r, a, { m: 14, n: 24 });
    if (v % 5 === 0 || v % 5 === 3) for (let i = 0; i < 9; i++) { const u = i * 2.4, k = 0.85 - (i / 9) * 1.7, s = Math.sqrt(1 - k * k), e = r * (0.13 + (i % 3) * 0.06); q.bo(Math.cos(u) * s * r * 0.95, k * r * 0.95, Math.sin(u) * s * r * 0.95, e, i % 2 ? b : c, { sy: 0.9 }); }
    else for (const [k, g, cc] of [[0.55, 0.12, b], [0.12, 0.16, c], [-0.4, 0.13, b]]) q.an(0, k * r, 0, r * Math.sqrt(1 - k * k) * 0.95, r * g, cc, { rx: Math.PI / 2, n: 26 });
    if (v % 5 === 2 || v % 5 === 3) { q.an(0, 0, 0, r * 1.5, r * 0.1, "#fff4dc", { rx: Math.PI / 2, n: 30, k: 5 }); q.an(0, 0, 0, r * 1.75, r * 0.07, b, { rx: Math.PI / 2, n: 30, k: 5 }); }
  });
}
/** O recorte em volta de tudo: três faixas de nuvens, uma atrás da outra. Vai junto com a câmera, por isso o horizonte nunca some. */
export function horizonte(cores) {
  const pos = [], nor = [], col = [], tin = []; const N = 96;
  cores.forEach((c, f) => { const R = 178 - f * 14, k = cor(c).toArray(), claro = cor(c).lerp(cor("#ffffff"), 0.55).toArray(), ondas = 11 + f * 3, alto = (i) => { const u = ((i / N) * ondas) % 1; return -7 - f * 9 + 6 * Math.sqrt(Math.max(0, 1 - (u * 2 - 1) ** 2)) + 3 * Math.sin((i / N) * 6.2832 * 3 + f * 2); };
    for (const [d, dr, cc] of [[1.3, 1, claro], [0, 0, k]]) for (let i = 0; i < N * 2; i++) { const a = (i / N) * Math.PI, b = ((i + 1) / N) * Math.PI, r = R + dr, P = (t, y) => [Math.sin(t) * r, y, Math.cos(t) * r], q = [P(a, alto(i / 2) + d), P(b, alto((i + 1) / 2) + d), P(b, -95), P(a, -95)]; for (const v of [q[0], q[1], q[2], q[0], q[2], q[3]]) { pos.push(...v); nor.push(0, 1, 0); col.push(...cc); tin.push(0); } } });
  return feita(pos, nor, col, tin);
}
