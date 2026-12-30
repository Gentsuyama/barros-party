// A partida: ondas, monstrinhos, tiros, montagens e a turma. Uma conta só, que sempre dá o mesmo resultado, feita pela sala. O estado `w` é JSON puro;
// o que se refaz sozinho (malhas de caminho, filas de comandos, avisos) fica fora dele, em `vida(w)`.
import { ARMAS, ATIRA, BOLO, CAB, CABECA, CHEFES, danoDaArma, devolve, FOTO, GELEINHA, HABIL, MAX_NIVEL, MAX_OBRAS, MAX_VIVOS, MONSTROS, NIVEIS, NIVEL_OBRA, OBRAS, OFICIOS, OLHO, precoMelhora, precoObra, RECARREGA, S, SOPRO, TIQUE, VIDA, vidaObra } from "./dados.js?v=02de06fb7f";
import { campo, casaDe, desce, enxerga, lugar, meioX, meioZ, mover, podeObra, raio, soltar } from "./mapas.js?v=02de06fb7f";

export const EV = { sai: 1, caiu: 3, levantou: 4, nuvem: 5, onda: 6, venceu: 7, comido: 8, estouro: 9, habil: 10, sinal: 11, quebrou: 13, cuspe: 14, arma: 15, raio: 16, mordeu: 18, chefe: 19, roubou: 20, some: 21 };
const DT = TIQUE / 1000, seg = (s) => Math.round(s * S), cem = (v) => Math.round(v * 100) / 100, dm = (v) => Math.round(v * 10);
const LENTO = 0.45, TONTO = 20, LEVANTA = seg(2.5), CRESCE = 1.17; // quanto a força dos monstrinhos cresce a cada onda
export const maxTorres = (w) => Math.min(24, 8 + 2 * w.j.length);

