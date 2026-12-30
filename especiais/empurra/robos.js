// Os robôs: olham a plataforma e os outros como uma pessoa olharia e mexem no mesmo dedo. Só a sala pensa por eles.
import { DIRS, DX, DZ } from "../ultimo/conta.js?v=33adc944dd";
import { acha, alcance, CARTA, falta, LANCA, meio, O, pode } from "./motor.js?v=33adc944dd";

/** `jeito`: de 0 (atrapalhado) a 1 (esperto). */
export const menteNova = (jeito = 0.5) => ({ jeito, olha: 0, c: 0, px: 0, pz: 0, troca: 0, espera: 40, carta: 0 });
const raiz = Math.sqrt;

/** Os botões que o robô i quer agora. `real()`: o sorteio da sala. */
export function pensar(w, i, m, real) {
  const j = w.j[i], { P } = w; let extra = 0; if (w.fimEm) return m.c;
  if (j.of) { if (!m.carta) m.carta = w.passo + 20 + Math.floor(real() * 60); else if (w.passo >= m.carta) { m.carta = 0; extra = CARTA * (1 + Math.floor(real() * 3)); } } else m.carta = 0;
  if (j.est === 2 || j.est === 3) return m.c | extra;
  const { jeito } = m, R = alcance(j) + 0.7;
  if (j.est === 0) { // de boia: passeia em volta e joga para o meio
    if (w.passo >= m.olha) { m.olha = w.passo + 30 + Math.floor(real() * 40); m.c = 1 + Math.floor(real() * DIRS); } if (pode(w, i) && !(j.c & LANCA) && real() < 0.06) extra |= LANCA; return m.c | extra;
  }
  // alguém na mira?
  let alvo = null, da = 1e9; for (let q = 0; q < w.j.length; q++) { const o = w.j[q]; if (q === i || o.est !== 1 || o.prot > 10) continue; const x = o.x - j.x, z = o.z - j.z, d = raiz(x * x + z * z) + ((q * 7 + i) % 5) * 0.5; if (d < da) { da = d; alvo = o; } }
  const arma = pode(w, i);
  if (arma && w.passo >= m.espera && !(j.c & LANCA)) for (let q = 0; q < w.j.length; q++) { const o = w.j[q]; if (q === i || o.est !== 1 || o.prot > 8) continue; let x = o.x - j.x, z = o.z - j.z, d = raiz(x * x + z * z); if (d > R) continue; x += o.vx * (d / 12) * jeito; z += o.vz * (d / 12) * jeito; d = raiz(x * x + z * z) || 1; if ((x * j.fx + z * j.fz) / d > 0 && Math.abs(x * j.fz - z * j.fx) < 0.75 + (1 - jeito) * 1.1 && real() < 0.12 + 0.4 * jeito) { m.espera = w.passo + 14 + Math.floor(real() * (1 - jeito) * 70); m.olha = 0; extra |= LANCA; break; } }
  if (w.passo < m.olha) return m.c | extra;
  m.olha = w.passo + 3 + Math.floor(real() * (13 - jeito * 9));
  if (w.passo >= m.troca) { m.troca = w.passo + 40 + real() * 80; const k = Math.floor(real() * P.n); if (falta(P, k, w.t) > 200) { meio(P, k, w.t); m.px = O.x; m.pz = O.z; } }
  const aqui = j.k >= 0 ? falta(P, j.k, w.t) : 0, foge = aqui < 45 + jeito * 45; let gx = m.px - j.x, gz = m.pz - j.z, peso = 1.6;
  if (foge) { let mv = -1e9; for (let k = 0; k < P.n; k++) { const f = Math.min(420, falta(P, k, w.t)); if (f < aqui + 60 && f < 419) continue; meio(P, k, w.t); const d = raiz((O.x - j.x) ** 2 + (O.z - j.z) ** 2), v = f * 0.03 - d * 1.4; if (v > mv) { mv = v; gx = O.x - j.x; gz = O.z - j.z; } } peso = 7; }
  else if (arma && alvo) { gx = alvo.x + alvo.vx * 0.3 - j.x; gz = alvo.z + alvo.vz * 0.3 - j.z; peso = da < R ? 4 : 2.5; }
  const gd = raiz(gx * gx + gz * gz) || 1; gx /= gd; gz /= gd; let melhor = 0, mv = arma || foge ? -1e9 : 0.5 + real() * 2;
  for (let d = 1; d <= DIRS; d += 2) {
    const ux = DX[d], uz = DZ[d]; let v = (ux * gx + uz * gz) * peso + (ux * j.fx + uz * j.fz) * 0.8 + real() * (1 - jeito) * 6;
    for (const [q, p] of [[1, 5], [2.4, 4], [3.8, 2.5]]) { const k = acha(P, j.x + ux * q, j.z + uz * q, w.t, 0.02); if (k < 0) v -= p * (0.4 + 0.6 * jeito); else if (!foge && falta(P, k, w.t) < 90) v -= p * 0.6; }
    for (const b of w.b) { if (b.f > 1 || b.d === i) continue; const x = j.x - b.x, z = j.z - b.z, vv = raiz(b.vx * b.vx + b.vz * b.vz) || 1, t = (x * b.vx + z * b.vz) / vv; if (t < 0 || t > 5) continue; const l = (x * b.vz - z * b.vx) / vv; if (Math.abs(l) < b.r + 1) v += ((ux * b.vz - uz * b.vx) / vv) * (l >= 0 ? 1 : -1) * 7 * jeito; } // sai do caminho
    if (v > mv) { mv = v; melhor = d; }
  }
  return (m.c = melhor) | extra;
}
