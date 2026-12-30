// Andar, bater em parede e enxergar, num mundo feito de caixas. Igual na sala e no aparelho: a posição é arredondada a cada passo, para as duas contas darem o mesmo número.
import { AGACHA, PULA, QUIETO, velDe } from "./armas.js?v=33adc944dd";

export const RAIO = 0.35, ALTO = 1.75, BAIXO = 1.2, OLHO = 0.17, DEGRAU = 0.52, GRAV = 14, PULO = 5.65;
const LADO = 2, EPS = 1 / 1024, Q = 1024;
const arr = (v) => Math.round(v * Q) / Q;

export class Terreno {
  /** caixas: [x0, y0, z0, x1, y1, z1, tipo] ; tipo 1 = só barra gente (a bala e o olhar passam). */
  constructor(caixas, larg, fundo) {
    this.n = caixas.length; this.c = new Float64Array(this.n * 6); this.so = new Uint8Array(this.n); this.larg = larg; this.fundo = fundo;
    this.w = Math.ceil(larg / LADO) + 1; this.h = Math.ceil(fundo / LADO) + 1;
    const casas = Array.from({ length: this.w * this.h }, () => []);
    caixas.forEach((q, i) => {
      for (let k = 0; k < 6; k++) this.c[i * 6 + k] = q[k];
      this.so[i] = q[6] === 1 ? 1 : 0;
      for (let a = this.cx(q[0]); a <= this.cx(q[3]); a++) for (let b = this.cz(q[2]); b <= this.cz(q[5]); b++) casas[b * this.w + a].push(i);
    });
    this.ini = new Int32Array(casas.length + 1); this.lista = new Int32Array(casas.reduce((t, x) => t + x.length, 0)); let p = 0;
    casas.forEach((l, i) => { this.ini[i] = p; for (const x of l) this.lista[p++] = x; }); this.ini[casas.length] = p;
    this.visto = new Int32Array(this.n); this.vez = 0; this.achou = []; this.caixa = -1; this.eixo = 0;
  }
  cx(x) { return Math.max(0, Math.min(this.w - 1, Math.floor(x / LADO))); }
  cz(z) { return Math.max(0, Math.min(this.h - 1, Math.floor(z / LADO))); }
  /** As caixas que encostam neste volume, em `this.achou`. */
  dentro(x0, y0, z0, x1, y1, z1) {
    const r = this.achou, c = this.c, v = ++this.vez; r.length = 0;
    for (let b = this.cz(z0); b <= this.cz(z1); b++) for (let a = this.cx(x0); a <= this.cx(x1); a++) {
      const k = b * this.w + a;
      for (let q = this.ini[k]; q < this.ini[k + 1]; q++) { const i = this.lista[q]; if (this.visto[i] === v) continue; this.visto[i] = v; const o = i * 6; if (c[o] < x1 && c[o + 3] > x0 && c[o + 1] < y1 && c[o + 4] > y0 && c[o + 2] < z1 && c[o + 5] > z0) r.push(i); }
    }
    return r;
  }
  cabe(x, y, z, alt) { return this.dentro(x - RAIO, y, z - RAIO, x + RAIO, y + alt, z + RAIO).length === 0; }
  /** Até onde vai um raio (direção de tamanho 1). Devolve a distância; `this.caixa` e `this.eixo` (0 x, 1 y, 2 z) dizem no que bateu, -1 se em nada. */
  raio(ox, oy, oz, dx, dy, dz, max) {
    const c = this.c, w = this.w, v = ++this.vez; let melhor = max; this.caixa = -1;
    const ix = 1 / (dx || 1e-12), iy = 1 / (dy || 1e-12), iz = 1 / (dz || 1e-12);
    let a = this.cx(ox), b = this.cz(oz); const pa = dx > 0 ? 1 : -1, pb = dz > 0 ? 1 : -1;
    let ta = ((a + (dx > 0 ? 1 : 0)) * LADO - ox) * ix, tb = ((b + (dz > 0 ? 1 : 0)) * LADO - oz) * iz; const da = Math.abs(LADO * ix), db = Math.abs(LADO * iz);
    for (let t = 0; ;) {
      const k = b * w + a;
      for (let q = this.ini[k]; q < this.ini[k + 1]; q++) {
        const i = this.lista[q]; if (this.visto[i] === v || this.so[i]) continue; this.visto[i] = v;
        const o = i * 6; let t0 = 0, t1 = melhor, e = -1;
        let p = (c[o] - ox) * ix, r = (c[o + 3] - ox) * ix; if (p > r) { const y = p; p = r; r = y; } if (p > t0) { t0 = p; e = 0; } if (r < t1) t1 = r; if (t0 > t1) continue;
        p = (c[o + 1] - oy) * iy; r = (c[o + 4] - oy) * iy; if (p > r) { const y = p; p = r; r = y; } if (p > t0) { t0 = p; e = 1; } if (r < t1) t1 = r; if (t0 > t1) continue;
        p = (c[o + 2] - oz) * iz; r = (c[o + 5] - oz) * iz; if (p > r) { const y = p; p = r; r = y; } if (p > t0) { t0 = p; e = 2; } if (r < t1) t1 = r; if (t0 > t1) continue;
        if (t0 < melhor) { melhor = t0; this.caixa = i; this.eixo = e < 0 ? 1 : e; }
      }
      if (ta < tb) { t = ta; a += pa; ta += da; } else { t = tb; b += pb; tb += db; }
      if (t > melhor || a < 0 || b < 0 || a >= w || b >= this.h) return melhor;
    }
  }
  /** Dá para ver de um ponto ao outro? */
  livre(ax, ay, az, bx, by, bz) {
    const dx = bx - ax, dy = by - ay, dz = bz - az, d = Math.sqrt(dx * dx + dy * dy + dz * dz); if (d < 0.01) return true;
    return this.raio(ax, ay, az, dx / d, dy / d, dz / d, d) >= d - 0.001;
  }
  /** A altura do chão embaixo deste ponto. */
  chaoEm(x, y, z, r = 0.05) { let m = -99; for (const i of this.dentro(x - r, -50, z - r, x + r, y + 0.01, z + r)) { const t = this.c[i * 6 + 4]; if (t <= y + 0.01 && t > m) m = t; } return m; }
}

