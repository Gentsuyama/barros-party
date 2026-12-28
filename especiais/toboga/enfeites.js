// A cara dos quatro temas e as peças do toboágua, de massinha, tudo por código.
import { crua } from "../ultimo/temas.js?v=e68027fb61";
import { Massa } from "../ultimo/massa.js?v=e68027fb61";
import { acaso } from "../ultimo/conta.js?v=e68027fb61";
import { altura, R } from "./percursos.js?v=e68027fb61";

/** piso: as duas faixas; borda; baixo: por fora; ceu: [alto, horizonte]; luz: [de cima, de baixo]. */
export const TEMAS = [
  { piso: ["#35b6f0", "#8fe0ff"], borda: "#ff6b4a", baixo: "#ffc23d", pilar: "#ffe9b8", ceu: ["#2f8fe6", "#d9f5ff"], mar: "#25b7c9", luz: ["#fffdf0", "#8fd0d8"] },
  { piso: ["#ff86bd", "#ffe3f0"], borda: "#8a4b2f", baixo: "#ffd0a0", pilar: "#fff3e6", ceu: ["#ff8fc6", "#fff0dc"], mar: "#ffaed2", luz: ["#fff8f2", "#f0a8c4"] },
  { piso: ["#79c8f7", "#eefaff"], borda: "#3f63c9", baixo: "#a9c9f5", pilar: "#dcecff", ceu: ["#4a8fe0", "#e4f6ff"], mar: "#3f86cf", luz: ["#f6fcff", "#8fb4e6"] },
  { piso: ["#5a48c8", "#3fb8c9"], borda: "#ff5fae", baixo: "#3b2d8a", pilar: "#8f7be8", ceu: ["#130e3d", "#6a3f9f"], mar: "#2b1f70", luz: ["#e6e0ff", "#6a58c0"] },
];
const peca = (f) => { const m = new Massa(); f(m); return crua(m); };
export const padGeo = () => peca((m) => { m.cx(0, 0, 0, 2.1, 0.06, 2.3, "#3a2f5c", { b: 0.03 }); for (const z of [-0.65, 0, 0.65]) for (const s of [-1, 1]) m.cx(s * 0.36, 0.05, z, 0.95, 0.07, 0.24, "#ffd21f", { ry: s * 0.62, b: 0.03, l: 0.6 }); });
export const boiaGeo = () => peca((m) => { m.an(0, 0.3, 0, 0.72, 0.32, "#ff5a4f", { rx: 1.5708, n: 20, k: 9 }); for (let i = 0; i < 4; i++) m.an(0, 0.3, 0, 0.72, 0.335, "#ffffff", { rx: 1.5708, n: 4, k: 9, a0: i * 1.571, arco: 0.55 }); });
export const patoGeo = () => peca((m) => { m.bo(0, 0.55, -0.1, 0.8, "#ffd21f", { sy: 0.72, sz: 1.15, m: 8, n: 14 }); m.bo(0, 1.4, 0.4, 0.5, "#ffd21f", { m: 8, n: 14 }); m.bo(0, 1.28, 0.95, 0.24, "#ff8a1f", { sy: 0.4 }); for (const s of [-1, 1]) { m.bo(s * 0.2, 1.52, 0.8, 0.09, "#1b1530"); m.bo(s * 0.72, 0.62, -0.15, 0.36, "#ffb91a", { sx: 0.35, sz: 1.3 }); } m.co(0, 0.75, -0.95, 0.25, 0.5, "#ffb91a", { rx: -0.7 }); });
/** O bico do jato, que cospe para a frente dele (+z). */
export const jatoGeo = () => peca((m) => { m.ci(0, -0.6, -0.2, 0.42, 0.9, "#8a5cd6"); m.bo(0, 0.45, -0.15, 0.5, "#a27ae6"); m.to(0, 0.45, 0.1, [[0.26, 0], [0.38, 0.5], [0.3, 0.5], [0.2, 0.1]], "#ffd21f", { rx: 1.5708, n: 12 }); for (const s of [-1, 1]) m.bo(s * 0.2, 0.78, 0.18, 0.1, "#ffffff"); });
export const molaGeo = () => peca((m) => { m.ci(0, 0, 0, 1.25, 0.28, "#7a3fe0", { n: 18 }); m.ci(0, 0.27, 0, 1.0, 0.08, "#ff8a1f", { n: 18, l: 0.3 }); m.ci(0, 0.34, 0, 0.6, 0.05, "#ffffff", { n: 18 }); m.co(0, 0.39, 0, 0.34, 0.12, "#ff5fae"); });
/** Aponta para +z e um pouco para baixo: "pule para cá". */
export const setaGeo = () => peca((m) => m.g(0, 0, 0, { rx: 0.35 }, (q) => { q.cx(0, -0.1, -0.35, 0.36, 0.2, 0.9, "#ffffff"); for (const s of [-1, 1]) q.cx(s * 0.26, -0.1, 0.22, 0.95, 0.2, 0.34, "#ffffff", { ry: s * 0.8 }); }));
export const guardaSol = () => peca((m) => { m.do(0, 0.6, 0, 0.85, "#ffffff", { sy: 0.6, n: 16 }); m.an(0, 0.61, 0, 0.83, 0.05, "#c9c9dd", { rx: 1.5708, n: 16, k: 5 }); m.bo(0, 1.13, 0, 0.09, "#ffd21f"); m.ci(0, -0.1, 0, 0.035, 1.2, "#f2f2ff", { n: 6 }); });

