// As regras de uma rodada: quem chegou, quem caiu, quem pegou, quem levou o gol. Só a sala roda isto; os aparelhos recebem os acontecimentos.
import { AGARRA, andar, CHEGOU, comando, corpoNovo, DEVAGAR, FORA, memoriaEm, mundoNovo, noPasso, NORMAL, progresso, PULA, rumoDe, SAIU } from "./motor.js?v=4dcc2e86f7";
import { percursoDe } from "./percursos.js?v=4dcc2e86f7";
import { lugarDe, montar, renascer } from "./pista.js?v=4dcc2e86f7";
import { pilotar } from "./robos.js?v=4dcc2e86f7";

/** Quais portas e pisos secretos são falsos nesta partida. Só a sala guarda. */
export function sortearSegredos(P, s) {
  const falsas = []; for (const g of P.segredos) if (g.caminho) { let j = s.int(0, g.caminho[0].length - 1); for (const l of g.caminho) { l.forEach((p, q) => { if (q !== j) falsas.push(p); }); j = Math.max(0, Math.min(l.length - 1, j + s.int(-1, 1))); } } else falsas.push(...s.embaralhar(g.idx).slice(g.certas)); return falsas;
}
// O percurso montado não vai no estado: sai igual do número. Guarda os últimos, para não montar de novo a cada chamada.
const prontos = new Map();
export function pistaDe(id) { let p = prontos.get(id); if (!p) { p = montar(percursoDe(id)); prontos.set(id, p); if (prontos.size > 6) prontos.delete(prontos.keys().next().value); } return p; }
export function ligar(M) { if (!M.pista) Object.defineProperty(M, "pista", { value: pistaDe(M.id), enumerable: false, configurable: true, writable: true }); return M; }

const SEG = 30, DURA = { pontos: 50, zona: 50, rabo: 45, gol: 80, empurra: 80, pinta: 42, cesta: 60 }, METAS = { pontos: 15, zona: 40, rabo: 50, gol: 3, cesta: 8 };
export const duracao = (d, P) => (d.comprido ? 200 : d.regra === "chegar" ? Math.round(45 + P.comprimento * 0.5) : d.regra === "ficar" ? (d.tipo === "memoria" ? 100 : d.tipo === "final" ? 110 : 70) : DURA[d.regra]) * SEG;

/** vivos: índices de quem joga esta rodada. times[i]: 0 ou 1 (ou null, cada um por si). cota: quantos passam (0 = ninguém sai). */
export function iniciarRodada({ id, n, vivos, faceis, times, cota, semTempo, s }) {
  const P = pistaDe(id), d = percursoDe(id), M = mundoNovo(null); delete M.pista; M.id = id; ligar(M); const ordem = s.embaralhar(vivos), porTime = [0, 0], tam = [0, 1].map((t) => (times ? ordem.filter((i) => times[i] === t).length : 0)), lugar = P.arena?.nasce?.(vivos.length);
  for (let i = 0; i < n; i++) { const c = corpoNovo(0, -50, 0, 0, faceis[i] ? 1 : 0); const q = ordem.indexOf(i); if (q < 0) { c.st = SAIU; } else { const l = !P.arena ? lugarDe(P, 0, q) : times && P.arena.nasceTime ? P.arena.nasceTime(porTime[times[i]]++, times[i], tam[times[i]]) : lugar(q); c.x = l.x; c.y = l.y; c.z = l.z; c.a = l.a; } M.c.push(c); }
  M.falsas = sortearSegredos(P, s); M.times = times; M.pts = Array(n).fill(0); M.chegou = []; M.fora = []; M.quedas = Array(n).fill(0); M.cota = cota; M.dura = semTempo ? 0 : duracao(d, P); M.meta = semTempo ? METAS[d.regra] ?? 0 : d.regra === "gol" ? 3 : 0; M.gols = [0, 0]; M.vivos = vivos; M.trotado = {};
  if (P.arena?.bolas) M.bolas = P.arena.bolas.map((q) => [...q]); if (d.regra === "pinta") M.dono = {}; if (d.regra === "cesta") M.leva = [];
  if (P.arena?.rabo) { const q = Math.max(1, Math.round(vivos.length * P.arena.rabo * (vivos.length < 3 ? 0.6 : 1))); M.rabos = times ? [0, 1].flatMap((t) => ordem.filter((i) => times[i] === t).slice(0, Math.max(1, Math.round(q / 2)))) : ordem.slice(0, Math.min(q, Math.max(1, vivos.length - 1))); M.rabEm = {}; }
  return M;
}

