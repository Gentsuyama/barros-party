// A cabeça dos robôs do Buraco Comilão. Só roda na sala: o que sai daqui é uma virada igual à de uma pessoa, e é ela que vai para os aparelhos.
                                              
import { CABE, cela, DIRS, lugarDe, maior, PARADO, raioDe, valor } from "../../../especiais/buraco/motor.js?v=76cacd76d3";

                                                                                                       
export const menteNova = ()        => ({ alvo: null, ate: 0, caca: null, mansa: 0 });
export const rumo = (dx        , dy        ) => (Math.round((Math.atan2(dy, dx) * DIRS) / (2 * Math.PI)) + DIRS) % DIRS;

/** `distraido`: quantas vezes, em vez da melhor comida, dá uma volta sem rumo.
    Para onde ir agora, ou null para seguir como está. `coragem` de 0 a 1: escolhe melhor a comida e persegue mais. */
export function pensar(v     , i        , m       , s         , coragem = 0.5, distraido = 0)                {
  const q = v.p[i]; if (!q.vivo) { m.alvo = null; m.caca = null; return null; }
  const mata = v.renasce === false, R = raioDe(v, q), mapa = v.mapa; let foge                          = null;
  if (!v.manso) {
    let perto = 1e9; const longe = mata ? 24 + R * 3 : 8 + R * 2, vontade = mata ? (v.passo < 400 ? 0 : 0.35) : 0.12; // no mata-mata, os primeiros 20 segundos são para crescer; depois, a caça
    for (const [j, o] of v.p.entries()) {
      if (j === i || !o.vivo || v.lados[j] === v.lados[i]) continue;
      const Ro = raioDe(v, o), d = Math.hypot(o.x - q.x, o.y - q.y);
      if (Ro > R * maior(v) && v.passo > q.prot - 10 && d < Ro + 4 + coragem * 3 && d < perto) { perto = d; foge = [q.x * 2 - o.x, q.y * 2 - o.y]; }
      else if (m.caca === null && R > Ro * (maior(v) + (mata ? 0 : 0.05)) && v.passo > m.mansa && v.passo > o.prot && d < longe && s.real() < coragem * vontade) { m.caca = j; m.ate = v.passo + (mata ? 160 : 60); m.mansa = v.passo + (mata ? 200 : 240); }
    }
  }
  if (foge) { m.alvo = null; m.caca = null; const l = v.meia - 2; return troca(q, rumo(Math.max(-l, Math.min(l, foge[0])) - q.x, Math.max(-l, Math.min(l, foge[1])) - q.y)); }
  if (m.caca !== null) { const o = v.p[m.caca]; if (!o.vivo || v.passo > m.ate || R < raioDe(v, o) * maior(v)) m.caca = null; else return troca(q, rumo(o.x + o.vx * 6 - q.x, o.y + o.vy * 6 - q.y)); }
  for (const it of v.itens) if (Math.hypot(it.x - q.x, it.y - q.y) < 9 + R) return troca(q, rumo(it.x - q.x, it.y - q.y));
  if (!m.alvo || v.passo > m.ate || Math.hypot(m.alvo[0] - q.x, m.alvo[1] - q.y) < R * 0.5) {
    // A melhor mordida por perto: vale o que dá em pontos, dividido pelo caminho. Longe demais, olha o mapa todo.
    let bom = 0; m.alvo = null;
    if (s.real() < distraido) { const a = s.real() * 2 * Math.PI, l = v.meia - 3; m.alvo = [Math.max(-l, Math.min(l, q.x + Math.cos(a) * (6 + R * 2))), Math.max(-l, Math.min(l, q.y + Math.sin(a) * (6 + R * 2)))]; m.ate = v.passo + 24; return troca(q, rumo(m.alvo[0] - q.x, m.alvo[1] - q.y)); } // passeia à toa, como gente
    for (const longe of [R * 2 + 9, R * 2 + 30, 400]) {
      const x0 = cela(mapa, q.x - longe), x1 = cela(mapa, q.x + longe), y0 = cela(mapa, q.y - longe), y1 = cela(mapa, q.y + longe);
      for (let b = y0; b <= y1; b++) for (let a = x0; a <= x1; a++) { let soma = 0, bx = 0, by = 0, bv = 0; for (const o of mapa.celas[b * mapa.lado + a]) { const r = mapa.R[mapa.t[o]]; if (v.foi[o] || r > R * CABE) continue; const g = valor(r), d = Math.hypot(mapa.x[o] - q.x, mapa.y[o] - q.y), w = g / (d + 2); soma += g; if (w > bv) { bv = w; bx = mapa.x[o]; by = mapa.y[o]; } }
        const w = (bv + (soma * 0.25) / (Math.hypot(bx - q.x, by - q.y) + 4)) * (1 + (s.real() - 0.5) * (1.4 - coragem)); if (bv && w > bom) { bom = w; m.alvo = [bx, by]; } }
      if (m.alvo) break;
    }
    if (!m.alvo) for (let k = 0; k < mapa.mv.length; k++) if (!v.foi[mapa.mv[k].o] && mapa.R[mapa.t[mapa.mv[k].o]] <= R * CABE) { const l = lugarDe(mapa, k, v.passo + 10)       ; if (Math.abs(l.x) < v.meia && Math.abs(l.y) < v.meia) { m.alvo = [l.x, l.y]; break; } }
    m.ate = v.passo + (m.alvo ? 40 : 10);
    if (!m.alvo) m.alvo = [(s.real() - 0.5) * v.meia, (s.real() - 0.5) * v.meia];
  }
  return troca(q, rumo(m.alvo[0] - q.x, m.alvo[1] - q.y));
}
const troca = (q     , d        ) => { const dif = q.quer === PARADO ? 99 : Math.min((d - q.quer) & (DIRS - 1), (q.quer - d) & (DIRS - 1)); return dif < 2 ? null : d; };
