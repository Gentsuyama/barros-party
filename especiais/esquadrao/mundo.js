// A partida de verdade: mora na sala. Decide movimento, tiro, dano, dinheiro e bomba. O aparelho manda só o que apertou.
// `w` é o estado (JSON puro, vai na cópia da sala). `x` é o que se refaz: terreno, malha, posições de trás, avisos ainda não mandados e a cabeça dos robôs.
import { A_BOMBA, ARMAS, ATIRA, BOMBA, CAPACETE, CLARAO, COLETE, CORRIDA, dano, EXPLOSIVA, FACA, FOGO, FUMACA, GRANADA, KIT, LARGA, MAX_GRANADAS, melhorSlot, MIRA, naMao, PASSO_G, PASSO_R, passoArma, PISTOLA, precoDe, PRINCIPAL, sacar, TETO, U, USA } from "./armas.js?v=2917761bb5";
import { acerta, alturaDe, mover, olhoDe, rumo } from "./fisica.js?v=2917761bb5";
import { malhaDe } from "./malha.js?v=2917761bb5";
import { montar } from "./mapas.js?v=2917761bb5";
import { novaMente, pensar } from "./robos.js?v=2917761bb5";

export const TIQUE = 25, FOTO = 2, HIST = 24; // ms por passo da sala; passos por foto mandada; fotos guardadas
export const segs = (n) => Math.round((n * 1000) / TIQUE);
export const PREP = 0, RODADA = 1, POS = 2, ACABOU = 3;
export const MODOS = ["bomba", "mata", "todos", "corrida", "treino"];
export const T_PREP = 8, T_COMPRA = 20, T_RODADA = 100, T_BOMBA = 35, T_POS = 6, T_PLANTA = 3, T_DESARMA = 7, RENASCE = 3;
export const T_UNICA = 120, VOLTA_UNICA = [5, 8], DINHEIRO_UNICA = 5000; // a Bomba de partida única: tempo para plantar, quanto demora a voltar quem ataca e quem defende, dinheiro para uma arma boa
export const VOLTA_MAX = 7; // fotos: 250 ms de rede mais os 100 ms que os outros aparecem atrasados
export const META = { mata: [30, 50, 80], todos: [15, 25, 40] }; // eliminações para vencer no jogo sem tempo
export const COMECO = 800, RAIO_FUMACA = 3.4, RAIO_FOGO = 2.7;
const RODADAS = [5, 7, 13], MINUTOS = [3, 5, 8];
/** Avisos: o primeiro número de cada um. */
export const EV = { tiro: 1, som: 2, marca: 3, levou: 4, acertou: 5, saiu: 6, some: 7, passo: 8, estouro: 9, cego: 10, bomba: 11, sinal: 12, ponto: 13, grana: 14, recarrega: 15, golpe: 16, rodada: 17, pegou: 18, sobe: 19 };

/** Mata-mata sem renascer (só nos dois modos de eliminação): quem sai não volta, e vence quem ficar de pé. Partida guardada de antes da opção não tem o campo: renasce. */
export const mata = (w) => w.renasce === 0;
export const RESPIRO = 1.5, TREGUA = 15, REVELA = 95; // segundos: o que se espera depois da última queda; o começo em que ninguém se machuca; quando os rivais passam a aparecer no mapa de todos
/** Como é uma vida só, o tiro tira menos; depois que todos aparecem no mapa, vai voltando ao normal para a partida não se arrastar. */
const MAO_LEVE = [1, 1, 0.6, 0.35]; // robô que mira bem demais tira menos, para a partida não acabar em 20 segundos
const PESO = 0.2, FOLEGO = 3.5, pesoDoTiro = (w) => PESO + (1 - PESO) * Math.max(0, Math.min(1, (w.tk - w.ini - segs(REVELA)) / segs(50)));
export const tregua = (w) => mata(w) && (w.fase === PREP || w.tk < w.ini + segs(TREGUA));
export const revelou = (w) => mata(w) && w.fase === RODADA && w.tk >= w.ini + segs(REVELA);
/** A Bomba numa partida só: ninguém fica de fora. Quem sai volta à própria base com as armas. Desarmou, aparece outra bomba na base de quem ataca: vale até estourar uma ou o tempo acabar. */
export const unica = (w) => w.modo === "bomba" && w.max === 1;

