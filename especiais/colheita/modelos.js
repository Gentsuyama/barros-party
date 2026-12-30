// As peças de massinha da fazenda: plantas, trator, carretinha, celeiro, trem e cercado. Tudo por código.
import { Massa } from "../ultimo/massa.js?v=f77ef1637f";
import { crua } from "../ultimo/temas.js?v=f77ef1637f";
import { acaso } from "../ultimo/conta.js?v=f77ef1637f";
import { AGUA, ARVORE, CERCA, PEDRA } from "./fazendas.js?v=f77ef1637f";
export { corpo, extra, rosto } from "../ultimo/temas.js?v=f77ef1637f";

const V = "#4fae3a", VC = "#7ccb4a", N6 = { n: 6, m: 4 }, faz = (leve, f) => { const m = new Massa(leve); f(m); return crua(m); };
const folhas = (m, k, y, r, c, sobe = 0.5, comp = 0.34) => { for (let i = 0; i < k; i++) { const a = (i / k) * 6.283 + 0.4; m.g(Math.sin(a) * r, y, Math.cos(a) * r, { ry: a }, (q) => q.co(0, 0, 0, 0.11, comp, c, { n: 4, sz: 0.45, rx: sobe })); } };
const PE = [
  (m) => { for (const [x, z, e] of [[-0.2, 0.12, 1], [0.22, -0.14, 0.9]]) m.g(x, 0, z, { e }, (q) => { q.co(0, 0, 0, 0.1, 1.45, V, { n: 5 }); folhas(q, 4, 0.35, 0.05, VC, 1, 0.55); q.bo(0.1, 0.85, 0.08, 0.15, "#ffd22e", { ...N6, sy: 1.9 }); }); },
  (m) => { for (const [x, z] of [[-0.22, 0.2], [0.24, 0.12], [0, -0.24]]) m.g(x, 0, z, {}, (q) => { q.bo(0, 0.12, 0, 0.2, "#ff8126", { ...N6, sy: 1.1 }); folhas(q, 3, 0.24, 0.03, V, 0.45, 0.42); }); },
  (m) => { m.bo(0, 0.32, 0, 0.42, "#f07a22", { n: 8, m: 4, sy: 0.78 }); for (let i = 0; i < 4; i++) { const a = i * 1.571 + 0.4; m.bo(Math.sin(a) * 0.17, 0.32, Math.cos(a) * 0.17, 0.3, i % 2 ? "#e8621a" : "#ff9138", { ...N6, sy: 0.98 }); } m.co(0, 0.58, 0, 0.08, 0.24, "#3f7d2c", { n: 5 }); },
  (m) => { m.co(0, 0, 0, 0.08, 1.15, V, { n: 5 }); folhas(m, 3, 0.35, 0.04, VC, 1, 0.4); m.g(0, 1.12, 0.06, { rx: 0.75 }, (q) => { q.ci(0, 0, 0, 0.42, 0.09, "#ffc81a", { n: 9, b: 0.03 }); q.ci(0, 0.07, 0, 0.21, 0.08, "#6b3f1f", { n: 7, b: 0.03 }); }); },
  (m) => { folhas(m, 5, 0.12, 0.12, V, 1, 0.4); for (const [x, z, y] of [[-0.24, 0.16, 0.2], [0.2, 0.26, 0.2], [0.05, -0.2, 0.28], [0.3, -0.12, 0.18]]) { m.bo(x, y, z, 0.17, "#ee2f4b", { ...N6, sy: 1.15 }); m.co(x, y + 0.14, z, 0.1, 0.08, VC, { n: 4 }); } },
  (m) => { for (let i = 0; i < 6; i++) { const a = i * 1.047; m.bo(Math.sin(a) * 0.23, 0.2, Math.cos(a) * 0.23, 0.22, i % 2 ? "#8fdc4e" : "#b5ec72", { ...N6, sy: 0.85 }); } m.bo(0, 0.34, 0, 0.24, "#d3f598", N6); },
  (m) => { m.co(0, 0, 0, 0.09, 0.8, "#3f8a3a", { n: 5 }); folhas(m, 4, 0.55, 0.05, V, 1, 0.42); for (const [x, z, y] of [[-0.24, 0.14, 0.34], [0.25, 0.1, 0.42], [0, -0.26, 0.36]]) { m.bo(x, y, z, 0.17, "#7b3fc4", { ...N6, sy: 1.6 }); m.co(x, y + 0.22, z, 0.1, 0.12, "#3f8a3a", { n: 4 }); } },
  (m) => { for (let i = 0; i < 7; i++) { const a = i * 0.9, r = i ? 0.3 : 0; m.g(Math.sin(a) * r, 0, Math.cos(a) * r, { rx: Math.cos(a) * 0.14, rz: -Math.sin(a) * 0.14 }, (q) => { q.co(0, 0, 0, 0.05, 0.75, "#d6a044", { n: 4 }); q.bo(0, 0.82, 0, 0.1, "#f6cf6a", { n: 5, m: 3, sy: 2.1 }); }); } },
  (m) => { m.bo(0, 0.31, 0, 0.4, "#2f9e52", { n: 8, m: 4, sy: 0.8, rz: 0 }); for (let i = 0; i < 4; i++) m.an(0, 0.31, 0, 0.37, 0.05, "#a4e07a", { ry: i * 0.785, n: 10, k: 3 }); folhas(m, 2, 0.05, 0.35, VC, 1.1, 0.4); },
  (m) => { folhas(m, 5, 0.1, 0.1, "#3f9e52", 1.05, 0.5); m.bo(0, 0.42, 0, 0.27, "#f2b01e", { n: 7, m: 5, sy: 1.35 }); m.an(0, 0.42, 0, 0.25, 0.035, "#c97f12", { rx: 1.57, n: 7, k: 3 }); folhas(m, 5, 0.72, 0.03, "#57bd55", 0.4, 0.42); },
];
export const planta = (k, leve) => faz(leve, PE[k]);
/** O que fica na terra depois da colheita. */
export const toco = () => faz(true, (m) => { for (const [x, z] of [[-0.25, 0.2], [0.2, 0.26], [0.02, -0.16], [0.3, -0.22], [-0.3, -0.25]]) m.co(x, 0, z, 0.07, 0.17, "#e4c069", { n: 4 }); });