export const alturaDe = (j) => (j.ag ? BAIXO : ALTO);
export const olhoDe = (j) => j.y + (j.ag ? BAIXO : ALTO) - OLHO;

/**
 * Um passo do boneco. `c`: { b botões, d direção (0 parado, 1 a 32 em volta de onde olha), yaw }. Devolve a velocidade no chão.
 * `preso`: não anda (compra, plantando), mas cai e agacha.
 */
export function mover(T, j, c, dt, preso = false) {
  if (c.b & AGACHA) j.ag = 1; else if (j.ag && T.cabe(j.x, j.y, j.z, ALTO)) j.ag = 0;
  const alt = j.ag ? BAIXO : ALTO, vel = velDe(j) * (j.ag ? 0.45 : c.b & QUIETO ? 0.5 : 1);
  let wx = 0, wz = 0;
  if (c.d && !preso) { const g = c.yaw - ((c.d - 1) * Math.PI) / 16; wx = -Math.sin(g); wz = -Math.cos(g); }
  if (j.ch) {
    const v = Math.hypot(j.vx, j.vz), f = v > 0 ? Math.max(0, v - Math.max(v, 1.6) * 9 * dt) / v : 0; j.vx *= f; j.vz *= f;
    if (c.d && !preso) { const falta = vel - (j.vx * wx + j.vz * wz); if (falta > 0) { const p = Math.min(falta, 14 * vel * dt); j.vx += p * wx; j.vz += p * wz; } }
    if ((c.b & PULA) && !j.pul && !preso) { j.vy = PULO; j.ch = 0; }
  } else if (c.d && !preso) { const falta = Math.min(vel, 1.4) - (j.vx * wx + j.vz * wz); if (falta > 0) { const p = Math.min(falta, 12 * vel * dt); j.vx += p * wx; j.vz += p * wz; } }
  j.pul = c.b & PULA ? 1 : 0; // segurar não fica pulando sozinho
  const v = Math.hypot(j.vx, j.vz); if (v > 7) { j.vx *= 7 / v; j.vz *= 7 / v; }
  const eraChao = j.ch; j.vy = Math.max(-18, j.vy - GRAV * dt);
  eixo(T, j, 0, j.vx * dt, alt, eraChao); eixo(T, j, 2, j.vz * dt, alt, eraChao);
  j.x = arr(j.x); j.z = arr(j.z); // antes de cair: senão o arredondamento põe o pé dentro da quina
  // para baixo e para cima
  const dy = j.vy * dt, novo = j.y + dy; j.ch = 0;
  if (dy <= 0) {
    let topo = -99; const desce = eraChao ? Math.min(novo, j.y - DEGRAU) : novo; // descendo escada o pé não solta do chão
    for (const i of T.dentro(j.x - RAIO, desce, j.z - RAIO, j.x + RAIO, j.y + EPS, j.z + RAIO)) { const t = T.c[i * 6 + 4]; if (t <= j.y + 2 * EPS && t > topo) topo = t; }
    if (topo > -99) { j.y = topo; if (j.vy < -9) j.queda = Math.max(j.queda ?? 0, -j.vy); j.vy = 0; j.ch = 1; } else j.y = novo;
  } else {
    let teto = 99; for (const i of T.dentro(j.x - RAIO, j.y + alt - EPS, j.z - RAIO, j.x + RAIO, novo + alt, j.z + RAIO)) teto = Math.min(teto, T.c[i * 6 + 1]);
    if (teto < 99) { j.y = Math.max(j.y, teto - alt - EPS); j.vy = 0; } else j.y = novo;
  }
  if (j.y < -20) { j.y = 5; j.vy = 0; }
  j.y = arr(j.y); j.vx = arr(j.vx); j.vy = arr(j.vy); j.vz = arr(j.vz);
  return Math.hypot(j.vx, j.vz);
}
function eixo(T, j, e, d, alt, sobe) {
  if (!d) return;
  const x = e ? j.x : j.x + d, z = e ? j.z + d : j.z, y = j.y + EPS, fx = e ? 0 : EPS / 2, fz = EPS / 2 - fx, bate = T.dentro(x - RAIO - fx, y, z - RAIO - fz, x + RAIO + fx, j.y + alt, z + RAIO + fz); // a folga cobre o arredondamento do fim do passo
  if (!bate.length) { if (e) j.z = z; else j.x = x; return; }
  // O que é baixo vira degrau; o resto é parede. Pode haver os dois ao mesmo tempo.
  let topo = -99, face = d > 0 ? 1e9 : -1e9, k = e ? "z" : "x"; const ate = (f) => (d > 0 ? f - RAIO - 2 * EPS : f + RAIO + 2 * EPS), prende = (f) => (d > 0 ? Math.max(j[k], Math.min(j[k] + d, ate(f))) : Math.min(j[k], Math.max(j[k] + d, ate(f))));
  let tudo = face; const perto = (f, o) => (d > 0 ? Math.min(f, T.c[o + e]) : Math.max(f, T.c[o + 3 + e])), lista = bate.slice();
  for (const i of lista) { const o = i * 6; tudo = perto(tudo, o); if (sobe && T.c[o + 4] - j.y <= DEGRAU) topo = Math.max(topo, T.c[o + 4]); else face = perto(face, o); }
  const alvo = Math.abs(face) > 1e8 ? j[k] + d : prende(face);
  if (topo > -99 && !T.dentro((e ? j.x : alvo) - RAIO - fx, topo + EPS, (e ? alvo : j.z) - RAIO - fz, (e ? j.x : alvo) + RAIO + fx, topo + EPS + alt, (e ? alvo : j.z) + RAIO + fz).length) { j.y = topo; j[k] = alvo; if (Math.abs(face) < 1e8) { if (e) j.vz = 0; else j.vx = 0; } return; }
  j[k] = prende(tudo); if (e) j.vz = 0; else j.vx = 0;
}

