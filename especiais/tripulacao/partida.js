// A partida: quem é quem, o que cada um vê, tarefas, sabotagens, reunião e o recado de cada aparelho. Só a sala roda isto; o aparelho usa mapas.js para andar.
// `e` é JSON puro. O que dá para refazer (portas fechadas, últimos recados) fica fora dele, em `vida`.
import { MAPAS, livre, montarMapa, mover, reto, salaEm, ve } from "./mapas.js?v=54c78d4f9d";
import { conversar, pensar, mente } from "./robos.js?v=54c78d4f9d";

export const TIQUE = 50, SEG = 1000 / TIQUE, VEL = 3.9;
export const PERTO = 1.7, TOQUE = 1.75, AVISO = 4;
export const PAPEIS = {
  tripulante: { nome: "Tripulante", emoji: "🧰", lado: "Tripulação", faz: "Faz as tarefas e descobre quem sabota.", vence: "com todas as tarefas feitas, ou todos os sabotadores fora." },
  vigia: { nome: "Vigia", emoji: "🔦", lado: "Tripulação", faz: "Enxerga mais longe, até com a luz apagada.", vence: "com a tripulação." },
  mecanico: { nome: "Mecânico", emoji: "🔧", lado: "Tripulação", faz: "Conserta três vezes mais rápido, e sozinho.", vence: "com a tripulação." },
  medico: { nome: "Médico", emoji: "🔥", lado: "Tripulação", faz: "Uma vez, descongela alguém: chegue perto e use a mão.", vence: "com a tripulação." },
  bobo: { nome: "Bobo", emoji: "🤡", lado: "Sozinho", faz: "Quer ser votado para fora. Finja ser suspeito!", vence: "se a turma votar nele." },
  sabotador: { nome: "Sabotador", emoji: "🧊", lado: "Sabotadores", faz: "Congela com a mão quem está sozinho, usa alçapões e sabota pelo mapa.", vence: "quando só resta uma pessoa que não é do lado deles." },
  imitador: { nome: "Imitador", emoji: "🎭", lado: "Sabotadores", faz: "É sabotador e, pelo mapa, vira a cópia de outra pessoa por 12 segundos.", vence: "com os sabotadores." },
};
export const eSab = (p) => p === "sabotador" || p === "imitador";
export const sabsPara = (n) => (n < 7 ? 1 : n < 13 ? 2 : 3);
/** Segundos entre um congelamento e outro: mais gente, menos espera. Medido com ferramentas/medir-tripulacao.ts. */
export const recarga = (e) => Math.round((e.cfg.recarga ?? 24) * SEG);
export const alcanceDe = (e, i) => { const j = e.j[i]; if (!vivo(j)) return 6; if (eSab(j.papel)) return 6.4; if (j.papel === "vigia") return 7; return (e.sab?.t === "luz" ? 2.2 : 5.2) + (j.facil ? 0.8 : 0); };
export const vivo = (j) => j.est === 0; // est: 0 na partida, 1 congelado, 2 votado para fora
export const velDe = (e, j) => (VEL / SEG) * (e.sab?.t === "ar" && e.semTempo && vivo(j) && !eSab(j.papel) ? 0.6 : 1);

const vidas = new WeakMap();
export function vida(e) {
  let x = vidas.get(e); if (!x) vidas.set(e, (x = { T: montarMapa(e.cfg.mapa), fech: new Set(), chave: "", ultimos: new Map(), ev: e.j.map(() => []) }));
  const chave = e.portas.map((p) => p[0]).join(); if (chave !== x.chave) { x.chave = chave; x.fech = new Set(e.portas.flatMap(([q]) => x.T.portas[q])); }
  return x;
}

