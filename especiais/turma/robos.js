// O que um robô faria: junta ajudantes, briga com turma do tamanho dele, foge da grande e se esconde atrás de muro. Quem chama sorteia (rnd de 0 a 1).
import { rumo } from "./conta.js?v=e68027fb61";
import { abrigo, amigo, CHEFAO, raioTurma, tapado, teto, vidaCheia } from "./motor.js?v=e68027fb61";
import { GELECAO, GOSMINHA } from "./tipos.js?v=e68027fb61";
export const menteNova = (jeito) => ({ jeito, era: -1, pensa: 0, x: 0, y: 0, rota: [], faz: "", lado: 1, preso: 0, px: 0, py: 0, olha: 0 });
const N = 40, mapas = new WeakMap(); // casas de 40 para achar caminho pelas ruas e portas
function chaoDe(m) { let g = mapas.get(m); if (g) return g; const n = Math.ceil(m.L / N), a = new Uint8Array(n * n); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) a[y * n + x] = m.livre(x * N + N / 2, y * N + N / 2, 21) ? 1 : 0; mapas.set(m, g = { n, a }); return g; }
/** Caminho por largura, do começo ao fim: volta os pontos onde vira. */
export function caminho(m, x, y, X, Y) {
  const { n, a } = chaoDe(m), c = (v) => Math.max(0, Math.min(n - 1, Math.floor(v / N))), livre = (u, v) => { if (a[v * n + u]) return v * n + u; for (let r = 1; r < 5; r++) for (let q = -r; q <= r; q++) for (const [i, j] of [[u + q, v - r], [u + q, v + r], [u - r, v + q], [u + r, v + q]]) if (i >= 0 && j >= 0 && i < n && j < n && a[j * n + i]) return j * n + i; return -1; };
  const de = livre(c(x), c(y)), ate = livre(c(X), c(Y)); if (de < 0 || ate < 0) return []; const veio = new Int32Array(n * n).fill(-1), fila = [ate]; veio[ate] = ate;
  for (let k = 0; k < fila.length && veio[de] < 0; k++) { const p = fila[k], u = p % n, v = (p - u) / n, l = u > 0 && a[p - 1], r = u < n - 1 && a[p + 1], t = v > 0 && a[p - n], b = v < n - 1 && a[p + n]; const vai = (q) => { if (a[q] && veio[q] < 0) { veio[q] = p; fila.push(q); } }; if (l) vai(p - 1); if (r) vai(p + 1); if (t) vai(p - n); if (b) vai(p + n); if (l && t) vai(p - n - 1); if (r && t) vai(p - n + 1); if (l && b) vai(p + n - 1); if (r && b) vai(p + n + 1); }
  if (veio[de] < 0) return []; const r = []; for (let p = de, k = 0; p !== ate && k < 400; k++) { p = veio[p]; r.push([(p % n) * N + N / 2, Math.floor(p / n) * N + N / 2]); } return r;
}
const forca = (w, i) => { let s = 0; for (const u of w.u) if (u.o === i && !u.e) s += 0.5 + 0.5 * (u.hp / vidaCheia(w, u)); return s * (w.j[i].for > w.passo ? 1.4 : 1); };