/** Raio contra um boneco (posição já voltada no tempo). Devolve a distância e a parte (0 perna, 1 barriga, 2 peito, 3 cabeça), ou null. */
export function acerta(ox, oy, oz, dx, dy, dz, p, max) {
  const alt = p.ag ? BAIXO : ALTO, cy = p.y + alt - 0.21, mx = p.x - ox, mz = p.z - oz;
  let melhor = null, d = max; const my = cy - oy, b = mx * dx + my * dy + mz * dz, r2 = mx * mx + my * my + mz * mz - b * b;
  if (b > 0 && r2 < 0.22 * 0.22) { const t = b - Math.sqrt(0.22 * 0.22 - r2); if (t < d) { d = t; melhor = 3; } }
  const h = dx * dx + dz * dz;
  if (h > 1e-9) {
    const bb = (mx * dx + mz * dz) / h, q2 = mx * mx + mz * mz - bb * bb * h, R = 0.31;
    if (q2 < R * R) { const t = Math.max(0, bb - Math.sqrt((R * R - q2) / h)), y = oy + dy * t - p.y; if (bb > 0 && t < d && y > 0 && y < alt - 0.38) { d = t; const f = y / alt; melhor = f < 0.42 ? 0 : f < 0.56 ? 1 : 2; } }
  }
  return melhor === null ? null : [d, melhor];
}
export const rumo = (yaw, pit) => { const c = Math.cos(pit); return [-Math.sin(yaw) * c, Math.sin(pit), -Math.cos(yaw) * c]; };