/** gente: [{ id, nome, boneco }], id null = robô. cfg: { mapa, sabs, tarefas, extras, revela, recarga, dura }. */
export function criar(cfg, gente, semTempo, s) {
  const n = gente.length, T = montarMapa(cfg.mapa), ordem = s.embaralhar(gente.map((_, i) => i)), papel = Array(n).fill("tripulante"), sabs = Math.max(1, Math.min(cfg.sabs || sabsPara(n), Math.floor((n - 1) / 2) || 1));
  for (let k = 0; k < sabs; k++) papel[ordem[k]] = "sabotador";
  if (cfg.extras) { const b = s.embaralhar(["vigia", "mecanico", "medico", ...(n >= 6 ? ["bobo"] : [])]).slice(0, Math.max(1, Math.min(4, Math.floor((n - sabs) / 2)))); b.forEach((p, k) => { papel[ordem[sabs + k]] = p; }); if (s.real() < 0.6) papel[ordem[0]] = "imitador"; }
  const lugar = s.embaralhar(T.nasce.map((_, i) => i));
  const e = { cfg, gente, semTempo, fase: "jogo", prazo: 0, tk: 0, sab: null, sabEm: 25 * SEG, portas: [], portaEm: 15 * SEG, corpos: [], sabidos: [], reu: null, calma: 15 * SEG, nsab: sabs, fim: null, congelou: Array(n).fill(0), palpites: {}, fora: [],
    j: gente.map((_, i) => ({ x: T.nasce[lugar[i]].x, y: T.nasce[lugar[i]].y, papel: papel[i], est: 0, tun: -1, tunAte: 0, cor: 1, cred: 20, rec: Math.round(cfg.recarga * 0.8 * SEG), emer: 1, curou: 0, disf: [i, 0], tar: sortear(T, cfg.tarefas, s), abre: null, seg: null, facil: 0, m: mente(n) })) };
  return e;
}
/** Tarefas espalhadas: uma por sala antes de repetir. */
function sortear(T, n, s) { const l = s.embaralhar(T.postos.map((_, i) => i)), r = [], ja = {}; for (let v = 0; r.length < n && v < 3; v++) for (const i of l) if (r.length < n && !r.some((q) => q[0] === i) && (ja[T.postos[i].sala] ?? 0) <= v) { r.push([i, 0]); ja[T.postos[i].sala] = (ja[T.postos[i].sala] ?? 0) + 1; } return r; }

const conta = (e, i) => !eSab(e.j[i].papel) && e.j[i].papel !== "bobo"; // só tarefa da tripulação enche a barra
export const barra = (e) => { let f = 0, t = 0; e.j.forEach((j, i) => { if (conta(e, i)) for (const q of j.tar) { t++; f += q[1]; } }); return [f, t]; };
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
export const cara = (e, k) => (e.j[k].disf[1] > e.tk ? e.j[k].disf[0] : k);
/** Quem `i` enxerga agora (índices de verdade). */
export function vistos(e, i) {
  const { T, fech } = vida(e), a = e.j[i], R = alcanceDe(e, i), f = !vivo(a), r = [];
  e.j.forEach((b, k) => { if (k === i || b.tun >= 0 || (!vivo(b) && !f)) return; if (f ? dist(a, b) <= R : ve(T, fech, a.x, a.y, b.x, b.y, R)) r.push(k); });
  return r;
}
export const corposVistos = (e, i) => { const { T, fech } = vida(e), a = e.j[i], R = alcanceDe(e, i); return e.corpos.filter((c) => (vivo(a) ? ve(T, fech, a.x, a.y, c.x, c.y, R) : dist(a, c) <= R)); };
/** Um acontecimento chega só a quem viu o lugar. */
function avisar(e, x, y, ev, sempre = []) { const v = vida(e); e.j.forEach((j, i) => { if (sempre.includes(i) || (vivo(j) ? ve(v.T, v.fech, j.x, j.y, x, y, alcanceDe(e, i)) : Math.hypot(j.x - x, j.y - y) <= 6)) v.ev[i].push(ev); }); }
/** Robô que viu uma coisa suspeita guarda na memória. */
function suspeitar(e, k, x, y, quanto, menos = []) { const v = vida(e); e.j.forEach((j, i) => { if (i !== k && !menos.includes(i) && vivo(j) && ve(v.T, v.fech, j.x, j.y, x, y, alcanceDe(e, i))) { const q = cara(e, k); if (q !== i) j.m.sus[q] = Math.max(j.m.sus[q], quanto); } }); }
const por = (e, i, x, y) => { const j = e.j[i]; j.x = x; j.y = y; j.cor++; j.abre = j.seg = null; };

