// O que um robô faria: quebra blocos, procura rival do tamanho dele, foge quando está mal. Quem chama sorteia (rnd de 0 a 1).
import { AJUDA, ALCANCE, CANHOES, GRUDE } from "./canhoes.js?v=4dcc2e86f7";
import { CX, ESCOLHE, juntar, rumo, SY } from "./conta.js?v=4dcc2e86f7";
import { alvoPerto, amigo, CHEFAO, MEIO, opcoes, raio, RAIO_MEIO, TIMES, vidaDe } from "./motor.js?v=4dcc2e86f7";
export const menteNova = (jeito) => ({ jeito, lado: 1, vira: 0, erro: 0, foge: 0, escolhe: 0, era: -1, preso: 0, px: 0, py: 0, bloco: null });
/** Volta o código do passo (ou uma escolha de canhão). `fixo`: não troca de canhão (para medir). */
export function pensar(w, i, m, rnd, fixo = false) {
  const j = w.j[i], p = w.passo, C = CANHOES[j.cl]; if (!j.vivo) return juntar(0, j.mira, 0);
  const ops = opcoes(j); if (ops.length && !fixo) { if (!m.escolhe) m.escolhe = p + 20 + Math.floor(rnd() * 40); else if (p >= m.escolhe) { m.escolhe = 0; return ESCOLHE + Math.floor(rnd() * ops.length); } } else m.escolhe = 0;
  if (p >= m.vira) { m.vira = p + 20 + Math.floor(rnd() * 50); m.lado = rnd() < 0.5 ? -1 : 1; m.erro = (rnd() - 0.5) * 2; m.preso = Math.abs(j.x - m.px) + Math.abs(j.y - m.py) < 40 && j.mov ? 1 : 0; m.px = j.x; m.py = j.y; }
  const alc = ALCANCE[j.cl], corpo = C.corpo > 2, vida = j.hp / vidaDe(j), manso = w.cfg.manso;
  const cacada = w.cfg.renasce === false ? Math.max(0, p - (w.cfg.modo === TIMES ? 1400 : 700)) * 0.8 : 0; // no mata-mata, robô sai à caça depois de meio minuto: ninguém fica perdido na arena
  let rival = null, qual = -1, nota = 1e9; for (const [k, o] of w.j.entries()) if (k !== i && o.vivo && o.prot <= p && !amigo(w, i, k)) { const d = Math.sqrt((o.x - j.x) ** 2 + (o.y - j.y) ** 2) - raio(w, k), n = d + Math.max(0, o.nv - j.nv) * 35 + (k < w.cfg.gente ? (manso ? 180 : 40) + Math.max(0, j.nv - o.nv - 1) * 60 : 0) - (o.hp < 25 ? 120 : 0); if (n < nota) { nota = n; rival = o; qual = k; } }
  const visto = rival && nota < (manso ? 380 : 420 + 260 * m.jeito + (C.visao - 1) * 400 + cacada) ? rival : w.cfg.modo === CHEFAO && qual === w.cfg.giga ? rival : null, dr = visto ? Math.sqrt((visto.x - j.x) ** 2 + (visto.y - j.y) ** 2) : 1e9;
  if (vida < 0.32) m.foge = p + 40; const foge = m.foge > p && visto && dr < 560 && vida < 0.7;
  const bl = visto && dr < alc ? null : (m.bloco = blocoBom(w, j)); let alvo = visto && dr < alc * 1.1 + raio(w, qual) ? visto : bl, dx = 0, dy = 0;
  if (foge) { dx = j.x - visto.x; dy = j.y - visto.y; const c = w.L / 2, f = Math.max(Math.abs(j.x - c), Math.abs(j.y - c)) / c; dx = dx / dr + ((c - j.x) / c) * f * 1.4; dy = dy / dr + ((c - j.y) / c) * f * 1.4; }
  else if (w.cfg.modo === MEIO && rnd() < 2 && j.nv > (w.cfg.renasce === false ? 7 : 2)) { const c = w.L / 2, d = Math.sqrt((c - j.x) ** 2 + (c - j.y) ** 2); if (d > RAIO_MEIO * 0.6) { dx = c - j.x; dy = c - j.y; } else if (visto) { dx = -(visto.y - j.y) * m.lado; dy = (visto.x - j.x) * m.lado; } }
  else if (visto) { const quer = corpo ? 0 : C.dist + raio(w, qual) - 25, f = (dr - quer) / 130, ux = (visto.x - j.x) / dr, uy = (visto.y - j.y) / dr, e = corpo ? 0 : 0.85 * m.lado; dx = ux * Math.max(-1, Math.min(1, f)) - uy * e; dy = uy * Math.max(-1, Math.min(1, f)) + ux * e; }
  else if (bl) { const d = Math.sqrt((bl.x - j.x) ** 2 + (bl.y - j.y) ** 2); if (d > (corpo ? 0 : 150)) { dx = bl.x - j.x; dy = bl.y - j.y; } }
  if (m.preso) { const q = dx; dx = -dy * m.lado + dx * 0.3; dy = q * m.lado + dy * 0.3; } // encostou num monte: dá a volta
  const mov = dx || dy ? ((Math.round(rumo(dx, dy) / 8) & 31) + 1) : 0; let mira = j.mira, at = 0; const T = C.tiro;
  if (alvo && C.canos.length) { const d = Math.sqrt((alvo.x - j.x) ** 2 + (alvo.y - j.y) ** 2), f = alvo.vx === undefined || T.t === AJUDA ? 0 : Math.min(20, d / T.v) * (0.35 + 0.65 * m.jeito); mira = (rumo(alvo.x + (alvo.vx ?? 0) * f - j.x, alvo.y + (alvo.vy ?? 0) * f - j.y) + Math.round(m.erro * (1 - m.jeito) * 14) + 256) & 255; at = fixo || (p + i * 13) % 50 >= (alvo !== visto ? 26 : manso ? 26 : 22) * (1.1 - m.jeito) ? 1 : 0; } // robô toma fôlego: gente não atira sem parar
  if (T.t === GRUDE && C.canos.length && !alvo) at = 1; return juntar(mov, Math.round(mira / 3) * 3, at);
}
function blocoBom(w, j) { let m = null, n = 1e9; for (const t of w.t) { const d = Math.sqrt((t.x - j.x) ** 2 + (t.y - j.y) ** 2) - t.k * 90 * (j.nv > 3 ? 1 : 0); if (d < n) { n = d; m = t; } } return m; }
void CX; void SY; void alvoPerto;
