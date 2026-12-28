// A cabeça dos robôs da mesa (e de quem caiu da rede). Só olha o mar e aperta os mesmos botões que uma pessoa.
import { ANCORA, DIRS, DX, DZ, ESCOLHE } from "./conta.js?v=e68027fb61";
import { ARIETE, BARCO, CANHAO, desvia, escala, PIRATA, POLVO, soma } from "./motor.js?v=e68027fb61";

const GOSTO = [[3, 2, 1.4, 2, 1, 1], [1.6, 3, 2.4, 2, 1, 0.8], [2, 1, 2, 1.6, 1.6, 2.4], [2.4, 1, 1, 3, 2, 1]];
/** jeito: de 0 (distraído) a 1 (esperto). */
export const menteNova = (jeito = 0.5, gosto = 0) => ({ jeito, gosto: GOSTO[gosto % 4], c: 0, pensa: 0, alvo: null, foge: 0, abre: 0, op: "" });
const direcao = (dx, dz) => { let m = 1, md = -9; for (let d = 1; d <= DIRS; d++) { const v = DX[d] * dx + DZ[d] * dz; if (v > md) { md = v; m = d; } } return m; };

/** Devolve o código do que apertar agora: direção com ou sem âncora, ou a escolha de uma peça. real(): sorteio de 0 a 1. */
export function pensar(w, i, m, real) {
  const j = w.j[i]; if (!j.v) return m.c;
  if (j.op.length) { const k = j.op.join() + j.pe.length + j.cx; if (m.op !== k) { m.op = k; m.abre = w.passo + 20 + Math.floor(real() * 50); } else if (w.passo >= m.abre) { let b = j.op[0], q = -1; for (const t of j.op) { const v = m.gosto[t] * (0.4 + real()) * (t === CANHAO && !soma(j, CANHAO) ? 3 : 1); if (v > q) { q = v; b = t; } } m.op = ""; return ESCOLHE + b; } }
  if (w.passo < m.pensa) return m.c; m.pensa = w.passo + 5 + Math.floor((1 - m.jeito) * 12);
  const e = escala(j), forca = soma(j, CANHAO) + soma(j, ARIETE) * 1.2; let mx = 0, mz = 0, nota = 0, fx = 0, fz = 0, medo = 0;
  const quer = (x, z, v, a = 0) => { const dx = x - j.x, dz = z - j.z, d = Math.sqrt(dx * dx + dz * dz) + 0.5, n = v / (d + a); if (n > nota) { nota = n; mx = dx; mz = dz; } };
  if (j.pe.length < 3) for (const c of w.x) if (c.em <= w.passo) quer(c.x, c.z, (c.q ? 2 : 1) * (0.8 + 0.4 * ((c.x * 7 + i * 3) % 1 + 1) / 2), 2);
  for (const s of w.s) if (s.de !== i || s.li < w.passo + 20) quer(s.x, s.z, 1.3 + s.n * 0.3, 2);
  for (let a = 0; a < w.j.length; a++) {
    const o = w.j[a]; if (a === i || !o.v || (w.cfg.lados[a] !== undefined && w.cfg.lados[a] === w.cfg.lados[i])) continue; const dx = o.x - j.x, dz = o.z - j.z, d = Math.sqrt(dx * dx + dz * dz) || 1, dele = soma(o, CANHAO) + soma(o, ARIETE) * 1.2;
    if (o.t === BARCO) { if (forca > 0) quer(o.x, o.z, 1.6, 4); continue; }
    if (d < 11 && (dele > forca * 1.35 + 0.8 || j.vi < 4) && (o.t !== PIRATA || o.ba === i)) { const f = (11 - d) * (0.5 + dele * 0.15); fx -= (dx / d) * f; fz -= (dz / d) * f; medo = Math.max(medo, f); }
    else if (forca >= 2 && dele <= forca * 0.9 && o.t !== PIRATA && o.es <= w.passo) quer(o.x + o.vx * 20, o.z + o.vz * 20, ((o.fac ? 0.25 : 0.7) + m.jeito * 0.5 + Math.min(1, o.tam * 0.05)) * (o.tam <= 2 ? 0.35 : 1), 3);
  }
  if (w.ac?.t === POLVO) { const dx = w.ac.x - j.x, dz = w.ac.z - j.z, d = Math.sqrt(dx * dx + dz * dz) || 1; if (d < 8 && forca < 4) { fx -= (dx / d) * 4; fz -= (dz / d) * 4; medo = Math.max(medo, 2); } for (const t of w.ac.te) { const ex = j.x - t[0], ez = j.z - t[1], q = Math.sqrt(ex * ex + ez * ez) || 1; if (q < 3.5) { fx += (ex / q) * 5; fz += (ez / q) * 5; medo = 5; } } }
  if (!nota) { mx = -j.x; mz = -j.z; } let l = Math.sqrt(mx * mx + mz * mz) || 1, dx = mx / l, dz = mz / l; if (medo > 1.2 * (1.4 - m.jeito)) { l = Math.sqrt(fx * fx + fz * fz) || 1; dx = fx / l + dx * 0.35; dz = fz / l + dz * 0.35; }
  if (real() > 0.6 + m.jeito * 0.4) { const g = (real() - 0.5) * 1.2; dx += -dz * g; dz += dx * g; } const f = desvia(w, j, dx, dz), frente = f[0] * j.fx + f[1] * j.fz; let c = direcao(f[0], f[1]);
  if (m.jeito > 0.35 && frente < -0.25 && !(m.c & ANCORA && j.an > 24) && l < 9 * e) c |= ANCORA; return (m.c = c);
}
