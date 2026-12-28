// Massinha: caixas de quina mole, bolas e rolinhos, tudo juntado numa malha só com a cor em cada ponto. Nenhum arquivo de modelo.
import * as T from "../../comum/tres/three.min.js?v=4dcc2e86f7";

const cor = new T.Color();
export const clarear = (c, k) => { cor.set(c); const h = {}; cor.getHSL(h); return cor.setHSL(h.h, h.s, Math.max(0, Math.min(1, h.l * k))).getHex(); };
/** Junta peças numa malha só. As medidas são em metros. */
export class Massa {
  constructor() { this.p = []; this.n = []; this.c = []; this.u = []; this.i = []; this.m = null; }
  /** Gira e desloca o que vier depois: { x, y, z, rx, ry, rz }. Sem nada, volta ao normal. */
  em(o) { this.m = o ? new T.Matrix4().compose(new T.Vector3(o.x ?? 0, o.y ?? 0, o.z ?? 0), new T.Quaternion().setFromEuler(new T.Euler(o.rx ?? 0, o.ry ?? 0, o.rz ?? 0)), new T.Vector3(1, 1, 1)) : null; return this; }
  v(x, y, z, a, b, c, r, g, bl, u = 0, w = 0) {
    if (this.m) { const e = this.m.elements, X = e[0] * x + e[4] * y + e[8] * z + e[12], Y = e[1] * x + e[5] * y + e[9] * z + e[13], Z = e[2] * x + e[6] * y + e[10] * z + e[14], A = e[0] * a + e[4] * b + e[8] * c, Bb = e[1] * a + e[5] * b + e[9] * c, Cc = e[2] * a + e[6] * b + e[10] * c; x = X; y = Y; z = Z; a = A; b = Bb; c = Cc; }
    this.p.push(x, y, z); this.n.push(a, b, c); this.c.push(r, g, bl); this.u.push(u, w); return this.p.length / 3 - 1;
  }
  /** Caixa de quina mole, pelos cantos. `sombra`: quanto escurece embaixo (1 = nada). `topo`: outra cor em cima. */
  canto(x0, y0, z0, x1, y1, z1, tinta, { r = 0.06, sombra = 1, topo = null, uv = 0.25, semFundo = false } = {}) {
    r = Math.min(r, (x1 - x0) / 2.01, (y1 - y0) / 2.01, (z1 - z0) / 2.01); cor.set(tinta); const base = [cor.r, cor.g, cor.b]; let cima = base; if (topo !== null) { cor.set(topo); cima = [cor.r, cor.g, cor.b]; }
    const id = {}, L = [[x0, x1], [y0, y1], [z0, z1]];
    for (let e = 0; e < 3; e++) for (const s of [0, 1]) for (const a of [0, 1]) for (const b of [0, 1]) {
      const p = [0, 0, 0], n = [0, 0, 0], q = (e + 1) % 3, w = (e + 2) % 3; p[e] = L[e][s]; n[e] = s ? 1 : -1; p[q] = L[q][a] + (a ? -r : r); p[w] = L[w][b] + (b ? -r : r);
      const k = p[1] < y0 + (y1 - y0) * 0.5 ? sombra : 1, t = e === 1 && s ? cima : base; const uu = e === 0 ? p[2] : p[0], vv = e === 1 ? p[2] : p[1];
      const lado = [0, 0, 0]; lado[e] = s; lado[q] = a; lado[w] = b; id[e + "" + lado.join("")] = this.v(p[0], p[1], p[2], n[0], n[1], n[2], t[0] * k, t[1] * k, t[2] * k, uu * uv, vv * uv);
    }
    const g = (e, x, y, z) => id[`${e}${x}${y}${z}`], tri = (a, b, c) => this.i.push(a, b, c);
    const quad = (a, b, c, d, fora) => { // acerta o lado de fora pela normal média
      const P = (k) => new T.Vector3(this.p[k * 3], this.p[k * 3 + 1], this.p[k * 3 + 2]), A = P(a), N = P(b).sub(A).cross(P(c).sub(A)); if (N.dot(fora) < 0) { tri(a, c, b); if (d !== undefined) tri(a, d, c); } else { tri(a, b, c); if (d !== undefined) tri(a, c, d); }
    };
    const nor = (...ks) => { const f = new T.Vector3(); for (const k of ks) f.add(new T.Vector3(this.n[k * 3], this.n[k * 3 + 1], this.n[k * 3 + 2])); return f; };
    for (const s of [0, 1]) { let q = [g(0, s, 0, 0), g(0, s, 1, 0), g(0, s, 1, 1), g(0, s, 0, 1)]; quad(...q, nor(q[0])); if (s || !semFundo) { q = [g(1, 0, s, 0), g(1, 1, s, 0), g(1, 1, s, 1), g(1, 0, s, 1)]; quad(...q, nor(q[0])); } q = [g(2, 0, 0, s), g(2, 1, 0, s), g(2, 1, 1, s), g(2, 0, 1, s)]; quad(...q, nor(q[0])); }
    for (const a of [0, 1]) for (const b of [0, 1]) { let q = [g(0, a, b, 0), g(0, a, b, 1), g(1, a, b, 1), g(1, a, b, 0)]; quad(...q, nor(...q)); q = [g(1, 0, a, b), g(1, 1, a, b), g(2, 1, a, b), g(2, 0, a, b)]; quad(...q, nor(...q)); q = [g(0, a, 0, b), g(0, a, 1, b), g(2, a, 1, b), g(2, a, 0, b)]; quad(...q, nor(...q)); for (const c of [0, 1]) { const t = [g(0, a, b, c), g(1, a, b, c), g(2, a, b, c)]; quad(...t, undefined, nor(...t)); } }
    return this;
  }
  /** Caixa pelo meio e tamanho. */
  caixa(x, y, z, w, h, d, tinta, o) { return this.canto(x - w / 2, y - h / 2, z - d / 2, x + w / 2, y + h / 2, z + d / 2, tinta, { r: Math.min(w, h, d) * 0.28, ...o }); }
  bola(x, y, z, rx, tinta, { ry = rx, rz = rx, a = 12, b = 8 } = {}) {
    cor.set(tinta); const { r, g, b: bl } = cor, k0 = this.p.length / 3;
    for (let j = 0; j <= b; j++) for (let i = 0; i <= a; i++) { const t = (j / b) * Math.PI, f = (i / a) * 2 * Math.PI, X = Math.sin(t) * Math.cos(f), Y = Math.cos(t), Z = Math.sin(t) * Math.sin(f), l = Math.hypot(X / rx, Y / ry, Z / rz); this.v(x + X * rx, y + Y * ry, z + Z * rz, X / rx / l, Y / ry / l, Z / rz / l, r, g, bl, i / a, j / b); }
    for (let j = 0; j < b; j++) for (let i = 0; i < a; i++) { const p = k0 + j * (a + 1) + i, q = p + a + 1; if (j) this.i.push(p, p + 1, q); if (j < b - 1) this.i.push(p + 1, q + 1, q); }
    return this;
  }
  /** Rolinho deitado na direção z (ou em pé, com eixo "y"; ou "x"), com as pontas arredondadas. */
  rolo(x, y, z, raio, comp, tinta, { eixo = "z", a = 10, r2 = raio, oco = 0 } = {}) {
    cor.set(tinta); const { r, g, b: bl } = cor, m = Math.min(raio, r2) * 0.3, h = comp / 2, perfil = [[-h, raio - m, -1, 0], [-h, raio - m, -0.7, 0.7], [-h + m, raio, 0, 1], [h - m, r2, 0, 1], [h, r2 - m, 0.7, 0.7], [h, r2 - m, 1, 0]], k0 = this.p.length / 3;
    const poe = (al, ra, nl, nr, f, esc = 1) => { const c = Math.cos(f), s = Math.sin(f); return eixo === "z" ? this.v(x + c * ra, y + s * ra, z + al, c * nr, s * nr, nl, r * esc, g * esc, bl * esc, 0, 0) : eixo === "y" ? this.v(x + s * ra, y + al, z + c * ra, s * nr, nl, c * nr, r * esc, g * esc, bl * esc, 0, 0) : this.v(x + al, y + c * ra, z + s * ra, nl, c * nr, s * nr, r * esc, g * esc, bl * esc, 0, 0); };
    for (const [al, ra, nl, nr] of perfil) for (let i = 0; i <= a; i++) poe(al, ra, nl, nr, (i / a) * 2 * Math.PI);
    for (let j = 1; j < 4; j++) for (let i = 0; i < a; i++) { const p = k0 + j * (a + 1) + i, q = p + a + 1; this.i.push(p, p + 1, q, p + 1, q + 1, q); }
    for (const [j, s] of [[0, -1], [5, 1]]) { const c = poe(s * h, 0, s, 0, 0, oco ? 0.25 : 1); for (let i = 0; i < a; i++) { const p = k0 + j * (a + 1) + i; if (s > 0) this.i.push(c, p, p + 1); else this.i.push(c, p + 1, p); } }
    return this;
  }
  geo() {
    const g = new T.BufferGeometry(), n = this.p.length / 3; g.setAttribute("position", new T.Float32BufferAttribute(this.p, 3)); g.setAttribute("normal", new T.Float32BufferAttribute(this.n, 3)); g.setAttribute("color", new T.Float32BufferAttribute(this.c, 3)); g.setAttribute("uv", new T.Float32BufferAttribute(this.u, 2)); g.setIndex(n > 65535 ? new T.Uint32BufferAttribute(this.i, 1) : new T.Uint16BufferAttribute(this.i, 1)); return g;
  }
}

