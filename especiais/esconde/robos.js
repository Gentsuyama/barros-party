// Os robôs. Quem procura só usa o que um aparelho também recebe: as coisas à vista, o barulho (lado e distância, sem o lugar), o que se mexeu e o farejador.
import { NOMES, TAM } from "./coisas.js?v=4ee0696329";
import { cabe, rumo } from "./fisica.js?v=4ee0696329";
import { AJUDANTE, chaveDe, COISA, corpoDe, ESCONDER, escondidos, FANTASMA, mirar, OLHO, PROCURA, PROCURAR, SEG, setor, soltas } from "./mundo.js?v=4ee0696329";

/** A mão dos robôs que procuram: quanto ouvem, quanto erram o lado, quanto confiam no barulho e quão desconfiados são. */
export const A = { ouve: .2, torto: .4, peso: .2, nota: 1.32, far: .15 };
const volta = (a) => { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; };
const para = (dx, dz) => Math.atan2(-dx, -dz);
const parado = (j) => ({ d: 0, pula: false, atira: false, yaw: j.yaw, pit: j.pit });

/** Anda até a casa `m.ate`. Devolve o comando, ou null quando chegou. */
function andar(w, x, j, m, s, perto = .4) {
  const n = x.nav; if (m.ate === undefined || m.ate < 0) return null; if (m.de !== m.ate) { m.dist = n.espalhar(m.ate); m.de = m.ate; m.preso = 0; m.px = j.x; m.pz = j.z; m.pt = w.tk; }
  const k = n.casa(j.x, j.z), [fx, fz] = n.meio(m.ate); if (Math.hypot(fx - j.x, fz - j.z) < perto) { m.ate = -1; return null; }
  if (w.tk - m.pt >= 15) { if (Math.hypot(j.x - m.px, j.z - m.pz) < .5) { m.preso++; m.solta = w.tk + 8; m.lado = s.int(1, 32); } m.px = j.x; m.pz = j.z; m.pt = w.tk; if (m.preso > 4) { m.ate = -1; return null; } }
  if (m.solta > w.tk) return { ...parado(j), d: m.lado, pula: m.preso > 1 };
  let q = m.dist[k] < 0 ? n.perto(j.x, j.z) : k; if (q === k) { let b = m.dist[k]; for (const v of [k - 1, k + 1, k - n.w, k + n.w, k - n.w - 1, k - n.w + 1, k + n.w - 1, k + n.w + 1]) { if (m.dist[v] === undefined || m.dist[v] < 0 || m.dist[v] >= b) continue; const dx = (v % n.w) - (k % n.w), dz = Math.round((v - dx - k) / n.w); if (dx && dz && (!n.livre[k + dx] || !n.livre[k + dz * n.w])) continue; b = m.dist[v]; q = v; } }
  const [a, b] = q === m.ate ? [fx, fz] : n.meio(q); return { ...parado(j), d: 1, yaw: para(a - j.x, b - j.z) };
}
const livre = (x, s, perto) => { const n = x.nav; for (let v = 0; v < 60; v++) { const k = s.int(0, n.livre.length - 1); if (!n.livre[k]) continue; const [a, b] = n.meio(k); if (!perto || Math.hypot(a - perto.x, b - perto.z) < perto.d) return k; } return n.perto(12, 9); };

export function pensar(w, x, i, s) { const j = w.j[i], m = (x.mentes[i] ??= { et: 0, p: j.p }); if (m.p !== j.p) x.mentes[i] = { et: 0, p: j.p }; return j.p === COISA ? esconder(w, x, i, j, m, s) : j.p === FANTASMA ? (w.tk % 60 === i && s.real() < .3 ? { a: ["assombra"] } : null) : procurar(w, x, i, j, m, s); }

