// Os pacotes: números viram letras (base 90), sem aspas nem barra, para caber dentro do texto da sala. E o que cada aparelho pode saber.
import { naMao } from "./armas.js?v=76cacd76d3";
import { olhoDe } from "./fisica.js?v=76cacd76d3";
import { EV, FOTO, ladoDe, mata, PREP, proximoVivo, revelou, RODADA, tapa, TIQUE } from "./mundo.js?v=76cacd76d3";

const LETRAS = Array.from({ length: 95 }, (_, i) => String.fromCharCode(32 + i)).filter((c) => !"\"\\<>&".includes(c)).join(""), B = 90, VALE = new Int16Array(128).fill(-1);
for (let i = 0; i < B; i++) VALE[LETRAS.charCodeAt(i)] = i;
const TETO_B = [1, B, B ** 2, B ** 3, B ** 4];
export class Escreve { constructor() { this.t = ""; } n(v, k) { v = Math.max(0, Math.min(TETO_B[k] - 1, Math.round(v))); let r = ""; for (let i = 0; i < k; i++) { r = LETRAS[v % B] + r; v = Math.floor(v / B); } this.t += r; return this; } }
export class Le { constructor(t) { this.t = t; this.i = 0; } n(k) { let v = 0; while (k--) { const c = VALE[this.t.charCodeAt(this.i++)]; if (!(c >= 0)) throw new Error("pacote estragado"); v = v * B + c; } return v; } get fim() { return this.i >= this.t.length; } }

// ---------- do aparelho para a sala ----------
export const MAX_CMD = 8, VOLTA = 2 * Math.PI, YAWS = 65536, PITS = 8000, PIT = 1.55;
const yawEm = (y) => ((Math.round((y / VOLTA) * YAWS) % YAWS) + YAWS) % YAWS;
export const arredonda = (yaw, pit) => [(yawEm(yaw) / YAWS) * VOLTA, (Math.round(((Math.max(-PIT, Math.min(PIT, pit)) + PIT) / (2 * PIT)) * PITS) / PITS) * 2 * PIT - PIT]; // o aparelho usa o ângulo já arredondado: a conta dele fica igual à da sala
export function empacota(seq, vendo, cmds) {
  const e = new Escreve().n(seq % 700000, 3).n(vendo * 20, 4); for (const c of cmds) e.n(c.b + c.s * 256, 2).n(c.d, 1).n(yawEm(c.yaw), 3).n(((c.pit + PIT) / (2 * PIT)) * PITS, 2); return e.t;
}
/** Lê e confere tudo; devolve null se qualquer coisa estiver fora do lugar. */
export function desempacota(t) {
  if (typeof t !== "string" || t.length < 15 || t.length > 7 + 8 * MAX_CMD || (t.length - 7) % 8) return null;
  try {
    const l = new Le(t), r = { seq: l.n(3), vendo: l.n(4) / 20, c: [] };
    while (!l.fim) { const q = l.n(2), d = l.n(1), y = l.n(3), p = l.n(2), s = q >> 8; if (s > 8 || d > 32 || y >= YAWS || p > PITS) return null; r.c.push({ b: q & 255, s, d, yaw: (y / YAWS) * VOLTA, pit: (p / PITS) * 2 * PIT - PIT }); }
    return r;
  } catch { return null; }
}

