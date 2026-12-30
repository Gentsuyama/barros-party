// O chão de um cenário: tudo o que o motor mandou pintar (quarteirões, ruas, lagos, desenhos) vira uma malha só, plana, com a cor em cada ponto.
// As camadas saem na ordem em que foram postas, uma por cima da outra: o material não testa profundidade.
import { BufferAttribute, BufferGeometry } from "../../comum/tres/three.min.js?v=4ee0696329";
import { BIOMAS } from "./biomas.js?v=4ee0696329";

const rgb = (c) => { const k = parseInt(c.slice(1), 16); return [k >> 16 & 255, k >> 8 & 255, k & 255]; };
export const mistura = (a, b, f) => { const x = rgb(a), y = rgb(b); return "#" + x.map((v, i) => Math.round(v + (y[i] - v) * f).toString(16).padStart(2, "0")).join(""); };

export function pintarChao(m) {
  const C = BIOMAS[m.b].cores, M = m.meia, pos = [], cor = [], idx = [];
  /** Uma forma convexa, em leque a partir do primeiro ponto. */
  const forma = (ps, c) => { const k = pos.length / 3, [r, g, b] = rgb(c); for (const [x, z] of ps) { pos.push(x, 0, z); cor.push(r, g, b); } for (let i = 1; i < ps.length - 1; i++) idx.push(k, k + i + 1, k + i); };
  const caixa = (x, z, w, h, c) => forma([[x - w / 2, z - h / 2], [x + w / 2, z - h / 2], [x + w / 2, z + h / 2], [x - w / 2, z + h / 2]], c);
  const redonda = (x, z, w, h, r, c) => { r = Math.min(r, w / 2, h / 2); const ps = []; for (const [sx, sz, a] of [[1, 1, 0], [-1, 1, 1], [-1, -1, 2], [1, -1, 3]]) for (let i = 0; i <= 4; i++) { const g = (a + i / 4) * 1.5708; ps.push([x + sx * (w / 2 - r) + Math.cos(g) * r, z + sz * (h / 2 - r) + Math.sin(g) * r]); } forma(ps, c); };
  const disco = (x, z, r, c, n = 12, rz = r) => forma(Array.from({ length: n }, (_, i) => [x + Math.cos((i * 6.2832) / n) * r, z + Math.sin((i * 6.2832) / n) * rz]), c);
  const mancha = (x, z, a, b, s, c, k = 1) => forma(Array.from({ length: 28 }, (_, i) => { const g = (i * 6.2832) / 28, f = (1 + 0.1 * Math.sin(g * 3 + s) + 0.07 * Math.sin(g * 5 + s * 1.7)) * k; return [x + Math.cos(g) * a * f, z + Math.sin(g) * b * f]; }), c);
  const faixa = (ps, w, c) => { for (let i = 1; i < ps.length; i++) { const [a, b] = ps[i - 1], [x, z] = ps[i], l = Math.hypot(x - a, z - b) || 1, nx = (-(z - b) / l) * w * 0.5, nz = ((x - a) / l) * w * 0.5; forma([[a + nx, b + nz], [a - nx, b - nz], [x - nx, z - nz], [x + nx, z + nz]], c); } };

  caixa(0, 0, M * 12, M * 12, C.fora);
  redonda(0, 0, 2 * M + 7, 2 * M + 7, 7, mistura(C.fora, "#ffffff", 0.16)); redonda(0, 0.7, 2 * M + 4.4, 2 * M + 4.4, 5.5, mistura(C.chao, "#1a1030", 0.38)); redonda(0, 0, 2 * M + 3.4, 2 * M + 3.4, 5, mistura(C.chao, "#ffffff", 0.16)); redonda(0, 0, 2 * M + 2, 2 * M + 2, 4.4, C.chao);
  // Campo aberto: trilhas que cruzam o mapa ondulando.
  if (C.trilha) for (let k = 0; k < 4; k++) { const e = k % 2, c = (((k * 0.37 + 0.21) % 1) - 0.5) * 1.5 * M, ps = []; for (let d = -M; d <= M; d += 3) { const o = c + Math.sin(d * 0.075 + k * 2) * 7 + Math.sin(d * 0.031 + k) * 9; ps.push(e ? [o, d] : [d, o]); } faixa(ps, 3.6, C.trilha); for (const [x, z] of ps) disco(x, z, 1.8, C.trilha, 8); }
  const desenhos = {
    ondas(x, z, w, h, c) { for (let k = 0; k < 3; k++) { const px = x + (k - 1) * w * 0.3, pz = z + (k % 2 ? 0.18 : -0.18) * h; for (let r = Math.min(w, h) * 0.26; r > 0.8; r -= 1.1) { disco(px, pz, r, c, 22); disco(px, pz, r - 0.42, mistura(c, "#ffffff", 0.45), 22); } } },
    tijolos(x, z, w, h, c) { const n = Math.floor(h / 1.5); for (let j = 0; j <= n; j++) { const y = z - h / 2 + (j * h) / n; caixa(x, y, w, 0.14, c); if (j < n) for (let i = (j % 2) * 1.2 + 1.2; i < w; i += 2.4) caixa(x - w / 2 + i, y + h / n / 2, 0.14, h / n, c); } },
    sulcos(x, z, w, h, c) { const n = Math.floor(h / 1.7); for (let j = 0; j < n; j++) redonda(x, z - h / 2 + ((j + 0.5) * h) / n, w, 0.75, 0.37, c); },
    calcadao(x, z, w, h, c) { const n = Math.floor(h / 3); for (let j = 0; j < n; j++) { const y = z - h / 2 + ((j + 0.5) * h) / n, k = Math.floor(w / 0.8); for (let i = 0; i < k; i++) { const f = (q) => y + Math.sin((q * w * 1.25) / k) * 0.75, a = x - w / 2 + (i * w) / k, b = a + w / k + 0.02; forma([[a, f(i) - 0.62], [b, f(i + 1) - 0.62], [b, f(i + 1) + 0.62], [a, f(i) + 0.62]], c); } } },
    crateras(x, z, w, h, c) { for (let i = 0; i < 7; i++) { const r = 1 + ((i * 37) % 10) * 0.26, px = x + Math.cos(i * 2.4) * (w / 2 - r) * Math.sqrt((i + 0.5) / 7), pz = z + Math.sin(i * 2.4) * (h / 2 - r) * Math.sqrt((i + 0.5) / 7); disco(px, pz, r * 1.18, mistura(c, "#ffffff", 0.42), 18); disco(px + 0.08 * r, pz + 0.1 * r, r, c, 18); disco(px + 0.12 * r, pz + 0.16 * r, r * 0.74, mistura(c, "#2b2550", 0.22), 16); } },
    bolinhas(x, z, w, h, c) { for (let i = 0, a = -w / 2 + 1; a < w / 2; a += 2.3, i++) for (let b = -h / 2 + 1 + (i % 2) * 1.15; b < h / 2; b += 2.3) disco(x + a, z + b, 0.42, c, 9); },
    grade(x, z, w, h, c) { for (let a = -w / 2; a <= w / 2 + 0.01; a += w / Math.round(w / 2.6)) caixa(x + a, z, 0.13, h, c); for (let b = -h / 2; b <= h / 2 + 0.01; b += h / Math.round(h / 2.6)) caixa(x, z + b, w, 0.13, c); },
  };
  for (const p of m.pisos) {
    if (p[0] === "ret") { const [, x, z, w, h, r, c] = p; if (c === C.calcada && c !== C.chao) redonda(x, z + 0.16, w + 0.3, h + 0.3, r, mistura(c, "#20203a", 0.4)); redonda(x, z, w, h, r, c); }
    else if (p[0] === "mancha") { const [, x, z, a, b, s, c] = p; if (c === C.agua) { mancha(x, z, a, b, s, mistura(C.fora === c ? "#ffffff" : mistura(C.chao, "#ffffff", 0.45), c, 0.1), 1.09); mancha(x, z, a, b, s, mistura(c, "#1a2a60", 0.16)); mancha(x, z + 0.35, a, b, s, c, 0.97); mancha(x - a * 0.08, z + b * 0.05, a, b, s + 1, mistura(c, "#ffffff", 0.16), 0.66); mancha(x - a * 0.1, z + b * 0.06, a, b, s + 2, c, 0.58); } else mancha(x, z, a, b, s, c); }
    else if (p[0] === "rua") {
      const [, eixo, c, larg, outras] = p, poe = (d, l, w, h, q) => (eixo ? caixa(c + l, d, h, w, q) : caixa(d, c + l, w, h, q)), livre = (d, f) => outras.every((o) => Math.abs(o - d) > larg / 2 + f);
      if (C.rua !== C.chao) { poe(0, 0, 2 * M, larg, C.rua); for (const s of [-1, 1]) poe(0, s * larg * 0.2, 2 * M, larg * 0.09, mistura(C.rua, "#3a2010", 0.12)); }
      if (C.faixa) for (let d = -M + 1.5; d < M - 1; d += 3.1) if (livre(d, 2.6)) poe(d, 0, 1.6, 0.2, C.faixa);
      if (C.zebra) for (const o of outras) for (const s of [-1, 1]) { const d = o + s * (larg / 2 + 1); if (Math.abs(d) < M - 1) for (let l = -larg / 2 + 0.6; l < larg / 2 - 0.2; l += 0.98) poe(d, l, 1.4, 0.5, C.zebra); }
    } else desenhos[p[0]]?.(...p.slice(1));
  }
  const g = new BufferGeometry(); g.setAttribute("position", new BufferAttribute(new Float32Array(pos), 3)); g.setAttribute("color", new BufferAttribute(new Uint8Array(cor), 3, true)); g.setIndex(new BufferAttribute(new Uint32Array(idx), 1));
  return g;
}