/** Volta para onde andar: 0 parado, 1 a 32. */
export function pensar(w, i, m, rnd) {
  const j = w.j[i], p = w.passo, manso = w.cfg.manso; if (!j.vivo) { m.pensa = 0; return 0; }
  if (p >= m.pensa) {
    m.pensa = p + 14 + Math.floor(rnd() * 22 * (1.2 - m.jeito)); if (rnd() < 0.3) m.lado = -m.lado; const minha = forca(w, i); let rival = -1, dr = 1e9;
    for (let k = 0; k < w.j.length; k++) { const o = w.j[k]; if (k === i || !o.vivo || amigo(w, i, k) || k === w.cfg.giga) continue; const d = Math.sqrt((o.x - j.x) ** 2 + (o.y - j.y) ** 2) + (k < w.cfg.gente ? (manso ? 220 : 60) : 0); if (d < dr) { dr = d; rival = k; } }
    const sua = rival >= 0 ? forca(w, rival) : 0; let alvo = null; m.faz = "";
    if (w.cfg.modo === CHEFAO) { let q = 1e9; for (const u of w.u) if (!u.e && (u.k === GOSMINHA || u.k === GELECAO)) { const d = Math.sqrt((u.x - j.x) ** 2 + (u.y - j.y) ** 2) + (u.k === GELECAO ? 60 : 0); if (d < q) { q = d; alvo = u; } } if (j.n >= 4 && alvo) { m.faz = "chefe"; if (w.alvo[2] && (w.alvo[0] - j.x) ** 2 + (w.alvo[1] - j.y) ** 2 < 170 * 170) { m.faz = "foge"; alvo = { x: j.x * 2 - w.alvo[0] + (rnd() - 0.5) * 60, y: j.y * 2 - w.alvo[1] + (rnd() - 0.5) * 60 }; } } else alvo = null; }
    else if (rival >= 0 && dr < 330 && sua > minha * (1.15 + m.jeito * 0.3)) { m.faz = "foge"; const o = w.j[rival], c = w.L / 2; alvo = { x: Math.max(60, Math.min(w.L - 60, j.x + ((j.x - o.x) / dr) * 420 + (c - j.x) * 0.25)), y: Math.max(60, Math.min(w.L - 60, j.y + ((j.y - o.y) / dr) * 420 + (c - j.y) * 0.25)) }; }
    else if (rival >= 0 && dr < (manso ? 300 : 460) && minha > sua * 0.85 && j.n >= 3) { m.faz = "briga"; alvo = w.j[rival]; }
    if (!alvo) { // o que vale mais por perto: grudado, ajudante, bônus
      let nota = 1e9; const ver = (o, extra) => { const d = Math.sqrt((o.x - j.x) ** 2 + (o.y - j.y) ** 2) * (0.8 + rnd() * 0.4) + extra; if (d < nota) { nota = d; alvo = o; } };
      if (j.n < teto(w)) for (const u of w.u) if (u.e === 1 ? (u.t - p) * 8 > Math.abs(u.x - j.x) + Math.abs(u.y - j.y) : u.o < 0) ver(u, u.e === 1 ? -160 : 0); for (const b of w.q) ver(b, 60); m.faz = "junta";
      if (j.n >= 6 && rival >= 0 && minha > sua && nota > 260) { alvo = w.j[rival]; m.faz = "caca"; }
    }
    m.olha = alvo && m.faz !== "junta" ? alvo : null; if (!alvo) { m.rota = []; m.faz = ""; } else { m.x = alvo.x; m.y = alvo.y; m.rota = caminho(w.m, j.x, j.y, alvo.x, alvo.y); }
    m.preso = Math.abs(j.x - m.px) + Math.abs(j.y - m.py) < 12 && m.era > 0 ? m.preso + 1 : 0; m.px = j.x; m.py = j.y;
  }
  let dx = 0, dy = 0; const d = Math.sqrt((m.x - j.x) ** 2 + (m.y - j.y) ** 2);
  if ((m.faz === "briga" || m.faz === "chefe" || m.faz === "caca") && d < (m.faz === "chefe" ? 215 : 205) && !tapado(w, j.x, j.y, m.x, m.y)) { // na distância certa: para e joga; os espertos dançam de lado, a não ser atrás de um muro
    if (abrigo(w, j.x, j.y) >= 0 || (p + i * 17) % 60 > 18 + m.jeito * 26) return 0; dx = -(m.y - j.y) * m.lado; dy = (m.x - j.x) * m.lado; if (d < 120 && m.faz !== "chefe") { dx -= (m.x - j.x) * 0.8; dy -= (m.y - j.y) * 0.8; }
  } else {
    while (m.rota.length && (m.rota[0][0] - j.x) ** 2 + (m.rota[0][1] - j.y) ** 2 < 34 * 34) m.rota.shift(); const q = m.rota.length > 1 ? m.rota[0] : [m.x, m.y]; dx = q[0] - j.x; dy = q[1] - j.y; if (!m.rota.length && d < raioTurma(j.n) * 0.5) return 0;
  }
  if (m.preso > 1) { const q = dx; dx = dx * 0.3 - dy * m.lado; dy = dy * 0.3 + q * m.lado; }
  return dx || dy ? ((Math.round(rumo(dx, dy) / 8) & 31) + 1) : 0;
}