/** O que alguém faz. Devolve null se valeu, ou o motivo curto. Nada muda quando não vale. */
export function agir(e, i, tipo, v, s) {
  const x = vida(e), { T, fech } = x, j = e.j[i], ok = vivo(j), sab = eSab(j.papel), num = (n) => Number.isInteger(v) && v >= 0 && v < n, perto = (p, r = PERTO) => dist(j, p) <= r + 0.35;
  switch (tipo) {
    case "p": { // onde o aparelho diz que está: a sala confere a distância e as paredes
      if (!Array.isArray(v) || v.length !== 3 || !v.every((q) => Number.isInteger(q) && q >= 0 && q < 10_000)) return "Agora não dá.";
      if (v[2] !== (j.cor & 1023) || j.tun >= 0) return null; // ainda não sabe que a sala o mudou de lugar
      const a = v[0] / 100, b = v[1] / 100, d = Math.hypot(a - j.x, b - j.y), vel = velDe(e, j); if (d < 0.005) return null;
      const preso = fech.size && !livre(T, fech, j.x, j.y) ? null : fech, pode = d <= j.cred * vel + 0.12 && (ok ? livre(T, preso, a, b, 0.27) && reto(T, preso, j.x, j.y, a, b) : a >= 1 && b >= 1 && a <= T.W - 1 && b <= T.H - 1);
      if (!pode) { j.cor++; return null; }
      j.x = a; j.y = b; j.cred = Math.max(0, j.cred - d / vel); if (j.abre && !perto(T.postos[j.abre[0]])) j.abre = null; return null; }
    case "abre": if (!num(T.postos.length) || !perto(T.postos[v]) || !j.tar.some((q) => q[0] === v && !q[1])) return "Chegue mais perto."; j.abre = [v, e.tk]; return null;
    case "fecha": j.abre = null; return null;
    case "feita": { const q = j.abre && j.abre[0] === v && e.tk - j.abre[1] >= 1.2 * SEG && perto(T.postos[v]) && j.tar.find((t) => t[0] === v && !t[1]); if (!q) return "Essa não valeu. Faça de novo."; q[1] = 1; j.abre = null; return null; }
    case "segura": { if (!Array.isArray(v) || v.length !== 2 || !Number.isInteger(v[0]) || !Number.isInteger(v[1])) return "Agora não dá.";
      if (v[1] < 0) { j.seg = null; return null; } if (!ok || !e.sab || !num2(v[1], e.sab.p.length) || !perto(T.paineis[e.sab.t][v[1]])) return "Chegue mais perto."; j.seg = [v[1], e.tk + 25]; return null; }
    case "empurra": { if (!ok || !num(T.portas.length)) return "Agora não dá."; const p = e.portas.find((q) => q[0] === v); if (!p || !T.portas[v].some((c) => perto({ x: (c % T.W) + 0.5, y: Math.floor(c / T.W) + 0.5 }))) return "Chegue mais perto."; if (e.tk < (j.emp ?? 0)) return null; j.emp = e.tk + 4; p[1] -= 1.2 * SEG; return null; }
    case "toca": return tocar(e, i, v, s);
    case "avisa": { if (!ok || j.tun >= 0) return "Agora não dá."; const c = corposVistos(e, i).filter((q) => dist(q, j) <= AVISO + 0.4)[0]; if (!c) return "Ninguém congelado por perto."; reunir(e, i, c); return null; }
    case "reuniao": if (!ok || !perto(T.mesa, 2.1)) return "Chegue mais perto da mesa."; if (!j.emer) return "Você já chamou uma vez."; if (e.sab?.t === "ar" || e.sab?.t === "radio") return "Conserte primeiro."; if (e.tk < e.calma) return "Espere um pouquinho."; j.emer = 0; reunir(e, i, null); return null;
    case "entra": { if (!ok || !sab || j.tun >= 0) return "Agora não dá."; const k = T.tuneis.findIndex((t) => perto(t, 1.2)); if (k < 0) return "Chegue mais perto."; suspeitar(e, i, j.x, j.y, 85); avisar(e, j.x, j.y, ["tunel"]); por(e, i, T.tuneis[k].x, T.tuneis[k].y); j.tun = k; j.tunAte = e.tk + 12 * SEG; return null; }
    case "tunel": if (j.tun < 0 || !num(T.tuneis.length) || !T.tuneis[j.tun].viz.includes(v)) return "Agora não dá."; por(e, i, T.tuneis[v].x, T.tuneis[v].y); j.tun = v; return null;
    case "sai": if (j.tun < 0) return "Agora não dá."; sair(e, i); return null;
    case "sabota": if (!sab || j.est === 1 || !["luz", "ar", "radio"].includes(v)) return "Agora não dá."; if (e.sab || e.tk < e.sabEm) return "Ainda está recarregando."; e.sab = { t: v, ini: e.tk, ate: v === "ar" && !e.semTempo ? e.tk + (e.cfg.prazoAr ?? 50) * SEG : 0, p: T.paineis[v].map(() => 0) }; return null;
    case "porta": if (!sab || j.est === 1 || !num(T.portas.length)) return "Agora não dá."; if (e.tk < e.portaEm || e.portas.length) return "Ainda está recarregando."; e.portas.push([v, e.tk + 9 * SEG]); e.portaEm = e.tk + 28 * SEG; return null;
    case "imita": { if (!ok || j.papel !== "imitador") return "Agora não dá."; if (j.disf[1] + 20 * SEG > e.tk && j.disf[1]) return "Ainda está recarregando."; const l = e.j.flatMap((q, k) => (k !== i && vivo(q) && !eSab(q.papel) ? [k] : [])); j.disf = [s.um(l), e.tk + 12 * SEG]; return null; }
    case "facil": if (typeof v !== "boolean") return "Agora não dá."; j.facil = v ? 1 : 0; return null;
    default: return "Agora não dá.";
  }
}
const num2 = (v, n) => v >= 0 && v < n;
function sair(e, i) { const j = e.j[i]; j.tun = -1; j.cor++; suspeitar(e, i, j.x, j.y, 85); avisar(e, j.x, j.y, ["tunel"]); }
function tocar(e, i, v, s) {
  const j = e.j[i]; if (!vivo(j) || j.tun >= 0) return "Agora não dá."; if (e.tk < j.rec) return "A mão ainda está descansando.";
  if (j.papel === "medico" && !j.curou) { const c = corposVistos(e, i).filter((q) => dist(q, j) <= TOQUE + 0.35)[0]; if (c) { j.curou = 1; j.rec = e.tk + recarga(e); e.corpos.splice(e.corpos.indexOf(c), 1); const k = e.j[c.i]; k.est = 0; k.rec = Math.max(k.rec, e.tk + 5 * SEG); por(e, c.i, c.x, c.y); avisar(e, c.x, c.y, ["calor", c.i], [c.i]); return null; } }
  // O aparelho diz quem quer tocar pela cara que vê; vale o mais perto com aquela cara.
  const l = vistos(e, i).filter((k) => vivo(e.j[k]) && dist(e.j[k], j) <= TOQUE + 0.4).sort((a, b) => (cara(e, a) === v ? 0 : 1) - (cara(e, b) === v ? 0 : 1) || dist(e.j[a], j) - dist(e.j[b], j)); if (!l.length) return "Longe demais.";
  if (!eSab(j.papel)) { j.rec = e.tk + recarga(e); avisar(e, e.j[l[0]].x, e.j[l[0]].y, ["oi", cara(e, i), cara(e, l[0])], [i, l[0]]); return null; }
  const k = l.find((q) => !eSab(e.j[q].papel)); if (k === undefined) return "Esse é do seu lado.";
  const a = e.j[k]; j.rec = e.tk + recarga(e); e.congelou[i]++; e.corpos.push({ i: k, x: a.x, y: a.y, tk: e.tk }); a.est = 1; a.abre = a.seg = null; a.disf = [k, 0]; a.cor++;
  suspeitar(e, i, a.x, a.y, 100, [k]); avisar(e, a.x, a.y, ["gelo", k], [i, k]); return null;
}

