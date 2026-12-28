// (Veio de web/especiais/esquadrao/modelos.js, ramo esquadrao.) Massinha: caixas de quina mole, bolas e rolinhos, tudo juntado numa malha só com a cor em cada ponto. Nenhum arquivo de modelo.
import * as T from "../../comum/tres/three.min.js?v=e68027fb61";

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