// ---------- quem se esconde ----------
function esconder(w, x, i, j, m, s) {
  if (w.fase === PROCURAR) {
    const d = Math.min(99, ...w.j.filter((q) => q.p === PROCURA || q.p === AJUDANTE).map((q) => Math.hypot(q.x - j.x, q.z - j.z)));
    if (m.foge) { const c = andar(w, x, j, m, s); if (c) return j.tr ? { a: ["trava", false] } : { c }; m.foge = 0; return { a: ["trava", true], c: parado(j) }; }
    if (!j.tr) return { a: ["trava", true], c: parado(j) }; if (w.tk % 20) return null;
    if (d > 7 && w.tk > j.pro && j.np < 3 && s.real() < .025) return { a: ["provoca"] };
    if (d > 6 && d < 12 && s.real() < .004) { m.foge = 1; m.ate = livre(x, s, { x: j.x, z: j.z, d: 7 }); return { a: ["trava", false] }; } return null;
  }
  if (w.fase !== ESCONDER || j.ok) return null; m.quando ??= w.tk + Math.min(w.cfg.esc - 3, 8 + s.real() * 14) * SEG; m.ini ??= w.tk + s.int(4, 25); if (w.tk < m.ini) return { c: parado(j) };
  if (m.et === 0) { // escolhe uma coisa de verdade para imitar
    if (!m.o) { const l = x.reais.filter((o) => o.y < .1 && Math.hypot(o.x - j.x, o.z - j.z) < 12); m.o = l.length ? s.um(l) : s.um(x.reais); m.ate = x.nav.perto(m.o.x, m.o.z); m.lim = w.tk + 9 * SEG; }
    if (Math.hypot(m.o.x - j.x, m.o.z - j.z) < 2.6) { m.et = 1; const o = m.o; m.o = null; return { a: ["vira", o], c: parado(j) }; }
    const c = andar(w, x, j, m, s); if (!c || w.tk > m.lim) { m.o = null; m.et = w.tk > m.quando ? 1 : 0; } return { c: c ?? parado(j) };
  }
  if (m.et === 1) { // e um canto encostado em alguma coisa
    if (m.ate === undefined || m.ate < 0 || !m.canto) { let nota = -9; for (let v = 0; v < 14; v++) { const k = livre(x, s, { x: j.x, z: j.z, d: 8 }), n = x.nav, [a, b] = n.meio(k); let q = s.real() * 1.5; for (const p of [k - 1, k + 1, k - n.w, k + n.w]) if (!n.livre[p]) q += 1; if (w.j.some((o) => o !== j && o.p === COISA && Math.hypot(o.x - a, o.z - b) < 1.6)) q -= 3; if (q > nota) { nota = q; m.canto = k; } } m.ate = m.canto; }
    const c = andar(w, x, j, m, s, .15); if (c && w.tk < m.quando + 6 * SEG) return { c }; m.et = 2; const n = x.nav, k = n.casa(j.x, j.z); m.vira = [[k - 1, 9], [k + 1, 25], [k - n.w, 1], [k + n.w, 17]].find(([p]) => !n.livre[p])?.[1] ?? 0; m.enc = w.tk + 10; return { c: parado(j) };
  }
  if (w.tk < m.enc) return { c: { ...parado(j), d: m.vira } }; // encosta de vez
  if (m.et === 2) { m.et = 3; m.gira = s.int(0, 4); return s.real() < .45 && j.isc ? { a: ["isca"], c: parado(j) } : { c: parado(j) }; }
  if (m.gira > 0) { m.gira--; return { a: ["gira", 1], c: parado(j) }; }
  if (w.tk >= m.quando) return { a: ["pronto", true], c: parado(j) }; return { c: parado(j) };
}

