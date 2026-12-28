// Os robôs jogam os dois lados só com o que o boneco deles vê: andam até as tarefas, consertam, avisam, desconfiam, mentem e votam.
import { rumo, salaEm } from "./mapas.js?v=e68027fb61";
import { AVISO, corposVistos, eSab, SEG, sinal, vistos, vivo, cara } from "./partida.js?v=e68027fb61";

export const mente = (n) => ({ a: null, ate: 0, vai: null, sus: Array(n).fill(0), viu: Array(n).fill(0), onde: Array(n).fill(-1), corpo: 0, sab: 0, fui: -1, fala: 0 });
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

/** O que fazer agora: uma ação, ou nada (e `m.vai` diz para onde andar). Chamado umas 4 vezes por segundo. */
export function pensar(e, x, i, s) {
  const { T } = x, j = e.j[i], m = j.m, sab = eSab(j.papel);
  if (j.tun >= 0) { m.vai = null; const v = T.tuneis[j.tun].viz; if (!m.pulou) { m.pulou = 1; return { tipo: "tunel", v: s.um(v) }; } if (!vistos(e, i).some((k) => vivo(e.j[k])) || e.tk > j.tunAte - 20) { m.pulou = 0; m.a = null; return { tipo: "sai" }; } return null; }
  if (!vivo(j)) return sab ? sabotar(e, T, i, s) ?? (passear(T, j, m, e, s), null) : trabalhar(e, T, i, s);
  const v = vistos(e, i); for (const k of v) { const q = cara(e, k); if (q === i) continue; m.viu[q] = e.tk; m.onde[q] = salaEm(T, e.j[k].x, e.j[k].y); if (m.sus[q] < 40 && !sab && v.length === 1 && dist(e.j[k], j) < 2.5) m.sus[q] = Math.max(0, m.sus[q] - 0.05); }
  const c = corposVistos(e, i).filter((q) => dist(q, j) < AVISO)[0];
  if (c && !sab) {
    if (j.papel === "medico" && !j.curou) { if (dist(c, j) < 1.5 && e.tk >= j.rec) return { tipo: "toca", v: c.i }; if (e.tk < j.rec + 40) { ir(T, j, m, c.x, c.y); if (e.tk >= j.rec) return null; } }
    if (!m.corpo) { m.corpo = e.tk + s.int(6, 22); for (const k of v) if (vivo(e.j[k]) && cara(e, k) !== i) m.sus[cara(e, k)] += Math.max(8, 34 - dist(e.j[k], c) * 7); } if (e.tk >= m.corpo) return { tipo: "avisa" }; m.vai = null; return null;
  }
  if (sab) return enganar(e, T, i, v, s, c);
  const pior = Math.max(...m.sus.map((q, k) => (vivo(e.j[k]) && k !== i ? q : 0)));
  if (pior >= 80 && j.emer && e.sab === null && e.tk > (e.calma ?? 0)) { if (dist(j, T.mesa) < 1.9) return { tipo: "reuniao" }; ir(T, j, m, T.mesa.x, T.mesa.y); m.a = null; return null; }
  return ajudar(e, T, i, s) ?? trabalhar(e, T, i, s);
}
const ir = (T, j, m, x, y) => { m.vai = vivo(j) ? rumo(T, j.x, j.y, x, y) : [x, y]; };
/** Vai consertar? Cada um decide uma vez por sabotagem. */
function ajudar(e, T, i, s, finge = false) {
  const b = e.sab, j = e.j[i], m = j.m; if (!b) return null;
  if (m.sab !== b.ini) { m.sab = b.ini; m.vou = s.real() < (b.t === "ar" ? 0.75 : b.t === "luz" ? 0.4 : 0.5) * (finge ? 0.4 : 1) || j.papel === "mecanico" ? s.int(0, b.p.length - 1) : -1; }
  if (b.t === "ar" && m.vou < 0 && b.ate && b.ate - e.tk < 28 * SEG && !finge) m.vou = i % 2;
  if (m.vou < 0) return null; if (b.p[m.vou] >= 100 && b.p.some((q) => q < 100)) m.vou = b.p.findIndex((q) => q < 100);
  const p = T.paineis[b.t][m.vou]; if (dist(p, j) > 0.9) { ir(T, j, m, p.x, p.y); j.abre = null; m.a = null; return { tipo: "fecha" }; } m.vai = null; return finge ? { tipo: "fecha" } : { tipo: "segura", v: [0, m.vou] };
}
function trabalhar(e, T, i, s) {
  const j = e.j[i], m = j.m; if (m.a && j.tar.find((q) => q[0] === m.a[0])?.[1]) m.a = null;
  if (!m.a) { const l = j.tar.filter((q) => !q[1]).map((q) => q[0]); if (!l.length) return passear(T, j, m, e, s), null; if (e.tk < m.ate) return null; l.sort((a, b) => dist(T.postos[a], j) - dist(T.postos[b], j)); m.a = [l[s.int(0, Math.min(1, l.length - 1))]]; }
  const p = T.postos[m.a[0]]; if (dist(p, j) > 0.7) { ir(T, j, m, p.x, p.y); return null; } m.vai = null;
  if (!j.abre || j.abre[0] !== m.a[0]) { m.ate = e.tk + s.int(100, 210); return { tipo: "abre", v: m.a[0] }; }
  if (e.tk < m.ate) return null; const a = m.a[0]; m.a = null; m.ate = e.tk + s.int(0, 50); return { tipo: "feita", v: a };
}
function passear(T, j, m, e, s) { if (!m.p || dist(j, m.p) < 1 || e.tk > m.pAte) { m.p = s.um(T.postos); m.pAte = e.tk + 20 * SEG; } ir(T, j, m, m.p.x, m.p.y); }
function sabotar(e, T, i, s) {
  if (!e.sab && e.tk >= e.sabEm && s.real() < 0.03) return { tipo: "sabota", v: s.um(["luz", "luz", "ar", "radio"]) };
  const j = e.j[i]; if (e.tk >= e.portaEm && !e.portas.length && s.real() < 0.01) { const q = salaEm(T, j.x, j.y); if (q >= 0) return { tipo: "porta", v: q }; } return null;
}
function enganar(e, T, i, v, s, c) {
  const j = e.j[i], m = j.m, vis = v.filter((k) => vivo(e.j[k])), presas = vis.filter((k) => !eSab(e.j[k].papel)), pronto = e.tk >= j.rec;
  if (c) { // perto de alguém congelado: some pelo alçapão, vai embora ou avisa com cara de susto
    if (!m.corpo) { m.corpo = e.tk; m.cara = s.real() < 0.18; m.a = null; } if (m.cara && e.tk > m.corpo + 25) return { tipo: "avisa" };
    if (!presas.length) { const t = T.tuneis.find((q) => dist(q, j) < 1.1); if (t && s.real() < 0.5) return { tipo: "entra" }; }
  } else m.corpo = 0;
  if (j.papel === "imitador" && pronto && presas.length === 1 && s.real() < 0.05 && !(j.disf[1] && e.tk < j.disf[1] + 20 * SEG)) return { tipo: "imita" };
  if (pronto && presas.length === 1 && !c) { const a = e.j[presas[0]], d = dist(a, j); if (d < 1.5) { if (s.real() < 0.3) return { tipo: "toca", v: cara(e, presas[0]) }; } else if (d < 5) { ir(T, j, m, a.x, a.y); return null; } }
  return sabotar(e, T, i, s) ?? ajudar(e, T, i, s, true) ?? fingir(e, T, i, s);
}
/** Finge que trabalha: vai aos postos, para um pouco e troca. Não marca a tarefa como feita, senão ficaria sem desculpa. */
function fingir(e, T, i, s) { const j = e.j[i], m = j.m; if (!m.a || m.a[0] >= T.postos.length) { m.a = [s.int(0, T.postos.length - 1)]; m.ate = 0; } const p = T.postos[m.a[0]]; if (dist(p, j) > 0.7) { ir(T, j, m, p.x, p.y); return null; } m.vai = null; if (!m.ate) m.ate = e.tk + s.int(50, 120); if (e.tk >= m.ate) m.a = null; return null; }

