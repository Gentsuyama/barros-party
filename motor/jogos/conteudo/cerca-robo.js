// A cabeça dos robôs do Cerca Tudo. Só roda na sala: o que sai daqui é uma virada igual à de uma pessoa, e é ela que vai para os aparelhos.
                                              
import { casa, DIRS, mover } from "../../../especiais/cerca-motor.js?v=33adc944dd";

                                                                                                   
export const menteNova = ()        => ({ plano: [], caca: null, ate: 0, mansa: 0 });
const rumo = (dx        , dy        ) => (Math.round((Math.atan2(dy, dx) * DIRS) / (2 * Math.PI)) + DIRS) % DIRS;

/** Para onde virar agora, ou null para seguir reto. `coragem` de 0 a 1: o quanto se arrisca e persegue. */
export function pensar(v     , i        , m       , s         , coragem = 0.5)                {
  const p = v.p[i], n         = v.n, lado = v.lados[i], meu = lado + 1;
  if (!p.vivo) { m.plano = []; m.caca = null; return null; }
  const x = p.x >> 8, y = p.y >> 8, dentro = v.dono[casa(v, p)] === meu;
  const rivais = v.p.map((q     , j        ) => ({ q, j, x: q.x >> 8, y: q.y >> 8 })).filter((r     ) => r.q.vivo && v.lados[r.j] !== lado);
  // A casa mais perto do próprio terreno.
  let volta                   = [x, y], longe = 1e9;
  if (!dentro) for (let c = 0; c < n * n; c++) if (v.dono[c] === meu) { const d = Math.abs((c % n) - x) + Math.abs(((c / n) | 0) - y); if (d < longe) { longe = d; volta = [c % n, (c / n) | 0]; } }
  let alvo                          = null;
  if (p.trilha.length) { // alguém chega no meu rastro antes de eu chegar em casa?
    let perigo = 1e9;
    for (const r of rivais) for (let k = 0; k < p.trilha.length; k += 2) { const c = p.trilha[k], d = Math.abs((c % n) - r.x) + Math.abs(((c / n) | 0) - r.y); if (d < perigo) perigo = d; }
    if (perigo < longe * (1.6 - coragem * 0.7) + 2 || p.trilha.length > 26 + coragem * 40) { alvo = volta; m.plano = []; m.caca = null; }
  }
  if (!alvo && !v.facil) { // um rastro dando sopa (no Fácil o robô só corta se passar por cima sem querer)
    if (m.caca === null && v.passo > m.mansa && s.real() < 0.05 + coragem * 0.12) for (const r of s.embaralhar(rivais)         ) {
      if (r.q.trilha.length < 5 || v.passo < r.q.prot) continue;
      const c = r.q.trilha[r.q.trilha.length >> 1], d = Math.abs((c % n) - x) + Math.abs(((c / n) | 0) - y);
      if (d < 6 + coragem * 8) { m.caca = r.j; m.ate = v.passo + 50; m.mansa = v.passo + 200; break; }
    }
    if (m.caca !== null) {
      const t           = v.p[m.caca].trilha;
      if (!t.length || v.passo > m.ate) m.caca = null;
      else { let perto = 1e9; for (const c of t) { const d = Math.abs((c % n) - x) + Math.abs(((c / n) | 0) - y); if (d < perto) { perto = d; alvo = [c % n, (c / n) | 0]; } } }
    }
  }
  if (!alvo) {
    while (m.plano.length && Math.hypot(m.plano[0][0] - x, m.plano[0][1] - y) < 1.6) m.plano.shift();
    if (!m.plano.length) {
      if (!dentro) m.plano = [volta];
      else { // escolhe uma volta: sai, anda de lado e retorna. Vale mais a que cerca mais chão que não é meu.
        let melhor = -1e9;
        for (let k = 0; k < 10; k++) {
          const a = s.real() * 2 * Math.PI, dx = Math.cos(a), dy = Math.sin(a), g = s.real() < 0.5 ? 1 : -1, comp = 4 + s.real() * (4 + coragem * 8), larg = 4 + s.real() * (4 + coragem * 7);
          let bx = x, by = y; for (let z = 0; z < 40; z++) { const c = Math.round(by) * n + Math.round(bx); if (bx < 1 || by < 1 || bx > n - 2 || by > n - 2 || v.dono[c] !== meu) break; bx += dx; by += dy; }
          const pr = (q        ) => Math.max(0, Math.min(n - 1, Math.round(q)));
          const A                   = [pr(bx + dx * comp), pr(by + dy * comp)], B                   = [pr(A[0] - dy * larg * g), pr(A[1] + dx * larg * g)];
          let nota = -Math.hypot(bx - x, by - y) * 0.6;
          for (let q = 0; q < 14; q++) { const u = s.real() * comp, w = s.real() * larg, c = pr(by + dy * u + dx * w * g) * n + pr(bx + dx * u - dy * w * g); nota += v.dono[c] === meu ? -1 : v.dono[c] ? 1.6 : 1; }
          for (const r of rivais) { const d = Math.hypot(r.x - A[0], r.y - A[1]); if (d < 9) nota -= (9 - d) * (1.6 - coragem); }
          if (nota > melhor) { melhor = nota; m.plano = [A, B]; }
        }
      }
    }
    alvo = m.plano[0] ?? volta;
  }
  let d = rumo(alvo[0] - x || (dentro ? 1 : 0), alvo[1] - y);
  const mata = v.renasce === false; // sem outra vida, olha mais longe e conta que a virada só vale daqui a 3 passos
  if (!v.facil && p.trilha.length > (mata ? 4 : 10)) { // não pisar no próprio rastro: experimenta a virada de verdade, alguns passos à frente
    const meuBit = 1 << i, novo = new Set(p.trilha.slice(mata ? -4 : -10)), frente = mata ? 34 : 14;
    const folga = (quer        ) => { const q = { ...p }, pisei = new Set        (); for (let z = 0; z < frente; z++) { if (z >= (mata ? 3 : 0)) q.quer = quer; for (const c of mover(v, q)) { if (v.dono[c] === meu) return 99; if (mata && pisei.has(c)) return z; pisei.add(c); if (v.rastro[c] & meuBit && !novo.has(c)) return z; } } return 99; };
    let boa = -1, desvio = d;
    for (const k of [0, 5, -5, 10, -10, 16, -16, 22, -22, 28, ...(mata ? [-28, 32] : [])]) { const q = (d + k + DIRS) % DIRS, f = folga(q); if (f > boa) { boa = f; desvio = q; } if (f === 99) break; }
    d = desvio;
  }
  return d === p.quer ? null : d;
}