// ---------- as armas: cano para -z, a mão direita em 0,0,0 ----------
const M = { metal: "#4b5263", claro: "#8d97ab", preto: "#2a2e3a", madeira: "#a9683a", ouro: "#f3b63f" };
const cabo = (m, c, y = -0.055, z = 0.01) => m.em({ x: 0, y, z, rx: 0.28 }).caixa(0, 0, 0, 0.042, 0.13, 0.055, c).em();
/** Cada desenho devolve { corpo, pente, ferro }: o pente sai na recarga; o ferro (corrediça, bomba ou alavanca) recua no tiro. `boca`: onde sai o clarão; `esq`: onde fica a mão esquerda. */
const DESENHOS = {
  0: (m) => { m.corpo.caixa(0, 0, 0.02, 0.036, 0.036, 0.13, M.madeira).rolo(0, 0, -0.06, 0.02, 0.05, M.ouro).em({ y: 0.004, z: -0.2 }).caixa(0, 0, 0, 0.075, 0.014, 0.25, "#e8edf5").em().bola(0, 0.004, -0.33, 0.037, "#e8edf5", { ry: 0.007, rz: 0.03 }); return { boca: [0, 0, -0.35], esq: null }; },
  1: (m) => { cabo(m.corpo, "#3f6fb5"); m.corpo.caixa(0, 0.012, -0.06, 0.036, 0.03, 0.17, M.preto); m.ferro.caixa(0, 0.043, -0.06, 0.04, 0.036, 0.185, "#6fa5e8"); m.pente.caixa(0, -0.115, 0.028, 0.034, 0.03, 0.045, M.preto); return { boca: [0, 0.043, -0.16], esq: [-0.02, -0.06, 0] }; },
  2: (m) => { cabo(m.corpo, "#7a4fc0"); m.corpo.caixa(0, 0.012, -0.07, 0.04, 0.036, 0.2, M.preto).caixa(0, -0.045, -0.13, 0.025, 0.07, 0.025, "#7a4fc0"); m.ferro.caixa(0, 0.05, -0.07, 0.044, 0.04, 0.21, "#b48cf2"); for (const z of [-0.12, -0.09, -0.06]) m.ferro.bola(0, 0.072, z, 0.01, M.ouro, { a: 6, b: 4 }); m.pente.caixa(0, -0.15, 0.036, 0.032, 0.1, 0.045, M.metal); return { boca: [0, 0.05, -0.18], esq: [0, -0.06, -0.13] }; },
  3: (m) => { cabo(m.corpo, M.madeira, -0.065); m.corpo.caixa(0, 0.015, -0.09, 0.05, 0.05, 0.24, M.claro).rolo(0, 0.045, -0.2, 0.026, 0.1, M.claro, { oco: 1 }); m.ferro.caixa(0, 0.065, -0.07, 0.056, 0.05, 0.25, "#d5dbe8").caixa(0, 0.095, -0.17, 0.012, 0.014, 0.02, "#ff5a4f"); m.pente.caixa(0, -0.135, 0.03, 0.04, 0.025, 0.055, M.ouro); return { boca: [0, 0.055, -0.26], esq: [-0.02, -0.07, 0] }; },
  4: (m) => { cabo(m.corpo, M.preto); m.corpo.caixa(0, 0.03, -0.06, 0.052, 0.075, 0.27, "#6cc36c").rolo(0, 0.04, -0.23, 0.015, 0.1, M.preto, { oco: 1 }).caixa(0, 0.03, 0.12, 0.02, 0.02, 0.12, M.preto).caixa(0, 0, 0.185, 0.03, 0.09, 0.02, M.preto).caixa(0, 0.077, -0.03, 0.018, 0.02, 0.09, "#3f8d46"); m.pente.caixa(0, -0.11, 0.005, 0.032, 0.17, 0.045, M.metal); m.ferro.caixa(0.032, 0.045, -0.08, 0.02, 0.018, 0.04, M.ouro); return { boca: [0, 0.04, -0.29], esq: [0, -0.02, -0.15] }; },
  5: (m) => { cabo(m.corpo, M.preto); m.corpo.caixa(0, 0.028, -0.07, 0.056, 0.07, 0.32, "#ff9f43").rolo(0, 0.035, -0.29, 0.024, 0.16, M.preto, { oco: 1 }).caixa(0, 0.012, 0.16, 0.04, 0.06, 0.16, "#c66a1b").caixa(0, 0.075, 0.03, 0.02, 0.03, 0.03, M.preto).caixa(0, 0.07, -0.2, 0.014, 0.03, 0.02, M.preto); m.pente.em({ y: -0.1, z: -0.1, rx: -0.2 }).caixa(0, 0, 0, 0.034, 0.17, 0.05, M.metal).em(); m.ferro.caixa(0.034, 0.045, -0.06, 0.02, 0.018, 0.05, M.claro); return { boca: [0, 0.035, -0.38], esq: [0, -0.015, -0.22] }; },
  6: (m) => { cabo(m.corpo, M.preto, -0.05, 0.02); m.corpo.caixa(0, 0.02, -0.04, 0.06, 0.09, 0.42, "#ffd23f").caixa(0, -0.02, 0.13, 0.055, 0.1, 0.12, "#2a2e3a").rolo(0, 0.02, -0.28, 0.018, 0.08, M.preto, { oco: 1 }).caixa(0, 0.115, -0.06, 0.02, 0.014, 0.1, M.preto); for (const z of [-0.18, -0.08, 0.02]) m.corpo.caixa(0, 0.02, z, 0.063, 0.092, 0.03, "#2a2e3a"); m.pente.caixa(0, 0.082, -0.05, 0.05, 0.028, 0.32, "#8b5a2b"); m.ferro.caixa(0.035, 0.03, -0.12, 0.02, 0.02, 0.05, M.claro); return { boca: [0, 0.02, -0.33], esq: [0, -0.045, -0.12] }; },
  7: (m) => { cabo(m.corpo, "#b5533c"); m.corpo.caixa(0, 0.025, -0.02, 0.05, 0.07, 0.2, M.metal).rolo(0, 0.045, -0.36, 0.022, 0.52, M.preto, { oco: 1 }).rolo(0, 0.005, -0.3, 0.018, 0.4, M.claro).em({ y: -0.005, z: 0.2, rx: -0.12 }).caixa(0, 0, 0, 0.042, 0.085, 0.26, "#b5533c").em().bola(0, 0.075, -0.6, 0.01, M.ouro, { a: 6, b: 4 }); m.ferro.rolo(0, 0.005, -0.3, 0.034, 0.16, "#e07a5f", { a: 12 }); m.pente.rolo(0, -0.03, 0.0, 0.014, 0.05, "#ff5a4f"); return { boca: [0, 0.045, -0.63], esq: [0, -0.02, -0.3] }; },
  8: (m) => { cabo(m.corpo, M.preto); m.corpo.caixa(0, 0.025, -0.06, 0.062, 0.085, 0.34, "#3fa7a0").rolo(0, 0.045, -0.36, 0.026, 0.3, M.preto, { oco: 1 }).caixa(0, 0.0, -0.28, 0.056, 0.05, 0.16, "#1f6f6a").caixa(0, 0.015, 0.18, 0.045, 0.09, 0.18, "#1f6f6a").caixa(0, 0.085, -0.05, 0.02, 0.03, 0.2, M.preto); m.ferro.caixa(0.038, 0.045, -0.08, 0.022, 0.02, 0.06, M.ouro); m.pente.rolo(0, -0.03, -0.05, 0.014, 0.05, "#ff5a4f"); return { boca: [0, 0.045, -0.52], esq: [0, -0.03, -0.28] }; },
  9: (m) => { cabo(m.corpo, M.preto); m.corpo.caixa(0, 0.028, -0.05, 0.05, 0.075, 0.3, "#ff7f3f").rolo(0, 0.035, -0.36, 0.014, 0.32, M.preto, { oco: 1 }).caixa(0, 0.028, -0.27, 0.05, 0.055, 0.16, "#3b3f4f").caixa(0, 0.015, 0.17, 0.04, 0.08, 0.17, "#ffd23f").caixa(0, 0.085, -0.07, 0.022, 0.03, 0.12, M.preto).caixa(0, 0.075, -0.33, 0.012, 0.04, 0.015, M.preto); m.pente.caixa(0, -0.075, -0.1, 0.034, 0.13, 0.055, M.metal); m.ferro.caixa(0.032, 0.05, -0.03, 0.02, 0.018, 0.045, M.claro); return { boca: [0, 0.035, -0.53], esq: [0, -0.015, -0.27] }; },
  10: (m) => { cabo(m.corpo, M.preto); m.corpo.caixa(0, 0.028, -0.05, 0.05, 0.075, 0.3, "#5b7db8").caixa(0, 0.03, -0.3, 0.052, 0.06, 0.24, "#33425f").rolo(0, 0.033, -0.52, 0.026, 0.22, M.preto, { oco: 1 }).caixa(0, 0.012, 0.17, 0.042, 0.095, 0.14, "#33425f").rolo(0, 0.03, 0.09, 0.016, 0.08, M.metal).caixa(0, 0.09, -0.04, 0.014, 0.05, 0.13, M.preto).caixa(0, 0.082, -0.4, 0.012, 0.05, 0.014, M.preto); m.pente.em({ y: -0.08, z: -0.1, rx: -0.12 }).caixa(0, 0, 0, 0.034, 0.15, 0.06, M.claro).em(); m.ferro.caixa(0.032, 0.05, -0.03, 0.02, 0.018, 0.045, M.ouro); return { boca: [0, 0.033, -0.64], esq: [0, -0.015, -0.3] }; },
  11: (m) => { cabo(m.corpo, "#a9683a"); m.corpo.caixa(0, 0.028, -0.05, 0.052, 0.08, 0.3, M.metal).caixa(0, 0.03, -0.29, 0.056, 0.062, 0.18, "#c98247").rolo(0, 0.035, -0.47, 0.014, 0.22, M.preto, { oco: 1 }).rolo(0, 0.075, -0.32, 0.012, 0.16, M.metal).em({ y: 0, z: 0.2, rx: -0.1 }).caixa(0, 0, 0, 0.042, 0.09, 0.22, "#c98247").em().caixa(0, 0.075, -0.54, 0.012, 0.06, 0.016, M.preto); m.pente.em({ y: -0.075, z: -0.12, rx: -0.35 }).caixa(0, 0, 0, 0.036, 0.1, 0.062, "#e2574c").em({ y: -0.15, z: -0.155, rx: -0.6 }).caixa(0, 0, 0, 0.036, 0.1, 0.06, "#e2574c").em(); m.ferro.caixa(0.034, 0.05, -0.05, 0.026, 0.018, 0.045, M.claro); return { boca: [0, 0.035, -0.59], esq: [0, -0.012, -0.29] }; },
  12: (m) => { cabo(m.corpo, M.preto); m.corpo.caixa(0, 0.03, -0.07, 0.075, 0.1, 0.38, "#7c8a4a").rolo(0, 0.045, -0.46, 0.022, 0.42, M.preto, { oco: 1 }).rolo(0, 0.045, -0.36, 0.036, 0.2, "#59632f", { a: 12 }).caixa(0, 0.01, 0.2, 0.05, 0.1, 0.18, "#59632f").caixa(0, 0.11, -0.12, 0.018, 0.03, 0.18, M.preto).em({ x: -0.03, y: -0.03, z: -0.5, rz: -0.3 }).caixa(0, 0, 0, 0.014, 0.15, 0.014, M.claro).em({ x: 0.03, y: -0.03, z: -0.5, rz: 0.3 }).caixa(0, 0, 0, 0.014, 0.15, 0.014, M.claro).em(); m.pente.caixa(-0.03, -0.085, -0.11, 0.12, 0.12, 0.13, "#d9a441"); m.ferro.caixa(0.048, 0.05, -0.05, 0.026, 0.02, 0.05, M.claro); return { boca: [0, 0.045, -0.69], esq: [-0.02, -0.03, -0.3] }; },
  13: (m) => { cabo(m.corpo, "#6d5a8c"); m.corpo.caixa(0, 0.02, -0.03, 0.044, 0.055, 0.3, "#8f7ab8").rolo(0, 0.035, -0.42, 0.014, 0.56, M.metal, { oco: 1 }).caixa(0, 0.012, -0.26, 0.042, 0.04, 0.22, "#8f7ab8").em({ y: -0.005, z: 0.2, rx: -0.1 }).caixa(0, 0, 0, 0.04, 0.085, 0.24, "#8f7ab8").em().rolo(0, 0.095, -0.04, 0.022, 0.2, M.preto, { oco: 1 }).rolo(0, 0.095, -0.16, 0.03, 0.06, M.preto, { oco: 1 }).caixa(0, 0.065, -0.04, 0.015, 0.04, 0.08, M.preto); m.pente.caixa(0, -0.035, -0.08, 0.034, 0.06, 0.07, M.metal); m.ferro.rolo(0.045, 0.03, 0.02, 0.009, 0.06, M.claro, { eixo: "x" }).bola(0.08, 0.03, 0.02, 0.015, M.claro, { a: 8, b: 6 }); return { boca: [0, 0.035, -0.71], esq: [0, -0.02, -0.26] }; },
  14: (m) => { cabo(m.corpo, "#2f5d50"); m.corpo.caixa(0, 0.02, -0.05, 0.058, 0.075, 0.36, "#3e8e75").rolo(0, 0.035, -0.5, 0.02, 0.62, M.preto, { oco: 1 }).rolo(0, 0.035, -0.82, 0.032, 0.08, M.metal, { oco: 1 }).caixa(0, 0.01, -0.3, 0.054, 0.05, 0.2, "#3e8e75").em({ y: -0.005, z: 0.23, rx: -0.06 }).caixa(0, 0, 0, 0.05, 0.11, 0.26, "#3e8e75").em().caixa(0, 0.06, 0.2, 0.045, 0.03, 0.14, "#2f5d50").rolo(0, 0.115, -0.05, 0.028, 0.26, M.preto, { oco: 1 }).rolo(0, 0.115, -0.2, 0.04, 0.08, M.preto, { oco: 1 }).rolo(0, 0.115, 0.09, 0.034, 0.05, M.preto).caixa(0, 0.075, -0.06, 0.018, 0.05, 0.12, M.preto); m.pente.caixa(0, -0.045, -0.1, 0.042, 0.08, 0.09, M.metal); m.ferro.rolo(0.055, 0.03, 0.02, 0.011, 0.07, M.claro, { eixo: "x" }).bola(0.098, 0.03, 0.02, 0.019, M.claro, { a: 8, b: 6 }); return { boca: [0, 0.035, -0.88], esq: [0, -0.025, -0.3] }; },
  15: (m) => { m.corpo.bola(0, 0.01, -0.02, 0.05, "#f7e2a8", { a: 10, b: 8 }).bola(0.03, 0.035, -0.045, 0.026, "#fff3cf", { a: 8, b: 6 }).bola(-0.03, 0.03, -0.01, 0.028, "#fff3cf", { a: 8, b: 6 }).bola(0, 0.04, 0.02, 0.024, "#ffe08a", { a: 8, b: 6 }).rolo(0, 0.075, -0.02, 0.012, 0.04, "#ff5a4f", { eixo: "y" }); return { boca: [0, 0, -0.1], esq: [-0.06, -0.02, 0.02] }; },
  16: (m) => { m.corpo.rolo(0, 0.01, -0.02, 0.036, 0.12, "#9fb4c8", { eixo: "y", a: 12 }).rolo(0, 0.02, -0.02, 0.038, 0.03, "#ffffff", { eixo: "y", a: 12 }).rolo(0, 0.085, -0.02, 0.016, 0.03, M.metal, { eixo: "y" }); return { boca: [0, 0, -0.1], esq: [-0.06, -0.02, 0.02] }; },
  17: (m) => { m.corpo.rolo(0, 0.01, -0.02, 0.03, 0.12, "#fff6b0", { eixo: "y", a: 12 }).rolo(0, 0.05, -0.02, 0.033, 0.02, "#ffc83d", { eixo: "y", a: 12 }).rolo(0, -0.03, -0.02, 0.033, 0.02, "#ffc83d", { eixo: "y", a: 12 }).rolo(0, 0.085, -0.02, 0.014, 0.03, M.metal, { eixo: "y" }); return { boca: [0, 0, -0.1], esq: [-0.06, -0.02, 0.02] }; },
  18: (m) => { m.corpo.bola(0, 0.0, -0.02, 0.036, "#ff4d3d", { ry: 0.06, a: 10, b: 8 }).bola(0.012, -0.055, -0.02, 0.016, "#ff4d3d", { ry: 0.03, a: 8, b: 6 }).rolo(0, 0.07, -0.02, 0.01, 0.04, "#48c774", { eixo: "y" }).bola(0, 0.055, -0.02, 0.025, "#48c774", { ry: 0.012, a: 8, b: 6 }); return { boca: [0, 0, -0.1], esq: [-0.06, -0.02, 0.02] }; },
  19: (m) => { m.corpo.caixa(0, 0, -0.06, 0.2, 0.12, 0.15, "#ff8fcf").caixa(0, 0.065, -0.06, 0.1, 0.03, 0.08, "#2a2e3a").caixa(0, 0.082, -0.075, 0.07, 0.01, 0.03, "#7dff9a"); for (const [q, c] of ["#ffc83d", "#4aa8ff", "#48c774"].entries()) m.corpo.rolo(-0.065 + q * 0.065, 0, 0.02, 0.028, 0.06, c); m.corpo.rolo(0.07, 0.09, -0.06, 0.006, 0.07, "#ff5a4f", { eixo: "y" }); return { boca: [0, 0, -0.1], esq: [-0.1, -0.02, -0.02] }; },
};
const feitas = new Map();
/** As malhas de uma arma (guardadas enquanto o jogo está aberto). */
export function armaPronta(id) {
  if (feitas.has(id)) return feitas.get(id);
  const m = { corpo: new Massa(), pente: new Massa(), ferro: new Massa() }, o = DESENHOS[id](m), r = { ...o }, junto = new Massa();
  for (const k of ["corpo", "pente", "ferro"]) if (m[k].i.length) { r[k] = m[k].geo(); const d = junto.p.length / 3; for (const q of ["p", "n", "c", "u"]) for (const v of m[k][q]) junto[q].push(v); for (const v of m[k].i) junto.i.push(v + d); }
  r.tudo = junto.geo(); feitas.set(id, r); return r;
}
export function soltarArmas() { for (const a of feitas.values()) for (const k of ["corpo", "pente", "ferro", "tudo"]) a[k]?.dispose(); feitas.clear(); }