// ---------- quem procura ----------
function procurar(w, x, i, j, m, s) {
  if (w.fase !== PROCURAR) return null; m.peso ??= new Map(); m.ns ??= x.sons.length;
  const calma = w.cfg.facil ? 1.7 : 1, casa = x.V.casa(j.x, j.z), pit = (o) => { const [r, h] = TAM[o.t]; return Math.atan2(o.y + Math.min(h * .55, 1.3) - j.y - OLHO, Math.max(.2, Math.hypot(o.x - j.x, o.z - j.z) - r * .3)); };
  for (; m.ns < x.sons.length; m.ns++) { // um barulho: vale para tudo que fica daquele lado e naquela distância
    const e = x.sons[m.ns], d = Math.hypot(e.x - j.x, e.z - j.z); if (d > 22 || s.real() > A.ouve / calma) continue; const lado = (setor(e.x - j.x, e.z - j.z, 8) + (s.real() < A.torto ? (s.real() < .5 ? 1 : 7) : 0)) % 8, faixa = d < 5 ? [0, 5] : d < 10 ? [5, 10] : d < 16 ? [10, 16] : [16, 22];
    for (const o of x.lote?.l ?? []) { const c = coisa(o), g = Math.hypot(c.x - j.x, c.z - j.z); if (g >= faixa[0] && g < faixa[1] && setor(c.x - j.x, c.z - j.z, 8) === lado) m.peso.set(o.s, (m.peso.get(o.s) ?? s.real()) + (d < 10 ? A.peso : A.peso / 2)); }
    if (!m.alvo && d > 5) { const a = lado * Math.PI / 4, g = (faixa[0] + faixa[1]) / 2; m.ate = x.nav.perto(Math.max(1, Math.min(x.P.W - 1, j.x + Math.cos(a) * g)), Math.max(1, Math.min(x.P.D - 1, j.z + Math.sin(a) * g))); }
  }
  if (j.sem > w.tk) return { c: parado(j) };
  if (w.tk % 4 === i % 4) for (let h = 0; h < w.j.length; h++) { const o = w.j[h]; if (o.p === COISA && x.mexeu[h] >= w.tk - 4 && Math.hypot(o.x - j.x, o.z - j.z) < 10 && x.V.ve(casa, x.V.casa(o.x, o.z)) && Math.abs(volta(para(o.x - j.x, o.z - j.z) - j.yaw)) < 1 && s.real() < .5 / calma) m.vivo = h; } // viu uma coisa andando
  if (m.vivo !== undefined && w.j[m.vivo].p !== COISA) m.vivo = undefined;
  if (w.tk >= j.rad && s.real() < .05) return { a: ["fareja"], c: parado(j) };
  if (x.far[i] !== undefined) { const v = x.far[i]; x.far[i] = undefined; if (v === 3) for (const o of x.lote?.l ?? []) { const c = coisa(o); if (Math.hypot(c.x - j.x, c.z - j.z) < 4) m.peso.set(o.s, (m.peso.get(o.s) ?? s.real()) + A.far); } else if (v < 2 && !m.alvo) m.ate = livre(x, s, { x: j.x, z: j.z, d: 14 }); }
  if (!m.alvo && m.vivo === undefined && w.tk >= (m.prox ?? 0) && j.fol > 2.2) { // escolhe a próxima suspeita
    m.prox = w.tk + Math.round(10 * calma); let nota = A.nota; for (const o of x.lote?.l ?? []) { if (x.batidas.has(o.s)) continue; const c = coisa(o), d = Math.hypot(c.x - j.x, c.z - j.z); if (d > 8 || !x.V.ve(casa, o.casa)) continue; if (!m.peso.has(o.s)) m.peso.set(o.s, s.real()); const q = m.peso.get(o.s) + (TAM[c.t][0] < .16 ? -.2 : 0) - d * .03 + (j.fol > 6 ? .35 : 0); if (q > nota) { nota = q; m.alvo = { ...c, s: o.s }; } } if (m.alvo) { m.lim = w.tk + 6 * SEG; m.mira = 0; }
  }
  const o = m.vivo !== undefined ? w.j[m.vivo] : m.alvo;
  if (o) {
    if (m.vivo === undefined && (x.batidas.has(o.s) || w.tk > m.lim)) { m.alvo = null; m.peso.set(o.s, 0); return { c: parado(j) }; } if (m.vivo !== undefined && !x.V.ve(casa, x.V.casa(o.x, o.z))) { m.vivo = undefined; return { c: parado(j) }; }
    const yaw = para(o.x - j.x, o.z - j.z), g = volta(yaw - j.yaw), y = j.yaw + Math.max(-.28, Math.min(.28, g)), p = pit(o), d = Math.hypot(o.x - j.x, o.z - j.z); let c = { ...parado(j), yaw: y, pit: j.pit + Math.max(-.12, Math.min(.12, p - j.pit)) };
    if (Math.abs(g) < .06 && Math.abs(p - j.pit) < .05) { const a = mirar(w, x, i, .04), na = a.q === 1 ? x.reais[a.qual] : a.q === 2 ? w.isc[a.qual] : a.q === 3 ? w.j[a.qual] : null; m.mira++; if (na && (na === o || chaveDe(na) === o.s)) { if (m.mira > 7 * calma && w.tk >= j.tiro) { m.mira = 0; return { c: { ...c, atira: true } }; } return { c }; } if (m.mira > 4) c.d = m.mira % 40 < 28 ? 1 : 9; if (m.mira > 60 && m.alvo) { m.peso.set(o.s, 0); m.alvo = null; } }
    else if (d > 6) c.d = 1; return { c };
  }
  if (m.ate === undefined || m.ate < 0) { m.ate = livre(x, s); }
  const c = andar(w, x, j, m, s, .8) ?? parado(j); c.pit = -.25; const g = volta(c.yaw - j.yaw), gira = Math.max(-.3, Math.min(.3, g)); if (c.d === 1 && Math.abs(g) > .5) c.d = 0; c.yaw = j.yaw + gira; return { c };
}
const coisa = (o) => o.c ?? (o.c = { t: o.v[0], x: o.v[1] / 20, z: o.v[2] / 20, y: o.v[3] / 20 });
