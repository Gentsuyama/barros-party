// Os robôs: olham o gelo e os outros como uma pessoa olharia e mexem no mesmo dedo. Só a sala pensa por eles.
import { DEVAGAR, DIRS, DX, DZ } from "../ultimo/conta.js?v=76cacd76d3";
import { acha, falta, meio, O, raioDe, velTiro, vento } from "./motor.js?v=76cacd76d3";

/** `jeito`: de 0 (atrapalhado) a 1 (esperto). */
/** `fixo`: só para medir, um robô que sempre atira com a bola desse tamanho. */
export const menteNova = (jeito = 0.6, fixo = 0) => ({ fixo, jeito, olha: 0, c: 0, quer: fixo || 0.35, px: 0, pz: 0, troca: 0, espera: 0 });
const raiz = Math.sqrt;

/** Os botões que o robô i quer agora. `real()`: o sorteio da sala. */
export function pensar(w, i, m, real) {
  const j = w.j[i], { P } = w; if (w.fimEm || j.vivo === 2) return j.c;
  if (j.vivo === 0) { // nuvem: passeia até alguém e solta neve
    if (w.passo < m.olha) return m.c; m.olha = w.passo + 8; let d = 1e9, a = null; for (const o of w.j) if (o.vivo === 1) { const q = (o.x - j.x) ** 2 + (o.z - j.z) ** 2 + (o.x * 7 + i) % 5; if (q < d) { d = q; a = o; } } if (!a) return (m.c = 0);
    if (w.passo < j.em || !(j.c & 31)) return (m.c = 1 + Math.floor(real() * DIRS)); if (d < 2.5 && real() < 0.5) return (m.c = 0); return (m.c = rumo(a.x - j.x, a.z - j.z));
  }
  const jeito = m.jeito;
  // tem alguém na mira? solta o dedo
  if (j.b >= m.quer && j.c & 31 && !j.to && w.passo >= m.espera) {
    const v = velTiro(j.b), r = raioDe(j.b); let bom = false;
    for (let q = 0; q < w.j.length; q++) { const o = w.j[q]; if (q === i || o.vivo !== 1 || w.cfg.lados && w.cfg.lados[q] === w.cfg.lados[i]) continue; let x = o.x - j.x, z = o.z - j.z, d = raiz(x * x + z * z); if (d > 4 + 5 * j.b + jeito * 1.5) continue; x += o.vx * (d / v) * jeito; z += o.vz * (d / v) * jeito; d = raiz(x * x + z * z) || 1; const frente = (x * j.fx + z * j.fz) / d, lado = Math.abs(x * j.fz - z * j.fx); if (frente > 0 && lado < (r + 0.3) * (1.5 - 0.6 * jeito)) bom = true; }
    if (bom && real() < 0.16 + 0.5 * jeito) { m.quer = m.fixo || 0.14 + real() * real() * 0.8; m.olha = w.passo + 4 + Math.floor((1 - jeito) * 12); m.espera = w.passo + 15; return (m.c = 0); }
  }
  if (w.passo < m.olha && !(j.k < 0)) return m.c || (m.c = 1 + Math.floor(real() * DIRS));
  m.olha = w.passo + 3 + Math.floor(real() * (13 - jeito * 9));
  if (w.passo >= m.troca) { m.troca = w.passo + 30 + real() * 60; const k = Math.floor(real() * P.n); if (falta(P, k, w.t) > 120) { meio(P, k, w.t); m.px = O.x; m.pz = O.z; } }
  const aqui = j.k >= 0 ? falta(P, j.k, w.t) : 0, foge = aqui < 60 + jeito * 70; let gx = m.px - j.x, gz = m.pz - j.z, peso = 1.6;
  if (foge) { let mv = -1e9; for (let k = 0; k < P.n; k++) { const f = Math.min(420, falta(P, k, w.t)); if (f < aqui + 60 && f < 419) continue; meio(P, k, w.t); const d = raiz((O.x - j.x) ** 2 + (O.z - j.z) ** 2), v = f * 0.03 - d * 1.4; if (v > mv) { mv = v; gx = O.x - j.x; gz = O.z - j.z; } } peso = 6; if (gx * gx + gz * gz < 0.6) peso = 0.5; }
  else if (j.b >= m.quer * 0.8) { let d = 1e9; for (let q = 0; q < w.j.length; q++) { const o = w.j[q]; if (q === i || o.vivo !== 1) continue; const x = o.x - j.x, z = o.z - j.z, e = x * x + z * z + ((q * 7 + i) % 5) * 2; if (e < d) { d = e; gx = x + o.vx * 0.3; gz = z + o.vz * 0.3; } } peso = 4; }
  const gd = raiz(gx * gx + gz * gz) || 1; gx /= gd; gz /= gd; const V = vento(P, w.t); let melhor = 0, mv = -1e9;
  for (let d = 1; d <= DIRS; d += 2) {
    const ux = DX[d], uz = DZ[d]; let v = (ux * gx + uz * gz) * peso + (ux * j.fx + uz * j.fz) * (0.8 + j.b * 1.5) + real() * (1 - jeito) * 7;
    const x0 = j.x + j.vx * 0.12, z0 = j.z + j.vz * 0.12;
    for (const [q, p] of [[0.8, 26], [1.7, 15], [2.8, 6]]) { const k = acha(P, x0 + ux * q, z0 + uz * q, w.t, 0.02); if (k < 0) v -= p * (0.45 + 0.55 * jeito); else if (!foge) { const f = falta(P, k, w.t); if (f < 75) v -= p * 0.4; } else if (falta(P, k, w.t) < 25) v -= p * 0.2; }
    if (V && !V.aviso) v -= (ux * V.x + uz * V.z) * 2.5 * jeito;
    for (const b of w.b) { if (b.t !== 0 || b.d === i) continue; const x = j.x - b.x, z = j.z - b.z, vv = raiz(b.vx * b.vx + b.vz * b.vz) || 1, t = (x * b.vx + z * b.vz) / vv; if (t < 0 || t > 5) continue; const l = (x * b.vz - z * b.vx) / vv; if (Math.abs(l) < raioDe(b.b) + 0.8) v += ((ux * b.vz - uz * b.vx) / vv) * (l >= 0 ? 1 : -1) * 5 * jeito; }
    if (v > mv) { mv = v; melhor = d; }
  }
  return (m.c = melhor | (foge ? 0 : jeito > 0.5 && gd < 0.8 && peso < 2 ? DEVAGAR : 0));
}
export function rumo(x, z) { let m = 1, md = -1e9; for (let i = 1; i <= DIRS; i++) { const v = DX[i] * x + DZ[i] * z; if (v > md) { md = v; m = i; } } return m; }