export function criar(o, s) {
  const j = o.gente.map((g, i) => ({
    id: g.id, time: g.time, vivo: 0, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, ch: 1, ag: 0, pul: 0, yaw: 0, pit: 0, hp: 0, col: 0, cap: 0, kit: 0, bomba: 0, din: COMECO,
    prim: 0, pist: 1, gra: [0, 0, 0, 0], mao: 1, ant: 1, pe: [0, 13], re: [0, 52], t: 0, rec: 0, tiros: 0, raj: 0, ps: 250, rp: 0, ry: 0, lun: 0, gat: 0, gam: 0, fila: 0, lar: 0, uso: 0,
    usa: 0, k: 0, m: 0, a: 0, pts: 0, facil: 0, corpo: i, por: -1, olha: -1, ren: 0, cego: 0, prot: 0, pas: 0, ped: [], dn: {}, seq: 0, sub: 0, saiu: 0, doeu: 0, // saiu: o passo em que saiu de vez (0 = está de pé)
  }));
  const w = { mapa: o.mapa, modo: o.modo, dur: o.dur, nivel: o.nivel, fogo: o.fogo ? 1 : 0, livre: o.livre || o.modo === "treino" ? 1 : 0, semTempo: o.semTempo ? 1 : 0, tk: 0, fase: PREP, ate: 0, rodada: 0, max: o.max ?? RODADAS[o.dur], pl: [0, 0], atk: 0, der: [0, 0], j, g: [], fum: [], fog: [], cao: [], nc: 0, b: { e: 0, q: -1, x: 0, y: 0, z: 0, fim: 0 }, plantou: 0, fim: null, motivo: "", alvos: [], renasce: o.renasce === false && (o.modo === "mata" || o.modo === "todos") ? 0 : 1, decidido: 0 };
  const x = vida(w);
  if (unica(w)) { w.atk = s.int(0, 1); for (const q of j) q.din = DINHEIRO_UNICA; }
  if (w.modo === "bomba") novaRodada(w, x, s); else {
    w.fase = PREP; w.ate = segs(3);
    if (w.modo === "treino") w.alvos = j.map((p, i) => (p.id ? 0 : i % 2 ? 1 : 2)); // 1 = alvo que não atira, 2 = robô
    for (const i of j.keys()) nascer(w, x, i, s, true);
  }
  return w;
}
const vidas = new WeakMap();
/** O que não vai na cópia. Refeito quando a sala volta. */
export function vida(w) {
  let x = vidas.get(w); if (x) return x;
  const mapa = montar(w.mapa); x = { mapa, T: mapa.T, malha: malhaDe(mapa), hist: [], ev: [], mentes: w.j.map((_, i) => novaMente(w.tk * 31 + i * 7919 + 1)), saldo: w.j.map(() => 20), fora: new Set(), ve: w.j.map(() => w.j.map(() => -99)), lote: null, loteK: -1, ouviu: [], conta: new Map(), plano: null, cutuca: [] };
  vidas.set(w, x); return x;
}
export const ladoDe = (w, time) => (time === w.atk ? 0 : 1); // 0 ataca, 1 defende
export const rivais = (w, a, b) => a !== b && w.j[a].time !== w.j[b].time;
/** De quem é este boneco agora: da pessoa que assumiu, ou dele mesmo. */
export const donoDe = (w, b) => (w.j[b].por >= 0 ? w.j[b].por : b);
/** Quem mexe neste boneco: true = um robô. */
export const eRobo = (w, x, b) => { const d = donoDe(w, b); return !w.j[d].id || x.fora.has(d); };
const avisa = (x, tipo, o) => x.ev.push({ tipo, ...o });
const perde = (j) => { j.prim = 0; j.pist = 1; j.gra = [0, 0, 0, 0]; j.col = j.cap = j.kit = 0; };
const encher = (j) => { for (const s of [0, 1]) { const a = ARMAS[s ? j.pist : j.prim]; j.pe[s] = a.pente; j.re[s] = a.reserva; } };

function porEm(j, p, yaw) { Object.assign(j, { x: p[0], y: p[1], z: p[2], vx: 0, vy: 0, vz: 0, ch: 1, ag: 0, yaw, pit: 0, vivo: 1, hp: 100, t: 0, rec: 0, tiros: 0, raj: 0, ps: 250, rp: 0, ry: 0, lun: 0, usa: 0, cego: 0, dn: {}, ren: 0, pas: 0, por: -1 }); encher(j); sacar(j, melhorSlot(j)); }
const olhaMeio = (x, p) => Math.atan2(p[0] - x.mapa.larg / 2, p[2] - x.mapa.fundo / 2);

export function novaRodada(w, x, s) {
  w.rodada++; const meio = Math.floor(w.max / 2);
  if (w.max > 1 && w.rodada === meio + 1) { w.atk = 1 - w.atk; w.der = [0, 0]; for (const j of w.j) { j.din = COMECO; j.vivo = 0; } } // troca de lado: todo mundo recomeça do zero
  w.fase = PREP; w.ate = w.tk + segs(T_PREP); w.g = []; w.fum = []; w.fog = []; w.cao = []; w.plantou = 0; w.motivo = "";
  const lugar = x.mapa.nasce.map((l) => s.embaralhar(l)), n = [0, 0];
  for (const [i, j] of w.j.entries()) {
    if (!j.vivo) perde(j);
    if (w.livre) j.din = TETO;
    const l = ladoDe(w, j.time), p = lugar[l][n[l]++ % lugar[l].length]; j.bomba = 0; j.corpo = i; j.olha = -1; porEm(j, p, olhaMeio(x, p));
    if (l === 0) j.kit = 0;
    for (const it of j.ped) comprar(w, x, i, it, s); j.ped = [];
  }
  const atacam = [...w.j.keys()].filter((i) => ladoDe(w, w.j[i].time) === 0), gente = atacam.filter((i) => !eRobo(w, x, i)), q = gente.length && s.real() < 0.5 ? s.um(gente) : s.um(atacam);
  w.b = { e: 0, q, x: 0, y: 0, z: 0, fim: 0 }; w.j[q].bomba = 1; x.plano = null; x.mentes = w.j.map((_, i) => novaMente(w.tk * 31 + i * 7919 + s.int(1, 1e6))); x.hist = [];
  avisa(x, "rodada", { d: [EV.rodada, 0] });
}

