// A cabeça dos robôs (e de quem caiu da rede): escolhe um prédio que dá para derrubar, bate, sopra quando rende, briga se está forte e foge se está fraco.
import { BRIGA, brigaEm, CHEFE_R, CHEIO, CORPO, DIRS, DX, DZ, porPerto, raioDe, raioGolpe, SOPRO, soproDe, TIPOS } from "./motor.js?v=2917761bb5";
/** jeito: 0 (bobo) a 1 (esperto). */
export const menteNova = (jeito = 0.5) => ({ jeito, alvo: -1, ate: 0, px: 0, pz: 0, travou: 0, desvia: 0, dd: 0, olhou: 0, folga: 0 });
export const para = (dx, dz) => { let b = 1, m = -1e9; for (let k = 1; k <= DIRS; k++) { const e = dx * DX[k] + dz * DZ[k]; if (e > m) { m = e; b = k; } } return b; };
export function pensar(v, i, m, real) {
  const q = v.j[i], s = v.passo, M = v.mapa, r = raioDe(q); if (!q.vivo) return 0;
  const b = v.b && v.b.hp > 0 ? v.b : null; let rival = -1, dr = 1e9;
  if (b && b.em) { const dx = q.x - b.ax, dz = q.z - b.az, d = Math.sqrt(dx * dx + dz * dz); if (d < raioGolpe(b) + r + 1 && (b.ate + i * 7) % 10 < 3 + m.jeito * 6) return para(dx || 1, dz); } // saia do círculo
  if (!v.cfg.juntos && q.nv >= brigaEm(v)) for (let o = 0; o < v.j.length; o++) { const p = v.j[o]; if (o === i || !p.vivo || p.nv < brigaEm(v) || s < p.prot) continue; const d = Math.sqrt((p.x - q.x) * (p.x - q.x) + (p.z - q.z) * (p.z - q.z)); if (d < dr) { dr = d; rival = o; } }
  const p = v.j[rival], S = soproDe(v, i), alc = r * (S.longe + CORPO);
  const caca = v.cfg.renasce === false ? Math.max(0, s - 1700) * 0.08 : 0; // no fim do mata-mata, robô vai atrás de quem estiver longe
  if (p && dr < 9 + r * 3 + caca) {
    const forte = q.vida * (1 + (q.nv - p.nv) * 0.2) - p.vida; if (q.vida < 45 && forte < 0 && real() < 0.55 + m.jeito * 0.4) return para(q.x - p.x, q.z - p.z);
    if (forte > 12 - m.jeito * 30 || dr < r * 2) { const c = para(p.x - q.x, p.z - q.z); return c | (q.folego >= CHEIO && dr < alc * 0.8 && real() < 0.2 + m.jeito * 0.6 ? SOPRO : 0); }
  }
  if (s < m.desvia) return m.dd;
  if (b && q.nv >= 4 + (i % 2)) { const dx = b.x - q.x, dz = b.z - q.z, d = Math.sqrt(dx * dx + dz * dz); if (q.vida > 40 && d < 60) return para(dx, dz) | (q.folego >= CHEIO && d - CHEFE_R < alc * 0.7 ? SOPRO : 0); }
  if (s >= m.ate || m.alvo < 0 || v.hp[m.alvo] <= 0) { // alvo novo: o que alimenta mais por perto. O menos esperto erra a conta.
    if (m.alvo >= 0 && v.hp[m.alvo] <= 0 && !m.folga) m.folga = s + Math.floor((1 - m.jeito) * (14 + real() * 26)); // derrubou: gente também para um instante para escolher o próximo
    if (s < m.folga) return 0; m.folga = 0;
    let bom = -1, nota = 0; const teima = m.alvo; for (const R of [26, 60, 400]) { porPerto(v, q.x, q.z, R, (o, dx, dz, d2) => { const T = TIPOS[M.t[o]]; if (T.pede > q.nv || (o === teima && m.travou > 1)) return; const n = (T.val * T.n * (1 - 0.6 * (1 - m.jeito) * real())) / (1.2 + Math.sqrt(d2) * 0.14 + (T.hp * T.n) / (16 + 6 * q.nv * q.nv)); if (n > nota) { nota = n; bom = o; } }); if (bom >= 0) break; }
    m.alvo = bom; m.ate = s + 90; m.travou = 0;
  }
  if (m.alvo < 0) return para(-q.x, -q.z);
  if (s - m.olhou >= 12) { m.olhou = s; const andou = (q.x - m.px) * (q.x - m.px) + (q.z - m.pz) * (q.z - m.pz), longe = Math.abs(M.x[m.alvo] - q.x) + Math.abs(M.z[m.alvo] - q.z) > TIPOS[M.t[m.alvo]].w + r + 1.5; m.px = q.x; m.pz = q.z; if (longe && andou < 0.6 && s >= q.soco - 6 && s > 10) { m.travou++; m.desvia = s + 8 + Math.floor(real() * 14); m.dd = ((para(M.x[m.alvo] - q.x, M.z[m.alvo] - q.z) - 1 + (m.travou % 2 ? 8 : 24)) % DIRS) + 1; if (m.travou > 3) m.ate = 0; return m.dd; } }
  const dx = M.x[m.alvo] - q.x, dz = M.z[m.alvo] - q.z, c = para(dx, dz), perto = Math.sqrt(dx * dx + dz * dz) < alc * 0.75;
  return c | (q.folego >= CHEIO && perto && (TIPOS[M.t[m.alvo]].n > 2 || q.nv < 3) && real() < 0.15 + m.jeito * 0.5 ? SOPRO : 0);
}