// O trator olha para +z.
export const tratorCor = () => faz(false, (m) => { m.cx(0, 0.3, 0.3, 0.56, 0.42, 0.85, "#ffffff", { b: 0.12, topo: 0.9 }); m.cx(0, 0.28, -0.35, 0.72, 0.3, 0.6, "#ffffff", { b: 0.1 }); m.cx(0, 0.5, -0.62, 0.6, 0.5, 0.14, "#ffffff", { b: 0.06 }); for (const s of [-1, 1]) m.an(s * 0.47, 0.4, -0.32, 0.44, 0.09, "#ffffff", { ry: 1.571, arco: 3.0, a0: 0.07, n: 9, k: 5 }); });
export const tratorFixo = () => faz(false, (m) => {
  const roda = (x, z, r, l) => m.g(x, r, z, { rz: 1.571 }, (q) => { q.ci(0, -l / 2, 0, r, l, "#3a3346", { n: 12 }); q.ci(0, -l / 2 - 0.02, 0, r * 0.5, l + 0.04, "#ffe08a", { n: 9 }); }); for (const s of [-1, 1]) { roda(s * 0.47, -0.32, 0.4, 0.24); roda(s * 0.38, 0.5, 0.25, 0.17); m.bo(s * 0.17, 0.56, 0.73, 0.085, "#fff3b0", N6); }
  m.ci(0.17, 0.7, 0.42, 0.05, 0.36, "#565066", { n: 7 }); m.ci(0.17, 1.04, 0.42, 0.075, 0.07, "#3a3346", { n: 7 }); m.cx(0, 0.4, 0.735, 0.34, 0.2, 0.05, "#3a3346", { b: 0.02 }); m.cx(0, 0.1, 0.9, 0.2, 0.14, 0.4, "#565066", { b: 0.04 }); m.cx(0, 0.08, 1.02, 1.9, 0.3, 0.12, "#ffcf3d", { b: 0.05 }); for (const s of [-1, 1]) m.cx(s * 0.95, 0.05, 1.2, 0.09, 0.4, 0.5, "#ffcf3d", { b: 0.04 });
});
/** O molinete que gira na frente. Roda em volta do eixo x. */
export const molinete = () => faz(false, (m) => { for (let i = 0; i < 5; i++) { const a = i * 1.257; m.cx(0, Math.sin(a) * 0.23 - 0.03, Math.cos(a) * 0.23, 1.78, 0.06, 0.06, i % 2 ? "#ff5a4f" : "#fff4dc", { b: 0.02 }); } for (const s of [-0.88, 0, 0.88]) m.g(s, 0, 0, { rz: 1.571 }, (q) => q.ci(0, -0.03, 0, 0.22, 0.06, "#ff5a4f", { n: 8 })); });
export const carretaCor = () => faz(false, (m) => { m.cx(0, 0.24, 0, 0.8, 0.12, 0.86, "#ffffff", { b: 0.05 }); for (const s of [-1, 1]) { m.cx(s * 0.4, 0.28, 0, 0.1, 0.32, 0.9, "#ffffff", { b: 0.04 }); m.cx(0, 0.28, s * 0.42, 0.84, 0.32, 0.1, "#ffffff", { b: 0.04 }); } });
export const carretaFixo = () => faz(true, (m) => { for (const s of [-1, 1]) m.g(s * 0.45, 0.2, 0, { rz: 1.571 }, (q) => { q.ci(0, -0.06, 0, 0.2, 0.12, "#3a3346", { n: 16 }); q.ci(0, -0.075, 0, 0.09, 0.15, "#ffe08a", { n: 10 }); }); m.cx(0, 0.26, 0.62, 0.09, 0.07, 0.45, "#565066"); });
export const monte = () => faz(false, (m) => { for (const [x, y, z, r] of [[-0.2, 0.05, 0.2, 0.2], [0.2, 0.05, 0.2, 0.2], [-0.2, 0.05, -0.2, 0.2], [0.2, 0.05, -0.2, 0.2], [0, 0.17, 0, 0.24]]) m.bo(x, y, z, r, "#ffffff", N6); });
export const bola = () => faz(false, (m) => m.bo(0, 0, 0, 1, "#ffffff", { n: 8, m: 5 }));

