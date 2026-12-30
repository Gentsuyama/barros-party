// O que cada aparelho recebe. A regra que guarda o segredo: quem se esconde vai na mesma lista das coisas do cenário, e o recado não muda em nada
// se, no lugar da pessoa, houver uma coisa de verdade igual. testes/vira-coisa.test.ts compara os dois recados, letra por letra.
//  * A sala nunca conta o número da arrumação: com ele daria para refazer as coisas de verdade e ver o que sobra.
//  * Cada aparelho tem a sua numeração, dada na ordem em que as coisas aparecem para ele; as que aparecem juntas vão em ordem de tipo e lugar.
//  * Só vai o que dá para ver dali. O que mudou longe dos olhos volta com outro número: ninguém fica sabendo que era a mesma coisa.
import { TAM } from "./coisas.js?v=02de06fb7f";
import { camera } from "./fisica.js?v=02de06fb7f";
import { ACABOU, AJUDANTE, COISA, ESCONDER, escondidos, FANTASMA, PROCURA, PROCURAR, REVELAR, robo, setor } from "./mundo.js?v=02de06fb7f";

const cinco = (v) => Math.round(v * 20), cm = (v) => Math.round(v * 100), mil = (v) => Math.round(v * 1024);
/** As coisas todas, numa ordem que só depende do que se vê. `chave` fica na sala. */
export function fazerLote(w, x) {
  if (w.tk % 2 && x.lote) return false;
  const l = [], poe = (chave, o, casa) => l.push({ chave, casa, v: [o.t, cinco(o.x), cinco(o.z), cinco(o.y), o.rot, o.tom] });
  x.reais.forEach((o, i) => poe("r" + i, o, o.casa)); w.isc.forEach((o, i) => o.v && poe("i" + i, o, x.V.casa(o.x, o.z))); w.j.forEach((j, i) => j.p === COISA && poe("h" + i, j, x.V.casa(cinco(j.x) / 20, cinco(j.z) / 20)));
  l.sort((a, b) => { for (let k = 0; k < 6; k++) if (a.v[k] !== b.v[k]) return a.v[k] - b.v[k]; return 0; }); for (const o of l) o.s = o.v.join();
  x.lote = { k: ++x.k, l, ev: x.ev.splice(0), feito: new Map() }; return true;
}
const geral = (w) => { const q = w.fase === PROCURAR || w.fase === ESCONDER ? escondidos(w) : []; return { l: w.l, sm: w.fase === ACABOU ? 0 : w.sm, f: w.fase, ini: w.ini, ate: w.cfg.semTempo && w.fase < REVELAR ? 0 : w.ate, r: w.rod, nr: w.cfg.nr, n: q.length, ok: w.fase === ESCONDER ? q.filter((j) => j.ok).length : 0, p: w.j.map((j) => j.p), s: w.j.map((j) => j.pts) }; };
/** A partir de quem se vê: a pessoa, quem o fantasma segue ou, na TV, quem escolheram nela (`x.tv`). Sem escolha, ela passa de uma pessoa que procura para outra; robô, só se ninguém de verdade procura. */
function olhosDe(w, x, i, tela) {
  if (i < 0) { const l = w.j.flatMap((j, k) => (j.p === PROCURA || j.p === AJUDANTE ? [k] : [])), pess = l.filter((k) => !robo(w, x, k)); if (l.includes(x.tv)) { tela.troca = 0; return (tela.olha = x.tv); } if (pess.length) l.splice(0, l.length, ...pess); if (!l.includes(tela.olha) || w.tk >= (tela.troca ?? 0)) { const era = l.indexOf(tela.olha); tela.olha = l[(era + 1) % l.length] ?? -1; tela.troca = w.tk + 240; } return tela.olha; }
  return w.j[i].p === FANTASMA ? w.j[i].olha : i;
}
/** `i`: a pessoa, ou -1 na TV. `tudo`: acabou de chegar. */
export function paraQuem(w, x, i, tudo = false) {
  let T = x.telas.get(i); if (!T || tudo || T.refaz) { const era = T; T = { ids: new Map(), n: 0, geral: "", olha: era?.olha ?? -1, troca: era?.troca ?? 0, zero: true }; x.telas.set(i, T); }
  const m = { k: x.lote.k, t: w.tk }; if (T.zero) { m.f = 1; T.zero = false; }
  const g = JSON.stringify(geral(w)); if (g !== T.geral) { T.geral = g; m.w = geral(w); }
  const olha = olhosDe(w, x, i, T), q = w.j[olha], eu = w.j[i], cego = w.fase === ESCONDER && (i < 0 || eu.p !== COISA);
  if (eu) { const perto = eu.p === COISA && w.fase === PROCURAR ? Math.min(99, ...w.j.filter((j) => j.p === PROCURA || j.p === AJUDANTE).map((j) => Math.hypot(j.x - eu.x, j.z - eu.z))) : 99; m.e = [eu.seq, mil(eu.x), mil(eu.y), mil(eu.z), mil(eu.vx), mil(eu.vy), mil(eu.vz), eu.ch, eu.pu, eu.t, eu.tom, eu.rot, eu.tr, eu.ok, eu.tro, eu.isc, Math.round(eu.fol * 10), Math.max(0, eu.sem - w.tk), Math.max(0, eu.rad - w.tk), Math.max(0, eu.pro - w.tk), perto < 3 ? 3 : perto < 6 ? 2 : perto < 10 ? 1 : 0, eu.p, eu.fac, eu.np]; }
  if (olha !== i) m.q = olha;
  if (w.fase === REVELAR || w.fase === ACABOU) { // agora pode contar tudo
    if (T.ids.size) { m.x = [...T.ids.values()].map((d) => d.id); T.ids.clear(); T.conta = 0; }
    if (!T.conta) { T.conta = 1; const quem = (c) => (c[0] === "h" ? +c.slice(1) : -1); m.r = x.lote.l.map((o) => [...o.v, quem(o.chave)]); m.a = w.j.flatMap((j, k) => (j.pego >= 0 ? [[k, j.pego, j.t]] : [])); }
  } else if (!cego && q) {
    T.conta = 0; const casas = [x.V.casa(q.x, q.z)]; if (q.p === COISA) { const [a, , b] = camera(x.P.raios, q.x, q.y, q.z, TAM[q.t][1], q.yaw, q.pit); casas.push(x.V.casa(a, b)); }
    const ve = (c) => casas.some((a) => x.V.ve(a, c)), novas = [], sai = [];
    for (const o of x.lote.l) {
      if (i >= 0 && o.chave === "h" + i) continue; let d = T.ids.get(o.chave);
      if (!ve(o.casa)) { if (d) { d.via = false; if (w.tk - d.em > 12) { sai.push(d.id); T.ids.delete(o.chave); } } continue; }
      if (d && d.s !== o.s && !d.via) { sai.push(d.id); d = null; }
      if (!d) { d = { id: ++T.n, s: "" }; T.ids.set(o.chave, d); } d.via = true; d.em = w.tk; if (d.s !== o.s) { d.s = o.s; novas.push(d.id, ...o.v); }
    }
    if (T.ids.size > x.lote.l.length || x.lote.l.length !== T.qtd) { T.qtd = x.lote.l.length; const ha = new Set(x.lote.l.map((o) => o.chave)); for (const [c, d] of T.ids) if (!ha.has(c)) { sai.push(d.id); T.ids.delete(c); } }
    if (novas.length) m.o = novas; if (sai.length) m.x = sai.sort((a, b) => a - b);
    const gente = []; w.j.forEach((j, k) => { if (k !== i && (j.p === PROCURA || j.p === AJUDANTE) && (k === olha || ve(x.V.casa(j.x, j.z)))) gente.push([k, cm(j.x), cm(j.z), cm(j.y), Math.round((j.yaw * 128) / Math.PI) & 255, Math.round(j.pit * 40), j.sem > w.tk ? 1 : 0]); }); if (gente.length || T.gente) m.g = gente; T.gente = gente.length;
    const v = []; for (const e of x.lote.ev) {
      if (e.k === "t") { if (e.i === olha || ve(e.casa)) v.push(["t", e.i, cm(e.x), cm(e.y), cm(e.z), e.e, e.q]); }
      else if (e.k === "a") v.push(["a", e.h, e.i, e.t]); else if (e.k === "i") { if (e.i === olha || e.de === i) v.push(["i", e.i, e.de === i ? 1 : 0]); }
      else if (e.k === "r" || e.k === "d") { if (e.i === olha) v.push(e.k === "r" ? ["r", e.v, e.dir] : ["d", e.v]); }
      else if (e.k === "v") { if (e.i === i) v.push(["v"]); }
      else if (e.k === "s") { if (e.i === i && i >= 0) { v.push(["s", -1, 0, e.som]); continue; } const d = Math.hypot(e.x - q.x, e.z - q.z); if (d > 22) continue; const fac = q.fac && q.p !== COISA; v.push(["s", setor(e.x - q.x, e.z - q.z, fac ? 16 : 8) * (fac ? 1 : 2), d < 5 ? 0 : d < 10 ? 1 : d < 16 ? 2 : 3, e.som]); }
    }
    if (v.length) m.v = v; return m;
  } else if (T.ids.size) { m.x = [...T.ids.values()].map((d) => d.id); T.ids.clear(); }
  const v = x.lote.ev.filter((e) => e.k === "a").map((e) => ["a", e.h, e.i, e.t]); if (v.length) m.v = v; return m;
}
/** O lado do aparelho: guarda o que chegou. Serve à tela e aos testes. */
export class Recebe {
  constructor() { this.zera(); this.w = null; this.k = 0; this.t = 0; }
  zera() { this.o = new Map(); this.g = []; this.e = null; this.r = null; this.a = []; this.olha = -1; }
  /** false: faltou um recado no meio; peça tudo de novo. */
  chega(m) {
    if (m.f) { const w = this.w; this.zera(); this.w = w; } else if (m.k !== this.k + 1) { this.k = -9; return false; }
    this.k = m.k; this.t = m.t; this.mudou = []; this.sairam = []; if (m.w) { if (m.w.f < REVELAR) this.r = null; this.w = m.w; }
    if (m.e) this.e = m.e; this.olha = m.q ?? this.eu ?? -1; for (const id of m.x ?? []) { this.sairam.push(id); this.o.delete(id); }
    for (let i = 0; i < (m.o?.length ?? 0); i += 7) { const [id, t, x, z, y, rot, tom] = m.o.slice(i, i + 7), n = { id, t, x: x / 20, z: z / 20, y: y / 20, rot, tom }, era = this.o.get(id); this.o.set(id, n); this.mudou.push([n, era]); }
    if (m.g) this.g = m.g; if (m.r) { this.r = m.r.map(([t, x, z, y, rot, tom, quem]) => ({ t, x: x / 20, z: z / 20, y: y / 20, rot, tom, quem })); this.a = m.a; } return true;
  }
}
/** O meu boneco, como a sala o vê. */
export const abrirEu = (e) => ({ seq: e[0], x: e[1] / 1024, y: e[2] / 1024, z: e[3] / 1024, vx: e[4] / 1024, vy: e[5] / 1024, vz: e[6] / 1024, ch: e[7], pu: e[8], t: e[9], tom: e[10], rot: e[11], tr: e[12], ok: e[13], tro: e[14], isc: e[15], fol: e[16] / 10, sem: e[17], rad: e[18], pro: e[19], perto: e[20], p: e[21], fac: e[22], np: e[23] });