/** Volta ao jogo (nos modos em que se volta): longe dos rivais e fora da vista deles. */
function nascer(w, x, i, s, comeco = false) {
  const j = w.j[i], m = x.malha; let melhor = null, nota = -1e9;
  if (w.modo === "corrida") { const a = CORRIDA[Math.min(j.sub, corridaDe(w).length - 1) + (15 - corridaDe(w).length)]; armar(j, a); j.col = 50; }
  else if (!j.prim && j.pist === 1 && !comeco && !j.id) perde(j);
  if (w.modo === "mata" || w.modo === "todos") { j.din = TETO; if (!j.id) { j.prim = s.um([4, 5, 6, 7, 9, 10, 11, 12, 13]); j.gra = [s.int(0, 1), 0, 0, 0]; } else if (!j.prim) j.prim = 5; j.col = 100; j.cap = 1; }
  if (unica(w)) { j.col = 100; j.cap = 1; }
  if (w.modo === "treino") { j.din = TETO; if (!j.id) j.prim = w.alvos[i] === 2 ? 5 : 0; }
  const casa = x.mapa.nasce[w.modo === "todos" || w.modo === "corrida" ? s.int(0, 1) : w.modo === "treino" ? (j.id ? 0 : 1) : ladoDe(w, j.time)], cand = Array.from({ length: 4 }, () => s.um(casa));
  if (w.modo === "treino" && !j.id) for (let k = 0; k < 6; k++) { const q = s.int(0, m.n - 1); if (m.zs[q] < x.mapa.fundo * 0.6 && m.ys[q] <= 2) cand.push([m.xs[q], m.ys[q], m.zs[q]]); }
  if (w.modo !== "treino" && w.modo !== "bomba" && (!comeco || w.modo !== "mata")) for (let k = 0; k < 14; k++) { const q = s.int(0, m.n - 1); if (m.ys[q] <= 1) cand.push([m.xs[q], m.ys[q], m.zs[q]]); }
  for (const p of cand) {
    let v = s.real() * 4, perto = 99;
    for (const [k, r] of w.j.entries()) { if (k === i || !r.vivo) continue; const d = Math.hypot(r.x - p[0], r.z - p[2]); if (rivais(w, i, k)) { perto = Math.min(perto, d); if (d < 45 && x.T.livre(p[0], p[1] + 1.5, p[2], r.x, olhoDe(r), r.z)) v -= 25; } else if (d < 1) v -= 20; else if (w.modo === "mata") v -= Math.min(30, d) * 0.12; }
    v += Math.min(22, perto); if (v > nota) { nota = v; melhor = p; }
  }
  porEm(j, melhor, w.modo === "treino" ? (j.id ? 0 : Math.PI) : olhaMeio(x, melhor)); j.corpo = i; j.prot = w.tk + segs(1.5); x.mentes[i] = novaMente(w.tk * 31 + i * 7919);
  if (unica(w)) { for (const it of j.ped) comprar(w, x, i, it, s); j.ped = []; }
}
const armar = (j, a) => { j.prim = 0; j.pist = 0; j.gra = [0, 0, 0, 0]; if (a > 3) j.prim = a; else if (a > 0) j.pist = a; };
export const corridaDe = (w) => CORRIDA.slice(w.dur === 0 ? 7 : 0);

// ---------- loja ----------
export const podeComprar = (w, x, i) => {
  const j = w.j[i]; if (w.modo === "corrida" || w.fase >= POS) return false;
  if (!j.vivo || j.corpo !== i) return false;
  if (w.modo !== "bomba") return true;
  return (w.fase === PREP || unica(w) || w.tk < w.ini + segs(T_COMPRA)) && x.mapa.nasce[ladoDe(w, j.time)].some((p) => Math.abs(p[0] - j.x) < 6 && Math.abs(p[2] - j.z) < 6);
};
/** Compra, ou devolve por que não deu. */
export function comprar(w, x, i, it, s) {
  const j = w.j[i], preco = precoDe(it); void s;
  if (it === 0 || it === A_BOMBA) return "Isso não se compra.";
  if (it === KIT && (w.modo !== "bomba" || ladoDe(w, j.time) === 0)) return "Só quem defende usa o kit.";
  const ja = it === COLETE ? j.col >= 100 : it === CAPACETE ? j.col >= 100 && j.cap : it === KIT ? j.kit : it >= EXPLOSIVA && it < 19 ? j.gra[it - EXPLOSIVA] >= MAX_GRANADAS[it - EXPLOSIVA] : j.prim === it || j.pist === it;
  if (ja) return "Você já tem.";
  const paga = it === CAPACETE && j.col >= 100 ? 350 : preco;
  if (!w.livre && w.modo === "bomba" && j.din < paga) return "Falta dinheiro.";
  if (!w.livre && w.modo === "bomba") j.din -= paga;
  if (it === COLETE) j.col = 100; else if (it === CAPACETE) { j.col = 100; j.cap = 1; } else if (it === KIT) j.kit = 1;
  else if (it >= EXPLOSIVA) j.gra[it - EXPLOSIVA]++;
  else { const c = it <= 3 ? 1 : 0; if (c ? j.pist > 1 : j.prim) cair(w, j, c); if (c) j.pist = it; else j.prim = it; j.pe[c] = ARMAS[it].pente; j.re[c] = ARMAS[it].reserva; sacar(j, c); }
  avisa(x, "pegou", { para: donoDe(w, i), d: [EV.pegou, it] });
  return null;
}
/** A arma vai para o chão. */
function cair(w, j, c, lanca = 0) {
  const a = c ? j.pist : j.prim; if (!a) return;
  if (w.modo === "bomba") { w.cao.push({ n: ++w.nc, a, x: +(j.x - Math.sin(j.yaw) * lanca).toFixed(2), y: j.y, z: +(j.z - Math.cos(j.yaw) * lanca).toFixed(2), pe: j.pe[c], re: j.re[c], tk: w.tk + segs(lanca ? 1 : 0.3) }); if (w.cao.length > 14) w.cao.shift(); }
  if (c) j.pist = 0; else j.prim = 0; j.pe[c] = j.re[c] = 0;
}
function pegar(w, x, b, it, troca) {
  const j = w.j[b], c = it.a <= 3 ? 1 : 0, tinha = c ? j.pist : j.prim; if (tinha && !troca) return false;
  w.cao.splice(w.cao.indexOf(it), 1); if (tinha) cair(w, j, c, 0.6);
  if (c) j.pist = it.a; else j.prim = it.a; j.pe[c] = it.pe; j.re[c] = it.re; if (troca || c === 0) sacar(j, c);
  avisa(x, "pegou", { para: donoDe(w, b), d: [EV.pegou, it.a] }); return true;
}
function largarBomba(w, x, j, lanca) { const px = j.x - Math.sin(j.yaw) * lanca, pz = j.z - Math.cos(j.yaw) * lanca, ok = x.T.cabe(px, j.y + 0.1, pz, 0.5); j.bomba = 0; w.b = { e: 1, q: -1, x: ok ? px : j.x, y: j.y, z: ok ? pz : j.z, fim: w.tk + segs(lanca ? 1.2 : 0) }; if (j.mao === BOMBA) sacar(j, melhorSlot(j)); avisa(x, "bomba", { time: j.time, d: [EV.bomba, 1] }); }