function voltar(M, i) {
  const P = M.pista, c = M.c[i]; M.quedas[i]++; if (!P.arena) return renascer(P, c, i); const A = P.arena, t = M.times?.[i], l = M.times && A.nasceTime ? A.nasceTime((i * 5) % 6, t, 6) : A.nasce(12)((i * 5) % 12);
  Object.assign(c, { x: l.x, y: l.y + 2.2, z: l.z, a: l.a, vx: 0, vy: 0, vz: 0, st: NORMAL, tm: 0, ch: 9, gr: -1, im: 40, seg: -1, rec: 0, qd: 0, vo: 0 });
}
const dentro = (c) => c.st < FORA;
/** Quem perdeu o rabo o entrega ao mais perto que ainda não tem. */
function passarRabo(M, de, para) { M.rabos = M.rabos.filter((q) => q !== de); if (para >= 0 && !M.rabos.includes(para)) M.rabos.push(para); M.rabEm[para] = M.p; M.ev.push(["r", para, de]); }

/** Um passo da rodada. Devolve true quando ela acabou. */
export function passoRodada(M, cmds, s) {
  andar(M, cmds); const P = M.pista, d = percursoDe(M.id), A = P.arena, t = M.p, ev = M.ev;
  if (P.mem) { const q = memoriaEm(P.mem, t); if (q.fase === 1 && M.cham[q.k] === undefined) { const l = P.mem.rot[q.k]; M.cham[q.k] = s.um(l); ev.push(["h", q.k, M.cham[q.k]]); } }
  for (const e of ev) if (M.rabos && e[0] === "s" && M.rabos.includes(e[2]) && !M.rabos.includes(e[1]) && t - (M.rabEm[e[2]] ?? -99) > 36 && !(M.times && M.times[e[1]] === M.times[e[2]])) { passarRabo(M, e[2], e[1]); M.c[e[1]].seg = -1; M.c[e[1]].im = 20; break; }
  for (let i = 0; i < M.c.length; i++) {
    const c = M.c[i]; if (c.st > FORA) continue;
    if (c.st === FORA) { if (M.leva?.includes(i)) M.leva = M.leva.filter((q) => q !== i); if (M.rabos?.includes(i)) { let b = -1, m = 1e9; for (const [j, q] of M.c.entries()) if (j !== i && dentro(q) && !M.rabos.includes(j) && !(M.times && M.times[i] !== M.times[j])) { const l = Math.hypot(q.x, q.z); if (l < m) { m = l; b = j; } } if (b >= 0) passarRabo(M, i, b); } if (c.tm > 0) continue; if (d.regra === "ficar") { c.st = SAIU; M.fora.push(i); ev.push(["y", i]); } else voltar(M, i); continue; }
    if (!A) { const v = progresso(P, c); while (c.cp < P.cps.length - 1 && P.cps[c.cp + 1].s <= v + 0.5 && c.ch === 0 && Math.abs(c.y - P.cps[c.cp + 1].y) < 1.5) { c.cp++; ev.push(["v", i, c.cp]); } if (v >= P.meta && c.ch === 0) { c.st = CHEGOU; c.seg = -1; M.chegou.push(i); ev.push(["z", i, M.chegou.length]); } continue; }
    if (A.pegas && c.st !== 2) for (const p of A.pegas) { const e = M.est[p.i]; if (e !== undefined && t - e < p.volta) continue; const o = noPasso(p, t), q = p.q, dx = q[o + 1] - c.x, dz = q[o + 3] - c.z, dy = q[o + 2] - c.y - 0.6; if (dx * dx + dz * dz > 1 || dy > 0.95 || dy < -1.2) continue; if (p.leva) { if (M.leva.includes(i)) continue; M.leva.push(i); } else M.pts[i] += p.vale; M.est[p.i] = t; ev.push(["u", i, p.i]); }
    if (M.leva?.includes(i)) { const w = A.ninhos[M.times[i]]; if (c.st === 2) { M.leva = M.leva.filter((q) => q !== i); ev.push(["j", i]); } else if (Math.hypot(c.x - w.x, c.z - w.z) < w.R && c.y < 1.5) { M.leva = M.leva.filter((q) => q !== i); M.pts[i]++; M.gols[M.times[i]]++; ev.push(["G", M.times[i], i]); } }
    if (t % 15 === 0 && M.rabos?.includes(i)) M.pts[i]++;
  }
  if (A?.zonas && t % 15 === 0) { const l = naRoda(M); if (l.join() !== (M.roda ?? []).join()) { M.roda = l; ev.push(["R", ...l]); } for (const i of l) M.pts[i]++; }
  for (const e of ev) if (e[0] === "t" && d.regra === "ficar") M.quedas[e[1]]++;
  if (d.regra === "pinta") for (const e of ev) if (e[0] === "i") M.pts[e[1]]++;
  if (A?.bolas) for (const [n, q] of M.bolas.entries()) { const novo = () => { M.bolas[n] = [...A.bolas[n]]; M.bolas[n][1] += 4; }; if (d.regra === "gol") { const g = A.gol(q); if (g >= 0) { M.gols[g]++; let b = -1, m = 6; for (const [i, c] of M.c.entries()) if (dentro(c) && M.times[i] === g) { const l = Math.hypot(c.x - q[0], c.z - q[2]); if (l < m) { m = l; b = i; } } if (b >= 0) M.pts[b] += 3; ev.push(["G", g, b]); novo(); } } if (q[1] < -5) novo(); if (t % 10 === 0) for (const [i, c] of M.c.entries()) if (dentro(c) && Math.hypot(c.x - q[0], c.z - q[2]) < 2) M.pts[i] += 0.1; }
  return acabou(M, d, P);
}
/** Só os mais perto do meio da roda ganham. */
function naRoda(M) { const Z = M.pista.arena.zonas, z = Z.qual(M.p), l = []; for (const [i, c] of M.c.entries()) { if (!dentro(c) || c.st === 2) continue; const d = Math.hypot(c.x - z.x, c.z - z.z); if (d < z.R && Math.abs(c.y - z.y) < 1.4) l.push([d, i]); } return l.sort((a, b) => a[0] - b[0]).slice(0, Math.max(1, Math.ceil(M.vivos.length * Z.lugares))).map((q) => q[1]).sort((a, b) => a - b); }
const ehGente = (M) => M.gente ?? [];
function acabou(M, d, P) {
  const jogam = M.vivos.length, pe = M.vivos.filter((i) => M.c[i].st < CHEGOU), gentePe = ehGente(M).filter((i) => M.vivos.includes(i) && M.c[i].st < CHEGOU), tinhaGente = ehGente(M).some((i) => M.vivos.includes(i));
  if (M.dura && M.p >= M.dura) return true; if (d.comprido && M.dura && !M.fecha && ehGente(M).some((i) => M.c[i].st === CHEGOU)) { M.fecha = 1; M.dura = Math.min(M.dura, M.p + 60 * SEG); } // chegou a primeira pessoa: as outras têm mais um minuto
  if (tinhaGente && !gentePe.length && d.regra !== "ficar" && (M.semGente ??= M.p) + 120 < M.p) return true; // todas as pessoas já chegaram: não se espera robô
  if (d.regra === "chegar") return M.cota ? M.chegou.length >= Math.min(M.cota, jogam) : !pe.length;
  if (d.regra === "ficar") { if (P.mem && memoriaEm(P.mem, M.p).fase === 3) return true; const min = M.cota || 1; return pe.length <= (jogam === 1 ? 0 : min) || (!M.cota && tinhaGente && !gentePe.length); }
  if (d.regra === "empurra") return M.bolas.some((q) => q[2] < P.arena.fim);
  if (M.meta) return d.regra === "gol" || d.regra === "cesta" ? Math.max(...M.gols) >= M.meta : Math.max(...M.pts) >= M.meta;
  return false;
}
/** O placar das equipes nesta rodada (0 e 1), quando a regra é de equipe. */
export function daEquipe(M) { const d = percursoDe(M.id); if (!M.times) return null; if (d.regra === "empurra") return [0, 1].map((t) => Math.max(0, Math.min(100, Math.round((-M.bolas[t][2] * 100) / M.pista.arena.l)))); if (d.regra === "pinta") { const r = [0, 0]; for (const k in M.dono) r[M.dono[k]]++; return r; } if (d.regra === "gol" || d.regra === "cesta") return [...M.gols]; if (d.tipo === "equipe") { const r = [0, 0]; for (const i of M.vivos) r[M.times[i]] += M.pts[i]; return r; } return null; }
/** Do melhor para o pior. */
export function classificar(M) {
  const d = percursoDe(M.id), P = M.pista, l = [...M.vivos];
  if (d.regra === "chegar") { const v = (i) => { const q = M.chegou.indexOf(i); return q >= 0 ? 1e6 - q : (P.rota[M.c[i].ri]?.s ?? 0) - 0.001 * i; }; return l.sort((a, b) => v(b) - v(a)); }
  if (d.regra === "ficar") { const v = (i) => { const q = M.fora.indexOf(i); return q < 0 ? (M.c[i].st === FORA ? 9e5 : 1e6) - M.quedas[i] : q; }; return l.sort((a, b) => v(b) - v(a) || a - b); }
  const e = daEquipe(M), v = (i) => (e ? (e[M.times[i]] - e[1 - M.times[i]] > 0 ? 1e6 : 0) : 0) + M.pts[i]; return l.sort((a, b) => v(b) - v(a) || a - b);
}