// ---------- reunião ----------
export function reunir(e, quem, corpo) {
  const x = vida(e), { T } = x; for (let i = 0; i < e.j.length; i++) if (e.j[i].tun >= 0) e.j[i].tun = -1;
  const novos = e.j.flatMap((j, i) => (j.est === 1 && !e.sabidos.includes(i) ? [i] : [])), onde = corpo ? salaEm(T, corpo.x, corpo.y) : -1;
  e.reu = { n: (e.reu?.n ?? 0) + 1, quem, corpo: corpo ? corpo.i : -1, onde, novos, sinais: [], conta: {}, prontos: [], votos: {}, saiu: null, robos: 0 };
  e.j.forEach((j, i) => { j.m.fui = salaEm(T, j.x, j.y); if (!vivo(j)) return; if (corpo && i !== quem) j.m.sus[quem] += 4;
    // Com quem eu vi pela última vez quem foi congelado?
    const m = j.m; for (const w of novos) if (m.viu[w] && e.tk - m.viu[w] < 40 * SEG) e.j.forEach((b, q) => { if (q !== i && q !== w && vivo(b) && m.viu[q] && Math.abs(m.viu[q] - m.viu[w]) < 2 * SEG && m.onde[q] === m.onde[w]) m.sus[q] += 16; }); });
  e.sabidos.push(...novos); e.corpos = []; e.sab = null; e.portas = []; e.fase = "reuniao";
}
export function voltar(e, s) {
  const { T } = vida(e), l = s.embaralhar(T.nasce.map((_, i) => i)); e.fase = "jogo"; e.calma = e.tk + 15 * SEG; e.sabEm = Math.max(e.sabEm, e.tk + 12 * SEG); e.portaEm = Math.max(e.portaEm, e.tk + 10 * SEG);
  e.j.forEach((j, i) => { por(e, i, T.nasce[l[i]].x, T.nasce[l[i]].y); j.rec = e.tk + Math.round(recarga(e) * 0.7); j.disf = [i, 0]; j.cred = 20; j.m.a = null; j.m.corpo = 0; j.m.ate = 0; });
}
export const SINAIS = ["acusa", "defende", "com", "onde", "vi"];
export function sinal(e, i, v) {
  const r = e.reu, n = e.j.length; if (!vivo(e.j[i])) return "Fantasma não fala na reunião.";
  if (!Array.isArray(v) || v.length !== 2 || !SINAIS.includes(v[0]) || !Number.isInteger(v[1]) || v[1] < 0) return "Agora não dá.";
  if (v[0] === "onde" ? v[1] >= MAPAS[e.cfg.mapa].s.length : v[1] >= n || v[1] === i || !vivo(e.j[v[1]])) return "Escolha uma das opções.";
  if ((r.conta[i] ?? 0) >= 8) return "Você já deu 8 sinais nesta reunião."; if (r.sinais.some((q) => q[0] === i && q[1] === v[0] && q[2] === v[1])) return null;
  r.conta[i] = (r.conta[i] ?? 0) + 1; r.sinais.push([i, v[0], v[1]]); ouvir(e, i, v[0], v[1]); return null;
}
/** Os robôs escutam: acusação pesa, defesa alivia, e lugar mentido denuncia. */
function ouvir(e, i, t, a) {
  e.j.forEach((j, k) => { if (k === i || k === a || !vivo(j)) return; const f = 1 - Math.min(0.9, j.m.sus[i] / 100), u = j.m.sus; if (t === "acusa") u[a] += 9 * f; else if (t === "defende") u[a] -= 7 * f; else if (t === "com") u[a] -= 5 * f; else if (t === "onde" && j.m.viu[i] && e.tk - j.m.viu[i] < 6 * SEG && j.m.onde[i] >= 0 && j.m.onde[i] !== a) u[i] += 24; if (t !== "onde") u[a] = Math.max(0, u[a]); });
  if (t === "acusa" && vivo(e.j[a])) e.j[a].m.sus[i] += 6;
}
/** Conta os votos: sai quem teve mais, se passou dos pulos e não empatou. */
export function apurar(e) {
  const t = {}; for (const [i, v] of Object.entries(e.reu.votos)) if (vivo(e.j[i])) t[v] = (t[v] ?? 0) + 1; const l = Object.entries(t).sort((a, b) => b[1] - a[1]), k = l[0] && l[0][0] !== "-1" && (!l[1] || l[1][1] < l[0][1]) ? Number(l[0][0]) : -1;
  e.reu.saiu = k; e.fase = "apurado"; if (k < 0) return; const j = e.j[k]; j.est = 2; e.sabidos.push(k);
  if (j.papel === "bobo") acabar(e, "bobo", k); // a tela do voto mostra antes; o fim vem depois dela
  else conferir(e);
}
export function acabar(e, lado, quem = -1) { e.fim ??= { lado, quem }; }
export function conferir(e) {
  if (e.fim) return; const v = e.j.filter(vivo), s = v.filter((j) => eSab(j.papel)).length, [f, t] = barra(e);
  if (!s) acabar(e, "tripulacao", 1); else if (t && f >= t) acabar(e, "tripulacao", 0); else if (v.length - s <= 1) acabar(e, "sabotadores", 0);
}
export { conversar };

