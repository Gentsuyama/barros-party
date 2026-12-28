// Copiado da frente buraco (web/especiais/buraco/massa.js), com `crua` a mais no fim.
// A massinha: junta caixas, cilindros e bolas de cantos redondos numa malha só, com a cor em cada ponto. Tudo por código, sem arquivo de modelo.
import { BufferAttribute, BufferGeometry, Color, Matrix3, Matrix4, Euler, Quaternion, Vector3 } from "../../comum/tres/three.min.js?v=2917761bb5";

const cores = new Map(), corDe = (c) => { let r = cores.get(c); if (!r) { const k = parseInt(c.slice(1), 16); cores.set(c, r = [(k >> 16 & 255) / 255, (k >> 8 & 255) / 255, (k & 255) / 255]); } return r; };
const V = new Vector3(), NM = new Matrix3();
/** Opções comuns: t = 1 pega a cor sorteada de cada exemplar; l = brilha sozinho (janela acesa, neon); ry, rx, rz giram a peça no lugar. */
export class Massa {
  /** `leve`: a mesma coisa com um quarto dos triângulos, para quando ela aparece pequena na tela. */
  constructor(leve = false) { this.leve = leve; this.p = []; this.n = []; this.c = []; this.m = []; this.i = []; this.pilha = [new Matrix4()]; }
  get mat() { return this.pilha[this.pilha.length - 1]; }
  /** Um grupo: o que `f` desenhar sai deslocado, girado e em escala. */
  g(x, y, z, o, f) { const e = o.e ?? 1, m = new Matrix4().compose(new Vector3(x, y, z), new Quaternion().setFromEuler(new Euler(o.rx ?? 0, o.ry ?? 0, o.rz ?? 0)), new Vector3(o.ex ?? e, o.ey ?? e, o.ez ?? e)); this.pilha.push(this.mat.clone().multiply(m)); f(this); this.pilha.pop(); return this; }
  malha(pos, nor, idx, cor, o = {}) {
    const m = this.mat, k = this.p.length / 3, [r, g, b] = corDe(cor); NM.getNormalMatrix(m);
    for (let i = 0; i < pos.length; i += 3) {
      V.set(pos[i], pos[i + 1], pos[i + 2]).applyMatrix4(m); this.p.push(V.x, V.y, V.z);
      V.set(nor[i], nor[i + 1], nor[i + 2]).applyMatrix3(NM).normalize(); this.n.push(V.x, V.y, V.z);
      this.c.push(r, g, b); this.m.push(o.t ? 1 : 0, o.l ?? 0);
    }
    const vira = m.determinant() < 0; for (let i = 0; i < idx.length; i += 3) vira ? this.i.push(k + idx[i], k + idx[i + 2], k + idx[i + 1]) : this.i.push(k + idx[i], k + idx[i + 1], k + idx[i + 2]);
    return this;
  }
  gira(x, y, z, o, f) { return o.rx || o.ry || o.rz ? this.g(x, y, z, o, () => f(0, 0, 0)) : (f(x, y, z), this); }
  /** Caixa de quina arredondada. y é o pé dela. topo: quanto a parte de cima encolhe. */
  cx(x, y, z, w, h, d, cor, o = {}) {
    const w0 = w;
    return this.gira(x, y, z, o, (X, Y, Z) => {
      const b = Math.min(o.b ?? 0.12, w * 0.45, h * 0.45, d * 0.45), k = o.topo ?? 1, pos = [], nor = [], idx = [], q = (sx, sy, sz, e) => 4 * 0 + ((sx > 0 ? 4 : 0) + (sy > 0 ? 2 : 0) + (sz > 0 ? 1 : 0)) * 3 + e;
      for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const sz of [-1, 1]) for (let e = 0; e < 3; e++) { const f = sy > 0 ? k : 1; pos.push(X + sx * (w / 2) * f - (e === 0 ? 0 : sx * b), Y + h / 2 + sy * (h / 2 - (e === 1 ? 0 : b)), Z + sz * (d / 2) * f - (e === 2 ? 0 : sz * b)); nor.push(e === 0 ? sx : 0, e === 1 ? sy : 0, e === 2 ? sz : 0); }
      const tri = (a, c, e) => { const A = a * 3, B = c * 3, C = e * 3, ux = pos[B] - pos[A], uy = pos[B + 1] - pos[A + 1], uz = pos[B + 2] - pos[A + 2], vx = pos[C] - pos[A], vy = pos[C + 1] - pos[A + 1], vz = pos[C + 2] - pos[A + 2]; const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; nx * (nor[A] + nor[B] + nor[C]) + ny * (nor[A + 1] + nor[B + 1] + nor[C + 1]) + nz * (nor[A + 2] + nor[B + 2] + nor[C + 2]) > 0 ? idx.push(a, c, e) : idx.push(a, e, c); }, quad = (a, c, e, f) => { tri(a, c, e); tri(a, e, f); };
      const S = [-1, 1];
      if (this.leve) { const c8 = [], n8 = [], i8 = []; for (const [e, s] of [[0, -1], [0, 1], [1, 1], [2, -1], [2, 1]]) { const k = c8.length / 3; for (const [u, w] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const v = e === 0 ? [s, u, w] : e === 1 ? [u, s, w] : [u, w, s], f = v[1] > 0 ? (o.topo ?? 1) : 1; c8.push(X + (v[0] * w0 * f) / 2, Y + h / 2 + (v[1] * h) / 2, Z + (v[2] * d * f) / 2); n8.push(e === 0 ? s : 0, e === 1 ? s : 0, e === 2 ? s : 0); } (e === 1 ? s < 0 : s > 0) ? i8.push(k, k + 1, k + 2, k, k + 2, k + 3) : i8.push(k, k + 2, k + 1, k, k + 3, k + 2); } this.malha(c8, n8, i8, cor, o); return; }
      for (const s of S) { quad(q(s, -1, -1, 0), q(s, 1, -1, 0), q(s, 1, 1, 0), q(s, -1, 1, 0)); if (s > 0) quad(q(-1, s, -1, 1), q(1, s, -1, 1), q(1, s, 1, 1), q(-1, s, 1, 1)); quad(q(-1, -1, s, 2), q(1, -1, s, 2), q(1, 1, s, 2), q(-1, 1, s, 2)); }
      for (const s of S) for (const u of S) { quad(q(s, u, -1, 0), q(s, u, 1, 0), q(s, u, 1, 1), q(s, u, -1, 1)); quad(q(s, -1, u, 0), q(s, 1, u, 0), q(s, 1, u, 2), q(s, -1, u, 2)); quad(q(-1, s, u, 1), q(1, s, u, 1), q(1, s, u, 2), q(-1, s, u, 2)); }
      for (const a of S) for (const c of S) for (const e of S) tri(q(a, c, e, 0), q(a, c, e, 1), q(a, c, e, 2));
      this.malha(pos, nor, idx, cor, o);
    });
  }
  /** Torno: um perfil [raio, altura] girado em volta do eixo. Serve de cilindro, cone, vaso, cúpula, sino. */
  to(x, y, z, perfil, cor, o = {}) {
    return this.gira(x, y, z, o, (X, Y, Z) => {
      const n = this.leve ? Math.max(4, Math.ceil((o.n ?? 10) * 0.5)) : (o.n ?? 10), pos = [], nor = [], idx = [], k = perfil.length, sx = o.sx ?? 1, sz = o.sz ?? 1, N = perfil.map((_, i) => { const a = perfil[Math.max(0, i - 1)], b = perfil[Math.min(k - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1; return [dy / l, -dx / l]; });
      const vira = o.a0 ?? 0;
      for (let j = 0; j <= n; j++) { const a = vira + (j / n) * (o.arco ?? Math.PI * 2), c = Math.cos(a), s = Math.sin(a); for (let i = 0; i < k; i++) { pos.push(X + perfil[i][0] * c * sx, Y + perfil[i][1], Z + perfil[i][0] * s * sz); nor.push((N[i][0] * c) / sx, N[i][1], (N[i][0] * s) / sz); } }
      for (let j = 0; j < n; j++) for (let i = 0; i < k - 1; i++) { const a = j * k + i, b = a + k; if (perfil[i][0] > 0) idx.push(a, a + 1, b); if (perfil[i + 1][0] > 0) idx.push(a + 1, b + 1, b); }
      this.malha(pos, nor, idx, cor, o);
    });
  }
  ci(x, y, z, r, h, cor, o = {}) { if (this.leve) return this.to(x, y, z, [[r, 0], [o.r2 ?? r, h], [0, h]], cor, o); const b = Math.min(o.b ?? 0.08, r * 0.4, h * 0.4), r2 = o.r2 ?? r; return this.to(x, y, z, [[r, 0], [r2 + (r - r2) * (b / h), h - b], [Math.max(0.001, r2 - b * 0.6), h], [0, h]], cor, o); }
  co(x, y, z, r, h, cor, o = {}) { if (this.leve) return this.to(x, y, z, [[r, 0], [0, h]], cor, o); return this.to(x, y, z, [[r * 0.9, 0], [r, h * 0.05], [r * 0.12, h * 0.93], [0, h]], cor, o); }
  /** Bola. y é o centro. */
  bo(x, y, z, r, cor, o = {}) { const m = this.leve ? 3 : (o.m ?? 6), sy = o.sy ?? 1; return this.to(x, y, z, Array.from({ length: m + 1 }, (_, i) => { const a = -Math.PI / 2 + (i / m) * Math.PI; return [Math.max(0, Math.cos(a) * r), Math.sin(a) * r * sy]; }), cor, { n: 10, ...o }); }
  /** Meia bola apoiada em y. */
  do(x, y, z, r, cor, o = {}) { const sy = o.sy ?? 1; return this.to(x, y, z, [[r, 0], [r * 0.92, r * 0.38 * sy], [r * 0.7, r * 0.71 * sy], [r * 0.38, r * 0.92 * sy], [0, r * sy]], cor, o); }
  /** Rosquinha em pé no plano xy; rx = 1.57 deita. arco: quanto da volta. */
  an(x, y, z, R, r, cor, o = {}) {
    return this.gira(x, y, z, o, (X, Y, Z) => {
      const n = this.leve ? Math.ceil((o.n ?? 14) * 0.6) : (o.n ?? 14), k = this.leve ? 3 : (o.k ?? 6), arco = o.arco ?? Math.PI * 2, a0 = o.a0 ?? 0, pos = [], nor = [], idx = [];
      for (let j = 0; j <= n; j++) { const a = a0 + (j / n) * arco, c = Math.cos(a), s = Math.sin(a); for (let i = 0; i <= k; i++) { const u = (i / k) * Math.PI * 2, q = R + r * Math.cos(u); pos.push(X + q * c, Y + q * s, Z + r * Math.sin(u)); nor.push(Math.cos(u) * c, Math.cos(u) * s, Math.sin(u)); } }
      for (let j = 0; j < n; j++) for (let i = 0; i < k; i++) { const a = j * (k + 1) + i, b = a + k + 1; idx.push(a, b, a + 1, a + 1, b, b + 1); }
      this.malha(pos, nor, idx, cor, o);
    });
  }
  /** Telhado de duas águas, com a cumeeira no eixo x. */
  te(x, y, z, w, h, d, cor, o = {}) {
    return this.gira(x, y, z, o, (X, Y, Z) => {
      const a = w / 2, c = d / 2, l = Math.hypot(h, c), ny = c / l, nz = h / l, f = o.quina ?? a, pos = [], nor = [], idx = [], face = (ps, n) => { const k = pos.length / 3; for (const p of ps) { pos.push(X + p[0], Y + p[1], Z + p[2]); nor.push(...n); } for (let i = 1; i < ps.length - 1; i++) idx.push(k, k + i, k + i + 1); };
      face([[-a, 0, c], [a, 0, c], [f, h, 0], [-f, h, 0]], [0, ny, nz]); face([[a, 0, -c], [-a, 0, -c], [-f, h, 0], [f, h, 0]], [0, ny, -nz]);
      const m = Math.hypot(h, a - f) || 1, sx = h / m, sy = (a - f) / m; face([[a, 0, c], [a, 0, -c], [f, h, 0]], [sx, sy, 0]); face([[-a, 0, -c], [-a, 0, c], [-f, h, 0]], [-sx, sy, 0]);
      this.malha(pos, nor, idx, cor, o);
    });
  }
  /** Pirâmide de base quadrada (ou tronco dela: `topo` de 0 a 1). */
  pi(x, y, z, w, h, d, cor, o = {}) {
    const a = w / 2, c = d / 2, k = o.topo ?? 0, A = a * k, C = c * k, lx = Math.hypot(h, a - A), lz = Math.hypot(h, c - C), pos = [], nor = [], idx = [], face = (ps, n) => { const q = pos.length / 3; for (const p of ps) { pos.push(p[0], p[1], p[2]); nor.push(...n); } for (let i = 1; i < ps.length - 1; i++) idx.push(q, q + i, q + i + 1); };
    face([[-a, 0, c], [a, 0, c], [A, h, C], [-A, h, C]], [0, (c - C) / lz, h / lz]); face([[a, 0, -c], [-a, 0, -c], [-A, h, -C], [A, h, -C]], [0, (c - C) / lz, -h / lz]); face([[a, 0, c], [a, 0, -c], [A, h, -C], [A, h, C]], [h / lx, (a - A) / lx, 0]); face([[-a, 0, -c], [-a, 0, c], [-A, h, C], [-A, h, -C]], [-h / lx, (a - A) / lx, 0]); if (k) face([[-A, h, C], [A, h, C], [A, h, -C], [-A, h, -C]], [0, 1, 0]);
    return this.g(x, y, z, o, () => this.malha(pos, nor, idx, cor, o));
  }
  /** Um cano que passa pelos pontos. */
  tu(ps, r, cor, o = {}) { const X = new Vector3(0, 1, 0); for (let i = 1; i < ps.length; i++) { const a = new Vector3(...ps[i - 1]), d = new Vector3(...ps[i]).sub(a), l = d.length(); if (l < 1e-4) continue; const e = new Matrix4().compose(a, new Quaternion().setFromUnitVectors(X, d.normalize()), new Vector3(1, 1, 1)); this.pilha.push(this.mat.clone().multiply(e)); this.to(0, 0, 0, [[r, 0], [r, l + r * 0.4]], cor, { n: o.n ?? 5, ...o }); this.pilha.pop(); } return this; }
  /** Janelas nas quatro paredes de uma caixa (w, d) centrada em x e z: `nx` por andar, `ny` andares, entre y0 e y1. */
  ja(x, z, w, d, y0, y1, nx, ny, cor, o = {}) {
    const pos = [], nor = [], idx = [], hy = (y1 - y0) / ny, frac = o.f ?? 0.56, alt = o.h ?? 0.58;
    for (const [lado, comp, meio, n] of [[0, w, d / 2, nx], [1, w, d / 2, nx], [2, d, w / 2, o.nz ?? nx], [3, d, w / 2, o.nz ?? nx]]) { if (o.so !== undefined && o.so !== lado) continue; for (let j = 0; j < ny; j++) for (let i = 0; i < n; i++) {
      const l = (comp * 0.86) / n, u = -comp * 0.43 + l * (i + 0.5), a = l * frac * 0.5, y = y0 + hy * (j + 0.5), b = hy * alt * 0.5, e = meio + 0.015, k = pos.length / 3;
      for (const [p, q] of [[-a, -b], [a, -b], [a, b], [-a, b]]) { const s = u + p, Y = y + q; if (lado === 0) { pos.push(x + s, Y, z + e); nor.push(0, 0, 1); } else if (lado === 1) { pos.push(x - s, Y, z - e); nor.push(0, 0, -1); } else if (lado === 2) { pos.push(x + e, Y, z - s); nor.push(1, 0, 0); } else { pos.push(x - e, Y, z + s); nor.push(-1, 0, 0); } }
      idx.push(k, k + 1, k + 2, k, k + 2, k + 3);
    } }
    return this.malha(pos, nor, idx, cor, o);
  }
  /** A malha como foi desenhada, sem mexer no tamanho. */
  crua() { const g = new BufferGeometry(); g.setAttribute("position", new BufferAttribute(Float32Array.from(this.p), 3)); g.setAttribute("normal", new BufferAttribute(Int8Array.from(this.n, (v) => Math.round(v * 127)), 3, true)); g.setAttribute("color", new BufferAttribute(Uint8Array.from(this.c, (v) => Math.round(Math.min(1, v) * 255)), 3, true)); g.setAttribute("modo", new BufferAttribute(Uint8Array.from(this.m, (v) => Math.round(v * 255)), 2, true)); g.setIndex(new BufferAttribute(this.p.length / 3 > 65535 ? new Uint32Array(this.i) : new Uint16Array(this.i), 1)); g.computeBoundingSphere(); return g; }
  /** A malha pronta, com o raio do chão igual a `raio` e o pé em y = 0. O pé escurece um pouco: parece apoiado. */
  pronta(raio) {
    const { p } = this; let r = 0, y0 = 1e9, y1 = -1e9; for (let i = 0; i < p.length; i += 3) { r = Math.max(r, Math.hypot(p[i], p[i + 2])); y0 = Math.min(y0, p[i + 1]); y1 = Math.max(y1, p[i + 1]); }
    const k = raio / r, alto = (y1 - y0) * k, c = this.c, pos = new Float32Array(p.length); for (let i = 0; i < p.length; i += 3) { pos[i] = p[i] * k; pos[i + 1] = (p[i + 1] - y0) * k; pos[i + 2] = p[i + 2] * k; const f = 0.74 + 0.26 * Math.min(1, pos[i + 1] / Math.min(1.6, alto * 0.35 + 0.05)); if (!this.m[(i / 3) * 2 + 1]) { c[i] *= f; c[i + 1] *= f; c[i + 2] *= f; } }
    const g = new BufferGeometry(); g.setAttribute("position", new BufferAttribute(pos, 3));
    g.setAttribute("normal", new BufferAttribute(Int8Array.from(this.n, (v) => Math.round(v * 127)), 3, true)); g.setAttribute("color", new BufferAttribute(Uint8Array.from(c, (v) => Math.round(Math.min(1, v) * 255)), 3, true)); g.setAttribute("modo", new BufferAttribute(Uint8Array.from(this.m, (v) => Math.round(v * 255)), 2, true));
    g.setIndex(new BufferAttribute(p.length / 3 > 65535 ? new Uint32Array(this.i) : new Uint16Array(this.i), 1)); g.alto = alto; g.computeBoundingSphere(); return g;
  }
}
export { Color };
