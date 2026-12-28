// A cabeça dos robôs: só escolhe um impulso, igual ao de uma pessoa. jeito: 0 é bem distraído, 1 é craque.
import { FORCAS, GIRANDO, GUDE, juntar, longe, podeAgir, raioAgora, VOLTAS, peso } from "./motor.js?v=76cacd76d3";
import { PIOES } from "./pioes.js?v=76cacd76d3";

export const menteNova = (jeito) => ({ jeito, prox: 0 });
const codigo = (dx, dz, f) => { const a = Math.atan2(dz, dx) / (Math.PI * 2); return juntar(((Math.round(a * VOLTAS) % VOLTAS) + VOLTAS) % VOLTAS, Math.max(1, Math.min(FORCAS - 1, Math.round(f * (FORCAS - 1))))); };
/** Devolve o código do impulso, ou 0 para esperar. */
export function pensar(w, i, m, real) {
  const j = w.j[i]; if (!podeAgir(j) || w.fimEm || w.passo + 2 < j.rec || w.passo < m.prox) return 0;
  const { A } = w, R = raioAgora(w), J = m.jeito; m.prox = w.passo + 20 + Math.round((14 + real() * 60) * (1.15 - J));
  const seguro = w.q.length && w.an < 4 && w.q[w.an + 1] - w.passo < 75 ? R * 0.8 : R, mim = longe(A, j.x, j.z), fx = j.x + j.vx * 0.5, fz = j.z + j.vz * 0.5, perigo = longe(A, fx, fz) > seguro - 1.1, dMeio = Math.sqrt(j.x * j.x + j.z * j.z) || 1;
  const erro = (dx, dz, f) => { const e = (real() + real() - 1) * (1 - J) * 0.75, c = Math.cos(e), s = Math.sin(e); return codigo(dx * c - dz * s, dx * s + dz * c, f * (1 + (real() - 0.5) * (1 - J) * 0.6)); };
  if (perigo && real() < 0.45 + J * 0.55) { const alvo = A.buraco ? 0.55 : 0; return erro(-j.x * (1 - alvo * R / dMeio), -j.z * (1 - alvo * R / dMeio), 0.45 + 0.3 * (mim / R)); }
  let melhor = -1e9, ax = 0, az = 0, af = 0;
  const alcance = ((j.vivo === GUDE ? 9 : PIOES[j.k].forca) * A.impulso) / (A.at * PIOES[j.k].ader);
  if (j.vivo === GIRANDO) for (const f of w.fi) { if (f[2] > w.passo || f[2] < 0 || longe(A, f[0], f[1]) > seguro - 0.5) continue; const dx = f[0] - j.x, dz = f[1] - j.z, d = Math.sqrt(dx * dx + dz * dz), v = (100 - j.g) * 0.09 - d * 0.7 - 1.5; if (v > melhor) { melhor = v; ax = dx; az = dz; af = (d + 0.5) / alcance; } }
  for (let k = 0; k < w.j.length; k++) { const o = w.j[k]; if (k === i || o.vivo !== GIRANDO || o.prot > w.passo) continue; const t = 0.25, ox = o.x + o.vx * t * J, oz = o.z + o.vz * t * J, dx = ox - j.x, dz = oz - j.z, d = Math.sqrt(dx * dx + dz * dz) || 1, atras = longe(A, ox + (dx / d) * 2.5, oz + (dz / d) * 2.5) / R; // depois da pancada, para onde ele vai?
    const v = 5 - d * 0.55 + atras * 4.5 + (100 - o.g) * 0.02 - (peso(o) - peso(j)) * 1.5 - (0) + real() * (2.5 - J * 1.8); if (v > melhor) { melhor = v; ax = dx; az = dz; const lim = longe(A, ox, oz) > R * 0.72 ? 0.7 : 0.95; af = Math.max(0.5, Math.min(lim, ((d + 2) / alcance) * 1.15)); } }
  if (A.buraco) { const l = Math.sqrt(ax * ax + az * az) || 1, t = Math.max(0, Math.min(l, -(j.x * ax + j.z * az) / l)), px = j.x + (ax / l) * t, pz = j.z + (az / l) * t; if (px * px + pz * pz < (A.buraco * w.R + 0.1) ** 2 && real() < 0.4 + J * 0.6) { const s = j.x * az - j.z * ax > 0 ? 1 : -1; return erro(-j.z * s, j.x * s, 0.45); } } // não passa por cima do buraco: dá a volta
  return melhor > -1e8 ? erro(ax, az, Math.min(1, af)) : erro(-j.x || 1, -j.z, 0.3);
}