// ---------- o tempo ----------
export function passo(e, s) {
  e.tk++; const x = vida(e), { T, fech } = x;
  for (let i = 0; i < e.j.length; i++) {
    const j = e.j[i]; j.cred = Math.min(24, j.cred + 1); if (j.tun >= 0 && e.tk >= j.tunAte) sair(e, i); if (j.seg && e.tk > j.seg[1]) j.seg = null;
    if (e.gente[i].id && !e.fora.includes(i)) continue;
    // Robô, ou alguém que caiu: o boneco dele continua a partida, e o lugar espera a volta.
    if ((e.tk + i) % 5 === 0) { const a = pensar(e, x, i, s); if (a) agir(e, i, a.tipo, a.v, s); if (e.fase !== "jogo") return; }
    if (j.m.vai && j.tun < 0) { const dx = j.m.vai[0] - j.x, dy = j.m.vai[1] - j.y, d = Math.hypot(dx, dy), vel = velDe(e, j) * (e.gente[i].id ? 1 : 0.94), q = d > vel ? vel / d : 1; if (d > 0.02) [j.x, j.y] = mover(T, fech, j.x, j.y, dx * q, dy * q, !vivo(j)); if (e.gente[i].id) j.cor++; }
  }
  if (e.sab) consertar(e); if (e.portas.length) e.portas = e.portas.filter((p) => p[1] > e.tk);
  conferir(e); if (!e.fim && e.cfg.dura && e.tk >= e.cfg.dura * SEG) acabar(e, "sabotadores", 2);
}
/** Luz: um painel, quanto mais mãos mais rápido. Ar: os dois painéis, em qualquer ordem. Rádio: os dois acesos ao mesmo tempo (cada um fica aceso 20 s). */
function consertar(e) {
  const b = e.sab, cheio = 100; if (e.tk % 2 === 0) for (const j of e.j) if (j.seg && vivo(j)) { const k = j.seg[0], f = (j.papel === "mecanico" ? 3 : 1) * (b.t === "luz" ? 2.2 : 3.4); if (b.p[k] < cheio) b.p[k] = Math.min(cheio, b.p[k] + f); if (j.papel === "mecanico" && b.p[k] >= cheio) b.p.fill(cheio); if (b.p[k] >= cheio && b.t === "radio") (b.aceso ??= {})[k] = e.tk + 20 * SEG; }
  if (b.t === "radio") b.p.forEach((q, k) => { if (q >= cheio && e.tk > (b.aceso?.[k] ?? 1e9)) b.p[k] = 0; });
  if (b.p.every((q) => q >= cheio)) { e.sab = null; e.sabEm = e.tk + 26 * SEG; } else if (b.ate && e.tk >= b.ate) acabar(e, "sabotadores", 1);
}