// ---------- o próprio boneco, inteiro: o aparelho refaz dele em diante ----------
const Q = 1024;
export function escreveEu(e, j, b, seq) {
  e.n(b, 1).n(seq % 700000, 3).n(j.vivo | (j.ch << 1) | (j.ag << 2) | (j.pul << 3) | (j.gat << 4) | (j.gam << 5), 1).n((j.fila ? 1 : 0) | (j.cap << 1) | (j.kit << 2) | (j.bomba << 3) | (j.facil << 4), 1);
  e.n(j.x * Q, 3).n((j.y + 30) * Q, 3).n(j.z * Q, 3).n((j.vx + 32) * Q, 3).n((j.vy + 32) * Q, 3).n((j.vz + 32) * Q, 3).n(j.hp, 2).n(j.col, 2).n(j.prim, 1).n(j.pist, 1); for (const g of j.gra) e.n(g, 1);
  e.n(j.mao, 1).n(j.ant, 1).n(j.pe[0], 2).n(j.pe[1], 1).n(j.re[0], 2).n(j.re[1], 2).n(j.t, 2).n(j.rec, 2).n(j.tiros, 1).n(j.raj, 1).n(j.ps, 2).n(j.rp, 2).n(j.ry + 4000, 2).n(j.lun, 1).n(j.usa, 2).n(j.din, 3);
}
export function leEu(l) {
  const j = { b: l.n(1), seq: l.n(3) }, f = l.n(1), g = l.n(1); Object.assign(j, { vivo: f & 1, ch: (f >> 1) & 1, ag: (f >> 2) & 1, pul: (f >> 3) & 1, gat: (f >> 4) & 1, gam: (f >> 5) & 1, fila: g & 1, cap: (g >> 1) & 1, kit: (g >> 2) & 1, bomba: (g >> 3) & 1, facil: (g >> 4) & 1 });
  j.x = l.n(3) / Q; j.y = l.n(3) / Q - 30; j.z = l.n(3) / Q; j.vx = l.n(3) / Q - 32; j.vy = l.n(3) / Q - 32; j.vz = l.n(3) / Q - 32; j.hp = l.n(2); j.col = l.n(2); j.prim = l.n(1); j.pist = l.n(1); j.gra = [l.n(1), l.n(1), l.n(1), l.n(1)];
  j.mao = l.n(1); j.ant = l.n(1); j.pe = [l.n(2), l.n(1)]; j.re = [l.n(2), l.n(2)]; j.t = l.n(2); j.rec = l.n(2); j.tiros = l.n(1); j.raj = l.n(1); j.ps = l.n(2); j.rp = l.n(2); j.ry = l.n(2) - 4000; j.lun = l.n(1); j.usa = l.n(2); j.din = l.n(3); return j;
}
// Um boneco qualquer, resumido: 13 letras.
const quadro = (j) => ({ x: j.x, y: j.y, z: j.z, yaw: j.yaw, pit: j.pit, f: j.ag | (j.ch << 1) | ((j.lun ? 1 : 0) << 2) | ((j.rec ? 1 : 0) << 3) | ((j.usa ? 1 : 0) << 4) | ((j.bomba ? 1 : 0) << 5), a: naMao(j), hp: j.hp, v: j.vivo });
function escreveOutro(e, i, q, bomba, vida) { e.n(i, 1).n(bomba ? q.f : q.f & 31, 1).n(q.x * 100, 2).n((q.y + 2) * 100, 2).n(q.z * 100, 2).n((((q.yaw % VOLTA) + VOLTA) % VOLTA) * 1200, 2).n(((q.pit + PIT) / (2 * PIT)) * 89, 1).n(q.a, 1).n(vida ? Math.ceil(q.hp / 2) : 60, 1); }
export function leOutro(l) { const i = l.n(1), f = l.n(1), o = { i, ag: f & 1, ch: (f >> 1) & 1, lun: (f >> 2) & 1, rec: (f >> 3) & 1, usa: (f >> 4) & 1, bomba: (f >> 5) & 1, x: l.n(2) / 100, y: l.n(2) / 100 - 2, z: l.n(2) / 100, yaw: l.n(2) / 1200, pit: (l.n(1) / 89) * 2 * PIT - PIT, a: l.n(1) }; o.hp = l.n(1) * 2; return o; }