const VOLTA = [
  [ // praia: ilha com coqueiro, barraca, barquinho
    (m) => { m.do(0, -0.35, 0, 2.6, "#f4d794", { sy: 0.3, n: 14 }); let y = 0.3; for (let i = 0; i < 5; i++) m.ci(i * i * 0.05, y + i * 0.62, 0, 0.2 - i * 0.02, 0.68, i % 2 ? "#9a6b3f" : "#b07d4a", { n: 7 }); for (let i = 0; i < 7; i++) { const a = i * 0.9; m.bo(0.8 + Math.cos(a) * 0.95, 3.35, Math.sin(a) * 0.95, 0.95, i % 2 ? "#2fae5a" : "#49c96c", { sx: 1, sy: 0.16, sz: 0.34, ry: -a, rz: 0 }); } for (const s of [-1, 1]) m.bo(0.75 + s * 0.2, 3.15, 0.15, 0.18, "#7a4a2a"); },
    (m) => { m.do(0, -0.35, 0, 2, "#f4d794", { sy: 0.3 }); m.ci(0, 0.2, 0, 0.07, 1.9, "#ffffff"); m.do(0, 1.7, 0, 1.2, "#ff5a4f", { sy: 0.55 }); m.an(0, 1.72, 0, 1.18, 0.07, "#ffffff", { rx: 1.5708 }); },
    (m) => { m.bo(0, 0.1, 0, 1.2, "#ff8a4a", { sx: 0.5, sy: 0.4 }); m.ci(0, 0.3, 0, 0.06, 2.4, "#7a4a2a"); m.co(0.05, 0.7, 0, 0.8, 1.9, "#ffffff", { sx: 0.12 }); },
  ], [ // doces: pirulito, bolinho, bengala
    (m) => { m.ci(0, -0.2, 0, 0.12, 3, "#ffffff"); m.bo(0, 3.4, 0, 1.1, "#ff5f9a", { sz: 0.35, m: 9, n: 16 }); m.an(0, 3.4, 0.05, 0.7, 0.13, "#ffffff", { sz: 1, n: 18 }); m.an(0, 3.4, 0.05, 0.3, 0.12, "#ffe45c", { n: 12 }); },
    (m) => { m.to(0, -0.2, 0, [[1, 0], [1.4, 1.3], [0, 1.3]], "#8a4b2f", { n: 14 }); m.bo(0, 1.35, 0, 1.4, "#fff0f7", { sy: 0.5 }); m.bo(0, 1.95, 0, 0.95, "#ffb3d6", { sy: 0.6 }); m.bo(0, 2.6, 0, 0.3, "#e5483f"); },
    (m) => { for (let i = 0; i < 7; i++) m.ci(0, i * 0.45 - 0.2, 0, 0.24, 0.46, i % 2 ? "#ffffff" : "#ff4a5e", { n: 8 }); m.an(0.5, 2.95, 0, 0.5, 0.24, "#ff4a5e", { arco: Math.PI, n: 10 }); },
  ], [ // gelo: pinheiro nevado, iceberg, pinguim
    (m) => { m.do(0, -0.3, 0, 1.9, "#ffffff", { sy: 0.3 }); m.ci(0, 0, 0, 0.22, 0.8, "#7a5238"); for (let i = 0; i < 3; i++) { m.co(0, 0.7 + i * 0.8, 0, 1.25 - i * 0.3, 1.3, "#2f8f7a", { n: 9 }); m.co(0, 1.25 + i * 0.8, 0, 0.72 - i * 0.18, 0.78, "#ffffff", { n: 9 }); } },
    (m) => { m.pi(0, -0.3, 0, 3, 2.7, 2.4, "#cdeeff", { topo: 0.25 }); m.pi(1.2, -0.3, 0.6, 1.8, 1.5, 1.6, "#ffffff", { topo: 0.3 }); m.pi(-1.2, -0.3, -0.5, 1.5, 1.9, 1.5, "#a8dcf7", { topo: 0.2 }); },
    (m) => { m.bo(0, -0.05, 0, 1.6, "#ffffff", { sy: 0.2 }); m.bo(0, 1.05, 0, 0.8, "#2b3560", { sy: 1.2 }); m.bo(0, 0.95, 0.22, 0.65, "#ffffff", { sy: 1.15 }); m.co(0, 1.4, 0.75, 0.16, 0.4, "#ff9f1c", { rx: 1.5708 }); for (const s of [-1, 1]) { m.bo(s * 0.24, 1.62, 0.66, 0.1, "#1b1530"); m.bo(s * 0.82, 1, 0, 0.42, "#2b3560", { sx: 0.3, sy: 1.2 }); } },
  ], [ // noite: planeta com anel, foguete, cristal
    (m) => { m.bo(0, 2, 0, 1.3, "#ff9f6b", { m: 9, n: 16 }); m.an(0, 2, 0, 1.95, 0.14, "#ffe45c", { rx: 1.2, n: 22 }); },
    (m) => { m.to(0, 0.6, 0, [[0.5, 0], [0.75, 0.9], [0.6, 2], [0, 3]], "#f4f0ff", { n: 12 }); m.bo(0, 2.1, 0.55, 0.28, "#5fd8ff"); for (let i = 0; i < 3; i++) m.cx(Math.cos(i * 2.1) * 0.75, 0.3, Math.sin(i * 2.1) * 0.75, 0.5, 1, 0.16, "#ff5fae", { ry: -i * 2.1 }); m.co(0, 0.6, 0, 0.4, 0.8, "#ffb91a", { rx: 3.1416 }); },
    (m) => { for (const [x, z, h, c] of [[0, 0, 3.2, "#7ff0ff"], [0.8, 0.3, 2, "#c88bff"], [-0.7, 0.4, 2.3, "#ff8fd0"]]) { m.co(x, h * 0.35, z, 0.55, h * 0.65, c, { n: 6 }); m.co(x, h * 0.35, z, 0.55, h * 0.45, c, { n: 6, rx: 3.1416 }); } },
  ],
];
/** Tudo o que fica parado: ilhas em volta, nuvens pelo caminho, a largada, o arco e a piscina da chegada. Uma malha só. */
export function cenario(P, apoio) {
  const m = new Massa(), t = P.tema, q = (a, b) => acaso(P.k + 900, a, b), alto = P.y[0];
  for (let i = 0; i < 30; i++) { const a = i * 2.4 + q(i, 1), r = P.raio + 14 + q(i, 2) * 95, e = 4 + q(i, 3) * 6; m.g(Math.cos(a) * r, 0, Math.sin(a) * r, { ry: q(i, 4) * 6, e }, VOLTA[t][i % 3]); }
  // nuvens (ou balas, ou estrelas) na altura da descida, longe do caminho: dão a sensação de velocidade
  for (let i = 0; i < 34; i++) { const a = i * 2.39 + q(i, 5), y = 8 + (i / 34) * (alto + 12); let r = P.raio * (0.3 + q(i, 6) * 1.1) + 6, perto = true; for (let v = 0; v < 6 && perto; v++) { perto = false; const x = Math.cos(a) * r, z = Math.sin(a) * r; for (let k = 0; k < P.n; k += 3) { const dx = P.x[k] - x, dz = P.z[k] - z; if (dx * dx + dz * dz < 130 && P.y[k] - y > -16 && P.y[k] - y < 9) { perto = true; r += 9; break; } } } if (perto) continue;
    m.g(Math.cos(a) * r, y, Math.sin(a) * r, { ry: a, e: 1 + q(i, 7) * 1.4 }, (g) => { if (t === 3) { g.pi(0, 0, 0, 1.3, 1.1, 0.5, "#ffe45c"); g.pi(0, 0.35, 0, 1.3, 1.1, 0.5, "#ffe45c", { rx: 3.1416 }); } else { const c = t === 1 ? "#ffd3e8" : "#ffffff"; g.bo(0, 0, 0, 1.5, c, { sy: 0.7 }); g.bo(1.5, -0.15, 0, 1, c, { sy: 0.7 }); g.bo(-1.4, -0.2, 0.1, 1.1, c, { sy: 0.65 }); } }); }
  const poe = (s, u, f) => { const o = apoio(s, u); m.g(o.x, o.y, o.z, { ry: Math.atan2(o.fx, o.fz) }, f); }, arco = (s, c1, c2) => poe(s, 0, (g) => { const h = 4.4; for (const l of [-1, 1]) for (let i = 0; i < 5; i++) g.ci(l * (R + 0.75), altura(0, R) - 0.4 + i * 0.95, 0, 0.32, 0.97, i % 2 ? c1 : c2, { n: 9 }); for (let i = 0; i < 8; i++) for (let k = 0; k < 2; k++) g.cx(-R - 0.65 + (i + 0.5) * ((R + 0.65) / 4), h + k * 0.55, 0, 0.9, 0.55, 0.3, (i + k) % 2 ? "#ffffff" : "#1b1530", { b: 0.02 }); });
  arco(29, "#ffd21f", "#ff5a4f"); arco(P.L - 5, "#35e06a", "#ffffff");
  // a caixa-d'água da largada e a piscina da chegada
  poe(2, 0, (g) => { g.ci(0, -3.6, 4 * -1.4, 4.4, 3.4, "#ff9f1c", { n: 18 }); g.ci(0, -0.4, 4 * -1.4, 4.0, 0.25, "#7fdcff", { n: 18 }); });
  m.g(P.pis.x, 0, P.pis.z, {}, (g) => { g.ci(0, -0.3, 0, P.pis.r, 0.42, "#8ff0ff", { n: 30 }); g.an(0, 0.15, 0, P.pis.r, 0.8, "#ff8a1f", { rx: 1.5708, n: 34, k: 8 }); for (let i = 0; i < 12; i++) g.an(0, 0.15, 0, P.pis.r, 0.84, "#ffffff", { rx: 1.5708, n: 3, k: 8, a0: i * 0.5236, arco: 0.26 }); });
  return crua(m);
}