/** Uma fala de robô na reunião. Devolve false quando ele não tem mais o que dizer. */
export function conversar(e, i, s) {
  const j = e.j[i], m = j.m, r = e.reu, sab = eSab(j.papel); if (!vivo(j)) return false; if (m.fala !== r.n * 10 && m.fala < r.n * 10) m.fala = r.n * 10; const f = m.fala++ - r.n * 10;
  if (f === 0 && m.fui >= 0 && s.real() < 0.75) { let q = m.fui; if (sab && r.corpo >= 0 && q === r.onde && r.quem !== i) q = s.int(0, 7); sinal(e, i, ["onde", q]); return true; }
  if (f <= 1) { const k = alvo(e, i, s, 32); if (k >= 0) { sinal(e, i, ["acusa", k]); return true; } }
  if (f <= 2 && s.real() < 0.35) { const k = e.j.findIndex((q, k) => k !== i && vivo(q) && m.viu[k] && e.tk - m.viu[k] < 3 * SEG && m.sus[k] < 10); if (k >= 0) { sinal(e, i, [s.real() < 0.5 ? "com" : "defende", k]); return true; } }
  return false;
}
function alvo(e, i, s, piso) {
  const j = e.j[i], m = j.m, sab = eSab(j.papel), l = e.j.flatMap((q, k) => (k !== i && vivo(q) && !(sab && eSab(q.papel)) ? [[k, m.sus[k] + s.real() * 6]] : [])).sort((a, b) => b[1] - a[1]);
  if (!l.length) return -1; if (sab) { const ac = {}; for (const [, t, a] of e.reu.sinais) if (t === "acusa") ac[a] = (ac[a] ?? 0) + 1; const w = l.filter(([k]) => ac[k]).sort((a, b) => ac[b[0]] - ac[a[0]])[0]; if (w) return w[0]; return piso > 30 ? -1 : s.real() < 0.3 ? s.um(l)[0] : -1; }
  return l[0][1] >= piso ? l[0][0] : -1;
}
/** O voto: quem parece mais suspeito, ou -1 (pular). Com a partida por um fio, arrisca. */
export function votar(e, i, s) { const v = e.j.filter(vivo).length, fio = v <= 2 * (e.nsab ?? 1) + 2; return alvo(e, i, s, fio ? 20 : 38); }