// ---------- quem vê quem ----------
export const OUVE = 17, GRUDA = 14; // metros em que se ouve correr; passos da sala em que o rival continua indo depois de sumir
/** O boneco pelos olhos de quem esta pessoa vê: o dela, ou o companheiro que ela assiste. */
export function olhosDe(w, i) {
  const j = w.j[i]; if (w.j[j.corpo].vivo) return j.corpo;
  if (j.olha < 0 || !w.j[j.olha].vivo || w.j[j.olha].time !== j.time) j.olha = proximoVivo(w, i, -1, 1);
  return j.olha;
}
/** Poderia ver, com folga: de três pontos em volta do olho (e um pouco à frente do movimento) até cinco pontos do corpo do outro. */
export function poderiaVer(w, T, a, b) {
  const j = w.j[a], r = w.j[b], oy = olhoDe(j), dx = r.x - j.x, dz = r.z - j.z, d = Math.hypot(dx, dz) || 1, lx = -dz / d, lz = dx / d;
  if (d > 6 && tapa(w, j.x, oy, j.z, r.x, r.y + 1, r.z, 2.2)) return false;
  const px = r.x + r.vx * 0.2, pz = r.z + r.vz * 0.2;
  for (const f of [0, 1.1, -1.1]) {
    let ex = j.x + j.vx * 0.25 + lx * f, ez = j.z + j.vz * 0.25 + lz * f; if (f === 0) { ex = j.x; ez = j.z; } else if (!T.livre(j.x, oy, j.z, ex, oy, ez)) continue;
    if (T.livre(ex, oy, ez, r.x, r.y + 1.65, r.z) || T.livre(ex, oy, ez, px + lx * 0.7, r.y + 1, pz + lz * 0.7) || T.livre(ex, oy, ez, px - lx * 0.7, r.y + 1, pz - lz * 0.7) || T.livre(ex, oy, ez, r.x, r.y + 0.15, r.z)) return true;
  }
  return false;
}

/** Uma vez por foto, para todos: quem vê quem e os avisos que vão sair. Cada aparelho pega a sua parte em `paraQuem`. */
export function fazerLote(w, x) {
  const k = w.tk / FOTO; if (w.tk % FOTO || x.loteK === k) return x.lote; x.loteK = k;
  const novos = x.ev, sobra = x.lote && x.prontoK !== x.lote.k ? x.lote.avisos.slice(-200) : [], avisos = [...sobra, ...novos]; x.ev = []; // a sala andou duas fotos de uma vez: os avisos da primeira vão junto
  for (const [i, j] of w.j.entries()) {
    if (!j.id) continue; const o = olhosDe(w, i); if (o < 0) continue; const linha = x.ve[o];
    if (x.feito?.[o] === k) continue; (x.feito ??= {})[o] = k;
    for (const [b, r] of w.j.entries()) if (r.vivo && r.time !== w.j[o].time && ((k + o + b) % 2 === 0 || linha[b] < w.tk - GRUDA) && poderiaVer(w, x.T, o, b)) linha[b] = w.tk;
  }
  // A tela grande assiste atrasada: guarda as últimas fotos e os avisos delas.
  const tv = (x.tv ??= []); tv.push({ k, q: w.j.map(quadro), ev: novos, fase: w.fase, rodada: w.rodada, g: w.g.map((g) => [g.n, g.t, Math.round(g.x * 100), Math.round(g.y * 100), Math.round(g.z * 100)]) }); if (tv.length > ATRASO_TV + 2) tv.shift();
  return (x.lote = { k, avisos });
}
export const ATRASO_TV = Math.round(6000 / TIQUE / FOTO); // 6 segundos

const cada = (v, passo) => Math.round(v / passo) * passo;
const pontas = (f) => f.flatMap((p) => [Math.round(p[0] * 100), Math.round(p[1] * 100), Math.round(p[2] * 100), p[3]]);
/** Um aviso, do jeito que esta pessoa pode saber dele; null = não fica sabendo. */
function traduz(w, x, a, i, o) {
  const meu = w.j[i], vejo = (b) => b === o || w.j[b].time === meu.time || (o >= 0 && x.ve[o][b] >= w.tk - GRUDA);
  if (a.para !== undefined && a.para !== i && !(o >= 0 && a.assiste === o && w.j[i].corpo !== o)) return null;
  if (a.time !== undefined && a.time !== meu.time) return null;
  if (a.de === undefined) return a.d;
  const aqui = o >= 0 ? w.j[o] : meu, d = Math.hypot(a.x - aqui.x, a.z - aqui.z);
  if (a.tipo === "tiro") {
    if (a.de === meu.corpo && meu.corpo === o) return null; // o próprio tiro já foi desenhado na hora
    if (vejo(a.de)) return [EV.tiro, a.de, a.arma, ...pontas(a.fins)];
    const perto = a.fins.find((p) => Math.hypot(p[0] - aqui.x, p[2] - aqui.z) < 5); // a marca do tiro que quase pegou se vê, mesmo sem ver quem atirou
    return d < 75 ? [EV.som, a.arma, cada(a.x, 3), cada(a.z, 3), ...(perto ? pontas([perto]) : [])] : null;
  }
  if (a.tipo === "passo") return vejo(a.de) || w.j[a.de].time === meu.time || d > OUVE ? null : [EV.passo, cada(a.x, 1.5), cada(a.z, 1.5)];
  if (a.tipo === "bomba") return vejo(a.de) || d < a.longe ? a.d : null;
  if (a.tipo === "some") return vejo(a.de) || d < 12 ? a.d : null;
  return vejo(a.de) ? a.d : null;
}
export const placarDe = (w, x, i) => w.j.map((j, b) => [j.k, j.m, j.a, w.modo === "corrida" ? j.sub : j.pts, j.vivo, j.facil, j.por, i >= 0 && j.time === w.j[i].time ? j.din : -1, x.fora.has(b) ? 1 : 0]);
export const faseDe = (w) => [w.fase, w.ate, w.rodada, w.pl[0], w.pl[1], w.atk, w.ini ?? 0, w.plantou, w.b.e >= 2 ? w.b.e : 0];

