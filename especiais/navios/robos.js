// A cabeça dos robôs. Roda só na sala (e nas provas): devolve o que apertar, igual a uma pessoa. `estilo`: 0 junta tesouro, 1 briga, 2 um pouco de cada.
import { FOGO, MELHORA } from "./conta.js?v=76cacd76d3";
import { abrigado, amigos, cubo, fechou, direcao, naMira, NIVEL, noPorto, pato, pendentes, R, RCABECA, TENTACULOS, tentaculo, vidaDe } from "./motor.js?v=76cacd76d3";

export const menteNova = (arte = 0.5, estilo = 2) => ({ arte, estilo, alvo: null, ate: 0, preso: 0, x: 0, z: 0, foge: 0, lado: 1, era: 0 });
const GOSTO = [[0, 2, 0, 1, 2, 0, 1, 2, 1], [1, 2, 1, 0, 1, 2, 0, 2, 0], [0, 1, 2, 0, 1, 2, 0, 1, 2]], LIMITE = [16, 20, 17];

export function pensar(w, i, m, real) {
  const j = w.j[i], p = w.passo; if (!j) return 0;
  if (pendentes(j) > 0 && real() < 0.12) { const g = GOSTO[m.estilo].find((k, t) => t >= j.nv[0] + j.nv[1] + j.nv[2] && j.nv[k] < NIVEL) ?? [0, 1, 2].find((k) => j.nv[k] < NIVEL); if (g !== undefined) return MELHORA + g; }
  if (!j.vivo) return 0;
  const d2 = (o) => (o.x - j.x) ** 2 + (o.z - j.z) ** 2, D = (o) => Math.sqrt(d2(o)), cheio = vidaDe(j), forca = j.hp / cheio;
  if (p >= m.ate || !m.alvo) { m.ate = p + 14 + Math.floor(real() * 16); m.alvo = escolher(); }
  function escolher() {
    const caca = w.cfg.renasce === false ? Math.max(0, Math.min(1, (p - 1200) / 1200)) : 0, calma = w.cfg.renasce === false ? Math.min(1, p / 900) : 1; // no mata-mata, robô começa manso e depois de um tempo sai à caça
    let porto = null; for (const o of w.M.portos) if ((o.lado < 0 || o.lado === w.cfg.lados[i]) && (!porto || d2(o) < d2(porto))) porto = o;
    const falta = w.cfg.dura ? (w.cfg.dura - p) / 30 : 999, longe = D(porto) / 4.5;
    if (j.carga && (j.carga >= LIMITE[m.estilo] + 5 * j.nv[2] || falta < longe + 5)) return { t: "porto", x: porto.x, z: porto.z };
    if (forca < (m.estilo === 1 ? 0.3 : 0.4) && !fechou(w) && noPorto(w, i) < 0) return { t: "porto", x: porto.x, z: porto.z }; if (forca < 0.85 && abrigado(w, i)) return { t: "porto", x: porto.x, z: porto.z };
    if (w.p && (j.nv[1] + j.nv[0] + j.nv[2] >= 1 || p > 1500) && forca > 0.5) return { t: "polvo", x: 0, z: 0 };
    let bom = null, nota = 0; const ve = (o, v, t, k) => { const n = v / (D(o) + 4); if (n > nota) { nota = n; bom = { t, x: o.x, z: o.z, k }; } };
    for (const o of w.it) ve(o, o.v + 0.6, "item"); for (const [k, o] of w.M.ilhas.entries()) if (w.il[k] < p + 60) ve(o, 5, "ilha", k);
    for (const [k, o] of w.j.entries()) if (o.vivo && !amigos(w, i, k) && o.prot <= p && !abrigado(w, k) && D(o) < 22 + 99 * caca) ve(o, calma * (16 * caca + (m.estilo === 1 ? 5 + o.carga * 0.8 : m.estilo === 2 ? 2 + o.carga * 0.5 : o.carga * 0.12)) * (0.4 + forca) * (p - j.dano < 60 && j.por === k ? 1.8 : 1) * (0.6 + 0.8 * m.arte), "briga", k);
    for (let k = 0; k < w.gelo.length; k++) if (w.gelo[k] > 0) ve(cubo(w, k), 4, "gelo", k); return bom ?? { t: "item", x: 0, z: 0 };
  }
  const a = m.alvo; let tx, tz;
  const rodear = (o, vx, vz, dist) => { // fica de lado para o alvo, numa distância boa
    const dx = o.x + vx * 0.4 - j.x, dz = o.z + vz * 0.4 - j.z, d = Math.sqrt(dx * dx + dz * dz) || 1, nx = dx / d, nz = dz / d; let lado = j.hx * -nz + j.hz * nx >= 0 ? 1 : -1; if (d > dist + 5) lado = 0; const puxa = Math.max(-0.7, Math.min(1.4, (d - dist) * 0.28)); tx = -nz * lado + nx * (lado ? puxa : 1); tz = nx * lado + nz * (lado ? puxa : 1);
  };
  if (a.t === "briga") { const o = w.j[a.k]; if (!o.vivo) m.ate = 0; rodear(o, o.hx * o.v, o.hz * o.v, 6); }
  else if (a.t === "gelo") rodear(cubo(w, a.k), 0, 0, 6);
  else if (a.t === "polvo") { let o = { x: 0, z: 0 }; if (!w.p.aberta) { let b = 1e9; for (let k = 0; k < TENTACULOS; k++) if (w.p.t[k] > 0) { const t = tentaculo(k, p + 10); if (d2(t) < b) { b = d2(t); o = t; } } } rodear(o, 0, 0, w.p.aberta ? 7.5 : 6); }
  else { tx = a.x - j.x; tz = a.z - j.z; if (a.t === "item" && tx * tx + tz * tz < 2) m.ate = 0; if (a.t === "ilha" && w.il[a.k] > p + 60) m.ate = 0; }
  // desvia do que está na frente
  const l = Math.sqrt(tx * tx + tz * tz) || 1; tx /= l; tz /= l; const pedras = [...w.M.ilhas]; if (w.cfg.mar === 0 && !w.p) pedras.push(pato(w)); for (let k = 0; k < w.gelo.length; k++) if (w.gelo[k] > 0) pedras.push(cubo(w, k)); if (w.p) { pedras.push({ x: 0, z: 0, r: RCABECA }); if (!w.p.aberta) for (let k = 0; k < TENTACULOS; k++) if (w.p.t[k] > 0) pedras.push(tentaculo(k, p)); }
  for (const o of pedras) { const dx = o.x - j.x, dz = o.z - j.z, f = dx * tx + dz * tz, s = dx * tz - dz * tx, m2 = o.r + R + 0.7; if (f > 0 && f < 6.5 + o.r && Math.abs(s) < m2 && !(a.t === "ilha" && Math.sqrt(dx * dx + dz * dz) > o.r + 3 && w.M.ilhas[a.k] === o)) { const g = s > 0 ? 1 : -1, c = (m2 - Math.abs(s)) / m2; tx += -tz * -g * c * -1.3; tz += tx * -g * c * 1.3; } }
  for (const o of w.p?.al ?? []) { const dx = j.x - o.x, dz = j.z - o.z, d = Math.sqrt(dx * dx + dz * dz) || 1; if (d < o.r + 1.2 && real() < 0.35 + m.arte) { tx = dx / d + j.hx * 0.8; tz = dz / d + j.hz * 0.8; } }
  // preso num canto? sai para outro lado
  if (p % 30 < 3 && p - m.preso > 25) { if ((j.x - m.x) ** 2 + (j.z - m.z) ** 2 < 0.6 && !(a.t === "porto" && noPorto(w, i) >= 0)) { m.foge = p + 30; m.lado = -m.lado; } m.x = j.x; m.z = j.z; m.preso = p; }
  if (p < m.foge) { const x = tx; tx = -tz * m.lado - tx * 0.4; tz = x * m.lado - tz * 0.4; }
  // atira quando alguém está de lado; quem tem menos arte demora e erra mais
  let fogo = 0; if (p >= j.rec && !j.facil) { const v = naMira(w, i, 0.9 - m.arte * 0.9); if (v && real() < (0.12 + m.arte * 0.6) * (w.cfg.renasce === false && p < 450 ? 0.25 : 1)) fogo = FOGO; }
  return direcao(tx, tz) | fogo;
}
