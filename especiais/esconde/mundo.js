// A partida do Vira Coisa. Só a sala roda isto. O estado (`w`) é JSON pequeno: números das arrumações e as pessoas. O resto (`vida`) se refaz dele.
import { NOMES, TAM } from "./coisas.js?v=76cacd76d3";
import { arrumar, erguer, grade, LUGARES, TIPOS, Visao } from "./lugares.js?v=76cacd76d3";
import { cabe, corpo, mover, PASSO, raio, rumo } from "./fisica.js?v=76cacd76d3";

export const TIQUE = PASSO, SEG = 1000 / TIQUE, LOTE = 2; // a sala anda 20 vezes por segundo e manda notícias 10 vezes
export const ESCONDER = 0, PROCURAR = 1, REVELAR = 2, ACABOU = 3;
export const COISA = 0, PROCURA = 1, AJUDANTE = 2, FANTASMA = 3;
export const FOLEGO = 8, OLHO = 1.4, VEL = [3.8, 4.2, 4.2, 0], ALCANCE = 20, SONS = 8, PROVOCA = 3;
const MIL = 4096, giro = (2 * Math.PI) / MIL;
export const yawDe = (q) => q * giro, pitDe = (q) => q * .002;
export const empacota = (seq, l) => [seq, ...l.flatMap((c) => [((Math.round(c.yaw / giro) % MIL) + MIL) % MIL, Math.max(-700, Math.min(700, Math.round(c.pit / .002))), c.d | (c.pula ? 64 : 0) | (c.atira ? 128 : 0)])];
/** Um pacote de comandos, ou null se não for um de verdade. */
export function desempacota(v) {
  if (!Array.isArray(v) || v.length < 4 || v.length > 13 || v.length % 3 !== 1 || !v.every(Number.isInteger) || v[0] < 1 || v[0] > 1e8) return null;
  const c = []; for (let i = 1; i < v.length; i += 3) { if (v[i] < 0 || v[i] >= MIL || Math.abs(v[i + 1]) > 700 || v[i + 2] < 0 || v[i + 2] > 255 || (v[i + 2] & 63) > 32) return null; c.push({ yaw: yawDe(v[i]), pit: pitDe(v[i + 1]), d: v[i + 2] & 63, pula: !!(v[i + 2] & 64), atira: !!(v[i + 2] & 128) }); }
  return { seq: v[0], c };
}
export const corpoDe = (j) => (j.p === COISA ? [Math.max(.13, TAM[j.t][0] * .85), TAM[j.t][1]] : [.3, 1.6]);

/** cfg: { l lugar, esc segundos de esconder, proc segundos de procurar (0 = sem tempo), nr rodadas, ajuda, facil, vale pontos de quem acha (3 se não vier) }; gente: [{ id, lado }] */
export function criar(cfg, gente, s) {
  const w = { cfg, l: cfg.l, sm: 0, so: [0, 0], tk: 0, ini: 0, fase: ESCONDER, ate: 0, rod: 0, isc: [], res: [], pegos: 0,
    j: gente.map((g) => ({ id: g.id, lado: g.lado, p: 0, x: 1, y: 0, z: 1, vx: 0, vy: 0, vz: 0, ch: 1, pu: 0, yaw: 0, pit: 0, seq: 0, t: 0, tom: 0, rot: 0, tr: 0, ok: 0, tro: 0, isc: 0, fol: FOLEGO, sem: 0, tiro: 0, rad: 0, pro: 0, np: 0, ap: 0, pego: -1, olha: -1, fac: cfg.facil ? 1 : 0, pts: 0, gan: 0, ach: 0, tempo: 0 })) };
  rodada(w, s, 1); return w;
}
export function rodada(w, s, n) {
  w.rod = n; w.sm = s.int(0, 1023); w.so = [s.int(0, 2 ** 31), s.int(0, 2 ** 31)]; w.fase = ESCONDER; w.isc = []; w.pegos = 0; w.ini = w.tk; w.ate = w.tk + w.cfg.esc * SEG; vivas.delete(w);
  const x = vida(w), L = LUGARES[w.l], onde = s.um(L.salas).r, livres = [...x.nav.livre.keys()].filter((k) => x.nav.livre[k]);
  w.j.forEach((j, i) => {
    const esconde = j.lado === (n % 2 ? 0 : 1); Object.assign(j, { p: esconde ? COISA : PROCURA, vx: 0, vy: 0, vz: 0, ch: 1, y: 0, pit: -.15, tr: 0, ok: 0, tro: j.fac ? 5 : 3, isc: 1, fol: FOLEGO, sem: 0, tiro: 0, rad: 0, pro: 0, np: 0, pego: -1, olha: -1, gan: 0 });
    if (esconde) { j.t = s.um(TIPOS[w.l].filter((t) => TAM[t][0] < .4)); j.tom = s.int(0, 5); j.rot = 0; for (let v = 0; v < 40; v++) { const [a, b] = x.nav.meio(s.um(livres)), [r, h] = corpoDe(j); j.x = a; j.z = b; if (cabe(x.P.T, soltas(w, x, i), a, 0, b, r, h)) break; } }
    else { const [a, b] = x.nav.meio(x.nav.perto(onde[0] + 1.5 + s.real() * (onde[2] - onde[0] - 3), onde[1] + 1.5 + s.real() * (onde[3] - onde[1] - 3))); j.x = a; j.z = b; }
    j.yaw = Math.atan2(j.x - L.larg / 2, j.z - L.fundo / 2); por(x, w, i);
  });
}