/** O que mudou desde a última vez para quem ouve (`id`). `tudo`: acabou de chegar. */
function mudancas(x, id, r, campos, tudo) {
  if (tudo) return Object.assign(r, campos); // sem riscar da conta: quem já estava ouvindo recebe o dele do mesmo jeito
  const c = x.conta.get(id) ?? {}; for (const [k, v] of Object.entries(campos)) { const t = JSON.stringify(v); if (c[k] !== t) { c[k] = t; r[k] = v; } } x.conta.set(id, c); return r;
}
const chaoDe = (w) => w.cao.map((c) => [c.n, c.a, Math.round(c.x * 100), Math.round(c.y * 100), Math.round(c.z * 100)]);
const nuvens = (w) => [...w.fum.map((q) => [q.n, 0, Math.round(q.x * 100), Math.round(q.y * 100), Math.round(q.z * 100), q.ini, q.fim]), ...w.fog.map((q) => [q.n, 1, Math.round(q.x * 100), Math.round(q.y * 100), Math.round(q.z * 100), 0, q.fim])];

/** O minimapa: os rivais que alguém do time está vendo de verdade (à vista e à frente dele), em metros inteiros. 4 vezes por segundo. */
function radar(w, x, time) {
  const r = (x.radar ??= {})[time] ?? {}; if (r.k !== undefined && w.tk - r.k < 10 && w.tk >= r.k) return r.l; const l = [];
  for (const [b, q] of w.j.entries()) if (q.vivo && q.time !== time && w.j.some((j) => { if (!j.vivo || j.time !== time) return false; const dx = q.x - j.x, dz = q.z - j.z, d = Math.hypot(dx, dz); if (d > 3 && (-Math.sin(j.yaw) * dx - Math.cos(j.yaw) * dz) / d < 0.45) return false; const oy = olhoDe(j); return (x.T.livre(j.x, oy, j.z, q.x, q.y + 1.5, q.z) || x.T.livre(j.x, oy, j.z, q.x, q.y + 0.8, q.z)) && !tapa(w, j.x, oy, j.z, q.x, q.y + 1.2, q.z); })) l.push([b, Math.round(q.x), Math.round(q.z)]);
  if (revelou(w)) { l.length = 0; for (const [b, q] of w.j.entries()) if (q.vivo && q.time !== time) l.push([b, Math.round(q.x), Math.round(q.z)]); } // fim do mata-mata: todos no mapa
  x.radar[time] = { k: w.tk, l }; return l;
}

