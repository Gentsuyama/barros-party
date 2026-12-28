// A malha de caminhos dos robôs: um ponto a cada metro onde dá para ficar em pé, ligado aos vizinhos que se alcança andando, pulando ou descendo.
import { ALTO, DEGRAU } from "./fisica.js?v=e68027fb61";

const prontas = new Map();
export function malhaDe(mapa) {
  if (prontas.has(mapa.k)) return prontas.get(mapa.k);
  const T = mapa.T, W = Math.floor(mapa.larg), H = Math.floor(mapa.fundo), col = Array.from({ length: W * H }, () => []), xs = [], ys = [], zs = [];
  for (let b = 0; b < H; b++) for (let a = 0; a < W; a++) {
    const x = a + 0.5, z = b + 0.5, topos = new Set(); for (const i of T.dentro(x - 0.05, -0.5, z - 0.05, x + 0.05, 9, z + 0.05)) topos.add(T.c[i * 6 + 4]);
    for (const y of [...topos].sort((p, q) => p - q)) { // o corpo cabe aqui? encostado num degrau, vale a altura do degrau
      if (y > 3.2) continue; let alt = y; for (const i of T.dentro(x - 0.35, y + 0.01, z - 0.35, x + 0.35, y + DEGRAU, z + 0.35)) { const t = T.c[i * 6 + 4]; if (t - y <= DEGRAU) alt = Math.max(alt, t); }
      if (T.cabe(x, alt + 0.01, z, ALTO)) { col[b * W + a].push(xs.length); xs.push(x); ys.push(alt); zs.push(z); }
    }
  }
  const n = xs.length, viz = Array.from({ length: n }, () => []), passa = (i, j) => {
    const dy = ys[j] - ys[i], alto = Math.max(ys[i], ys[j]) + 0.01, mx = (xs[i] + xs[j]) / 2, mz = (zs[i] + zs[j]) / 2;
    if (dy > 1.06 || dy < -3.1) return 0;
    if (!T.cabe(mx, alto, mz, ALTO)) { let t = alto; for (const q of T.dentro(mx - 0.35, alto, mz - 0.35, mx + 0.35, alto + DEGRAU, mz + 0.35)) t = Math.max(t, T.c[q * 6 + 4]); if (t - alto > DEGRAU || !T.cabe(mx, t + 0.01, mz, ALTO)) return 0; }
    return dy > DEGRAU + 0.01 ? 2 : dy < -1.2 ? 3 : 1;
  };
  for (let b = 0; b < H; b++) for (let a = 0; a < W; a++) for (const i of col[b * W + a]) for (let q = -1; q <= 1; q++) for (let p = -1; p <= 1; p++) {
    if (!p && !q) continue; const na = a + p, nb = b + q; if (na < 0 || nb < 0 || na >= W || nb >= H) continue;
    for (const j of col[nb * W + na]) { const t = passa(i, j); if (!t || (t > 1 && p && q)) continue; if (p && q && !(T.cabe(xs[i] + p * 0.5, Math.max(ys[i], ys[j]) + 0.3, zs[i], ALTO - 0.3) && T.cabe(xs[i], Math.max(ys[i], ys[j]) + 0.3, zs[i] + q * 0.5, ALTO - 0.3))) continue; viz[i].push([j, Math.hypot(p, q, (ys[j] - ys[i]) * 0.5) + (t === 2 ? 2.5 : t === 3 ? 1 : 0), t]); }
  }
  // Colado na parede custa um pouco mais: o caminho passa pelo meio da rua.
  const custo = new Float32Array(n); for (let i = 0; i < n; i++) custo[i] = viz[i].length < 8 ? 0.35 : 0;
  const m = { n, xs, ys, zs, viz, custo, W, col, g: new Float32Array(n), de: new Int32Array(n), vez: new Int32Array(n), fechado: new Int32Array(n), t: 0, monte: [], peso: new Float32Array(n) };
  prontas.set(mapa.k, m); return m;
}
export function pertoDe(m, x, y, z) {
  let r = -1, d = 1e9; const a = Math.floor(x), b = Math.floor(z);
  for (let raio = 0; raio < 6 && r < 0; raio++) for (let q = -raio; q <= raio; q++) for (let p = -raio; p <= raio; p++) { if (Math.max(Math.abs(p), Math.abs(q)) !== raio || a + p < 0 || a + p >= m.W) continue; for (const i of m.col[(b + q) * m.W + a + p] ?? []) { const e = (m.xs[i] - x) ** 2 + (m.zs[i] - z) ** 2 + ((m.ys[i] - y) * 3) ** 2; if (e < d) { d = e; r = i; } } }
  return r;
}
/** Caminho de i a j (A*). `gosto(i)`: custo a mais de passar por ali (cada robô tem o seu: assim eles não vão em fila). */
export function caminho(m, i, j, gosto = null) {
  if (i < 0 || j < 0) return null;
  const v = ++m.t, { g, de, vez, fechado, monte: h, peso } = m, alvo = (a) => Math.hypot(m.xs[a] - m.xs[j], m.zs[a] - m.zs[j]);
  const sobe = (a) => { let k = h.length; h.push(a); while (k) { const p = (k - 1) >> 1; if (peso[h[p]] <= peso[a]) break; h[k] = h[p]; k = p; } h[k] = a; };
  const tira = () => { const r = h[0], u = h.pop(); if (h.length) { let k = 0; for (;;) { let c = 2 * k + 1; if (c >= h.length) break; if (c + 1 < h.length && peso[h[c + 1]] < peso[h[c]]) c++; if (peso[h[c]] >= peso[u]) break; h[k] = h[c]; k = c; } h[k] = u; } return r; };
  h.length = 0; g[i] = 0; vez[i] = v; de[i] = -1; peso[i] = alvo(i); sobe(i);
  while (h.length) {
    const a = tira(); if (fechado[a] === v) continue; fechado[a] = v;
    if (a === j) { const r = []; for (let b = j; b >= 0; b = de[b]) r.push(b); return r.reverse(); }
    for (const [b, c] of m.viz[a]) { if (fechado[b] === v) continue; const q = g[a] + c + m.custo[b] + (gosto ? gosto(b) : 0); if (vez[b] !== v || q < g[b] - 1e-6) { vez[b] = v; g[b] = q; de[b] = a; peso[b] = q + alvo(b); sobe(b); } }
  }
  return null;
}