// ---------- o que se refaz do estado ----------
const vivas = new WeakMap();
export function vida(w) {
  let x = vivas.get(w); if (x && x.sm === w.sm && x.rod === w.rod) return x;
  const P = erguer(w.l, w.sm, Sorteia), a = new Sorteia(w.so[0]), b = new Sorteia(w.so[1]), s = { int: (p, q) => p + Math.floor(s.real() * (q - p + 1)), real: () => (a.real() + b.real()) % 1, um: (l) => l[s.int(0, l.length - 1)], embaralhar(l) { const r = [...l]; for (let i = r.length - 1; i > 0; i--) { const j = s.int(0, i); [r[i], r[j]] = [r[j], r[i]]; } return r; } };
  const reais = arrumar(P, s); reais.forEach((o) => { o.b = corpo(o, ...TAM[o.t]); o.casa = -1; });
  x = { sm: w.sm, rod: w.rod, P, V: new Visao(P), reais, fixas: reais.map((o) => o.b), hb: [], nav: grade(P, reais), saldo: w.j.map(() => 6), ev: [], telas: new Map(), mentes: [], sons: [], far: [], batidas: new Set(), mexeu: w.j.map(() => -99), fora: x?.fora ?? new Set(), k: 0, lote: null };
  reais.forEach((o) => { o.casa = x.V.casa(o.x, o.z); }); vivas.set(w, x); w.j.forEach((_, i) => por(x, w, i)); return x;
}
/** O mesmo sorteio de contrato.ts, para este arquivo não depender dele. */
export class Sorteia { constructor(s) { this.e = s >>> 0; } real() { this.e = (this.e + 0x6d2b79f5) >>> 0; let t = this.e; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; } int(a, b) { return a + Math.floor(this.real() * (b - a + 1)); } um(l) { return l[this.int(0, l.length - 1)]; } embaralhar(l) { const r = [...l]; for (let i = r.length - 1; i > 0; i--) { const j = this.int(0, i); [r[i], r[j]] = [r[j], r[i]]; } return r; } }
/** A caixa de quem é coisa, para os outros baterem nela: nos mesmos passos de 5 cm das coisas de verdade. Senão, encostar nela contaria um lugar quebrado que coisa nenhuma tem. */
function por(x, w, i) { const j = w.j[i]; x.hb[i] = j.p === COISA ? corpo({ x: Math.round(j.x * 20) / 20, y: Math.round(j.y * 20) / 20, z: Math.round(j.z * 20) / 20 }, ...TAM[j.t]) : null; }
export function soltas(w, x, eu) { const r = x.fixas.slice(); for (const c of w.isc) if (c.v) r.push(corpo(c, ...TAM[c.t])); for (let i = 0; i < w.j.length; i++) if (i !== eu && x.hb[i]) r.push(x.hb[i]); return r; }
export const escondidos = (w) => w.j.filter((j) => j.p === COISA);
export const robo = (w, x, i) => !w.j[i].id || x.fora.has(i);

