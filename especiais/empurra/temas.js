// A cara dos quatro lugares, os enfeites na água, o bumerangue, a boia e o poste. Tudo por código, com a massinha do Último de Pé.
import { Massa } from "../ultimo/massa.js?v=02de06fb7f";
import { crua } from "../ultimo/temas.js?v=02de06fb7f";

/** piso: os dois tons do chão; lado: a beirada; fundo: o pé, já na água; ceu: [alto, horizonte]; mar; luz: [de cima, de baixo]; sol. */
export const TEMAS = [
  { piso: ["#f3c98a", "#e2ad68"], lado: "#b9793f", fundo: "#6b5a4c", ceu: ["#3fa7ee", "#d9f5ff"], mar: "#23a3cf", luz: ["#fffaf0", "#8fc6dc"], sol: "#fff3d4" },
  { piso: ["#9fdc6a", "#7fc956"], lado: "#4d9a45", fundo: "#2c6b4c", ceu: ["#58b8c9", "#f0ffdd"], mar: "#2b8f86", luz: ["#fdfff0", "#7fbf9a"], sol: "#fff6cf" },
  { piso: ["#fff4f6", "#ff9db4"], lado: "#f0647f", fundo: "#a83e63", ceu: ["#6cc4ff", "#fff3d9"], mar: "#2cc0dd", luz: ["#ffffff", "#9fd6ea"], sol: "#fff1d0" },
  { piso: ["#ffd97a", "#f7b955"], lado: "#d9823b", fundo: "#8a4a45", ceu: ["#7a62c9", "#ffb98a"], mar: "#4b6fc4", luz: ["#fff3df", "#a88fc9"], sol: "#ffd9a0" },
];
const giro = (n, f) => { for (let i = 0; i < n; i++) f((i / n) * 6.2832, i); };
const palmeira = (q) => { q.tu([[0, 0, 0], [0.25, 1.3, 0], [0.7, 2.5, 0], [1.3, 3.5, 0]], 0.22, "#b07a48", { n: 7 }); giro(6, (a) => q.g(1.3, 3.65, 0, { ry: a }, (f) => { f.bo(0.9, 0.12, 0, 0.75, "#3fae62", { sy: 0.22, sz: 0.4, sx: 1.3 }); f.bo(1.7, -0.3, 0, 0.5, "#56c274", { sy: 0.2, sz: 0.4, sx: 1.2 }); })); q.bo(1.2, 3.4, 0.25, 0.24, "#7a4a2a"); };
const barquinho = (q, c) => { q.cx(0, 0, 0, 1.5, 0.6, 2.8, c, { topo: 1.15, b: 0.2 }); q.ci(0, 0.5, 0, 0.09, 2.8, "#8a5a3c"); q.pi(0.05, 1, 0.55, 0.12, 2.1, 1.5, "#ffffff"); };
const flutua = (q, c) => { q.ci(0, 0, 0, 0.55, 0.5, "#ffffff", { n: 12 }); q.co(0, 0.5, 0, 0.45, 1.1, c, { n: 12 }); q.bo(0, 1.65, 0, 0.16, "#fff3a8", { l: 1 }); };
const polvo = (q) => { q.bo(0, 0.55, 0, 0.85, "#ff8fae", { sy: 1.1 }); for (const s of [-1, 1]) { q.bo(s * 0.3, 0.8, 0.72, 0.17, "#ffffff"); q.bo(s * 0.3, 0.8, 0.86, 0.09, "#1b1530"); q.tu([[s * 0.7, 0.1, 0.3], [s * 1.25, 0.35, 0.5], [s * 1.35, 0.8, 0.5]], 0.17, "#ff8fae"); } q.bo(0, 0.5, 0.85, 0.09, "#c94f74", { sx: 1.7 }); };
/** Uma malha só com tudo que boia em volta: ilhotas, barquinhos, boias de sinal, polvos na torcida e morros ao longe. */
export function enfeites(tema, raio) {
  const m = new Massa(), t = TEMAS[tema], CORES = ["#ff6f61", "#ffd45c", "#7f8cff"];
  giro(9, (a, i) => { const d = raio + 6 + (i % 3) * 2.4; m.g(Math.sin(a + 0.3) * d, -1.5, Math.cos(a + 0.3) * d, { ry: a + 3.5 }, (q) => { if (i % 3 === 0) { q.do(0, -0.3, 0, 2.2, "#f3dc9c", { sy: 0.4 }); q.g(-0.4, 0.4, 0, { e: 0.9 }, palmeira); } else if (i % 3 === 1) q.g(0, -0.2, 0, {}, (p) => (i > 4 ? polvo(p) : barquinho(p, CORES[i % 3]))); else flutua(q, CORES[(i >> 1) % 3]); }); });
  giro(9, (a, i) => { const d = raio + 30 + (i % 3) * 5, h = 6 + (i % 4) * 2.5; m.g(Math.sin(a) * d, -2.5, Math.cos(a) * d, {}, (q) => { q.do(0, 0, 0, 7 + (i % 2) * 2, t.fundo, { sy: h / 8, n: 9 }); q.do(3, 0, 2, 4.5, t.lado, { sy: h / 9, n: 9 }); }); });
  return crua(m);
}
/** O bumerangue, deitado, com raio 1. Branco: a cor vem de quem joga. */
export function bumerangue() { const m = new Massa(); for (const s of [-1, 1]) { m.tu([[0, 0, -0.42], [s * 0.5, 0, 0.02], [s * 0.88, 0, 0.6]], 0.23, "#ffffff", { n: 8 }); m.bo(s * 0.88, 0, 0.6, 0.25, "#6a7192", { n: 10 }); m.bo(s * 0.5, 0, 0.02, 0.235, "#ffffff", { n: 8 }); m.bo(s * 0.68, 0, 0.3, 0.27, "#fff3b0", { n: 8, sy: 0.9 }); } m.bo(0, 0, -0.42, 0.28, "#ffffff", { n: 10 }); return crua(m); }
export function boia() { const m = new Massa(); m.an(0, 0, 0, 0.55, 0.2, "#ffffff", { rx: 1.5708, n: 20, k: 8 }); return crua(m); }
export function poste() { const m = new Massa(); m.ci(0, -0.1, 0, 0.6, 1.7, "#a8693f", { n: 12, r2: 0.54 }); for (const y of [0.35, 1.05]) m.an(0, y, 0, 0.56, 0.1, "#fff1d6", { rx: 1.5708 }); m.do(0, 1.55, 0, 0.56, "#ff6f61", { sy: 0.5, n: 12 }); return crua(m); }
