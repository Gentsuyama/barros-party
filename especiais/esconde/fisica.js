// Andar, pular, bater e mirar num mundo de caixas. A ideia (e os números do pulo) vem de esquadrao/fisica.js; aqui cada corpo tem o seu tamanho.
// A mesma conta serve à sala e ao aparelho: a posição é arredondada a cada passo para as duas darem o mesmo número.
export const PASSO = 50, SUB = .025, DEGRAU = .3, GRAV = 14, PULO = 5.65, EPS = 1 / 1024;
const LADO = 2, arr = (v) => Math.round(v * 1024) / 1024;
export const encosta = (b, x0, y0, z0, x1, y1, z1) => b[0] < x1 && b[3] > x0 && b[1] < y1 && b[4] > y0 && b[2] < z1 && b[5] > z0;

export class Terreno {
  /** caixas: [x0, y0, z0, x1, y1, z1] */
  constructor(caixas, W, D) {
    this.c = caixas; this.w = Math.ceil(W / LADO) + 1; this.h = Math.ceil(D / LADO) + 1; this.q = Array.from({ length: this.w * this.h }, () => []);
    for (const b of caixas) for (let j = this.i(b[2], this.h); j <= this.i(b[5], this.h); j++) for (let i = this.i(b[0], this.w); i <= this.i(b[3], this.w); i++) this.q[j * this.w + i].push(b);
  }
  i(v, n) { return Math.max(0, Math.min(n - 1, Math.floor(v / LADO))); }
  dentro(x0, y0, z0, x1, y1, z1) { const r = []; for (let j = this.i(z0, this.h); j <= this.i(z1, this.h); j++) for (let i = this.i(x0, this.w); i <= this.i(x1, this.w); i++) for (const b of this.q[j * this.w + i]) if (encosta(b, x0, y0, z0, x1, y1, z1) && !r.includes(b)) r.push(b); return r; }
}
/** O corpo de uma coisa no caminho dos outros: um pouco menor que o desenho, para ninguém enroscar. */
export const corpo = (o, r, h) => [o.x - r * .85, o.y, o.z - r * .85, o.x + r * .85, o.y + h, o.z + r * .85];
const junto = (T, soltas, x0, y0, z0, x1, y1, z1) => { const r = T.dentro(x0, y0, z0, x1, y1, z1); for (const b of soltas) if (encosta(b, x0, y0, z0, x1, y1, z1)) r.push(b); return r; };
export const cabe = (T, soltas, x, y, z, r, h) => !junto(T, soltas, x - r, y + EPS, z - r, x + r, y + h, z + r).length;

