// A cabeça dos robôs das Cobrinhas (e da cobra gigante). Só roda na sala: o que sai daqui é uma virada igual à de uma pessoa.
                                              
import { dirDe, DIRS, FUJONA, livre, mundoDe, podeCorrer, rabo, raioDe, solta, U } from "../../../especiais/cobrinhas/motor.js?v=76cacd76d3";

                                                                                           
export const menteNova = ()        => ({ d: -1, corre: false, vaga: 0, caca: -1, ate: 0 });
const SET = 32, COS = Array.from({ length: SET }, (_, i) => Math.cos((i * 2 * Math.PI) / SET)), SEN = Array.from({ length: SET }, (_, i) => Math.sin((i * 2 * Math.PI) / SET));

/** O código da virada (direção, +128 correndo), ou null para seguir como está. `arte` de 0 a 1: quanto enxerga longe, corre e persegue. */
export function pensar(v     , i        , m       , s         , arte        )                {
  const p = v.p[i], n = v.passo, { modo, lados, giga } = v.cfg, w = mundoDe(v); if (!p.vivo) { m.d = -1; m.caca = -1; return null; }
  const mata = v.cfg.renasce === false; // sem outra vida: repara mais, já anda desviando antes de a calma da largada acabar, e persegue menos
  if (!p.giga && s.real() > (mata ? 0.8 : 0.62) + arte * 0.5) return null; // distração de gente: o robô mais novo demora a reparar
  const olho = (p.giga ? 6 : 4.5 + arte * 4) * U, perto = new Float64Array(SET).fill(olho), eu = raioDe(p);
  // 1. O que há em volta: corpos, muros e beirada, por setor.
  const marca = (dx        , dy        , larg        ) => {
    const d = Math.hypot(dx, dy); if (d > olho + larg) return;
    const c = Math.atan2(dy, dx) * SET / (2 * Math.PI), abre = Math.max(0.5, Math.asin(Math.min(1, larg / Math.max(larg, d))) * SET / (2 * Math.PI)), livreAte = Math.max(0, d - larg);
    for (let q = Math.ceil(c - abre); q <= c + abre; q++) { const z = ((q % SET) + SET) % SET; if (livreAte < perto[z]) perto[z] = livreAte; }
  };
  if (!solta(p, n + (mata ? 50 : 12))) for (const [j, o] of v.p.entries()) {
    if (j === i || !o.vivo || lados[j] === lados[i] || solta(o, n + (mata ? 50 : 8))) continue;
    const larg = (eu + raioDe(o)) * 0.95;
    for (let c = o.ini + (o.giga ? 16 : 0); c < o.bx.length;) { const dx = o.bx[c] - p.x, dy = o.by[c] - p.y, d = Math.hypot(dx, dy); if (d < olho + larg) { marca(dx, dy, larg); c += 2; } else c += o.sal.length ? 3 : Math.max(2, Math.floor((d - olho - larg) / 50)); }
    if (arte > 0.2 || p.giga) for (let k = 2; k <= 6; k += 2) marca(o.x + COS[o.dir >> 2] * 40 * k - p.x, o.y + SEN[o.dir >> 2] * 40 * k - p.y, larg); // para onde a cabeça dele vai
  }
  for (let q = 0; q < SET; q++) for (let d = U; d < perto[q] && d <= 4 * U; d += U) if (!livre(v, p.x + COS[q] * d, p.y + SEN[q] * d, eu * 0.8)) { perto[q] = d + U * 0.7; break; }
  // Satisfeito: robô bem maior que a melhor pessoa para de procurar comida e de perseguir, e só passeia. Cada um tem a sua folga, para a tabela ficar misturada.
  let melhorPessoa = 0; for (let j = 0; j < v.cfg.gente; j++) melhorPessoa = Math.max(melhorPessoa, v.p[j].m);
  const cheio = !p.giga && i >= v.cfg.gente && p.m > Math.max(22, melhorPessoa * (0.55 + (i % 4) * 0.25));
  // 2. Para onde quero ir.
  let ax = 0, ay = 0, peso = 0, corre = false; const quer = (x        , y        , k        ) => { if (k > peso) { ax = x; ay = y; peso = k; } }, dd = (x        , y        ) => Math.hypot(x - p.x, y - p.y);
  if (p.giga) {
    let d = 1e9; for (const [j, o] of v.p.entries()) if (o.vivo && !solta(o, n)) { const q = dd(o.x, o.y) * (j < v.cfg.gente ? 0.8 : 1); if (q < d) { d = q; quer(o.x + COS[o.dir >> 2] * 3 * U, o.y + SEN[o.dir >> 2] * 3 * U, 1); } }
    corre = n % 200 < 24 && d < 9 * U;
  } else {
    if (p.leva) quer(w.bases[lados[i]].x, w.bases[lados[i]].y, 9);
    else if (modo === 2) {
      const ladrao = v.frutas[lados[i]], bobo = i % 3 === 2;
      if (ladrao >= 0 && (bobo || dd(v.p[ladrao].x, v.p[ladrao].y) < 12 * U)) { const o = v.p[ladrao]; quer(o.x + COS[o.dir >> 2] * 4 * U, o.y + SEN[o.dir >> 2] * 4 * U, 5); corre = arte > 0.4; }
      else if (!bobo && p.m > 18 && v.frutas[1 - lados[i]] < 0) quer(w.bases[1 - lados[i]].x, w.bases[1 - lados[i]].y, 3);
    }
    if (modo === 4 && p.m > 14 && n >= p.morde) { const g = v.p[giga], r = rabo(g); if (g.vivo) { const d = dd(g.bx[r], g.by[r]); quer(g.bx[r], g.by[r], d < 14 * U ? 4 : 1.5); corre = arte > 0.5 && d < 7 * U; } }
    if (peso < 3 && !cheio) {
      for (const it of v.itens) { const d = dd(it.x, it.y); if (d < 10 * U) quer(it.x, it.y, (it.t === FUJONA ? 3 : 2.6) * U / Math.max(U, d) * 3); }
      const passo = v.cx.length > 300 ? 2 : 1;
      for (let q = (n + i) % passo; q < v.cx.length; q += passo) { const dx = v.cx[q] - p.x, dy = v.cy[q] - p.y, d = Math.abs(dx) + Math.abs(dy); if (d < 9 * U && d > U * 0.6) { const t = v.ct[q], k = ((t === 0 || t === 3 ? 1 : t === 2 ? 6 : 3) * U) / d; if (k > peso) { const g = ((Math.atan2(dy, dx) * DIRS) / 6.2832 - p.dir + 640) & 127; if (d > 2 * U || g < 30 || g > 98) quer(v.cx[q], v.cy[q], k); } } }
    }
    // perseguir: passar na frente de quem está perto
    if (modo !== 4 && modo !== 2 && !v.cfg.manso && !cheio) {
      if (m.caca < 0 && n > m.ate && s.real() < arte * (mata ? 0.012 : 0.05)) for (const j of s.embaralhar([...v.p.keys()])            ) { const o = v.p[j]; if (o.vivo && lados[j] !== lados[i] && !o.facil && !solta(o, n + 20) && dd(o.x, o.y) < (4 + arte * 5) * U && p.m > 24) { m.caca = j; m.ate = n + 60; break; } }
      if (m.caca >= 0) { const o = v.p[m.caca]; if (n > m.ate || !o.vivo) { m.caca = -1; m.ate = n + 260; } else { quer(o.x + COS[o.dir >> 2] * 4.5 * U, o.y + SEN[o.dir >> 2] * 4.5 * U, 50); corre = p.m > 20 && dd(o.x, o.y) > 1.5 * U; } }
    }
  }
  if (!peso) { if (n > m.vaga) m.vaga = n + 60; const R = w.R * 0.5; quer(w.R + COS[(i * 7 + ((n / 90) | 0) * 5) % SET] * R, w.R + SEN[(i * 7 + ((n / 90) | 0) * 5) % SET] * R, 1); }
  // 3. O setor que junta vontade e espaço.
  const g = Math.atan2(ay - p.y, ax - p.x), atual = p.dir >> 2, alvoD = Math.hypot(ax - p.x, ay - p.y); let melhor = atual, nota = -1e9;
  for (let q = 0; q < SET; q++) {
    const a = (q * 2 * Math.PI) / SET, vira = Math.min((q - atual) & 31, (atual - q) & 31) / 16;
    // Virar para trás leva tempo: conta o espaço que há no caminho da curva.
    const meio = perto[(atual + Math.round((((q - atual + 48) & 31) - 16) / 2)) & 31], espaco = Math.min(perto[q], vira > 0.4 ? meio * 1.4 : 1e9), basta = Math.min(1, espaco / Math.min(olho, Math.max(4 * U, Math.min(alvoD, olho))));
    const k = Math.cos(a - g) * 1.1 + basta * (mata ? 4 : 3.2) - vira * 0.35 - (espaco < (mata ? 2.2 : 1.6) * U ? 3 : 0);
    if (k > nota) { nota = k; melhor = q; }
  }
  if (perto[atual] < 1.6 * U && arte > 0.6 && perto[melhor] > 3 * U) corre = false;
  const d = melhor === Math.round((g * SET) / (2 * Math.PI) + SET) % SET ? dirDe(ax - p.x || 1, ay - p.y) : melhor * 4, vai = corre && podeCorrer(p, n) && perto[melhor] > 2.5 * U, difere = m.d < 0 ? 99 : Math.min((d - m.d) & 127, (m.d - d) & 127);
  if (difere < 4 && vai === m.corre) return null;
  m.d = d; m.corre = vai; return d + (vai ? 128 : 0);
}
