// A cabeça dos bichos do lugar. Roda só na sala (e nas provas): olha em volta, foge do maior, vai atrás do menor, senão come.
import { DIRS, direcao, DX, DY, HAB, seg } from "./conta.js?v=2917761bb5";
import { alcance, aperto, CABE, dentro, enxerga, RAIOS, seguro, tipoDe, usando, vale } from "./motor.js?v=2917761bb5";

/** esperto: de 0 (distraído) a 1 (não perde uma). */
export const menteNova = (esperto = 0.5) => ({ esperto, d: 0, cansa: 0, alvo: -1, desde: 0, vira: 0, comida: -1 });
export function pensar(w, i, m, real) {
  const j = w.j[i], p = w.passo; if (!j?.vivo) { m.alvo = -1; m.comida = -1; return 0; }
  const r = RAIOS[j.n], robo = !w.cfg.gente[i], brabo = aperto(w), ve = 5 + m.esperto * 4 + r, nota = robo ? 1.2 + m.esperto * 5 : ve * 0.72; let fx = 0, fy = 0, medo = 0, perigo = null, dPerigo = 1e9, presa = -1, melhor = 1e9;
  for (let k = 0; k < w.j.length; k++) {
    const o = w.j[k]; if (k === i || !o.vivo || !enxerga(w, i, k)) continue; const dx = o.x - j.x, dy = o.y - j.y, d = Math.sqrt(dx * dx + dy * dy) - RAIOS[o.n] - r * 0.5;
    if (o.n > j.n && d < nota) { const f = 1 / Math.max(0.3, d); fx -= dx * f * f; fy -= dy * f * f; medo += f; if (d < dPerigo) { dPerigo = d; perigo = o; } }
    else if (o.n < j.n && d < ve && !seguro(w, o)) {
      let custo = d - o.n * 0.35; if (robo && w.cfg.gente[k] && !(brabo && !o.facil)) { custo += o.facil ? 5 : 3; if (d > (o.facil ? 3 : m.esperto < 0.3 ? 1.5 : 99)) continue; } // só os espertos caçam gente, e quase nenhum caça quem está no Fácil
      if (custo < melhor) { melhor = custo; presa = k; }
    }
  }
  let x = 0, y = 0, usa = false; const u = tipoDe(w, j), pode = j.rec <= p && j.tonto <= p, agora = usando(w, j);
  if (perigo && j.prot <= p + 10) {
    x = fx; y = fy; m.alvo = -1; const n = Math.sqrt(x * x + y * y) || 1; x /= n; y /= n;
    if (j.n <= CABE && dPerigo < 4) for (const t of w.P.tocas) { const dx = t.x - j.x, dy = t.y - j.y, d = Math.sqrt(dx * dx + dy * dy); if (d < 7 && (dx * x + dy * y) / (d || 1) > -0.3) { x = dx / (d || 1); y = dy / (d || 1); if (d < 0.5) x = y = 0; break; } }
    const { larg: W, alto: H } = w.cfg, b = 4; if (j.x < b) x += (b - j.x) / b; if (j.x > W - b) x -= (j.x - W + b) / b; if (j.y < b) y += (b - j.y) / b; if (j.y > H - b) y -= (j.y - H + b) / b;
    if (pode && dPerigo < 2.6 && real() < 0.12 + m.esperto * 0.3) usa = u !== "bote" && u !== "suga" && u !== "lingua" || real() < 0.2;
  } else if (presa >= 0 && m.cansa < p) {
    if (m.alvo !== presa) { m.alvo = presa; m.desde = p; } if (p - m.desde > seg(2.5 + m.esperto * 3)) { m.cansa = p + seg(robo ? 5 - brabo : 2); m.alvo = -1; } // não persegue para sempre
    const o = w.j[presa], dx = o.x + o.vx * 0.3 * m.esperto - j.x, dy = o.y + o.vy * 0.3 * m.esperto - j.y, d = Math.sqrt(dx * dx + dy * dy) || 1; x = dx / d; y = dy / d; const mira = (dx * j.fx + dy * j.fy) / d;
    if (pode && real() < 0.15 + m.esperto * 0.3) usa = (u === "bote" && d < 4.5 + r && mira > 0.9) || (u === "corre" && d > 2) || (u === "lingua" && d < alcance(u, j.n) && mira > 0.8) || ((u === "suga" || u === "choque") && d < alcance(u, j.n) * 0.85) || (u === "some" && d > 3) || (u === "plana" && d > 6);
  } else {
    let c = m.comida; if (c < 0 || w.v[c] > p || real() < 0.03) { let q = 1e9; c = -1; for (let k = 0; k < w.g.length; k++) { if (w.v[k] > p) continue; const dx = w.fx[k] - j.x, dy = w.fy[k] - j.y, d = (dx * dx + dy * dy) / (vale(k) > 1 ? 4 : 1); if (d < q && !(j.n > CABE && dentro(w.P.tocas, w.fx[k], w.fy[k], r))) { q = d; c = k; } } m.comida = c; }
    if (c >= 0) { x = w.fx[c] - j.x; y = w.fy[c] - j.y; } if (pode && u === "lingua" && real() < 0.05) usa = true;
  }
  let d = direcao(x, y); if (d && real() > 0.6 + m.esperto * 0.4) d = ((d - 1 + (real() < 0.5 ? 1 : DIRS - 1)) % DIRS) + 1; // o dedo treme
  // pedra (ou toca pequena demais) na frente: contorna
  if (d && !["salto", "plana", "cavar"].includes(agora)) { const px = j.x + DX[d] * (r + 1), py = j.y + DY[d] * (r + 1), o = dentro(w.P.pedras, px, py, r * 0.7) ?? (j.n > CABE ? dentro(w.P.tocas, px, py, r * 0.7) : null); if (o) { const lado = DX[d] * (o.y - j.y) - DY[d] * (o.x - j.x) > 0 ? -5 : 5; d = ((d - 1 + lado + DIRS) % DIRS) + 1; } }
  return d | (usa && !(j.c & HAB) ? HAB : 0);
}