// ---------- os comandos ----------
export function receber(w, x, i, p) { const j = w.j[i]; let n = 0; for (const [k, c] of p.c.entries()) { const seq = p.seq + k; if (seq <= j.seq) continue; if (x.saldo[i] < 1) break; x.saldo[i]--; j.seq = seq; comando(w, x, i, c); n++; } return n; }
export function comando(w, x, i, c) {
  const j = w.j[i]; if (w.fase > PROCURAR || (w.fase === ESCONDER && j.p !== COISA) || j.p === FANTASMA) return;
  j.yaw = c.yaw; j.pit = c.pit; const preso = j.p === COISA ? j.tr : j.sem > w.tk, a = j.x, b = j.y, d = j.z, rot = j.rot;
  if (j.p === COISA && c.d && !preso) j.rot = Math.round(((c.yaw + Math.PI) * 32) / (2 * Math.PI)) % 32;
  const [r, h] = corpoDe(j); mover(x.P.T, soltas(w, x, i), j, preso ? { d: 0, pula: false, yaw: c.yaw } : c, r, h, VEL[j.p]);
  if (j.p === COISA) { por(x, w, i); if (Math.abs(a - j.x) + Math.abs(b - j.y) + Math.abs(d - j.z) > .004 || rot !== j.rot) { x.mexeu[i] = w.tk; } } else if (c.atira && w.fase === PROCURAR) atirar(w, x, i);
}
/** Tudo em que a massinha pode bater: [caixa, o que é, qual]. */
export function mirar(w, x, i, folga) {
  const j = w.j[i], ox = j.x, oy = j.y + OLHO, oz = j.z, [dx, dy, dz] = rumo(j.yaw, j.pit); let d = ALCANCE, q = 0, qual = -1, e = 1;
  for (const b of x.P.raios) { const t = raio(b, ox, oy, oz, dx, dy, dz, d); if (t >= 0 && t < d) { d = t; e = raio.e; } }
  if (dy < 0 && -oy / dy < d) { d = -oy / dy; e = 1; }
  const testa = (o, tipo, n) => { const [r, h] = TAM[o.t], t = raio([o.x - r - folga, o.y, o.z - r - folga, o.x + r + folga, o.y + h + folga, o.z + r + folga], ox, oy, oz, dx, dy, dz, d); if (t >= 0 && t < d) { d = t; q = tipo; qual = n; e = 3; } };
  x.reais.forEach((o, n) => testa(o, 1, n)); w.isc.forEach((o, n) => o.v && testa(o, 2, n)); w.j.forEach((o, n) => o.p === COISA && testa(o, 3, n));
  return { d, q, qual, e, x: ox + dx * d, y: Math.max(0, oy + dy * d), z: oz + dz * d };
}
/** O que se vê de uma coisa, numa linha só. */
export const chaveDe = (o) => [o.t, Math.round(o.x * 20), Math.round(o.z * 20), Math.round(o.y * 20), o.rot, o.tom].join();
function atirar(w, x, i) {
  const j = w.j[i]; if (w.tk < j.tiro || j.sem > w.tk) return; j.tiro = w.tk + 9;
  const m = mirar(w, x, i, j.fac ? .16 : .04); if (m.d >= ALCANCE) m.q = 0;
  x.ev.push({ k: "t", i, x: m.x, y: m.y, z: m.z, e: m.e, q: m.q, casa: x.V.casa(m.x, m.z) });
  if (m.q) x.batidas.add(chaveDe([null, x.reais, w.isc, w.j][m.q][m.qual]));
  if (m.q === 3) { j.fol = Math.min(FOLEGO, j.fol + 3); return achar(w, x, m.qual, i); }
  if (m.q === 2) { w.isc[m.qual].v = 0; x.ev.push({ k: "i", i, de: w.isc[m.qual].de }); }
  j.fol = Math.round((j.fol - [1, 2, 2][m.q] * (j.fac ? .5 : 1)) * 100) / 100; if (j.fol <= 0) { j.fol = 0; j.sem = w.tk + 5 * SEG; }
}
function achar(w, x, h, por1) {
  const c = w.j[h], q = w.j[por1]; q.gan += q.p === AJUDANTE ? 2 : w.cfg.vale ?? 3; q.ach++; c.gan += w.pegos; c.pego = por1; c.tempo += w.tk - w.ini; w.pegos++;
  x.ev.push({ k: "a", h, i: por1, t: c.t }); x.hb[h] = null; c.p = w.cfg.ajuda ? AJUDANTE : FANTASMA; c.fol = FOLEGO; c.sem = w.tk + 2 * SEG; c.rad = w.tk + 10 * SEG; c.y = 0; c.vx = c.vy = c.vz = 0; c.ch = 1; c.olha = por1; x.mentes[h] = null;
  const [a, b] = x.nav.meio(x.nav.perto(c.x, c.z)); if (c.p === AJUDANTE && !cabe(x.P.T, x.fixas, c.x, 0, c.z, .3, 1.6)) { c.x = a; c.z = b; }
}

