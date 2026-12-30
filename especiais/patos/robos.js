// A cabeça das patas de robô. Só roda na sala (e nas provas): o que sai daqui é uma direção igual à do dedo de alguém.
import { DIRS, QUA } from "./conta.js?v=02de06fb7f";
import { rumo } from "./lagos.js?v=02de06fb7f";
import { casa, GAIVOTA, JACARE, REDEMOINHO, SOLTO } from "./motor.js?v=02de06fb7f";

/** jeito de 0 a 1: quanto enxerga longe, desvia e aproveita a fila. */
export const menteNova = (jeito) => ({ jeito, alvo: -1, ate: 0, volta: false, pausa: 0, erro: 0 });
export function pensar(w, i, m, real) {
  const o = w.m[i], n = w.passo, j = m.jeito, [nx, nz] = casa(w, i), dN = Math.hypot(o.x - nx, o.z - nz);
  if (n < m.pausa) return 0; 
  // Robô é companhia: quem está bem na frente da melhor pessoa passeia um pouco. Cada um tem a sua folga, para a tabela ficar misturada.
  if (w.cfg.modo === 0 && n > 600 && !w.cfg.gente[i]) { let melhor = -1; for (const [q, a] of w.m.entries()) if (w.cfg.gente[q]) melhor = Math.max(melhor, a.ni + a.li.length); if (melhor >= 0 && o.ni + o.li.length > melhor * (w.cfg.manso ? 0.6 + (i % 3) * 0.2 : 0.8 + (i % 3) * 0.2) + 3 && real() < 0.35) { m.pausa = n + 30 + real() * 60; return 0; } }
  if (real() < 0.022 * (1 - j) * (1 - j)) { m.pausa = n + 20 + real() * 60; return 0; } // distração de gente
  const cabe = Math.round(3 + j * 9), falta = w.cfg.dura ? w.cfg.dura - n : 1e9; if (!o.li.length) m.volta = false; else if (o.li.length >= cabe || falta < (dN / 3.6) * 30 + 60) m.volta = true;
  let ax = nx, az = nz;
  if (!m.volta) {
    if (m.alvo < 0 || w.p[m.alvo].e !== SOLTO || n > m.ate) {
      m.alvo = -1; let melhor = 1e9; for (const [k, p] of w.p.entries()) { if (p.e !== SOLTO) continue; let d = Math.hypot(p.x - o.x, p.z - o.z) + real() * (1 - j) * 5; if (w.h.some((h) => (h.t === JACARE || (h.t === REDEMOINHO && h.e)) && Math.hypot(h.x - p.x, h.z - p.z) < 3.2)) d += j * 9; if (j > 0.4) for (const q of w.p) if (q.e === SOLTO && Math.abs(q.x - p.x) + Math.abs(q.z - p.z) < 3) d -= 0.6; for (const [q, a] of w.m.entries()) if (q !== i && Math.hypot(a.x - p.x, a.z - p.z) + 0.5 < Math.hypot(p.x - o.x, p.z - o.z)) { d += 5; break; } /* esse já é de outra pata */ if (d < melhor) { melhor = d; m.alvo = k; } } m.ate = n + 90;
    }
    if (m.alvo >= 0) { ax = w.p[m.alvo].x; az = w.p[m.alvo].z; } else if (o.li.length) m.volta = true;
  }
  const r = rumo(w.P, o.x, o.z, ax, az); let dx = r.x - o.x, dz = r.z - o.z; const d = Math.hypot(dx, dz) || 1; dx /= d; dz /= d; if (d < 0.25) return 0;
  for (const h of w.h) { if (h.t === GAIVOTA || !h.e) continue; const hx = o.x - h.x, hz = o.z - h.z, q = Math.hypot(hx, hz), raio = h.t === JACARE ? 4.2 : 3.6; if (q < raio && q > 0.01) { const f = ((raio - q) / raio) * 2.6 * j; dx += (hx / q) * f - (hz / q) * f * 0.5; dz += (hz / q) * f + (hx / q) * f * 0.5; } }
  if (n > (m.erroAte ?? 0)) { m.erro = (real() - 0.5) * (1 - j) * 1.1; m.erroAte = n + 25; }
  const a = Math.atan2(dx, -dz) + m.erro, c = (((Math.round((a * DIRS) / 6.283185) % DIRS) + DIRS) % DIRS) + 1; let q = 0;
  if (n >= o.qu && !(o.c & QUA)) { if (w.h.some((h) => h.t === GAIVOTA && h.e === 1 && h.a === i)) q = real() < j * 0.12 ? QUA : 0; else if (!m.volta && real() < j * 0.08) { let k = 0; for (const p of w.p) if (p.e === SOLTO && Math.hypot(p.x - o.x, p.z - o.z) < 5) k++; if (k > 2) q = QUA; } }
  return c | q;
}