// ---------- um comando ----------
/** `volta`: em que foto quem atirou estava vendo os outros (pode ter fração). */
export function comando(w, x, b, c, u, seq, volta) {
  const j = w.j[b]; if (!j.vivo) return;
  const parado = w.fase === PREP && w.modo === "bomba", antes = [j.x, j.z]; j.yaw = c.yaw; j.pit = c.pit;
  const v = mover(x.T, j, c, u / U, parado || j.usa > 0 || w.fase === PREP);
  if (j.queda) { const q = j.queda; j.queda = 0; if (q > 11.5) ferir(w, x, b, -1, 0, Math.round((q - 11.5) * 14), 0, 0, j.x, j.z); if (!j.vivo) return; }
  if (j.ch && v > 3.1) { j.pas += Math.hypot(j.x - antes[0], j.z - antes[1]); if (j.pas > 2.1) { j.pas = 0; avisa(x, "passo", { de: b, x: j.x, y: j.y, z: j.z }); } }
  const trava = w.fase === PREP || w.fase === ACABOU || j.usa > 0, r = passoArma(j, trava ? { ...c, b: c.b & ~(ATIRA | MIRA) } : c, u, seq, v, j.ch);
  if (w.modo === "treino" || w.modo === "corrida") for (const q of [0, 1]) if (j.pe[q] !== undefined && (q ? j.pist : j.prim)) j.re[q] = ARMAS[q ? j.pist : j.prim].reserva;
  if (r) { if (r.tiros) atirar(w, x, b, r, volta); else if (r.golpe) golpear(w, x, b, r.forte, volta); else if (r.joga) jogar(w, x, b, r.joga, r.curto); if (!r.seco) j.prot = 0; }
  if ((c.b & LARGA) && !j.lar && w.modo === "bomba") { if (j.mao === BOMBA && j.bomba) largarBomba(w, x, j, 1.6); else if (j.mao <= PISTOLA && naMao(j)) { cair(w, j, j.mao, 1.6); sacar(j, melhorSlot(j)); } }
  j.lar = c.b & LARGA ? 1 : 0;
  usar(w, x, b, c, u);
}
function usar(w, x, b, c, u) {
  const j = w.j[b], quer = !!(c.b & USA), novo = quer && !j.uso; j.uso = quer ? 1 : 0;
  if (w.modo !== "bomba") return;
  const lado = ladoDe(w, j.time), B = w.b;
  if (w.fase === RODADA && lado === 0 && B.e === 0 && j.bomba && j.ch && (quer || (j.mao === BOMBA && c.b & ATIRA)) && x.mapa.zona(j.x, j.z)) {
    if (!j.usa) avisa(x, "bomba", { d: [EV.bomba, 2], de: b, longe: 22, x: j.x, y: j.y, z: j.z });
    j.usa += u; if (j.usa >= T_PLANTA * U) { j.usa = 0; j.bomba = 0; w.plantou = 1; w.b = { e: 2, q: donoDe(w, b), x: j.x, y: j.y, z: j.z, fim: w.tk + segs(T_BOMBA) }; if (!w.semTempo) w.ate = w.b.fim; sacar(j, melhorSlot(j)); ganha(w, x, b, 300, 1); w.j[donoDe(w, b)].pts += 2; avisa(x, "bomba", { d: [EV.bomba, 3, x.mapa.zona(j.x, j.z)] }); }
    return;
  }
  if (w.fase === RODADA && lado === 1 && B.e === 2 && quer && Math.hypot(j.x - B.x, j.z - B.z) < 1.7 && Math.abs(j.y - B.y) < 1.3) {
    if (!j.usa) avisa(x, "bomba", { d: [EV.bomba, 4], de: b, longe: 22, x: j.x, y: j.y, z: j.z });
    j.usa += u; if (j.usa >= (j.kit ? T_DESARMA / 2 : T_DESARMA) * U) { j.usa = 0; B.e = 3; ganha(w, x, b, 300, 2); w.j[donoDe(w, b)].pts += 2; if (unica(w) && w.tk < w.lim) { const [bx, by, bz] = x.mapa.nasce[0][0]; w.b = { e: 1, q: -1, x: bx, y: by, z: bz, fim: w.tk }; w.ate = w.lim; w.plantou = 0; avisa(x, "bomba", { d: [EV.bomba, 7] }); return; } avisa(x, "bomba", { d: [EV.bomba, 5] }); fimRodada(w, x, j.time, "desarmou"); }
    return;
  }
  j.usa = 0;
  if (B.e === 1 && lado === 0 && w.tk >= B.fim && Math.hypot(j.x - B.x, j.z - B.z) < 1.1 && Math.abs(j.y - B.y) < 1.5) { w.b = { e: 0, q: b, x: 0, y: 0, z: 0, fim: 0 }; j.bomba = 1; avisa(x, "bomba", { time: j.time, d: [EV.bomba, 6] }); }
  for (const it of w.cao) if (w.tk >= it.tk && Math.hypot(j.x - it.x, j.z - it.z) < (novo ? 1.6 : 0.9) && Math.abs(j.y - it.y) < 1.5 && pegar(w, x, b, it, novo)) break;
}