// ---------- os botões. Devolvem o motivo quando não dá. ----------
/** Vira a coisa `o` ({ t, tom, x, z, y }), que tem de estar perto. */
export function virar(w, x, i, o) {
  const j = w.j[i]; if (j.p !== COISA || w.fase > PROCURAR) return "Agora não dá."; if (j.tro < 1) return "Acabaram as trocas."; if (!o || Math.hypot(o.x - j.x, o.z - j.z) > 3.8) return "Chegue mais perto da coisa.";
  if (o.t === j.t && o.tom === j.tom) return "Você já é isso."; const era = [j.t, j.x, j.z], S = soltas(w, x, i); j.t = o.t; const [r, h] = corpoDe(j);
  for (let k = 0; k < 25; k++) { const g = k * 2.4, d = k ? .12 + k * .035 : 0, a = era[1] + Math.cos(g) * d, b = era[2] + Math.sin(g) * d; if (cabe(x.P.T, S, a, j.y, b, r, h)) { j.x = Math.round(a * 1024) / 1024; j.z = Math.round(b * 1024) / 1024; j.tom = o.tom; j.tro--; j.ok = 0; x.mexeu[i] = w.tk; por(x, w, i); x.ev.push({ k: "v", i }); return null; } }
  j.t = era[0]; return "Não cabe aqui. Vá para um lugar com mais espaço.";
}
export function travar(w, x, i, v) { const j = w.j[i]; if (j.p !== COISA || w.fase > PROCURAR) return "Agora não dá."; if (v && !j.ch) return "Espere cair no chão."; j.tr = v ? 1 : 0; if (!v) j.ok = 0; else { j.vx = j.vz = 0; } return null; }
export function girar(w, x, i, v) { const j = w.j[i]; if (j.p !== COISA || w.fase > PROCURAR) return "Agora não dá."; j.rot = (j.rot + (v > 0 ? 2 : 30)) % 32; x.mexeu[i] = w.tk; return null; }
export function pronto(w, i, v) { const j = w.j[i]; if (j.p !== COISA || w.fase !== ESCONDER) return "Agora não dá."; j.ok = v ? 1 : 0; if (v && j.ch) j.tr = 1; return null; }
/** A isca é igual à coisa que a pessoa é agora. Só na hora de esconder: depois, uma coisa nova no lugar entregaria que é falsa. */
export function largarIsca(w, x, i) {
  const j = w.j[i]; if (j.p !== COISA || w.fase !== ESCONDER) return "A isca só vale na hora de esconder."; if (!j.isc) return "Você já usou a isca."; if (!j.ch) return "Espere cair no chão.";
  const [r, h] = TAM[j.t], S = soltas(w, x, -1); for (let k = 0; k < 20; k++) { const g = j.yaw + k * .7, d = 2 * r + .15 + k * .04, a = Math.round((j.x + Math.sin(g) * d) * 20) / 20, b = Math.round((j.z + Math.cos(g) * d) * 20) / 20; if (cabe(x.P.T, S, a, j.y, b, r, h) && (j.y === 0 || x.P.T.dentro(a - .05, j.y - .05, b - .05, a + .05, j.y, b + .05).length)) { j.isc = 0; w.isc.push({ t: j.t, tom: j.tom, x: a, y: Math.round(j.y * 20) / 20, z: b, rot: (j.rot + 3) % 32, v: 1, de: i, ap: 0 }); return null; } }
  return "Não cabe uma isca aqui.";
}
const barulho = (x, o, s, i) => { const e = { k: "s", x: o.x, z: o.z, som: s.int(0, SONS - 1), i }; x.ev.push(e); x.sons.push(e); };
export function provocar(w, x, i, s) { const j = w.j[i]; if (j.p !== COISA || w.fase !== PROCURAR) return "Agora não dá."; if (w.tk < j.pro) return "Espere um pouco."; j.pro = w.tk + 9 * SEG; if (j.np < PROVOCA) j.np++; barulho(x, j, s, i); return null; }
/** Quem só assiste assombra: uma coisa de verdade, perto de quem procura, faz barulho. */
export function assombrar(w, x, i, s) { const j = w.j[i], q = w.j[j.olha]; if (j.p !== FANTASMA || w.fase !== PROCURAR || !q) return "Agora não dá."; if (w.tk < j.pro) return "Espere um pouco."; const l = x.reais.filter((o) => Math.hypot(o.x - q.x, o.z - q.z) < 9); if (!l.length) return "Nada por perto."; j.pro = w.tk + 9 * SEG; barulho(x, s.um(l), s, -1); return null; }
export function olhar(w, i, v) { const j = w.j[i], n = w.j.length; if (j.p !== FANTASMA) return "Agora não dá."; for (let k = 1; k <= n; k++) { const q = (((j.olha + v * k) % n) + n) % n; if (w.j[q].p === PROCURA || w.j[q].p === AJUDANTE) { j.olha = q; return null; } } return null; }
/** O farejador: diz só se a coisa viva mais perto está quente, morna ou fria. As iscas também contam. No Fácil, diz para que lado. */
export function farejar(w, x, i) {
  const j = w.j[i]; if ((j.p !== PROCURA && j.p !== AJUDANTE) || w.fase !== PROCURAR) return "Agora não dá."; if (w.tk < j.rad) return "O farejador está descansando."; j.rad = w.tk + (j.fac ? 12 : 20) * SEG;
  let d = 99, o = null; for (const q of [...escondidos(w), ...w.isc.filter((c) => c.v)]) { const e = Math.hypot(q.x - j.x, q.z - j.z); if (e < d) { d = e; o = q; } }
  x.far[i] = d < 4 ? 3 : d < 8 ? 2 : d < 14 ? 1 : 0; x.ev.push({ k: "r", i, v: d < 4 ? 3 : d < 8 ? 2 : d < 14 ? 1 : 0, dir: j.fac && o ? setor(o.x - j.x, o.z - j.z, 8) : -1 }); return null;
}
/** Para que lado, em `n` fatias da volta (0 = +x, crescendo para +z). */
export const setor = (dx, dz, n) => ((Math.round((Math.atan2(dz, dx) * n) / (2 * Math.PI)) % n) + n) % n;