export const celeiro = () => faz(false, (m) => {
  m.cx(0, 0, 0, 2.3, 1.5, 2.1, "#d9483b", { b: 0.12 }); m.cx(0, 0, 1.06, 1.05, 1.15, 0.08, "#fff4dc", { b: 0.03 }); m.cx(0, 0.04, 1.09, 0.86, 1.0, 0.08, "#7a2f2a", { b: 0.03 }); for (const s of [-1, 1]) { m.cx(0, 0.48, 1.13, 1.18, 0.1, 0.05, "#fff4dc", { rz: s * 0.86 }); m.cx(s * 1.1, 0, 1.0, 0.16, 1.5, 0.16, "#fff4dc", { b: 0.04 }); }
  m.g(1.55, 0, 0.75, {}, (q) => { q.ci(0, 0, 0, 0.42, 1.9, "#f3e3c4", { n: 10 }); q.do(0, 1.9, 0, 0.45, "#8fb3c9"); }); m.cx(-1.45, 0, 0.9, 0.6, 0.45, 0.5, "#f1c75a", { b: 0.08 }); m.cx(-1.4, 0.45, 0.88, 0.5, 0.4, 0.45, "#f7d678", { b: 0.08, ry: 0.4 });
});
export const telhado = () => faz(false, (m) => { m.g(0, 1.45, 0, { ry: 1.571 }, (q) => { q.te(0, 0, 0, 2.5, 1.05, 2.8, "#ffffff", {}); }); m.ci(0, 2.3, 0, 0.16, 0.42, "#ffffff", { n: 8 }); m.co(0, 2.7, 0, 0.26, 0.3, "#ffffff", { n: 8 }); });
/** Uma locomotiva e quatro vagões. A frente fica em x = 0 e o resto para trás (x menor). */
export const trenzinho = (longo) => faz(false, (m) => {
  const roda = (x) => { for (const s of [-1, 1]) m.g(x, 0.3, s * 0.72, { rx: 1.571 }, (q) => q.ci(0, -0.08, 0, 0.3, 0.16, "#3a3346", { n: 9 })); };
  m.cx(-1.5, 0.3, 0, 2.6, 0.35, 1.3, "#3a3346"); m.g(-1.1, 1.05, 0, { rz: 1.571 }, (q) => q.ci(0, -0.9, 0, 0.55, 1.8, "#e5483f", { n: 12 })); m.cx(-2.35, 0.6, 0, 0.95, 1.5, 1.35, "#ffcf3d", { b: 0.12 }); m.cx(-2.35, 2.05, 0, 1.2, 0.16, 1.55, "#e5483f", { b: 0.06 }); m.ci(-0.55, 1.5, 0, 0.17, 0.55, "#3a3346", { r2: 0.27, n: 9 }); m.bo(-1.2, 1.65, 0, 0.2, "#ffcf3d"); m.bo(-0.12, 1.1, 0, 0.2, "#fff3b0"); m.co(-0.25, 0.25, 0, 0.55, 0.6, "#ffcf3d", { rz: -1.571, n: 6 }); for (const x of [-0.7, -1.5, -2.3]) roda(x);
  const k = 4, l = (longo - 3.2) / k; for (let i = 0; i < k; i++) { const x = -3.2 - l * (i + 0.5); m.cx(x, 0.35, 0, l - 0.25, 0.75, 1.3, ["#4aa8ff", "#5ed3b8", "#ff9f1c", "#a87bff"][i], { b: 0.1 }); for (const s of [-0.5, 0, 0.5]) m.bo(x + s * l * 0.55, 1.15, 0, 0.42, ["#ffd22e", "#ee2f4b", "#9be05a", "#ff8126"][i], N6); roda(x - l * 0.28); roda(x + l * 0.28); }
});
/** Tudo o que não se mexe: pedras, árvores, cercas, vitórias-régias e a beira da fazenda. */
export function cenario(M, T) {
  const m = new Massa(true), { n, so } = M, fofo = new Massa(), eh = (x, z, t) => x >= 0 && z >= 0 && x < n && z < n && so[z * n + x] === t, a = (i, j, k) => acaso(7, i, j, k);
  const arvore = (q, x, y, z, e, i) => q.g(x, y, z, { e, ry: i }, (o) => { o.ci(0, 0, 0, 0.17, 0.8, "#8a5a3c", { n: 6 }); if (i % 3 === 0) { o.co(0, 0.6, 0, 0.85, 1.2, T.mato[0], { n: 8 }); o.co(0, 1.25, 0, 0.62, 1.1, T.mato[1], { n: 8 }); } else { o.bo(0, 1.35, 0, 0.75, T.mato[i % 2], { n: 8, m: 5 }); o.bo(0.4, 1.1, 0.25, 0.42, T.mato[(i + 1) % 2], N6); o.bo(-0.38, 1.2, 0.2, 0.4, T.mato[1], N6); if (i % 4 === 1) for (const s of [0, 2, 4]) o.bo(Math.sin(s) * 0.6, 1.4 + (s % 3) * 0.1, Math.cos(s) * 0.6, 0.12, "#ff5a4f", { n: 5, m: 3 }); } });
  for (let z = 0; z < n; z++) for (let x = 0; x < n; x++) { const t = so[z * n + x]; if (!t) continue; const X = x + 0.5, Z = z + 0.5;
    if (t === PEDRA) { const e = 0.55 + a(x, z, 1) * 0.16; fofo.bo(X, 0.22, Z, e, ["#b9b3c4", "#a39db3", "#cbc6d3"][Math.floor(a(x, z, 2) * 3)], { n: 7, m: 4, sy: 0.8 + a(x, z, 3) * 0.5 }); }
    if (t === ARVORE) arvore(fofo, X, 0, Z, 1.05, Math.floor(a(x, z, 4) * 9));
    if (t === CERCA) { m.cx(X, 0, Z, 0.24, 0.85, 0.24, "#fff4dc"); for (const [dx, dz] of [[1, 0], [0, 1], [1, 1], [-1, 1]]) if (eh(x + dx, z + dz, CERCA) && (!dx || !dz || (!eh(x + dx, z, CERCA) && !eh(x, z + dz, CERCA)))) for (const y of [0.3, 0.58]) m.cx(X + dx / 2, y, Z + dz / 2, Math.hypot(dx, dz), 0.12, 0.1, "#f2d9ae", { ry: -Math.atan2(dz, dx) }); }
    if (t === AGUA && a(x, z, 5) < 0.09) { m.ci(X, 0.02, Z, 0.32, 0.05, "#58b85a", { n: 14 }); if (a(x, z, 6) < 0.5) m.bo(X, 0.12, Z, 0.12, "#ff9ec4"); }
  }
  for (let k = 0; k <= n; k += 2) for (const [x, z] of [[k, -0.25], [k, n + 0.25], [-0.25, k], [n + 0.25, k]]) m.cx(x, 0, z, 0.24, 0.8, 0.24, "#fff4dc"); for (const y of [0.28, 0.55]) for (const s of [-0.25, n + 0.25]) { m.cx(n / 2, y, s, n, 0.13, 0.1, "#f2d9ae"); m.cx(s, y, n / 2, 0.1, 0.13, n, "#f2d9ae"); }
  for (let i = 0; i < n * 2.6; i++) { const l = i % 4, p = a(i, 1, 8) * (n + 10) - 5, d = 1.6 + a(i, 2, 8) * 7, [x, z] = l === 0 ? [p, -d] : l === 1 ? [p, n + d] : l === 2 ? [-d, p] : [n + d, p]; if (i % 5 < 3) arvore(fofo, x, 0, z, 1 + a(i, 3, 8) * 0.6, i); else fofo.bo(x, 0.2, z, 0.5, T.mato[i % 2], N6); }
  if (M.F.ponte) for (const p of [0.17, 0.5, 0.83]) for (const s of [-1, 1]) for (let q = -2; q <= 2; q++) m.cx(p * n + s * 2.45, 0, n / 2 + q, 0.2, 0.6, 0.2, "#a8703f");
  const junta = crua(m), f = crua(fofo); return [junta, f];
}