// ---------- o recado de cada aparelho ----------
const cem = (v) => Math.round(v * 100);
/** O que o aparelho de `i` pode saber agora. Quem está fora da vista dele não aparece aqui de jeito nenhum. */
export function recado(e, i, tudo) {
  const x = vida(e); let u = x.ultimos.get(i); if (tudo || !u) x.ultimos.set(i, (u = { tk: -9, c: {} })); if (!tudo && e.tk - u.tk < 2) return null;
  const j = e.j[i], m = { k: e.tk }, poe = (k, v) => { const t = JSON.stringify(v); if (u.c[k] !== t) { u.c[k] = t; m[k] = v; } };
  // A ordem não conta quem é cópia: vai por cara e lugar.
  const l = vistos(e, i).map((k) => [cara(e, k), cem(e.j[k].x), cem(e.j[k].y), vivo(e.j[k]) ? 0 : 1]).sort((a, b) => a[0] - b[0] || a[1] - b[1]); poe("e", l.flat());
  poe("c", corposVistos(e, i).flatMap((c) => [c.i, cem(c.x), cem(c.y)])); poe("m", [j.cor & 1023, cem(j.x), cem(j.y)].slice(0, 1)); if (m.m) m.m = [j.cor & 1023, cem(j.x), cem(j.y)];
  publico(e, poe); const s = eSab(j.papel); poe("q", [j.est, j.rec, s ? e.sabEm : 0, s ? e.portaEm : 0, j.tun, j.emer, j.curou, j.disf[1] > e.tk ? j.disf[0] : -1, j.disf[1], recarga(e), j.facil]); poe("t", j.tar.map((q) => q[1]));
  if (x.ev[i].length) { m.v = x.ev[i]; x.ev[i] = []; }
  if (Object.keys(m).length === 1 && e.tk - u.tk < 20) return null; u.tk = e.tk; return m;
}
const publico = (e, poe) => { poe("s", e.sab ? [e.sab.t, e.sab.ate, ...e.sab.p.map(Math.floor)] : null); poe("d", e.portas.map((p) => p[0])); poe("b", e.sab?.t === "radio" ? null : barra(e)); };
/** A tela grande: só o que todos já sabem. Nenhuma posição, nenhum papel, ninguém congelado antes da reunião. */
export function recadoTv(e, tudo) { if (!tudo && e.tk % 10) return null; const m = { k: e.tk }; publico(e, (k, v) => { m[k] = v; }); return m; }