/** As peças do boneco. Branco vira a cor de cada um. */
export function pecas() {
  const g = {}, faz = (k, f) => { const m = new Massa(); f(m); g[k] = m.geo(); };
  faz("tronco", (m) => m.bola(0, 0.98, 0, 0.25, "#ffffff", { ry: 0.36, rz: 0.19, a: 14, b: 10 }).rolo(0, 0.74, 0, 0.2, 0.09, "#c9c9c9", { eixo: "y", a: 14 }).caixa(0, 1.02, 0.17, 0.26, 0.3, 0.12, "#dddddd").caixa(0, 0.75, -0.2, 0.07, 0.06, 0.03, "#ffe08a"));
  faz("cabeca", (m) => m.bola(0, 1.53, 0, 0.225, "#ffffff", { ry: 0.215, a: 16, b: 12 }).bola(0, 1.5, -0.225, 0.035, "#e6e6e6", { a: 8, b: 6 }).bola(0.22, 1.52, 0, 0.045, "#f0f0f0", { a: 8, b: 6 }).bola(-0.22, 1.52, 0, 0.045, "#f0f0f0", { a: 8, b: 6 }));
  faz("rosto", (m) => { for (const s of [1, -1]) m.bola(0.08 * s, 1.565, -0.19, 0.052, "#ffffff", { rz: 0.035, a: 10, b: 8 }).bola(0.075 * s, 1.565, -0.222, 0.025, "#20233a", { rz: 0.015, a: 8, b: 6 }).caixa(0.08 * s, 1.63, -0.2, 0.075, 0.016, 0.02, "#20233a"); m.caixa(0, 1.435, -0.205, 0.08, 0.018, 0.02, "#7a2f3a"); });
  faz("chapeu", (m) => m.bola(0, 1.63, 0.01, 0.235, "#ffffff", { ry: 0.15, a: 16, b: 8 }).caixa(0, 1.62, -0.24, 0.24, 0.035, 0.13, "#e4e4e4").bola(0, 1.775, 0.01, 0.035, "#ffffff", { a: 8, b: 6 }));
  faz("perna", (m) => m.rolo(0, -0.27, 0, 0.095, 0.5, "#ffffff", { eixo: "y", a: 10, r2: 0.11 }).caixa(0, -0.61, -0.04, 0.17, 0.14, 0.28, "#5a5f73")); // nasce no quadril
  faz("braco", (m) => m.rolo(0, 0, -0.16, 0.068, 0.34, "#ffffff", { a: 10, r2: 0.075 }).bola(0, 0, -0.36, 0.075, "#ffe3c4", { a: 10, b: 8 })); // nasce no ombro, aponta para -z
  return g;
}
/** Textura cinza de massinha: marca de dedo bem leve, para multiplicar a cor. */
export function texturaMassa(tam = 256) {
  const c = document.createElement("canvas"); c.width = c.height = tam; const x = c.getContext("2d"), d = x.createImageData(tam, tam); let s = 7; const r = () => ((s = Math.imul(s, 48271) & 0x7fffffff) / 0x7fffffff);
  const pontos = Array.from({ length: 9 }, () => [r() * tam, r() * tam, 14 + r() * 26, r() * 6.28]);
  for (let j = 0; j < tam; j++) for (let i = 0; i < tam; i++) {
    let v = 238 + Math.sin((i * 2 * Math.PI) / tam * 2 + Math.sin((j * 2 * Math.PI) / tam * 3) * 1.4) * 4 + r() * 5;
    for (const [a, b, raio, f] of pontos) { let p = Math.abs(i - a), q = Math.abs(j - b); p = Math.min(p, tam - p); q = Math.min(q, tam - q); const l = Math.hypot(p, q * 1.35); if (l < raio) v -= (0.5 + 0.5 * Math.sin(l * 1.1 + f)) * 13 * (1 - l / raio) + 2; }
    const k = (j * tam + i) * 4; d.data[k] = d.data[k + 1] = d.data[k + 2] = v; d.data[k + 3] = 255;
  }
  x.putImageData(d, 0, 0); const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.colorSpace = T.SRGBColorSpace; return t;
}