/** Onde estava o boneco `b` na foto `t`. */
export function ondeEstava(w, x, b, t) {
  const j = w.j[b], h = x.hist, fim = h.length - 1; if (fim < 0 || t === null || t === undefined) return j;
  const f = Math.max(0, Math.min(fim, t - h[0].k)), i = Math.floor(f), p = h[i].p[b], q = i < fim ? h[i + 1].p[b] : j, r = f - i; if (!p || !p.v) return j;
  if (Math.abs(q.x - p.x) + Math.abs(q.z - p.z) > 3) return r < 0.5 ? p : q;
  return { x: p.x + (q.x - p.x) * r, y: p.y + (q.y - p.y) * r, z: p.z + (q.z - p.z) * r, ag: r < 0.5 ? p.ag : q.ag };
}
const agoraK = (w) => w.tk / FOTO;
const tempoDoTiro = (w, volta) => (volta === null || volta === undefined ? null : Math.max(agoraK(w) - VOLTA_MAX, Math.min(agoraK(w), volta)));

function atirar(w, x, b, r, volta) {
  const j = w.j[b], a = ARMAS[r.arma], oy = olhoDe(j), t = tempoDoTiro(w, volta), fins = [], tira = new Map();
  const vitimas = [...w.j.keys()].filter((k) => k !== b && w.j[k].vivo && (rivais(w, b, k) || w.fogo)).map((k) => [k, ondeEstava(w, x, k, t)]);
  for (const [yaw, pit] of r.tiros) {
    const [dx, dy, dz] = rumo(yaw, pit), parede = x.T.raio(j.x, oy, j.z, dx, dy, dz, a.longe), caixa = x.T.caixa, eixo = x.T.eixo; let d = parede, quem = -1, parte = 0;
    for (const [k, p] of vitimas) { const h = acerta(j.x, oy, j.z, dx, dy, dz, p, d); if (h) { d = h[0]; parte = h[1]; quem = k; } }
    fins.push([j.x + dx * d, oy + dy * d, j.z + dz * d, quem >= 0 ? 3 : caixa < 0 ? 4 : eixo]);
    if (quem >= 0) { const q = tira.get(quem) ?? { v: 0, c: 0, parte: 0 }, p = w.j[quem], [v, c] = dano(a, parte, d, p.col - q.c, p.cap); q.v += v; q.c += c; q.parte = Math.max(q.parte, parte); tira.set(quem, q); }
  }
  avisa(x, "tiro", { de: b, arma: r.arma, fins, x: j.x, y: oy, z: j.z }); x.ouviu.push([w.tk, b, j.x, j.z, 45]);
  for (const [k, q] of tira) ferir(w, x, k, b, r.arma, q.v, q.c, q.parte, j.x, j.z);
}
function golpear(w, x, b, forte, volta) {
  const j = w.j[b], oy = olhoDe(j), t = tempoDoTiro(w, volta); let melhor = null;
  for (const y of [0, -0.3, 0.3, -0.6, 0.6]) { const [dx, dy, dz] = rumo(j.yaw + y * 0.7, j.pit), par = x.T.raio(j.x, oy, j.z, dx, dy, dz, ARMAS[0].longe); for (const k of w.j.keys()) if (k !== b && w.j[k].vivo && (rivais(w, b, k) || w.fogo)) { const h = acerta(j.x, oy, j.z, dx, dy, dz, ondeEstava(w, x, k, t), par); if (h && (!melhor || h[0] < melhor[1])) melhor = [k, h[0]]; } if (melhor) break; }
  avisa(x, "golpe", { de: b, d: [EV.golpe, b, forte ? 1 : 0], x: j.x, y: oy, z: j.z });
  if (!melhor) return;
  const p = w.j[melhor[0]], costas = Math.cos(p.yaw - Math.atan2(-(p.x - j.x), -(p.z - j.z))) > 0.5, d = (forte ? 65 : 40) * (costas ? 2.6 : 1);
  ferir(w, x, melhor[0], b, 0, Math.round(p.col ? d * 0.85 : d), 0, 2, j.x, j.z);
}

export function ferir(w, x, v, a, arma, d, c, parte, ox, oz) {
  const p = w.j[v]; if (!p.vivo || w.fase === ACABOU || w.fase === PREP || p.prot > w.tk || tregua(w)) return;
  if (mata(w)) { const f = pesoDoTiro(w) * (a >= 0 && eRobo(w, x, a) ? MAO_LEVE[w.nivel] : 1); d *= f; c *= f; p.doeu = w.tk; }
  if (a >= 0 && a !== v && !rivais(w, a, v)) { if (!w.fogo) return; d *= 0.5; }
  if (w.j[donoDe(w, v)].facil) d *= 0.6; if (w.modo === "treino" && w.j[v].id) { if (a >= 0 && !w.j[a].id) { if (w.tk < (x.cutuca[v] ?? 0)) return; x.cutuca[v] = w.tk + segs(0.8); d = Math.min(d, 5); c = 0; } else d *= 0.35; } // treino é sem pressa: o time inteiro de robôs tira 5 de vida a cada 0,8 s
  d = Math.min(p.hp, Math.max(1, Math.round(d))); p.hp -= d; p.col = Math.max(0, p.col - c); if (!p.col) p.cap = 0;
  if (a >= 0 && a !== v) p.dn[a] = (p.dn[a] ?? 0) + d;
  avisa(x, "levou", { para: donoDe(w, v), assiste: v, d: [EV.levou, d, Math.round(ox * 10), Math.round(oz * 10)] });
  if (a >= 0 && a !== v) { avisa(x, "acertou", { para: donoDe(w, a), assiste: a, d: [EV.acertou, d, parte === 3 ? 1 : 0, p.hp <= 0 ? 1 : 0] }); const m = x.mentes[v]; if (m) { m.susto = [ox, oz, w.tk, a]; } }
  if (p.hp <= 0) sair(w, x, v, a, arma, parte === 3);
}
function ganha(w, x, b, v, motivo) { const d = donoDe(w, b), j = w.j[d]; if (w.modo !== "bomba" || w.livre) return; const era = j.din; j.din = Math.min(TETO, j.din + v); if (j.din !== era) avisa(x, "grana", { para: d, d: [EV.grana, j.din - era, motivo] }); }