/** Um comando de 50 ms. `j`: { x, y, z, vx, vy, vz, ch, pu }; c: { d (0 parado, 1 a 32), pula, yaw }; r, h: o corpo; vel em m/s; soltas: caixas que andam. */
export function mover(T, soltas, j, c, r, h, vel) {
  const perto = []; for (const b of soltas) if (b[0] < j.x + r + 1 && b[3] > j.x - r - 1 && b[2] < j.z + r + 1 && b[5] > j.z - r - 1) perto.push(b);
  for (let k = 0; k < 2; k++) um(T, perto, j, c, r, h, vel);
}
function um(T, S, j, c, r, h, vel) {
  let wx = 0, wz = 0; if (c.d) { const g = c.yaw - ((c.d - 1) * Math.PI) / 16; wx = -Math.sin(g) * vel; wz = -Math.cos(g) * vel; }
  const f = j.ch ? .45 : .12; j.vx += (wx - j.vx) * f; j.vz += (wz - j.vz) * f; if (!c.d && j.ch && Math.hypot(j.vx, j.vz) < .15) j.vx = j.vz = 0;
  const era = j.ch; if (c.pula && !j.pu && j.ch) { j.vy = PULO; j.ch = 0; } j.pu = c.pula ? 1 : 0; j.vy = Math.max(-16, j.vy - GRAV * SUB);
  lado(T, S, j, "x", j.vx * SUB, r, h, era); lado(T, S, j, "z", j.vz * SUB, r, h, era);
  const y = j.y + j.vy * SUB; j.ch = 0;
  if (j.vy <= 0) {
    const ate = era ? Math.min(y, j.y - DEGRAU) : y; let topo = ate <= 0 ? 0 : -1; for (const b of junto(T, S, j.x - r, ate, j.z - r, j.x + r, j.y + 2 * EPS, j.z + r)) if (b[4] <= j.y + 2 * EPS && b[4] > topo) topo = b[4];
    if (topo >= 0) { j.y = topo; j.vy = 0; j.ch = 1; } else j.y = y;
  } else { let teto = 99; for (const b of junto(T, S, j.x - r, j.y + h - EPS, j.z - r, j.x + r, y + h, j.z + r)) if (b[1] >= j.y + h - 2 * EPS) teto = Math.min(teto, b[1]); if (teto < 99) { j.y = Math.max(j.y, teto - h - EPS); j.vy = 0; } else j.y = y; }
  if (j.y > 3) { j.y = 3; j.vy = 0; } for (const k of ["x", "y", "z", "vx", "vy", "vz"]) j[k] = arr(j[k]);
}
function lado(T, S, j, e, d, r, h, era) {
  if (!d) return; const x = e === "x" ? j.x + d : j.x, z = e === "z" ? j.z + d : j.z, y = j.y + EPS;
  // Quem já está encostado por dentro (mudou de tamanho, alguém veio por cima) pode sair andando.
  const l = junto(T, S, x - r, y, z - r, x + r, j.y + h, z + r).filter((b) => !encosta(b, j.x - r, y, j.z - r, j.x + r, j.y + h, j.z + r));
  if (!l.length) { j[e] += d; return; }
  let topo = 0; for (const b of l) topo = Math.max(topo, b[4]);
  if (era && topo - j.y <= DEGRAU && cabe(T, S, x, topo, z, r, h)) { j.y = topo; j[e] += d; return; }
  const i = e === "x" ? 0 : 2; let v = j[e] + d; for (const b of l) v = d > 0 ? Math.min(v, b[i] - r - EPS) : Math.max(v, b[i + 3] + r + EPS);
  j[e] = d > 0 ? Math.max(j[e], v) : Math.min(j[e], v); if (e === "x") j.vx = 0; else j.vz = 0;
}
/** Onde um raio entra numa caixa: a distância (e o eixo em `raio.e`), ou -1. */
export function raio(b, ox, oy, oz, dx, dy, dz, max) {
  let a = 0, z = max, e = -1;
  for (let k = 0; k < 3; k++) { const o = k === 0 ? ox : k === 1 ? oy : oz, d = (k === 0 ? dx : k === 1 ? dy : dz) || 1e-9; let p = (b[k] - o) / d, q = (b[k + 3] - o) / d; if (p > q) { const t = p; p = q; q = t; } if (p > a) { a = p; e = k; } if (q < z) z = q; if (a > z) return -1; }
  raio.e = e; return a;
}
export const rumo = (yaw, pit) => [-Math.sin(yaw) * Math.cos(pit), Math.sin(pit), -Math.cos(yaw) * Math.cos(pit)];
/** A câmera de quem é coisa: atrás e acima, mais perto quando há parede. */
export function camera(raios, x, y, z, h, yaw, pit) {
  const alvo = y + Math.min(1.5, h * .6 + .45), [dx, dy, dz] = rumo(yaw, pit); let d = 2.6 + h * .5; for (const b of raios) { const t = raio(b, x, alvo, z, -dx, -dy, -dz, d + .2); if (t >= 0) d = Math.min(d, Math.max(.3, t - .2)); }
  return [x - dx * d, Math.max(.2, Math.min(2.35, alvo - dy * d)), z - dz * d];
}
