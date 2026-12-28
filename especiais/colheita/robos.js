// A cabeça dos tratores-robô. Só olha a partida e devolve uma direção: não está na conta que todos repetem, então pode sortear à vontade.
import { campo } from "./fazendas.js?v=2917761bb5";
import { aberto, DIRS, DX, DZ, MAX, noFim, pedido, SEG, trem, U } from "./motor.js?v=2917761bb5";

/** Do mais calmo ao mais danado: quantas carretinhas junta, quanto liga para o pedido, quanto caça e quanto erra. */
export const NIVEIS = [{ nome: "Calmos", junta: [2, 5], pede: 0, caca: 0, foge: 0, erra: 0.35, lento: 0.65, para: 0.06 }, { nome: "Espertos", junta: [4, 7], pede: 0.7, caca: 0.25, foge: 0.5, erra: 0.3, lento: 0.5, para: 0.035 }, { nome: "Danados", junta: [9, 14], pede: 3, caca: 0.8, foge: 1, erra: 0.02, lento: 0 }];
export const menteNova = (nivel) => ({ nivel, alvo: 0, vai: null, ate: 0, dir: 0, preso: 0, x: 0, z: 0, era: 0, para: 0, caca: -1 });

export function pensar(w, i, m, real) {
  const p = w.p[i], { M } = w, n = M.n, N = NIVEIS[m.nivel], cx = p.x / U, cz = p.z / U, lado = w.cfg.lados[i], un = Math.floor(w.passo / 10); if (!m.alvo) m.alvo = N.junta[0] + Math.floor(real() * (N.junta[1] - N.junta[0] + 1));
  if (m.para > 0) { m.para--; return 0; } if (N.para && real() < N.para) m.para = 6; // o calmo às vezes para e olha a paisagem
  if (real() < N.lento) return m.dir; // demora para mudar de ideia
  if (Math.abs(p.x - m.x) + Math.abs(p.z - m.z) < 60 && m.dir) m.preso++; else m.preso = 0; m.x = p.x; m.z = p.z; if (m.preso > 2) { m.preso = -6; return (m.dir = 1 + Math.floor(real() * DIRS)); } if (m.preso < 0) return m.dir;
  if (!p.n && m.cheio) { m.cheio = false; m.alvo = 0; }
  const casa = (x, z) => (x < 0.5 || z < 0.5 || x >= n - 0.5 || z >= n - 0.5 ? -1 : Math.floor(z) * n + Math.floor(x)), trilho = M.F.trem && trem(w, w.passo + 14), meio = n / 2;
  // o lugar para onde ir, quando há um: celeiro, presa ou lote longe
  let rumo = null, puxa = 0; const resta = w.cfg.dura ? w.cfg.dura - w.passo : 1e9;
  const portas = () => { const k = M.cel.map((_, q) => q).filter((q) => aberto(w, q, lado)); return campo(M, "cel" + k.join(), k.flatMap((q) => { const c = M.cel[q], r = []; for (let a = -3; a < 3; a++) for (let b = -3; b < 3; b++) if (a < -1 || a > 0 || b < -1 || b > 0) r.push([c.x + a, c.z + b]); return r; })); };
  if (p.n) { const d = portas(), longe = d[casa(cx, cz)] ?? 99; if (p.n >= Math.min(MAX, m.alvo) || resta < (longe / 5 + 3) * SEG || (longe < 7 && p.n >= m.alvo * 0.75 && m.nivel)) m.cheio = true; if (m.cheio) { rumo = d; puxa = 6; } }
  let presa = -1; if (!m.cheio && N.caca && p.ps <= w.passo) { let bom = 7.5; for (const [j, a] of w.p.entries()) { if (j === i || w.cfg.lados[j] === lado || a.n < p.n + 3 || a.pr > w.passo + 8 || a.ef[2] > w.passo) continue; for (let k = Math.max(0, Math.floor(a.n * 0.25)); k < a.n; k += 2) { const d = Math.hypot(a.cx[k] / U - cx, a.cz[k] / U - cz); if (d < bom) { bom = d; presa = j; m.px = a.cx[k] / U; m.pz = a.cz[k] / U; } } } if (presa !== m.caca) { m.caca = presa; m.quer = real() < N.caca; } if (!m.quer) presa = -1; }
  const ped = pedido(w), depois = (w.passo % 500) > 380 ? pedido(w, 1) : ped, nota = new Float64Array(DIRS);
  for (let k = 0; k < DIRS; k += 2) {
    const dx = DX[k * 2], dz = DZ[k * 2]; let v = 0, livre = 0;
    for (let q = 1; q <= 9; q++) { const x = cx + dx * q * 0.9, z = cz + dz * q * 0.9, c = casa(x, z); if (c < 0 || M.so[c]) break; livre = q; if (!m.cheio && presa < 0 && M.pl[c] >= 0 && w.g[c] <= un) v += (1 + (M.pl[c] === ped || M.pl[c] === depois ? N.pede : 0) + M.la[c] * 0.6) * (1.3 - q * 0.1); if (trilho && Math.abs(z - meio) < 2 && q < 5) v -= m.nivel ? 9 : 2; }
    if (livre < 3) v -= (3 - livre) * 9; if (rumo) { const q = Math.min(livre, 3), c = casa(cx + dx * q * 0.9, cz + dz * q * 0.9), eu = casa(cx, cz); if (c >= 0) v += (rumo[eu] - rumo[c]) * puxa; }
    if (presa >= 0) { const d = Math.hypot(m.px - cx, m.pz - cz) || 1; v += ((m.px - cx) * dx + (m.pz - cz) * dz) / d * 14; }
    for (const c of w.ch) { const a = c[0] / U - cx, b = c[1] / U - cz, d = Math.hypot(a, b); if (d < 8 && d > 0.2 && p.n < MAX) { const f = (a * dx + b * dz) / d; if (f > 0.9) v += (9 - d) * (m.nivel ? 1.1 : 0.5); } }
    if (N.foge) for (const [j, a] of w.p.entries()) if (j !== i && w.cfg.lados[j] !== lado && a.n && a.n <= p.n) for (let q = 0; q < a.n; q++) { const s = a.cx[q] / U - cx, t = a.cz[q] / U - cz, d = Math.hypot(s, t); if (d < 3.4 && (s * dx + t * dz) / (d || 1) > 0.75) { v -= 12 * N.foge; break; } }
    if (N.foge && p.n > 3) for (const [j, a] of w.p.entries()) if (j !== i && w.cfg.lados[j] !== lado && a.n < p.n) { const s = a.x / U - cx, t = a.z / U - cz, d = Math.hypot(s, t); if (d < 6 && (s * dx + t * dz) / (d || 1) > 0.5) v -= (6 - d) * 2.2 * N.foge; } // quem tem fila menor é perigo
    for (const [q, it] of w.it.entries()) if (it[0] >= 0) { const a = M.sp[q][0] + 0.5 - cx, b = M.sp[q][1] + 0.5 - cz, d = Math.hypot(a, b); if (d < 7 && (a * dx + b * dz) / (d || 1) > 0.92) v += 5; }
    const vira = Math.min((k * 2 - p.d + 64) % 64, (p.d - k * 2 + 64) % 64); v -= vira * 0.09; nota[k] = v;
  }
  let bom = 0; for (let k = 2; k < DIRS; k += 2) if (nota[k] > nota[bom]) bom = k;
  if (!m.cheio && presa < 0 && nota[bom] < 3) { // nada maduro por perto: escolhe um lote longe e vai até lá
    if (!m.vai || w.passo > m.ate) { for (let t = 0; t < 30; t++) { const x = 1 + Math.floor(real() * (n - 2)), z = 1 + Math.floor(real() * (n - 2)), c = z * n + x; if (M.pl[c] >= 0 && w.g[c] <= un && (t > 15 || M.pl[c] === ped || !m.nivel)) { m.vai = campo(M, null, [[x, z]]); m.ate = w.passo + 120; break; } } }
    if (m.vai) { let melhor = 1e9; for (let k = 0; k < DIRS; k += 2) { let c = -1; for (let q = 1; q <= 3; q++) { const x = casa(cx + DX[k * 2] * q * 0.9, cz + DZ[k * 2] * q * 0.9); if (x < 0 || M.so[x]) { c = -1; break; } c = x; } if (c >= 0 && m.vai[c] < melhor) { melhor = m.vai[c]; bom = k; } } if (melhor < 2) m.vai = null; }
  }
  if (real() < N.erra) bom = (bom + (real() < 0.5 ? 2 : DIRS - 2)) % DIRS; return (m.dir = bom + 1);
}
export const correndo = noFim;