function sair(w, x, v, a, arma, cabeca) {
  const p = w.j[v], dv = donoDe(w, v), da = a >= 0 ? donoDe(w, a) : -1; p.vivo = 0; p.hp = 0; p.usa = 0; p.lun = 0; p.vx = p.vz = 0;
  w.j[dv].m++;
  if (a >= 0 && a !== v) { const certo = rivais(w, a, v); w.j[da].k += certo ? 1 : -1; w.j[da].pts += certo ? 2 : -2; if (certo) ganha(w, x, a, ARMAS[arma].premio, 3);
    for (const [k, d] of Object.entries(p.dn)) if (+k !== a && d >= 35 && rivais(w, +k, v)) { const q = donoDe(w, +k); w.j[q].a++; w.j[q].pts++; } }
  avisa(x, "saiu", { d: [EV.saiu, da, dv, arma, cabeca ? 1 : 0] }); avisa(x, "some", { de: v, d: [EV.some, v, Math.round(p.x * 100), Math.round(p.y * 100), Math.round(p.z * 100)], x: p.x, y: p.y, z: p.z, tk: w.tk });
  if (w.modo === "bomba") { if (!unica(w)) cair(w, p, p.prim ? 0 : p.pist > 1 ? 1 : 0); if (p.bomba) largarBomba(w, x, p, 0); }
  if (w.j[dv].corpo === v && v !== dv) w.j[dv].corpo = dv; // o robô que a pessoa tinha assumido também saiu
  p.por = -1;
  const h = w.j[dv]; if (h.id) h.olha = proximoVivo(w, dv, a >= 0 ? -1 : -1, 1);
  if (unica(w)) { p.ren = w.tk + segs(VOLTA_UNICA[ladoDe(w, p.time)]); return; }
  if (w.modo === "bomba") return conferir(w, x);
  if (mata(w)) p.saiu = w.tk; else p.ren = w.tk + segs(w.modo === "treino" ? 1.5 : RENASCE);
  if (a < 0 || a === v || !rivais(w, a, v)) return;
  if (w.modo === "mata" && w.fase === RODADA) w.pl[w.j[a].time]++;
  if (w.semTempo && !mata(w) && w.fase === RODADA && (w.modo === "mata" ? w.pl[w.j[a].time] >= META.mata[w.dur] : w.modo === "todos" && w.j[da].k >= META.todos[w.dur])) return acabar(w, x, da); // sem relógio, vence quem chega primeiro
  if (w.modo === "corrida" && w.fase === RODADA) { const j = w.j[da], l = corridaDe(w); j.sub++; if (arma === 0 && j.sub < l.length && w.j[dv].sub > 0) w.j[dv].sub--; if (j.sub >= l.length) return acabar(w, x, da); armar(j, l[j.sub]); encher(j); sacar(j, melhorSlot(j)); avisa(x, "sobe", { para: da, d: [EV.sobe, l[j.sub], j.sub] }); }
}
/** O companheiro vivo seguinte, para assistir. */
export function proximoVivo(w, i, de, passo) { const n = w.j.length; for (let k = 1; k <= n; k++) { const q = (((de < 0 ? i : de) + k * passo) % n + n) % n; if (q !== i && w.j[q].vivo && w.j[q].time === w.j[i].time) return q; } return -1; }

function conferir(w, x) {
  if (w.fase !== RODADA) return; const vivos = [0, 0]; for (const j of w.j) if (j.vivo) vivos[ladoDe(w, j.time)]++;
  if (!vivos[1]) return fimRodada(w, x, w.atk, "todos"); // não sobrou quem desarme
  if (!vivos[0] && w.b.e !== 2) return fimRodada(w, x, 1 - w.atk, "todos");
}
export const premioDerrota = (seguidas) => Math.min(3400, 1400 + 500 * Math.max(0, seguidas - 1));
export function fimRodada(w, x, time, motivo) {
  if (w.fase !== RODADA) return; w.fase = POS; w.ate = w.tk + segs(T_POS); w.motivo = motivo; w.venceu = time; w.pl[time]++; w.der[time] = Math.max(0, w.der[time] - 1); w.der[1 - time]++;
  for (const [i, j] of w.j.entries()) { j.usa = 0; ganha(w, x, j.corpo === i ? i : j.corpo, j.time === time ? (motivo === "estourou" || motivo === "desarmou" ? 3500 : 3250) : premioDerrota(w.der[1 - time]) + (w.plantou && ladoDe(w, j.time) === 0 ? 800 : 0), j.time === time ? 4 : 5); }
  avisa(x, "rodada", { d: [EV.rodada, 1, time, ["todos", "tempo", "estourou", "desarmou"].indexOf(motivo)] });
}
/** Mata-mata: sobrou um lado só, ou já não há gente de verdade de pé. */
function sobrou(w) { const vivos = w.j.filter((j) => j.vivo); return new Set(vivos.map((j) => j.time)).size < 2 || (w.j.some((j) => j.id) && !vivos.some((j) => j.id)); }
/** Qual equipe foi melhor no mata-mata: mais gente de pé; se as duas caíram, quem durou mais; no resto, mais eliminações. */
function melhorTime(w) { const n = [0, 1].map((t) => { const l = w.j.filter((j) => j.time === t); const n = l.filter((j) => j.vivo).length, foi = Math.max(0, ...l.map((j) => j.saiu)); return [n, n ? 0 : foi, w.pl[t], foi]; }), k = n[0].findIndex((v, i) => v !== n[1][i]); return k < 0 ? -1 : n[0][k] > n[1][k] ? 0 : 1; }
function acabar(w, x, quem = -1) {
  if (w.fase === ACABOU) return; w.fase = ACABOU; w.ate = 0;
  const topo = [...w.j.keys()].sort((a, b) => (quem === a ? -1 : quem === b ? 1 : 0) || (mata(w) ? (w.j[b].saiu || 1e9) - (w.j[a].saiu || 1e9) : 0) || (w.modo === "corrida" ? w.j[b].sub - w.j[a].sub : 0) || w.j[b].k - w.j[a].k || w.j[a].m - w.j[b].m || w.j[b].pts - w.j[a].pts);
  w.fim = { ordem: topo, time: mata(w) && w.modo === "mata" ? melhorTime(w) : w.modo === "bomba" || w.modo === "mata" ? (w.pl[0] === w.pl[1] ? -1 : w.pl[0] > w.pl[1] ? 0 : 1) : -1 }; avisa(x, "rodada", { d: [EV.rodada, 2] });
}
export const encerrar = (w) => acabar(w, vida(w));