const vivas = new WeakMap();
export function vida(w) {
  let x = vivas.get(w); if (x) return x;
  const L = lugar(w.mapa); x = { L, ev: [], fila: w.j.map(() => []), em: new Int16Array(L.solido.length).fill(-1), sujo: true, dChao: null, dLivre: campo(L, [L.bolo]), dSai: null, dObra: null, casas: new Map(), mentes: [], folga: [], fora: new Set(), mordeu: 0, conta: {} };
  vivas.set(w, x); return x;
}
/** Sorteio com semente, dentro do estado. */
export function sorte(w) { w.s = (w.s + 0x6d2b79f5) >>> 0; let t = w.s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
const um = (w, l) => l[Math.floor(sorte(w) * l.length)];

/** cfg: { mapa, nivel, ondas (0 = sem fim), semTempo, semente, gente: [{ id, nome }] } */
export function criar(cfg) {
  const L = lugar(cfg.mapa), n = cfg.gente.length, N = NIVEIS[cfg.nivel];
  const w = { tk: 0, s: cfg.semente >>> 0, mapa: cfg.mapa, nivel: cfg.nivel, ondas: cfg.ondas, semTempo: !!cfg.semTempo, fase: 0, onda: 1, ate: 0, bolo: BOLO, bolos: N.bolos, moedas: 0, g: 1, prox: 1, fh: 1, ini: 0, j: [], m: [], c: [], f: [], vazia: 0, troco: 0, vem: [], por: [], perdidas: 0, mortos: 0, chefes: 0 };
  w.j = cfg.gente.map((q, i) => { const c = L.nasce[i % L.nasce.length], a = i >= L.nasce.length ? 0.7 : 0; return { h: q.id ? 1 : 0, x: meioX(L, c) + a, z: meioZ(L, c) - a, ya: 0, pi: 0, hp: VIDA, est: 0, t: 0, re: 0, of: i % OFICIOS.length, hb: 0, ol: 0, a: [0, -1, -1], nv: [1, 1, 1], pe: [ARMAS[0].pente, 0, 0], mao: 0, cd: 0, rec: 0, es: 2, facil: 0, seq: 0, b: 0, pr: 0, k: 0, dm: 0, lv: 0, mo: 0, ro: 0, rc: 0, rd: 0, dor: -999 }; });
  const robos = cfg.gente.filter((q) => !q.id).length; w.g = Math.max(1, n - robos * 0.4);
  w.moedas = Math.round((130 + 60 * w.g) * N.moedas); preparar(w); return w;
}

// ---------- as ondas ----------
export const chefeDa = (w, onda) => (onda % 5 === 0 ? CHEFES[(w.mapa + onda / 5 - 1) % 5] : onda === w.ondas ? CHEFES[4] : -1);
/** Escolhe quem vem na próxima onda e por onde. Fica à vista de todos enquanto a turma monta. */
export function preparar(w) {
  const N = NIVEIS[w.nivel], o = w.onda, L = lugar(w.mapa), d = campo(L, [L.bolo]), chefe = chefeDa(w, o); w.fase = 0; w.m = []; w.f = [];
  w.ate = w.semTempo ? 0 : w.tk + seg(N.espera + (o === 1 ? 20 : 0)); for (const j of w.j) j.pr = 0;
  w.fh = N.hp * CRESCE ** (o - 1); let verba = (8 + 3.6 * (o - 1) + 0.26 * (o - 1) ** 2) * (0.4 + 0.6 * w.g) * N.qtd * (chefe >= 0 ? 0.55 : 1);
  const podem = MONSTROS.map((_, i) => i).filter((i) => MONSTROS[i].onda <= o), novos = podem.filter((i) => MONSTROS[i].onda === o && !MONSTROS[i].chefe), velhos = podem.filter((i) => !novos.includes(i) && !MONSTROS[i].chefe), escolhidos = [...novos]; // novidade sempre vem
  while (escolhidos.length < Math.min(5, 2 + Math.floor(o / 2)) && velhos.length) escolhidos.push(velhos.splice(Math.floor(sorte(w) * velhos.length), 1)[0]);
  if (!escolhidos.some((i) => MONSTROS[i].custo === 1)) escolhidos.push(o > 2 && sorte(w) < 0.5 ? 1 : 0);
  const quem = {}; let total = 0; while (verba > 0 && total < 150) { const t = um(w, escolhidos); quem[t] = (quem[t] ?? 0) + 1; verba -= MONSTROS[t].custo; total++; } if (verba > 0) w.fh *= 1 + verba / (150 * 2.2); // mais do que cabe vira força
  if (chefe >= 0) quem[chefe] = 1 + (w.nivel === 2 && o >= 15 ? 1 : 0);
  w.vem = Object.entries(quem).map(([t, n]) => [+t, n]).sort((a, b) => b[1] - a[1]);
  const longe = L.entra.map((c, i) => [i, d[c]]).sort((a, b) => b[1] - a[1]).map((q) => q[0]), quantas = Math.min(longe.length, 1 + Math.ceil(o / 2)); w.por = []; const de = longe.slice(0, Math.max(quantas, 3)); while (w.por.length < quantas) w.por.push(de.splice(Math.floor(sorte(w) * de.length), 1)[0]); w.por.sort((a, b) => a - b);
}
export function comecarOnda(w) {
  if (w.fase !== 0) return; const x = vida(w), lista = w.vem.flatMap(([t, n]) => (MONSTROS[t].chefe ? [] : Array(n).fill(t))), dura = seg(16 + Math.min(34, w.onda * 2)); w.fase = 1; w.ini = w.tk; w.ate = 0; w.f = [];
  for (let i = lista.length - 1; i > 0; i--) { const k = Math.floor(sorte(w) * (i + 1)); [lista[i], lista[k]] = [lista[k], lista[i]]; }
  let q = 0; while (q < lista.length) { const n = 2 + Math.floor(sorte(w) * 4), por = um(w, w.por), t = Math.floor((q / lista.length) * dura); for (let k = 0; k < n && q < lista.length; k++, q++) w.f.push([w.tk + 20 + t + k * 8, lista[q], por]); }
  for (const [t, n] of w.vem) if (MONSTROS[t].chefe) for (let k = 0; k < n; k++) w.f.push([w.tk + Math.floor(dura * 0.5) + k * 60, t, um(w, w.por)]);
  w.f.sort((a, b) => a[0] - b[0]); w.vazia = w.f.at(-1)[0]; x.ev.push([EV.onda, w.onda]);
}
function nascer(w, x, t, cx, cz) {
  const T = MONSTROS[t], h = Math.max(1, Math.round(T.hp * w.fh * (T.chefe ? 0.45 + 0.55 * w.g : 1)));
  const m = { n: w.prox, t, x: cem(cx), z: cem(cz), h, H: h, v: 0, l: 0, q: 0, a: 0, al: -1 }; w.prox = (w.prox % 8000) + 1; w.m.push(m); if (T.chefe) { m.a = w.tk + 60; x.ev.push([EV.chefe, t]); } return m;
}
function fimDaOnda(w, x) {
  x.ev.push([EV.venceu, w.onda]); const N = NIVEIS[w.nivel], chefe = chefeDa(w, w.onda) >= 0; if (chefe) w.chefes++;
  for (const j of w.j) { j.hp = VIDA; j.est = 0; j.re = 0; j.es += chefe ? 3 : 2; j.rec = 0; j.pe = j.a.map((a) => (a < 0 ? 0 : ARMAS[a].pente)); }
  for (const c of w.c) if (OBRAS[c.o].tapa) c.h = Math.min(vidaObra(c.o, c.nv), Math.round(c.h + vidaObra(c.o, c.nv) * 0.5));
  w.bolo = Math.min(BOLO, w.bolo + BOLO * 0.25); w.moedas += Math.round((40 + 8 * w.onda) * (0.4 + 0.6 * w.g) * N.moedas); x.sujo = true;
  if (w.ondas && w.onda >= w.ondas) { w.fase = 2; w.m = []; return; } w.onda++; preparar(w);
}
function comeram(w, x) {
  if (w.bolos <= 0) { w.bolo = 0; w.fase = 2; w.perdeu = 1; x.ev.push([EV.comido, -1]); return; }
  w.bolos--; w.perdidas++; w.bolo = BOLO; x.ev.push([EV.comido, w.bolos]); w.moedas += Math.round((70 + 15 * w.onda) * (0.4 + 0.6 * w.g)); for (const j of w.j) { j.hp = VIDA; j.est = 0; j.re = 0; } preparar(w);
}

// ---------- o que a pessoa pede (devolve o motivo, se não der) ----------
export function comprarArma(w, i, a) {
  const j = w.j[i]; if (!Number.isInteger(a) || a < 0 || a >= SOPRO) return "Isso não está na lista."; const s = j.a.indexOf(a), A = ARMAS[a];
  if (s >= 0) { if (j.nv[s] >= MAX_NIVEL) return "Já está no máximo."; if (j.es < precoMelhora(a)) return "Faltam estrelas."; j.es -= precoMelhora(a); j.nv[s]++; j.mao = s; return null; }
  if (w.onda < A.onda) return `Aparece na onda ${A.onda}.`; if (j.es < A.preco) return "Faltam estrelas.";
  let p = j.a.indexOf(-1); if (p < 0) p = j.mao || 1; j.es -= A.preco; j.a[p] = a; j.nv[p] = 1; j.pe[p] = A.pente; j.mao = p; j.rec = 0; return null;
}
export function trocarOficio(w, i, o) { if (!Number.isInteger(o) || !OFICIOS[o]) return "Escolha um dos cinco."; if (w.fase !== 0) return "Só entre as ondas."; w.j[i].of = o; return null; }
const perto = (w, i, c) => { const L = vida(w).L, j = w.j[i]; return Math.hypot(meioX(L, c) - j.x, meioZ(L, c) - j.z) <= 7.5; };
const obraEm = (w, c) => w.c.findIndex((q) => q.c === c);
export function montarObra(w, i, c, o) {
  const x = vida(w), j = w.j[i], O = OBRAS[o]; if (!O || !Number.isInteger(c)) return "Isso não está na lista."; if (j.est === 1) return "Primeiro alguém levanta você."; if (w.onda < O.onda) return `Aparece na onda ${O.onda}.`;
  if (!podeObra(x.L, c)) return "Aqui não dá para montar."; if (!perto(w, i, c)) return "Chegue mais perto."; if (obraEm(w, c) >= 0) return "Já tem uma montagem aqui."; if (w.c.length >= MAX_OBRAS) return "Não cabe mais nada."; if (O.tipo === "torre" && w.c.filter((b) => OBRAS[b.o].tipo === "torre").length >= maxTorres(w)) return `Cabem ${maxTorres(w)} torres. Melhore as que tem.`; if (O.tapa && w.fase === 1 && w.m.some((m) => casaDe(x.L, m.x, m.z) === c && !MONSTROS[m.t].voa)) return "Tem monstrinho em cima.";
  const p = precoObra(o, 1, j.of === 1); if (w.moedas < p) return "Faltam moedas."; w.moedas -= p; w.c.push({ n: w.prox, c, o, nv: 1, h: vidaObra(o, 1), v: 0, tu: 0 }); w.prox = (w.prox % 8000) + 1; j.mo++; x.sujo = true; return null;
}
export function mexerObra(w, i, c, q) { // q: 1 melhora, 2 conserta, 3 desmonta
  const x = vida(w), k = obraEm(w, c), j = w.j[i]; if (k < 0) return "Não tem nada aqui."; if (j.est === 1) return "Primeiro alguém levanta você."; if (!perto(w, i, c)) return "Chegue mais perto."; const b = w.c[k], cheia = vidaObra(b.o, b.nv);
  if (q === 1) { if (b.nv >= MAX_NIVEL) return "Já está no máximo."; const p = precoObra(b.o, b.nv + 1, j.of === 1); if (w.moedas < p) return "Faltam moedas."; w.moedas -= p; b.nv++; b.h = vidaObra(b.o, b.nv); x.sujo = true; return null; }
  if (q === 2) { if (b.h >= cheia) return "Está inteira."; const p = consertoDe(b); if (w.moedas < p) return "Faltam moedas."; w.moedas -= p; b.h = cheia; return null; }
  if (q === 3) { if (w.fase !== 0) return "Só entre as ondas."; w.moedas += devolve(b); w.c.splice(k, 1); x.sujo = true; return null; } return "Agora não dá.";
}
export const consertoDe = (b) => (OBRAS[b.o].tapa ? Math.max(1, Math.ceil(OBRAS[b.o].preco * 0.4 * (1 - b.h / vidaObra(b.o, b.nv)))) : 0);
export function pronto(w, i, v) { if (w.fase !== 0) return "A onda já começou."; w.j[i].pr = v ? 1 : 0; return null; }
export const faltaPronto = (w) => w.j.flatMap((j, i) => (j.h && !j.pr && !vida(w).fora.has(i) ? [i] : []));
export function receber(w, i, p) { const x = vida(w), f = x.fila[i], ult = f.at(-1)?.seq ?? w.j[i].seq; p.c.forEach((c, k) => { const seq = p.seq + k; if (seq > ult && seq < ult + 200 || seq < w.j[i].seq - 400) f.push({ ...c, seq }); }); if (f.length > 24) f.splice(0, f.length - 24); }

// ---------- machucar ----------
function fere(w, x, m, dano, quem, e = null) {
  if (m.h <= 0) return; const T = MONSTROS[m.t], j = quem >= 0 ? w.j[quem] : null, chefe = !!T.chefe; if (T.casca && dano > 0) dano = Math.max(1.5, dano - T.casca * w.fh ** 0.5); if (!T.escudo && x.escudos.length && x.escudos.some((q) => (q.x - m.x) ** 2 + (q.z - m.z) ** 2 < 16)) dano *= 0.55;
  if (e) { if (e.lento) m.l = Math.max(m.l, w.tk + seg(e.lento)); const t = Math.max(e.gelo ?? 0, e.tonto ?? 0); if (t && w.tk >= (m.i ?? 0)) { m.q = Math.max(m.q, w.tk + seg(t * (chefe ? 0.2 : 1))); m.i = m.q + seg(chefe ? 3 : 1.2); } if (e.empurra && !(chefe && e.empurra < 1)) { const k = e.empurra * (chefe ? 0.12 : m.t === 2 ? 0.5 : 1) * (w.tk < (m.e ?? 0) ? 0.25 : 1), p = { x: m.x + e.dx * k, z: m.z + e.dz * k }; soltar(x.L, p, 0.4, T.voa ? () => false : (c) => x.L.solido[c]); m.x = cem(p.x); m.z = cem(p.z); if (e.empurra > 1 && w.tk >= (m.e ?? 0)) m.e = w.tk + seg(4); } }
  const tira = Math.min(m.h, dano); m.h = Math.round((m.h - dano) * 10) / 10; if (j) j.dm = Math.round(j.dm + tira); if (m.h <= 0) morre(w, x, m, quem);
}
function morre(w, x, m, quem) {
  const T = MONSTROS[m.t]; m.h = 0; w.mortos++; if (quem >= 0) w.j[quem].k++; w.troco = (w.troco ?? 0) + (T.vale * 0.55 + (m.a === 1 && T.rouba ? T.rouba : 0)) * NIVEIS[w.nivel].moedas; const inteiro = Math.floor(w.troco); w.moedas += inteiro; w.troco = cem(w.troco - inteiro); x.ev.push([EV.sai, m.n, m.t, dm(m.x), dm(m.z), quem, m.cab ? 1 : 0]);
  if (T.parte) for (let k = 0; k < T.parte; k++) nascer(w, x, GELEINHA, m.x + Math.cos(k * 2.1) * 0.5, m.z + Math.sin(k * 2.1) * 0.5);
  if (T.bomba && quem >= 0) for (const o of w.m) if (o !== m && o.h > 0 && Math.hypot(o.x - m.x, o.z - m.z) < T.bomba) fere(w, x, o, 45, quem); // estourada longe, pega os outros
}
function fereGente(w, x, i, dano) {
  const j = w.j[i]; if (j.est || j.ro > 0) return; j.hp = Math.max(0, j.hp - Math.max(1, Math.round(dano * NIVEIS[w.nivel].dano * (1 + 0.05 * (w.onda - 1)) * (j.facil ? 0.45 : 1) * (j.of === 2 ? 0.8 : 1)))); j.dor = w.tk;
  if (!j.hp) { j.est = 1; j.t = w.tk + seg(TONTO); j.re = 0; j.rec = 0; x.ev.push([EV.caiu, i]); }
}
function fereObra(w, x, b, dano) { if (b.h <= 0) return; b.h = Math.round(b.h - dano * (1 + 0.05 * (w.onda - 1)) * NIVEIS[w.nivel].dano); if (b.h <= 0) { x.sujo = true; x.ev.push([EV.quebrou, b.n, b.c, b.o]); } }
function fereBolo(w, x, dano) { w.bolo = Math.max(0, Math.round(w.bolo - dano * (1 + 0.06 * (w.onda - 1)) * NIVEIS[w.nivel].dano)); if (w.tk - x.mordeu > 20) { x.mordeu = w.tk; x.ev.push([EV.mordeu]); } }

// ---------- os tiros da turma ----------
const visivel = (w, m, px, pz) => { const T = MONSTROS[m.t]; return m.h > 0 && !(T.cava && !m.a) && !(T.some && (m.x - px) ** 2 + (m.z - pz) ** 2 > 90); };
/** O tiro de gente passa na altura da cabeça? Robô mira reto e não ganha isto. */
function naCabeca(j, m, t) { const T = MONSTROS[m.t]; if (!j.h || T.chefe || !T.e || (T.cava && !m.a)) return false; const y = OLHO + Math.tan(j.pi) * Math.max(0.5, t) - (T.voa ? 0.75 : 0); return y > CAB[0] * T.e && y < CAB[1] * T.e; }
function atirar(w, x, i, j) {
  const nuvem = j.est === 2, s = j.mao, a = nuvem ? SOPRO : j.a[s], A = ARMAS[a], forca = danoDaArma(a, nuvem ? 1 : j.nv[s]) * (j.ol > w.tk ? 2 : 1) * (j.of === 4 ? 1.12 : 1) * (j.facil ? 1.3 : 1);
  j.cd = w.tk + Math.max(1, Math.round(A.cad * S)); if (A.pente && !nuvem) { j.pe[s]--; if (j.pe[s] <= 0) j.rec = w.tk + seg(A.rec * (j.of === 3 ? 0.65 : 1)); }
  if (A.perto) { const dx = -Math.sin(j.ya), dz = -Math.cos(j.ya); for (const m of w.m) { const ex = m.x - j.x, ez = m.z - j.z, d = Math.hypot(ex, ez) || 1; if (visivel(w, m, j.x, j.z) && d < A.longe + MONSTROS[m.t].r && (d < 1.4 || (ex * dx + ez * dz) / d > -0.1)) fere(w, x, m, forca, i, { empurra: A.empurra, dx: ex / d, dz: ez / d }); } return; }
  const folga = 0.26 + (j.facil ? 0.5 : 0), giro = 0.022 + (j.facil ? 0.05 : 0);
  for (let p = 0; p < A.leque; p++) {
    const g = j.ya + (p - (A.leque - 1) / 2) * (A.leque > 1 ? (A.abre * 2) / A.leque : 0) + (sorte(w) - 0.5) * A.abre * (A.leque > 1 ? 0.4 : 1), dx = -Math.sin(g), dz = -Math.cos(g); let ate = raio(x.L, j.x, j.z, dx, dz, A.longe); if (A.area && j.pi < -0.12) ate = Math.min(ate, Math.max(2, 1.6 / Math.tan(-j.pi))); // mirar para o chão estoura mais perto
    const pega = []; for (const m of w.m) { if (!visivel(w, m, j.x, j.z)) continue; const ex = m.x - j.x, ez = m.z - j.z, t = ex * dx + ez * dz; if (t < -0.3 || t > ate + MONSTROS[m.t].r) continue; if (Math.abs(ex * dz - ez * dx) < MONSTROS[m.t].r + folga + t * giro) pega.push([t, m]); }
    pega.sort((q, r) => q[0] - r[0]); const ef = { lento: A.lento, gelo: A.gelo, empurra: A.empurra, dx, dz };
    if (A.area) { const t = pega.length ? Math.max(0, pega[0][0]) : ate; estoura(w, x, j.x + dx * t, j.z + dz * t, A.area, forca, i, ef, a); continue; }
    for (const [t, m] of pega.slice(0, A.fura + 1)) { const cab = A.leque === 1 && naCabeca(j, m, t); m.cab = cab ? 1 : 0; fere(w, x, m, cab ? forca * CABECA : forca, i, ef); }
    if (A.cadeia && pega.length) x.ev.push([EV.raio, dm(j.x), dm(j.z), ...pula(w, x, pega[0][1], A.cadeia, forca * 0.7, i, 5.5)]);
  }
}
function estoura(w, x, px, pz, r, dano, quem, e, tipo) { x.ev.push([EV.estouro, dm(px), dm(pz), dm(r), tipo]); for (const m of [...w.m]) { if (m.h <= 0 || (MONSTROS[m.t].cava && !m.a)) continue; const dx = m.x - px, dz = m.z - pz, d = Math.hypot(dx, dz), R = r + MONSTROS[m.t].r; if (d < R) fere(w, x, m, dano * (1 - 0.5 * (d / R)), quem, e && { ...e, dx: d > 0.1 ? dx / d : e.dx ?? 0, dz: d > 0.1 ? dz / d : e.dz ?? 0 }); } }
/** O raio que pula: devolve os pontos por onde passou. */
function pula(w, x, m, n, dano, quem, alcance) { const ja = new Set([m]), r = [dm(m.x), dm(m.z)]; for (; n > 0; n--) { let q = null, d = alcance * alcance; for (const o of w.m) { if (ja.has(o) || !visivel(w, o, m.x, m.z)) continue; const e = (o.x - m.x) ** 2 + (o.z - m.z) ** 2; if (e < d) { d = e; q = o; } } if (!q) break; ja.add(q); r.push(dm(q.x), dm(q.z)); fere(w, x, q, dano, quem); m = q; } return r; }
function habilidade(w, x, i, j) {
  if (j.est || w.tk < j.hb) return; j.hb = w.tk + seg(OFICIOS[j.of].cada); x.ev.push([EV.habil, i, j.of]); const em = (q, r) => Math.hypot(q.x - j.x, q.z - j.z) < r;
  if (j.of === 0) { for (const [k, q] of w.j.entries()) if (em(q, 9) && q.est !== 2) { if (q.est) { levanta(w, x, k, i); j.lv++; } q.hp = Math.min(VIDA, q.hp + 60); } }
  else if (j.of === 1) { for (const c of w.c) if (Math.hypot(meioX(x.L, c.c) - j.x, meioZ(x.L, c.c) - j.z) < 12) c.tu = w.tk + seg(9); }
  else if (j.of === 2) { for (const m of [...w.m]) { const d = Math.hypot(m.x - j.x, m.z - j.z) || 1; if (d < 6.5 + MONSTROS[m.t].r && m.h > 0) fere(w, x, m, 25, i, { empurra: 4.5, tonto: 2, dx: (m.x - j.x) / d, dz: (m.z - j.z) / d }); } }
  else if (j.of === 3) { for (const m of w.m) if (em(m, 10)) fere(w, x, m, 0, i, { gelo: 4 }); } else j.ol = w.tk + seg(6);
}
function levanta(w, x, i, por) { const j = w.j[i]; j.est = 0; j.hp = 50; j.re = 0; j.t = 0; j.dor = w.tk; x.ev.push([EV.levantou, i, por]); }

// ---------- os monstrinhos ----------
function refazer(w, x) {
  x.sujo = false; w.c = w.c.filter((c) => !OBRAS[c.o].tapa || c.h > 0); x.em.fill(-1); w.c.forEach((c, k) => { x.em[c.c] = k; });
  const custo = (c) => { const k = x.em[c]; return k >= 0 && OBRAS[w.c[k].o].tapa ? 3 + Math.min(13, w.c[k].h / 110) : 0; };
  x.dChao = campo(x.L, [x.L.bolo], custo, x.dChao ?? undefined); x.dSai ??= campo(x.L, x.L.entra); const tapa = w.c.filter((c) => OBRAS[c.o].tapa).map((c) => c.c); x.dObra = tapa.length ? campo(x.L, tapa, null, x.dObra ?? undefined) : null;
}
const barra = (w, x, c) => { const k = x.em[c]; return k >= 0 && w.c[k].h > 0 && OBRAS[w.c[k].o].tapa ? w.c[k] : null; };
function monstrinho(w, x, m) {
  const T = MONSTROS[m.t], L = x.L; if (m.q > w.tk) return; const fuga = T.rouba && m.a === 1, fundo = T.cava && !m.a; let vel = T.vel * (m.l > w.tk ? LENTO : 1) * (!T.batuque && x.batuques.some((q) => (q.x - m.x) ** 2 + (q.z - m.z) ** 2 < 49) ? 1.4 : 1) * (x.brava ? 1.5 : 1);
  if (T.chefe) vel *= especial(w, x, m, T); if (T.cura && !x.brava && (w.tk + m.n) % 20 === 0) for (const o of w.m) if (o !== m && o.h > 0 && o.h < o.H && (o.x - m.x) ** 2 + (o.z - m.z) ** 2 < 30) o.h = Math.min(o.H, Math.round(o.h + T.cura * w.fh * (MONSTROS[o.t].chefe ? 1.5 : 1)));
  // quem ele quer
  if ((w.tk + m.n) % 8 === 0 || m.al >= w.j.length || (m.al >= 0 && w.j[m.al].est)) { m.al = -1; if (!fuga && !T.roe && !fundo) { let d = T.cospe ? (T.cospe + 1) ** 2 : 22; w.j.forEach((j, i) => { if (j.est) return; const e = (j.x - m.x) ** 2 + (j.z - m.z) ** 2; if (e < d && (T.voa || enxerga(L, m.x, m.z, j.x, j.z))) { d = e; m.al = i; } }); if (m.al >= 0 && !T.cospe && (L.bx - m.x) ** 2 + (L.bz - m.z) ** 2 < 6) m.al = -1; } }
  const alvo = m.al >= 0 ? w.j[m.al] : null, bx = L.bx - m.x, bz = L.bz - m.z, db = Math.hypot(bx, bz), c = casaDe(L, m.x, m.z); let dx = 0, dz = 0, morde = null;
  if (fundo && (db < 8 || w.j.some((j) => !j.est && (j.x - m.x) ** 2 + (j.z - m.z) ** 2 < 9)) && !L.solido[c] && !barra(w, x, c)) { m.a = 1; m.v = w.tk + 14; x.ev.push([EV.arma, c, 1]); return; }
  if (fuga) { if (x.dSai[c] < 0.5) { m.h = 0; x.ev.push([EV.some, m.n]); return; } } else if (!fundo && db < 1.35 + T.r + (T.cospe && !alvo ? T.cospe - 2 : 0) && (!T.cospe || alvo || T.voa || enxerga(L, m.x, m.z, L.bx, L.bz))) morde = "bolo"; else if (alvo) { const d = Math.hypot(alvo.x - m.x, alvo.z - m.z); if (d < (T.cospe ? T.cospe : T.r + 0.95)) morde = "gente"; }
  let muro = null;
  if (!morde) {
    if (T.voa || fundo) { const gx = alvo ? alvo.x - m.x : bx, gz = alvo ? alvo.z - m.z : bz, d = Math.hypot(gx, gz) || 1; dx = gx / d; dz = gz / d; }
    else {
      if (alvo) { const d = Math.hypot(alvo.x - m.x, alvo.z - m.z) || 1; dx = (alvo.x - m.x) / d; dz = (alvo.z - m.z) / d; }
      else { const campoDele = fuga ? x.dSai : T.pula ? x.dLivre : T.roe && x.dObra && db > 3 ? x.dObra : x.dChao, n = desce(L, campoDele, c, m.n & 7); let ax = L.bx, az = L.bz; if (n >= 0) { const v = ((m.n * 37) % 11) / 11 - 0.5; ax = meioX(L, n) + v; az = meioZ(L, n) + (((m.n * 53) % 11) / 11 - 0.5); } const d = Math.hypot(ax - m.x, az - m.z) || 1; dx = (ax - m.x) / d; dz = (az - m.z) / d; }
      if (!T.pula && !fuga) muro = barra(w, x, casaDe(L, m.x + dx * (T.r + 0.45), m.z + dz * (T.r + 0.45))) ?? barra(w, x, c);
      if (T.pula && barra(w, x, casaDe(L, m.x + dx, m.z + dz))) vel *= 1.5;
    }
  }
  if (T.bomba && (morde || muro)) { x.ev.push([EV.estouro, dm(m.x), dm(m.z), dm(T.bomba), 90]); w.j.forEach((j, i) => { if (Math.hypot(j.x - m.x, j.z - m.z) < T.bomba) fereGente(w, x, i, T.dano * 0.6); }); for (const b of w.c) if (OBRAS[b.o].tapa && Math.hypot(meioX(L, b.c) - m.x, meioZ(L, b.c) - m.z) < T.bomba + 0.6) fereObra(w, x, b, T.dano * 2.4); if (db < T.bomba + 1) fereBolo(w, x, T.dano); m.h = 0; x.ev.push([EV.sai, m.n, m.t, dm(m.x), dm(m.z), -1]); return; }
  if (morde || muro) {
    m.w = w.tk; if (w.tk >= m.v) { m.v = w.tk + seg(T.cad);
      if (T.cospe && morde) x.ev.push([EV.cuspe, dm(m.x), dm(m.z), dm(morde === "bolo" ? L.bx : alvo.x), dm(morde === "bolo" ? L.bz : alvo.z), m.t]);
      if (muro) { fereObra(w, x, muro, T.dano * (T.roe ? 3 : 1)); const O = OBRAS[muro.o]; if (O.dano && O.tipo === "muro") fere(w, x, m, O.dano * NIVEL_OBRA[muro.nv - 1], -1); }
      else if (morde === "bolo") { if (T.rouba) { const q = Math.min(w.moedas, T.rouba); w.moedas -= q; m.a = 1; if (q) x.ev.push([EV.roubou, q]); } else fereBolo(w, x, T.dano); }
      else { fereGente(w, x, m.al, T.dano); if (T.chefe === 3) w.j.forEach((j, i) => { if (i !== m.al && Math.hypot(j.x - alvo.x, j.z - alvo.z) < 2.2) fereGente(w, x, i, T.dano * 0.7); }); if (T.chefe && T.chefe !== 3) w.j.forEach((j, i) => { if (i !== m.al && Math.hypot(j.x - m.x, j.z - m.z) < T.r + 1.4) fereGente(w, x, i, T.dano * 0.8); }); }
    }
    if (m.h <= 0) return; vel = 0;
  }
  // andar sem se amontoar
  let sx = 0, sz = 0; for (const o of x.casas.get(c) ?? []) if (o !== m) { const ex = m.x - o.x, ez = m.z - o.z, d2 = ex * ex + ez * ez, R = (T.r + MONSTROS[o.t].r) * 0.9; if (d2 < R * R) { const d = Math.sqrt(d2) || 0.01; sx += d2 < 0.0004 ? (m.n % 3) - 1 : (ex / d) * (1 - d / R); sz += d2 < 0.0004 ? (m.n % 2) - 0.5 : (ez / d) * (1 - d / R); } }
  if (!vel && !sx && !sz) return; const p = { x: m.x + (dx * vel + Math.max(-1.4, Math.min(1.4, sx * 2.4))) * DT, z: m.z + (dz * vel + Math.max(-1.4, Math.min(1.4, sz * 2.4))) * DT };
  soltar(L, p, Math.min(T.r, 0.6), T.voa || fundo ? () => false : T.pula || fuga ? (q) => L.solido[q] : (q) => L.solido[q] || !!barra(w, x, q)); m.x = cem(p.x); m.z = cem(p.z);
  // o que há no chão
  if (T.voa || fundo) return; const k = x.em[casaDe(L, m.x, m.z)]; if (k < 0) return; const b = w.c[k], O = OBRAS[b.o]; if (O.tapa) return; const f = NIVEL_OBRA[b.nv - 1];
  if (b.o === 10) { m.l = Math.max(m.l, w.tk + [4, 16, 34][b.nv - 1]); return; } if (w.tk < b.v) return;
  if (b.o === 12) { b.v = w.tk + seg(O.cad); for (const o of [...(x.casas.get(b.c) ?? [])]) if (o.h > 0 && !MONSTROS[o.t].voa) fere(w, x, o, O.dano * f, -1); return; }
  b.v = w.tk + seg(O.cad / (b.nv === 3 ? 1.5 : 1)); x.ev.push([EV.arma, b.c, 0]);
  if (b.o === 11) fere(w, x, m, O.dano * f, -1, { tonto: O.tonto * f }); else if (b.o === 13) fere(w, x, m, O.dano * f, -1, { empurra: O.empurra, tonto: 0.8, dx: -dx, dz: -dz }); else if (b.o === 14) estoura(w, x, meioX(L, b.c), meioZ(L, b.c), O.area, O.dano * f, -1, null, 91);
}
/** O que cada chefão faz de tempos em tempos. Devolve o quanto ele corre agora. */
function especial(w, x, m, T) {
  const k = T.chefe, vai = w.tk >= m.a && w.tk > m.q;
  if (k === 1) { if (vai) { m.a = w.tk + seg(6); if (w.m.length < MAX_VIVOS) for (const q of [-1, 1]) nascer(w, x, 0, m.x + q, m.z + 0.5); } return 1; }
  if (k === 2) { if (vai) m.a = w.tk + seg(8); return m.a - w.tk > seg(5.8) ? 2.7 : 1; }
  if (k === 4) { if (vai) { m.a = w.tk + seg(8); x.ev.push([EV.estouro, dm(m.x), dm(m.z), 70, 92]); for (const b of w.c) if (Math.hypot(meioX(x.L, b.c) - m.x, meioZ(x.L, b.c) - m.z) < 8) b.v = Math.max(b.v, w.tk + seg(3.5)); } return 1; }
  if (k === 5) { if (vai) { m.a = w.tk + seg(7); m.h = Math.min(m.H, Math.round(m.h + m.H * 0.02)); if (w.m.length < MAX_VIVOS) for (const q of [-1, 1]) nascer(w, x, w.onda > 9 ? 1 : 0, m.x + q, m.z); } return m.h < m.H / 2 ? 1.35 : 1; }
  return 1;
}

// ---------- as torres ----------
function torres(w, x) {
  const musica = w.c.filter((c) => c.o === 8 && c.h > 0);
  for (const b of w.c) {
    const O = OBRAS[b.o]; if (O.tipo !== "torre" || w.tk < b.v || b.h <= 0) continue; const px = meioX(x.L, b.c), pz = meioZ(x.L, b.c), f = NIVEL_OBRA[b.nv - 1], longe = O.longe * (1 + 0.1 * (b.nv - 1)), apressa = (b.tu > w.tk ? 2 : 1) * (b.o !== 8 && musica.some((q) => Math.hypot(meioX(x.L, q.c) - px, meioZ(x.L, q.c) - pz) < 7) ? 1.25 : 1), espera = Math.max(1, Math.round((O.cad * S) / apressa));
    if (b.o === 8) { b.v = w.tk + espera; for (const j of w.j) if (!j.est && j.hp < VIDA && Math.hypot(j.x - px, j.z - pz) < longe) j.hp = Math.min(VIDA, j.hp + Math.round(O.cura * f)); continue; }
    if (b.o === 5 || b.o === 6) { let foi = false; for (const m of w.m) { const dx = m.x - px, dz = m.z - pz, d = Math.hypot(dx, dz) || 1; if (d > longe || !visivel(w, m, px, pz)) continue; foi = true; fere(w, x, m, O.dano * f, -1, b.o === 5 ? { lento: 0.8 } : { empurra: O.empurra * (0.8 + 0.2 * b.nv), dx: dx / d, dz: dz / d }); } b.v = w.tk + (foi ? espera : 4); continue; }
    let q = null, nota = 1e9; for (const m of w.m) { const d2 = (m.x - px) ** 2 + (m.z - pz) ** 2; if (d2 > longe * longe || !visivel(w, m, px, pz)) continue; const n = Math.hypot(m.x - x.L.bx, m.z - x.L.bz) + (O.voa && !MONSTROS[m.t].voa ? 40 : 0); if (n < nota && raio(x.L, px, pz, (m.x - px) / Math.sqrt(d2 || 1), (m.z - pz) / Math.sqrt(d2 || 1), Math.sqrt(d2)) >= Math.sqrt(d2) - 1.2) { nota = n; q = m; } }
    if (!q) { b.v = w.tk + 4; continue; } b.v = w.tk + espera;
    if (O.area) estoura(w, x, q.x, q.z, O.area, O.dano * f, -1, null, 80); else if (O.cadeia) { fere(w, x, q, O.dano * f, -1); x.ev.push([EV.raio, dm(px), dm(pz), ...pula(w, x, q, O.cadeia, O.dano * f * 0.7, -1, 6)]); } else fere(w, x, q, O.dano * f, -1);
  }
}

// ---------- um passo ----------
/** `cabeca(i)`: o comando de quem é robô (ou de quem caiu da sala). */
export function passo(w, cabeca) {
  if (w.fase === 2) return; const x = vida(w); w.tk++; if (x.sujo || !x.dChao || (w.fase === 1 && w.tk % 40 === 0)) refazer(w, x);
  x.casas.clear(); x.batuques = []; x.escudos = []; for (const m of w.m) { const c = casaDe(x.L, m.x, m.z); let l = x.casas.get(c); if (!l) x.casas.set(c, (l = [])); l.push(m); if (MONSTROS[m.t].batuque) x.batuques.push(m); if (MONSTROS[m.t].escudo) x.escudos.push(m); }
  for (const [i, j] of w.j.entries()) {
    const f = x.fila[i], cs = []; if (!j.h || x.fora.has(i)) { const c = cabeca?.(i); if (c) cs.push(c); f.length = 0; } else { x.folga[i] = Math.min(12, (x.folga[i] ?? 0) + 1); if (f.length) { cs.push(f.shift()); x.folga[i]--; } if (f.length > 5 && x.folga[i] >= 1) { cs.push(f.shift()); x.folga[i]--; } } /* quem atrasou recupera, mas ninguém anda mais passos do que o tempo deu */
    j.b = 0; for (const c of cs) { j.ya = c.yaw; j.pi = c.pit; if (c.seq) j.seq = c.seq; mover(x.L, j, c, DT); j.b |= c.b; const s = (c.b >> 4) & 3; if (s && !j.est && j.a[s - 1] >= 0 && j.mao !== s - 1) { j.mao = s - 1; j.rec = 0; j.cd = Math.max(j.cd, w.tk + 4); if (ARMAS[j.a[j.mao]].pente && j.pe[j.mao] <= 0) j.rec = w.tk + seg(ARMAS[j.a[j.mao]].rec); } }
    if (j.est === 1) { let ajuda = 0; for (const [k, q] of w.j.entries()) if (k !== i && !q.est && Math.hypot(q.x - j.x, q.z - j.z) < 1.9) { ajuda += q.of === 0 ? 2 : 1; x.quem = k; } if (ajuda) { j.re += Math.min(3, ajuda); if (j.re >= LEVANTA) { w.j[x.quem].lv++; levanta(w, x, i, x.quem); } } else { j.re = Math.max(0, j.re - 1); if (w.tk >= j.t) { j.est = 2; x.ev.push([EV.nuvem, i]); } } continue; }
    if (j.b & HABIL && w.fase === 1) habilidade(w, x, i, j);
    if (j.rec && w.tk >= j.rec) { j.rec = 0; j.pe[j.mao] = ARMAS[j.a[j.mao]].pente; }
    const A = ARMAS[j.a[j.mao]]; if (j.b & RECARREGA && !j.rec && A.pente && j.pe[j.mao] < A.pente && !j.est) j.rec = w.tk + seg(A.rec * (j.of === 3 ? 0.65 : 1));
    if (j.b & ATIRA && w.tk >= j.cd && (j.est === 2 || (!j.rec && (!A.pente || j.pe[j.mao] > 0)))) atirar(w, x, i, j);
    if (!j.est && j.hp < VIDA && w.tk - j.dor > 120 && w.tk % 7 === 0) j.hp++;
    if (j.of === 1 && !j.est && w.tk % 20 === i % 20) for (const b of w.c) if (OBRAS[b.o].tapa && b.h < vidaObra(b.o, b.nv) && Math.hypot(meioX(x.L, b.c) - j.x, meioZ(x.L, b.c) - j.z) < 5) b.h = Math.min(vidaObra(b.o, b.nv), b.h + 14);
  }
  if (w.fase === 0) { // montando: a onda começa quando todos dizem "pronto"
    const falta = faltaPronto(w), alguem = w.j.some((j, i) => j.h && !x.fora.has(i)); if (!falta.length && (alguem || w.j.every((j) => !j.h)) && (!w.ate || w.ate > w.tk + 60)) w.ate = w.tk + 60; if (w.ate && w.tk >= w.ate) comecarOnda(w); w.m = w.m.filter((m) => m.h > 0); return;
  }
  while (w.f.length && w.f[0][0] <= w.tk && w.m.length < MAX_VIVOS) { const [, t, por] = w.f.shift(), c = x.L.entra[por]; nascer(w, x, t, meioX(x.L, c) + sorte(w) - 0.5, meioZ(x.L, c) + sorte(w) - 0.5); }
  const calma = w.tk - w.vazia; x.brava = calma > seg(40); if (calma > seg(110) && w.tk % 20 === 0) for (const m of [...w.m]) { m.h = Math.round(m.h - m.H * 0.08); if (m.h <= 0) morre(w, x, m, -1); } // ninguém fica perdido para sempre
  for (const m of [...w.m]) if (m.h > 0) monstrinho(w, x, m); torres(w, x);
  if (w.m.some((m) => m.h <= 0)) w.m = w.m.filter((m) => m.h > 0);
  if (w.bolo <= 0) return comeram(w, x); if (!w.f.length && !w.m.length) fimDaOnda(w, x);
}
void FOTO;
