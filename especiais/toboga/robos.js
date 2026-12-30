// Os robôs: veem o que uma pessoa vê e mexem o mesmo dedo. Sem empurrão escondido: a velocidade e o voo deles são os de todo mundo.
import { AGUA, AR, daqui, DESCE, janelas, jatoLigado, melhorNoAr, mira, patoEm, RETO } from "./motor.js?v=54c78d4f9d";
import { BOIA, JATO, MOLA, PAD, PATO } from "./percursos.js?v=54c78d4f9d";

/** `jeito`: de 0 (atrapalhado) a 1 (esperto). */
export const menteNova = (jeito = 0.6) => ({ jeito, jan: -1, quer: false, no: RETO, olha: 0, desvio: 0 });
const lim = (v, a, b) => (v < a ? a : v > b ? b : v);

export function pensar(w, i, m, real) {
  const j = w.j[i], { P } = w, jeito = m.jeito;
  if (j.m === AR) {
    if (w.passo < m.olha && j.ar > 1) return m.no; m.olha = w.passo + 6 + Math.floor((1 - jeito) * 14 + real() * 5); // quanto pior, mais tempo entre uma olhada e outra
    if (real() < 0.3 * (1 - jeito)) return (m.no = Math.floor(real() * 9)); const b = melhorNoAr(P, j, 2); if (b < 0) return (m.no = RETO); return (m.no = real() < jeito || mira(P, j, m.no).r !== 1 ? b : m.no);
  }
  if (j.m !== AGUA || w.fimEm) return RETO; m.olha = 0; m.no = RETO;
  const js = janelas(P), k = js.findIndex((q) => j.s >= q[0] && j.s < q[1] - 1); if (k !== m.jan) { m.jan = k; m.quer = k >= 0 && real() < 0.12 + jeito * 0.4; }
  if (m.quer && !j.firme) return js[k][2] > 0 ? 8 : 0;
  const frente = Math.min(P.n - 1, Math.floor(j.s) + 7); let alvo = lim(P.kp[frente] * 16, -1.3, 1.3) * jeito; if (w.passo % 45 < 3) m.desvio = (real() * 2 - 1) * (1.3 - jeito);
  alvo += m.desvio;
  for (let q = daqui(w, j.s + 1); q < w.coisas.length; q++) {
    const o = w.coisas[q], d = o[1] - j.s; if (d > 10 + jeito * 14) break; if (o[0] === PAD) { alvo = o[2] + m.desvio * 0.6; break; } if (o[0] === JATO) { if (d < 6 && jatoLigado(o, w.passo)) alvo = -o[2] * 1.2; continue; }
    if (o[0] === MOLA) { if (jeito < 0.45) alvo = 1.9; break; } const u = o[0] === PATO ? patoEm(o, w.passo + (d / j.v) * 30) : o[2]; if (Math.abs(alvo - u) < 1.7) alvo = u > 0 ? u - 1.9 : u + 1.9; if (o[0] === BOIA || o[0] === PATO) break;
  }
  // empurra quem está do lado, se der
  if (real() < 0.05 + jeito * 0.1) for (const o of w.j) if (o !== j && o.m === AGUA && Math.abs(o.s - j.s) < 1.3 && Math.abs(o.u - j.u) < 2.2) { alvo = o.u + (o.u > j.u ? 1.5 : -1.5); break; }
  return RETO + lim(Math.round(lim(alvo, -2.4, 2.4) / 1.07), -3, 3);
}
void DESCE;