// ---------- granadas ----------
function jogar(w, x, b, tipo, curto) {
  const j = w.j[b], [dx, dy, dz] = rumo(j.yaw, Math.min(1.45, j.pit + (curto ? 0.25 : 0.12))), v = curto ? 7 : 16;
  w.g.push({ n: ++w.nc, t: tipo, q: b, x: j.x + dx * 0.3, y: olhoDe(j) - 0.05, z: j.z + dz * 0.3, vx: dx * v + j.vx * 0.6, vy: dy * v + 1, vz: dz * v + j.vz * 0.6, fim: w.tk + segs(tipo === EXPLOSIVA ? 1.7 : tipo === CLARAO ? 1.5 : 4) });
  avisa(x, "golpe", { de: b, d: [EV.golpe, b, 2], x: j.x, y: j.y, z: j.z });
}
function granadas(w, x, s) {
  const dt = TIQUE / 1000;
  for (const g of [...w.g]) {
    g.vy -= 13 * dt; let resta = dt, chao = false;
    for (let k = 0; k < 3 && resta > 1e-4; k++) {
      const v = Math.hypot(g.vx, g.vy, g.vz); if (v < 0.01) break; const d = x.T.raio(g.x, g.y, g.z, g.vx / v, g.vy / v, g.vz / v, v * resta + 0.08), bateu = x.T.caixa >= 0 && d < v * resta + 0.08, eixo = x.T.eixo, anda = bateu ? Math.max(0, d - 0.08) : v * resta;
      g.x += (g.vx / v) * anda; g.y += (g.vy / v) * anda; g.z += (g.vz / v) * anda; resta -= anda / v; if (!bateu) break;
      if (eixo === 1) { chao = g.vy < 0; g.vy *= -0.4; g.vx *= 0.65; g.vz *= 0.65; if (Math.abs(g.vy) < 1) g.vy = 0; } else if (eixo === 0) g.vx *= -0.5; else g.vz *= -0.5;
    }
    const parou = chao && Math.hypot(g.vx, g.vz) < 0.7;
    if (!(w.tk >= g.fim || (g.t === FUMACA && parou) || (g.t === FOGO && chao))) continue;
    w.g.splice(w.g.indexOf(g), 1); g.y = Math.max(0.1, g.y); estoura(w, x, g, s);
  }
  for (const f of [...w.fog]) {
    if (w.tk >= f.fim || w.fum.some((q) => Math.hypot(q.x - f.x, q.z - f.z) < RAIO_FUMACA && Math.abs(q.y - f.y) < 2)) { w.fog.splice(w.fog.indexOf(f), 1); continue; }
    if (w.tk % 10 === 0) for (const [k, j] of w.j.entries()) if (j.vivo && Math.hypot(j.x - f.x, j.z - f.z) < RAIO_FOGO + 0.2 && Math.abs(j.y - f.y) < 1.2) ferir(w, x, k, f.q, FOGO, 7, 0, 0, f.x, f.z);
  }
  w.fum = w.fum.filter((q) => w.tk < q.fim);
}
function estoura(w, x, g) {
  const p = { x: +g.x.toFixed(2), y: +g.y.toFixed(2), z: +g.z.toFixed(2) }; avisa(x, "estouro", { d: [EV.estouro, g.t, Math.round(p.x * 100), Math.round(p.y * 100), Math.round(p.z * 100)] }); x.ouviu.push([w.tk, g.q, p.x, p.z, 20]);
  if (g.t === FUMACA) { w.fum.push({ n: g.n, ...p, y: x.T.chaoEm(p.x, p.y + 0.1, p.z), ini: w.tk, fim: w.tk + segs(15) }); return; }
  if (g.t === FOGO) { w.fog.push({ n: g.n, ...p, y: x.T.chaoEm(p.x, p.y + 0.1, p.z), q: g.q, fim: w.tk + segs(6.5) }); return; }
  for (const [k, j] of w.j.entries()) {
    if (!j.vivo) continue; const oy = olhoDe(j), d = Math.hypot(j.x - p.x, j.y + 0.9 - p.y, j.z - p.z), ve = x.T.livre(p.x, p.y + 0.15, p.z, j.x, oy, j.z) || x.T.livre(p.x, p.y + 0.15, p.z, j.x, j.y + 0.6, j.z); if (!ve) continue;
    if (g.t === EXPLOSIVA) { if (d < 7.5) ferir(w, x, k, g.q, EXPLOSIVA, (j.col ? 0.72 : 1) * 98 * Math.max(0.05, 1 - (d / 7.5) ** 1.3), j.col ? 12 : 0, 2, p.x, p.z); }
    else if (d < 26 && !(w.fogo === 0 && k !== g.q && !rivais(w, g.q, k))) { const [dx, dy, dz] = rumo(j.yaw, j.pit), c = ((p.x - j.x) * dx + (p.y - oy) * dy + (p.z - j.z) * dz) / Math.max(0.3, d), t = (c > 0.4 ? 3.2 : c > -0.1 ? 1.6 : 0.6) * (1 - d / 32); const f = w.tk + segs(t); if (f > j.cego) { j.cego = f; avisa(x, "cego", { para: donoDe(w, k), assiste: k, d: [EV.cego, Math.round(t * 1000)] }); } }
  }
}
/** A fumaça tapa esta linha? */
export function tapa(w, ax, ay, az, bx, by, bz, r = RAIO_FUMACA * 0.8) {
  for (const q of w.fum) { if (w.tk < q.ini + 16) continue; const dx = bx - ax, dy = by - ay, dz = bz - az, l = dx * dx + dy * dy + dz * dz || 1e-9, t = Math.max(0, Math.min(1, ((q.x - ax) * dx + (q.y + 1.2 - ay) * dy + (q.z - az) * dz) / l)), ex = ax + dx * t - q.x, ey = ay + dy * t - q.y - 1.2, ez = az + dz * t - q.z; if (ex * ex + ey * ey + ez * ez < r * r) return true; }
  return false;
}