/** O que um robô aperta: corre pelo caminho ou vai aonde a arena pede. */
export function comandoDoRobo(M, i, m, nivel) {
  const A = M.pista.arena, c = M.c[i]; if (!A) return pilotar(M, i, m, nivel, null); if (c.st >= FORA) return 0;
  M.erroMemoria = [0.28, 0.12, 0.05][nivel]; const a = A.alvo(M, i, c, m, M.p); if (a.agarra && c.st === NORMAL && nivel + 1 > (m.humor * 7 + M.p / 20) % 3) return comando(rumoDe(a.x - c.x, a.z - c.z), (M.p >> 2) % 3 ? AGARRA : 0);
  let k = pilotar(M, i, m, nivel, a); if (a.alto && c.ch === 0 && Math.hypot(a.x - c.x, a.z - c.z) < 1.1) k = comando(k & 63, (c.bt & PULA) ? 0 : PULA); void DEVAGAR; return k;
}
/** Quem saiu atrapalha de leve: 0 sabão, 1 vento, 2 balão de água. */
export function trotar(M, de, tipo, alvo) {
  const c = M.c[alvo]; if (!c || !dentro(c) || M.p - (M.trotado["d" + de] ?? -999) < 210 || M.p - (M.trotado["a" + alvo] ?? -999) < 150) return false; M.trotado["d" + de] = M.p; M.trotado["a" + alvo] = M.p; const l = Math.hypot(c.vx, c.vz) || 1, q = [tipo, r2(c.x + c.vx * 0.55), r2(c.z + c.vz * 0.55), M.p + 8, r2(tipo === 1 ? c.vz / l || 1 : 0), r2(tipo === 1 ? -c.vx / l : 0), r2(c.y)]; if (M.tr.length < 12) M.tr.push(q); return q;
}
const r2 = (v) => Math.round(v * 100) / 100;