// ---------- o tempo ----------
export function passo(w, x, s, pensar) {
  w.tk++;
  for (let i = 0; i < w.j.length; i++) {
    const j = w.j[i]; x.saldo[i] = Math.min(12, x.saldo[i] + 1);
    if (robo(w, x, i)) { x.saldo[i] = 6; const r = pensar(w, x, i, s); if (r) { if (r.a) fazer(w, x, i, r.a[0], r.a[1], s); if (r.c) comando(w, x, i, r.c); } }
    if (j.sem && w.tk >= j.sem) { if (j.fol <= 0) j.fol = 5; j.sem = 0; } else if (!j.sem && j.fol < FOLEGO && w.tk % 10 === 0) j.fol = Math.min(FOLEGO, Math.round((j.fol + (j.fac ? .15 : .1)) * 100) / 100);
  }
  if (w.fase === ESCONDER) { if (w.tk >= w.ate && !w.cfg.semTempo || escondidos(w).every((j) => j.ok)) procurar(w, x, s); }
  else if (w.fase === PROCURAR) {
    const t = w.tk - w.ini, resta = w.cfg.semTempo ? Math.max(.35, 1 - t / (240 * SEG)) : w.ate - w.tk < (w.ate - w.ini) / 4 ? .55 : 1;
    const toca = (o, i, vezes) => { if (w.tk >= o.ap) { o.ap = w.tk + Math.round((20 + s.real() * 10) * SEG * resta * vezes / Math.min(1, multidao(w, TURMA.som))); barulho(x, o, s, i); } };
    w.j.forEach((j, i) => j.p === COISA && toca(j, i, j.fac ? 1.6 : 1)); for (const c of w.isc) if (c.v) toca(c, -1, 1.2);
    if (t % (15 * SEG) === 0) w.j.forEach((j, i) => { if (j.fac && (j.p === PROCURA || j.p === AJUDANTE)) { const sala = x.P.salaEm(j.x, j.z); x.ev.push({ k: "d", i, v: escondidos(w).some((q) => x.P.salaEm(q.x, q.z) === sala) ? 1 : 0 }); } });
    if (!escondidos(w).length || (!w.cfg.semTempo && w.tk >= w.ate)) revelar(w);
  } else if (w.fase === REVELAR && w.tk >= w.ate) { if (w.rod >= w.cfg.nr) w.fase = ACABOU; else rodada(w, s, w.rod + 1); }
}
/** Mais gente, busca mais curta e barulho mais raro: medido com robôs para os dois lados terem a mesma chance de 2 a 16 bonecos. */
export const TURMA = { tempo: .45, som: .6 };
const multidao = (w, e) => (6 / Math.max(2, w.j.length)) ** e;
export function procurar(w, x, s) { w.fase = PROCURAR; w.ini = w.tk; w.ate = w.tk + Math.round(w.cfg.proc * multidao(w, TURMA.tempo)) * SEG; w.j.forEach((j) => { if (j.p === COISA) { j.ok = 1; j.ap = w.tk + Math.round((9 + s.real() * 16 / multidao(w, TURMA.som)) * SEG); } else { j.rad = w.tk + 8 * SEG; j.fol = FOLEGO; } }); for (const c of w.isc) c.ap = w.tk + Math.round((9 + s.real() * 20) * SEG); }
/** Os pontos da rodada só entram no placar aqui: antes, um ponto de provocação contaria que aquele barulho veio de gente. */
export function revelar(w) {
  const vivos = escondidos(w); for (const j of vivos) { j.gan += 3 + w.pegos; j.tempo += w.tk - w.ini; } for (const j of w.j) { j.pts += j.gan + j.np; }
  w.res.push([w.rod, w.j.filter((j) => j.lado === (w.rod % 2 ? 0 : 1)).length, vivos.length, w.tk - w.ini]); w.fase = REVELAR; w.ini = w.tk; w.ate = w.tk + 9 * SEG;
}
/** Um botão pelo nome: serve às pessoas e aos robôs. */
export function fazer(w, x, i, tipo, v, s) {
  if (tipo === "vira") return virar(w, x, i, v); if (tipo === "trava") return travar(w, x, i, v); if (tipo === "gira") return girar(w, x, i, v); if (tipo === "pronto") return pronto(w, i, v); if (tipo === "isca") return largarIsca(w, x, i);
  if (tipo === "provoca") return provocar(w, x, i, s); if (tipo === "fareja") return farejar(w, x, i); if (tipo === "assombra") return assombrar(w, x, i, s); if (tipo === "olha") return olhar(w, i, v); return "Agora não dá.";
}
export const nomeDaCoisa = (t) => NOMES[t];
