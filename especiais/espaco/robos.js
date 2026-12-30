// A cabeça dos robôs. Roda só na sala (e nas provas): escolhe um rival, um coração ou o próximo arco, e mexe o mesmo manche que a gente mexe.
import { CORRE, manche, MEIO, seg } from "./conta.js?v=4ee0696329";
import { ALTO, amigos, coracao, CORACOES, cometa, POR_VOLTA, SUBIDA } from "./motor.js?v=4ee0696329";
import { DOBRAS } from "./dobras.js?v=4ee0696329";

/** esperto: de 0 (distraído) a 1 (piloto de verdade). */
export const menteNova = (esperto = 0.5) => ({ esperto, alvo: -1, desde: 0, folga: 0, x: 0, y: 0 });
/** O manche que leva a nave até (tx, ty, tz). */
export function rumo(j, tx, ty, tz, forca = 1.5) {
  const dx = tx - j.x, dy = ty - j.y, dz = tz - j.z, sa = Math.sin(j.a), ca = Math.cos(j.a), e = Math.atan2(-ca * dx + sa * dz, dx * sa + dz * ca);
  return [Math.max(-1, Math.min(1, e * forca)), Math.max(-1, Math.min(1, Math.atan2(dy, Math.hypot(dx, dz)) / SUBIDA)), Math.abs(e)];
}
export function pensar(w, i, m, real) {
  const j = w.j[i], p = w.passo; if (!j || j.vivo === 0 || j.vivo === 3) return MEIO; const robo = !w.cfg.gente[i], D = DOBRAS[j.n]; let x = 0, y = 0, corre = false;
  if (w.cfg.modo === "arcos") {
    const a = w.M.arcos[j.na % POR_VOLTA], q = w.M.arcos[(j.na + 1) % POR_VOLTA], d = Math.hypot(a.x - j.x, a.y - j.y, a.z - j.z), f = d < 9 ? 0.25 : 0; const [u, v, e] = rumo(j, a.x + (q.x - a.x) * f, a.y + (q.y - a.y) * f, a.z + (q.z - a.z) * f, 1.8); x = u; y = v; corre = e < 0.3 && d > 8 && j.gas > (j.corre ? 0.02 : 0.9 - m.esperto * 0.4);
  } else {
    if (m.alvo >= 0 && (w.j[m.alvo].vivo !== 1 || p - m.desde > seg(7 + m.esperto * 5))) m.alvo = -1;
    if (m.alvo < 0 || real() < 0.02) {
      let nota = 1e9; for (let k = 0; k < w.j.length; k++) {
        const o = w.j[k]; if (o.vivo !== 1 || amigos(w, i, k) || o.prot > p + 20) continue; let c = Math.hypot(o.x - j.x, o.y - j.y, o.z - j.z);
        if (robo && w.cfg.gente[k]) { let cacam = 0; for (let q = 0; q < w.j.length; q++) if (q !== i && !w.cfg.gente[q] && w.j[q].vivo === 1 && w.j[q].alvo === k) cacam++; c += o.facil ? 8 + cacam * 25 : Math.max(0, cacam - 1) * 9; if (!cacam && w.j[k].alvo < 0) c -= o.facil ? 8 : 16; } // nunca um enxame em cima de uma pessoa só, e quem está sem ninguém por perto ganha companhia
        if (c < nota) { nota = c; m.alvo = k; m.desde = p; }
      }
    }
    let foi = false;
    if (j.vivo === 1 && j.hp < D.hp * (0.35 + m.esperto * 0.2)) { let q = 30 + m.esperto * 15, h = null; for (let k = 0; k < CORACOES; k++) if (w.cv[k] <= p) { const c = coracao(w, k), d = Math.hypot(c.x - j.x, c.y - j.y, c.z - j.z); if (d < q) { q = d; h = c; } } if (h) { [x, y] = rumo(j, h.x, h.y, h.z); foi = true; corre = j.gas > 0.6 && m.esperto > 0.4; } }
    if (!foi && m.alvo >= 0) {
      const o = w.j[m.alvo], d = Math.hypot(o.x - j.x, o.y - j.y, o.z - j.z), t = Math.min(0.9, d / 38) * m.esperto, h = Math.cos(o.b) * o.v; let e; [x, y, e] = rumo(j, o.x + Math.sin(o.a) * h * t, o.y, o.z + Math.cos(o.a) * h * t, 0.8 + m.esperto);
      if (d < 7 && e > 1.4) { m.folga = p + seg(1.2); } if (m.folga > p) { x *= -0.25; y = 0.3; } // colados e rodando: abre a distância em vez de girar para sempre
      corre = d > 24 && e < 0.4 && j.gas > (j.corre ? 0.03 : 0.85);
    } else if (!foi) [x, y] = rumo(j, 0, 0, 0, 0.6);
    for (let k = 0; k < 3; k++) { const c = cometa(w, k); if (!c) continue; const d = Math.hypot(c.x - j.x, c.y - j.y, c.z - j.z); if (d < 9 && m.esperto > 0.35) { y = j.y > c.y || j.y < -ALTO + 4 ? 1 : -1; } }
    if (j.ultEm + 20 > p && real() < m.esperto * 0.5 && j.alvo < 0) { m.x = real() < 0.5 ? -1 : 1; m.y = real() * 1.6 - 0.8; m.fuga = p + seg(0.8); } if ((m.fuga ?? 0) > p) { x = m.x; y = m.y; corre = j.gas > 0.1; } // levou tiro e não vê ninguém: escapa
  }
  const solto = 0.55 + m.esperto * 0.45; if (robo) { x *= solto; if (real() > 0.5 + m.esperto * 0.5) { x += real() * 0.5 - 0.25; y += real() * 0.4 - 0.2; } }
  return manche(x, y) | (corre ? CORRE : 0);
}