/** O recado de uma pessoa: o próprio boneco inteiro, os companheiros, e só os rivais que ela poderia ver. */
export function paraQuem(w, x, i, tudo = false) {
  const lote = x.lote; if (!lote) return null;
  if (mata(w) && w.modo === "todos" && w.j[i].saiu) return paraTv(w, x, tudo, w.j[i].id); // cada um por si: quem saiu assiste atrasado, como a tela grande, e não tem o que contar a ninguém
  const j = w.j[i], c = w.j[j.corpo], o = olhosDe(w, i), e = new Escreve(); escreveEu(e, { ...c, din: j.din, facil: j.facil }, j.corpo, j.seq);
  for (const [b, r] of w.j.entries()) if (b !== j.corpo && r.vivo) { const amigo = r.time === j.time; if (amigo || (o >= 0 && x.ve[o][b] >= w.tk - GRUDA)) escreveOutro(e, b, quadro(r), amigo, amigo); }
  const r = { k: lote.k, e: e.t }, v = lote.avisos.map((a) => traduz(w, x, a, i, o)).filter(Boolean); if (v.length && !tudo) r.v = v;
  if (o !== j.corpo) r.o = o;
  const eu = w.j[o >= 0 ? o : i], g = w.g.filter((q) => w.j[q.q].time === j.time || x.T.livre(eu.x, olhoDe(eu), eu.z, q.x, q.y, q.z)).map((q) => [q.n, q.t, Math.round(q.x * 100), Math.round(q.y * 100), Math.round(q.z * 100)]);
  const B = w.b, ataca = ladoDe(w, j.time) === 0; // onde está a bomba no chão, só quem ataca sabe (ou quem está vendo)
  const bomba = B.e >= 2 ? [B.e, Math.round(B.x * 100), Math.round(B.y * 100), Math.round(B.z * 100), B.fim] : B.e === 1 && (ataca || (o >= 0 && x.T.livre(eu.x, olhoDe(eu), eu.z, B.x, B.y + 0.3, B.z))) ? [1, Math.round(B.x * 100), Math.round(B.y * 100), Math.round(B.z * 100), 0] : B.e === 0 && ataca ? [0, B.q] : null;
  return mudancas(x, w.j[i].id, r, { r: faseDe(w), p: placarDe(w, x, i), g, f: nuvens(w), c: chaoDe(w), b: bomba, m: radar(w, x, j.time) }, tudo);
}
/**
 * O recado da tela grande. Ela está à vista de todos, então nunca mostra onde alguém está escondido:
 * assiste com 6 segundos de atraso e, na Bomba, enquanto a rodada corre, só aparecem os bonecos que já saíram (os últimos segundos deles). Acabou a rodada, aparece tudo.
 */
export function paraTv(w, x, tudo = false, id = "@") {
  const tv = x.tv; if (!tv?.length) return null;
  const f = tv[Math.max(0, tv.length - 1 - ATRASO_TV)], visto = (x.tvK ??= {}), ate = visto[id] ?? f.k - 1, passados = tudo ? [] : tv.filter((q) => q.k > ate && q.k <= f.k).flatMap((q) => q.ev); if (!tudo) visto[id] = f.k;
  const segredo = w.modo === "bomba" && (w.fase === RODADA || w.fase === PREP), pode = (b) => !segredo || (f.rodada === w.rodada && !w.j[b].vivo) || f.rodada < w.rodada, e = new Escreve();
  for (const [b, q] of f.q.entries()) if (q.v && pode(b)) escreveOutro(e, b, q, !segredo, true);
  const r = { k: f.k, e: e.t, tv: 1, t: w.tk }, v = [];
  // Os avisos de verdade sem lugar nenhum (quem eliminou quem, a bomba) vão na hora; os que mostram lugar, só junto da imagem atrasada.
  if (!tudo) { for (const a of passados) if (a.de !== undefined && pode(a.de)) { if (a.tipo === "tiro") v.push([EV.tiro, a.de, a.arma, ...pontas(a.fins)]); else if (a.tipo === "some") v.push(a.d); } else if (a.tipo === "estouro" && !segredo) v.push(a.d); for (const a of x.lote.avisos) if (a.tipo === "saiu" || a.tipo === "rodada" || (a.tipo === "sinal" && a.time === undefined) || (a.tipo === "bomba" && a.de === undefined && a.time === undefined)) v.push(a.d); }
  if (v.length) r.v = v;
  const B = w.b, mostra = !segredo; return mudancas(x, id, r, { r: faseDe(w), p: placarDe(w, x, -1), g: mostra ? f.g : [], f: mostra ? nuvens(w) : [], c: mostra ? chaoDe(w) : [], b: B.e >= 2 ? [B.e, Math.round(B.x * 100), Math.round(B.y * 100), Math.round(B.z * 100), B.fim] : null, ...(id === "@" ? {} : { m: [] }) }, tudo);
}
