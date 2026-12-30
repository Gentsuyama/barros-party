// Os robôs: olham o piso como uma pessoa olharia e apertam os mesmos botões. Só a sala pensa por eles; pela rede vão só os botões.
import { DEVAGAR, DIRS, DX, DZ, EMPURRA, PULA } from "./conta.js?v=4ee0696329";
import { ALTO, C, chaoEm, falta, firme, meio, O, topo } from "./motor.js?v=4ee0696329";

/** `jeito`: de 0 (atrapalhado) a 1 (esperto). */
export const menteNova = (jeito = 0.6) => ({ jeito, alvo: -1, ate: 0, olha: 0, parou: 0, pulou: 0, px: 0, pz: 0, c: 0 });
const rumo = (dx, dz) => { let m = 0, md = 0; for (let i = 1; i <= DIRS; i++) { const v = DX[i] * dx + DZ[i] * dz; if (v > md) { md = v; m = i; } } return m; };

/** Os botões que o robô i quer agora. `real()`: o sorteio da sala. */
export function pensar(w, i, m, real) {
  const j = w.j[i], { A, P } = w;
  if (j.vivo === 0) { if (w.passo >= m.olha) { m.olha = w.passo + 30 + real() * 50; m.c = real() < 0.25 ? 0 : 1 + Math.floor(real() * DIRS); } const b = !j.em && real() < 0.012 ? (real() < 0.55 ? PULA : EMPURRA) : 0; return m.c | b; }
  if (j.vivo === 2 || w.fimEm) return 0;
  const jeito = m.jeito * (w.cfg.facil[i] ? 0.6 : 1), k0 = j.k >= 0 ? j.k : j.uk; let b = 0;
  if (j.ag >= 0) return real() < 0.03 + jeito * 0.12 ? PULA : 0;
  // o que vem para cima: barra, onda, parede, bola
  let fogeX = 0, fogeZ = 0, porta = null;
  if (A.coisas) for (const o of A.coisas(w, w.passo)) {
    if (o.t === "barra" && !o.alta) { const d = Math.sqrt(j.x * j.x + j.z * j.z), lado = j.z * o.c - j.x * o.s, frente = j.x * o.c + j.z * o.s, s = o.om > 0 ? 1 : -1, chega = (l) => (l * s > 0 ? Math.abs(l) / Math.max(1, Math.abs(o.om) * d) : 9); let t = 9; if (frente > 0) t = chega(lado); else if (o.dois) t = chega(-lado); if (t < 0.17 && real() < 0.35 + jeito * 0.6) b |= PULA; if (d > 3.5 && t > 0.5) { fogeX -= j.x * 0.12; fogeZ -= j.z * 0.12; } }
    else if (o.t === "onda" && !o.parede) { const f = (j.x * o.dx + j.z * o.dz - o.s) / o.v; if (f > 0 && f < 0.19 && real() < 0.3 + jeito * 0.65) b |= PULA; }
    else if (o.parede) { const f = (j.x * o.dx + j.z * o.dz - o.s) / o.v; if (f > -0.15 && f < 2.6 + jeito) { let d = 99; for (const v of o.vaos) { const x = -v[0] * o.dz; if (Math.abs(x - j.x) < d) { d = Math.abs(x - j.x); porta = x; } } } }
    else if (o.t === "bola") { const rx = j.x - o.x, rz = j.z - o.z, v2 = o.vx * o.vx + o.vz * o.vz, t = (rx * o.vx + rz * o.vz) / v2; if (t > -0.1 && t < 0.35 + jeito * 0.9) { const lx = rx - o.vx * t, lz = rz - o.vz * t, d = Math.sqrt(lx * lx + lz * lz); if (d < o.r + 0.9) { const q = d < 0.05 ? [-o.vz, o.vx] : [lx, lz], n = Math.sqrt(q[0] * q[0] + q[1] * q[1]); fogeX += (q[0] / n) * 3; fogeZ += (q[1] / n) * 3; } } }
    else if (o.t === "marsh") { const dx = j.x - o.x, dz = j.z - o.z, d = Math.sqrt(dx * dx + dz * dz); if (d < 2.3 && o.f > 0.5 - jeito * 0.4) { fogeX += d < 0.05 ? 1 : (dx / d) * 2.5; fogeZ += d < 0.05 ? 0.5 : (dz / d) * 2.5; } }
  }
  // para que peça ir
  const aqui = k0 >= 0 && k0 < P.n ? k0 : -1, caindo = aqui >= 0 && falta(w, aqui) && falta(w, aqui) < 26 + jeito * 26;
  if (w.passo >= m.olha || caindo && real() < 0.2 + jeito * 0.35 || m.alvo >= 0 && !firme(w, m.alvo)) {
    m.olha = w.passo + 9 + Math.floor(real() * (30 - jeito * 16)); let melhor = -1, mn = -1e9; const erro = (1 - jeito) * 7 + 0.8, aberto = A.quica || A.espalha || A.anda ? 25 : 16;
    for (let k = 0; k < P.n; k++) {
      if (!firme(w, k)) continue; meio(w, k); const dx = O.x - j.x, dz = O.z - j.z, d2 = dx * dx + dz * dz, y = topo(w, k, O.x, O.z); if (d2 > (A.placa ? 64 : aberto) || y > j.y + 1.5 + (A.quica ? 0.8 : 0) || y < j.y - 5) continue;
      const f = falta(w, k), d = Math.sqrt(d2), n = j.x === j.x && Math.sqrt(O.x * O.x + O.z * O.z);
      let v = real() * erro - d * 0.85 - n * 0.16 - (y < j.y - 1 ? 5 : 0); if (f) v -= f < 45 ? 14 : A.bom ? 0 : 5; if (A.bom) v += A.bom(w, k, i) * (0.35 + jeito * 0.65); if (A.some && k === aqui) v -= 9; if (A.nada && k === aqui) v -= 7; if (A.racha) v -= w.v[k] * 1.6;
      for (const o of w.j) if (o !== j && o.vivo === 1) { const ex = o.x - O.x, ez = o.z - O.z; if (ex * ex + ez * ez < 1.5) v -= A.conta ? 0 : 1.1; } if (w.it[0] === k || w.it[2] === k) v += 3.5;
      if (v > mn) { mn = v; melhor = k; }
    }
    m.alvo = melhor; const r = melhor >= 0 && melhor < P.n ? Math.min(P.a[melhor], P.b[melhor] || 9) * 0.45 : 0; m.px = (real() * 2 - 1) * r; m.pz = (real() * 2 - 1) * r;
  }
  let dx = 0, dz = 0; if (m.alvo >= 0 && firme(w, m.alvo)) { meio(w, m.alvo); dx = O.x + m.px - j.x; dz = O.z + m.pz - j.z; }
  if (porta !== null) { dx = porta - j.x; dz = Math.abs(dx) > 0.6 ? 0 : dz * 0.2; }
  const perto2 = dx * dx + dz * dz < 0.12; if (perto2) { dx = dz = 0; } if (fogeX || fogeZ) { dx = fogeX; dz = fogeZ; }
  if (A.vento) { const v = A.vento(w); if (v[0] || v[1]) { dx -= v[0] * (0.15 + jeito * 0.2); dz -= v[1] * (0.15 + jeito * 0.2); } }
  if (A.inclina && j.k >= 0) { dx += w.x[0] * 7 * jeito; dz += w.x[1] * 7 * jeito; }
  if (A.esteira && j.k >= 0 && j.k < P.n) { const e = A.esteira(w, j.k); dx -= e[0] * (0.2 + jeito * 0.35); }
  // um empurrãozinho em quem está perto
  if (!j.em && !w.cfg.familia | (real() < 0.4) && real() < 0.03 + jeito * 0.03) for (let q = 0; q < w.j.length; q++) { const o = w.j[q]; if (q === i || o.vivo !== 1 || w.cfg.lados[q] === w.cfg.lados[i]) continue; const ex = o.x - j.x, ez = o.z - j.z; if (ex * ex + ez * ez < 1.7 && ex * j.fx + ez * j.fz > 0.3 && Math.abs(o.y - j.y) < 0.8) { b |= EMPURRA; break; } }
  const d = Math.sqrt(dx * dx + dz * dz); if (d < 0.15) return b; const dir = rumo(dx, dz);
  if (j.k >= 0 && !A.quica) { // vão ou degrau à frente
    const ux = DX[dir], uz = DZ[dir], f = chaoEm(w, j.x + ux * 0.62, j.z + uz * 0.62, j.y + 1.5, 0.05), y = f >= 0 ? C.y : -99;
    if (f >= 0 && y > j.y + 0.42) b |= PULA;
    else if (f < 0 || y < j.y - 1.6) {
      let pulo = false; for (const q of [1.5, 2.2, 2.9]) { const g = chaoEm(w, j.x + ux * q, j.z + uz * q, j.y + 1.3, 0.1); if (g >= 0 && C.y > j.y - 1.6) { pulo = true; break; } }
      const some = A.some && y > j.y - 5.5 && f >= 0; if (pulo) { if (real() < 0.45 + jeito * 0.5) b |= PULA; } else if (!some && real() < 0.75 + jeito * 0.24) { if (caindo && real() < 0.25) return b | PULA | dir; return b; } // sem nada à frente: para na beirada
    } else if (caindo && falta(w, aqui) < 8 && real() < 0.3) b |= PULA;
  }
  return dir | b | (d < 0.45 && !A.nada ? DEVAGAR : 0);
}
void ALTO;