// ---------- o passo da sala ----------
export function passo(w, x, s) {
  if (w.fase === ACABOU) return; w.tk++;
  if (w.ate && w.tk >= w.ate) {
    if (w.fase === PREP) { w.fase = RODADA; w.ini = w.tk; w.ate = w.semTempo ? 0 : w.tk + (w.modo === "bomba" ? segs(w.max === 1 ? T_UNICA : T_RODADA) : segs((w.modo === "corrida" ? [5, 8, 12] : MINUTOS)[w.dur] * 60)); avisa(x, "rodada", { d: [EV.rodada, 3] }); w.lim = w.ate; if (unica(w)) for (const [i, j] of w.j.entries()) if (!j.prim) comprar(w, x, i, 5, s); /* quem não achou a loja não fica só com a pistola */ }
    else if (w.fase === RODADA && w.modo !== "bomba") return acabar(w, x);
    else if (w.fase === RODADA && w.b.e !== 2) fimRodada(w, x, 1 - w.atk, "tempo");
    else if (w.fase === POS) { if (Math.max(...w.pl) > w.max / 2) return acabar(w, x); novaRodada(w, x, s); }
  }
  if (w.modo === "bomba" && w.b.e === 2 && w.fase === RODADA && w.tk >= w.b.fim) {
    w.b.e = 4; avisa(x, "estouro", { d: [EV.estouro, A_BOMBA, Math.round(w.b.x * 100), Math.round(w.b.y * 100), Math.round(w.b.z * 100)] });
    fimRodada(w, x, w.atk, "estourou");
    for (const [k, j] of w.j.entries()) if (j.vivo) { const d = Math.hypot(j.x - w.b.x, j.z - w.b.z); if (d < 16) { j.prot = 0; ferir(w, x, k, -1, A_BOMBA, 220 * (1 - d / 16), 0, 2, w.b.x, w.b.z); } }
  }
  for (const [i, j] of w.j.entries()) {
    x.saldo[i] = Math.min(36, x.saldo[i] + 1.56); // 60 passos por segundo, com 4% de folga para relógio torto
    if (!j.vivo && j.ren && w.tk >= j.ren) { nascer(w, x, i, s); continue; }
    if (j.vivo && j.hp < 100 && w.tk % 4 === 0 && mata(w) && !revelou(w) && w.tk - j.doeu > segs(FOLEGO)) j.hp++; // recupera o fôlego longe da briga, até todos aparecerem no mapa
    if (j.vivo && eRobo(w, x, i)) comando(w, x, i, pensar(w, x, i, s), PASSO_R, w.tk * 16 + i, null);
  }
  granadas(w, x, s);
  if (mata(w) && w.fase === RODADA) { if (!w.decidido && sobrou(w)) w.decidido = w.tk + segs(RESPIRO); if (w.decidido && w.tk >= w.decidido) return acabar(w, x); } // o instante a mais é para todos verem a última queda
  if (x.ouviu.length) x.ouviu = x.ouviu.filter((o) => w.tk - o[0] < 40);
  if (w.tk % FOTO === 0) { x.hist.push({ k: w.tk / FOTO, p: w.j.map((j) => ({ x: j.x, y: j.y, z: j.z, ag: j.ag, v: j.vivo })) }); if (x.hist.length > HIST) x.hist.shift(); }
}

/** Os comandos que chegaram de uma pessoa. Quem manda mais rápido do que o tempo passa perde o excesso. Devolve quantos valeram. */
export function receber(w, x, i, p) {
  const j = w.j[i]; let n = 0;
  for (const [k, c] of p.c.entries()) {
    const seq = p.seq + k; if (seq <= j.seq) continue; // repetido
    j.seq = seq; if (x.saldo[i] < 1) continue; x.saldo[i]--; n++;
    comando(w, x, j.corpo, c, PASSO_G, seq, p.vendo);
  }
  return n;
}
/** Quem saiu assume um robô do próprio time. */
export function assumir(w, x, i) {
  const j = w.j[i], b = j.olha; if (w.modo !== "bomba" || unica(w) || w.fase !== RODADA || j.vivo || j.corpo !== i || b < 0) return "Agora não dá.";
  const q = w.j[b]; if (!q.vivo || q.id || q.por >= 0 || q.time !== j.time) return "Só dá para assumir um robô do seu time.";
  q.por = i; j.corpo = b; return null;
}
/** Fora da hora de comprar: fica anotado para o começo da próxima rodada. Pedir de novo desfaz. */
export function encomendar(w, i, it) { const j = w.j[i]; if (w.modo !== "bomba") return "Agora não dá."; const k = j.ped.indexOf(it); if (k >= 0) j.ped.splice(k, 1); else if (j.ped.length >= 7) return "A lista está cheia."; else j.ped.push(it); return null; }
/** Quem saiu de vez torce: todos ouvem, sempre a mesma palavra ("Boa!"). */
export const torcer = (x, i) => avisa(x, "sinal", { d: [EV.sinal, i, 6] });
/** Sinal pronto para o time (e um lugar marcado, se vier). */
export const avisarSinal = (x, time, i, q) => avisa(x, "sinal", { time, d: [EV.sinal, i, ...q] });
