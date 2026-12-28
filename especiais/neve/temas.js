// A cara dos quatro lugares e os enfeites de gelo em volta. Tudo por código, com a massinha do Último de Pé.
import { Massa } from "../ultimo/massa.js?v=e68027fb61";
import { crua } from "../ultimo/temas.js?v=e68027fb61";

/** piso: os dois tons do gelo; lado: a beirada; fundo: o pé da peça; ceu: [alto, horizonte]; mar; luz: [de cima, de baixo]; sol. */
export const TEMAS = [
  { piso: ["#e9f6ff", "#bfe2f8"], lado: "#6fc1ee", fundo: "#2f7fc4", ceu: ["#4d9dec", "#dff4ff"], mar: "#2f79c9", luz: ["#ffffff", "#8fb8ea"], sol: "#fff3dc" },
  { piso: ["#fff1ee", "#f3cfe0"], lado: "#d98cc0", fundo: "#7d4fa8", ceu: ["#7a5bc9", "#ffc59a"], mar: "#6c4db2", luz: ["#fff4ec", "#c08ad0"], sol: "#ffd9a8" },
  { piso: ["#d5dcff", "#a9b8f3"], lado: "#6f7fe0", fundo: "#39378f", ceu: ["#10143f", "#2f8f8d"], mar: "#1d2a6b", luz: ["#e3e8ff", "#5a62bd"], sol: "#cfe0ff" },
  { piso: ["#e6fff6", "#b2ecd9"], lado: "#5fcbb1", fundo: "#1f8a8a", ceu: ["#3bb3b8", "#eafff2"], mar: "#1f9a9c", luz: ["#fafffc", "#84cfc4"], sol: "#fff6d8" },
];
const giro = (n, f) => { for (let i = 0; i < n; i++) f((i / n) * 6.2832, i); };
const pinheiro = (q) => { q.ci(0, 0, 0, 0.35, 1.2, "#8a5a3c"); q.co(0, 0.9, 0, 1.7, 2, "#3b9c86"); q.co(0, 2.1, 0, 1.3, 1.8, "#4fb398"); q.co(0, 3.2, 0, 0.9, 1.6, "#f6fcff"); };
const iglu = (q) => { q.do(0, 0, 0, 2.1, "#f4fbff", { n: 14 }); q.g(0, 0, 1.7, {}, (p) => { p.do(0, 0, 0, 1, "#d9effb", { n: 10 }); p.bo(0, 0.42, 0.72, 0.5, "#3d5f92", { sz: 0.6 }); }); };
const pinguim = (q, cor) => { q.bo(0, 0.7, 0, 0.55, "#2c3559", { sy: 1.25 }); q.bo(0, 0.62, 0.2, 0.42, "#ffffff", { sy: 1.2 }); q.bo(0, 1.35, 0.05, 0.38, "#2c3559"); for (const s of [-1, 1]) { q.bo(s * 0.14, 1.42, 0.36, 0.08, "#ffffff"); q.bo(s * 0.14, 1.42, 0.42, 0.045, "#1b1530"); q.bo(s * 0.22, 0.08, 0.25, 0.18, "#ffae2b", { sy: 0.4 }); q.bo(s * 0.55, 0.75, 0, 0.2, "#2c3559", { sy: 1.8, sx: 0.5 }); } q.co(0, 1.3, 0.4, 0.11, 0.26, "#ffae2b", { rx: 1.57 }); q.an(0, 1.08, 0, 0.36, 0.1, cor, { rx: 1.5708 }); };
export const bonecoDeNeve = () => { const m = new Massa(); m.bo(0, 0.55, 0, 0.72, "#ffffff", { n: 14, m: 8 }); m.bo(0, 1.4, 0, 0.5, "#f4faff", { n: 12, m: 7 }); m.bo(0, 2.02, 0, 0.36, "#ffffff", { n: 12, m: 7 }); m.co(0, 2, 0.32, 0.09, 0.4, "#ff9f1c", { rx: 1.57 }); for (const s of [-1, 1]) { m.bo(s * 0.13, 2.12, 0.31, 0.05, "#1b1530"); m.tu([[s * 0.42, 1.5, 0], [s * 0.95, 1.85, 0.1]], 0.05, "#7a4f35"); } for (const y of [1.25, 1.5]) m.bo(0, y, 0.48, 0.06, "#3a3f55"); m.an(0, 1.76, 0, 0.34, 0.1, "#e5483f", { rx: 1.5708 }); m.ci(0, 2.3, 0, 0.42, 0.08, "#3a3f63"); m.ci(0, 2.36, 0, 0.27, 0.4, "#3a3f63"); return crua(m); };
/** Uma malha só com tudo que fica em volta do gelo: ilhotas com pinheiros, iglus, pinguins na torcida e montanhas ao longe. */
export function enfeites(tema, raio) {
  const m = new Massa(), t = TEMAS[tema], ilha = (q, r) => { q.ci(0, -1.4, 0, r * 0.8, 1.2, t.lado, { r2: r, n: 12 }); q.ci(0, -0.3, 0, r, 0.35, "#f7fcff", { n: 12 }); };
  giro(9, (a, i) => { const d = raio + 6.5 + (i % 3) * 2.6; m.g(Math.sin(a + 0.2) * d, -3.6, Math.cos(a + 0.2) * d, { ry: a + 3.14 }, (q) => { ilha(q, 2.4 + (i % 2) * 0.8); if (i % 3 === 0) q.g(0, 0, 0, { e: 0.95 }, iglu); else if (i % 3 === 1) { q.g(-0.7, 0, -0.5, { e: 0.85 }, pinheiro); q.g(1, 0, 0.6, { e: 0.55 }, pinheiro); } else giro(3, (b, k) => q.g((k - 1) * 1.1, 0, k === 1 ? 0.5 : 0, { e: 0.95 + (k % 2) * 0.2 }, (p) => pinguim(p, ["#ff5a4f", "#ffc83d", "#48c774"][k]))); }); });
  giro(9, (a, i) => { const d = raio + 26 + (i % 3) * 5, h = 9 + (i % 4) * 3; m.g(Math.sin(a) * d, -5, Math.cos(a) * d, {}, (q) => { q.co(0, 0, 0, 7.5, h, t.fundo, { n: 7 }); q.co(0, h * 0.56, 0, 3.55, h * 0.47, "#f7fcff", { n: 7 }); }); });
  return crua(m);
}
