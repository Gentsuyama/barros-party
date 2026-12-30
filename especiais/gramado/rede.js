// Os pacotes: números viram letras (base 90), sem aspas nem barra. A ideia das letras veio de web/especiais/esquadrao/rede.js.
import { DIRS, TAM } from "./motor.js?v=f77ef1637f";
import { lugares } from "./times.js?v=f77ef1637f";

const LETRAS = Array.from({ length: 95 }, (_, i) => String.fromCharCode(32 + i)).filter((c) => !"\"\\<>&".includes(c)).join(""), B = 90, VALE = new Int16Array(128).fill(-1), TETO = [1, B, B ** 2, B ** 3];
for (let i = 0; i < B; i++) VALE[LETRAS.charCodeAt(i)] = i;
class Escreve { constructor() { this.t = ""; } n(v, k = 1) { v = Math.max(0, Math.min(TETO[k] - 1, Math.round(v) || 0)); let r = ""; for (let i = 0; i < k; i++) { r = LETRAS[v % B] + r; v = Math.floor(v / B); } this.t += r; return this; } }
class Le { constructor(t) { this.t = t; this.i = 0; } n(k = 1) { let v = 0; while (k--) { const c = VALE[this.t.charCodeAt(this.i++)]; if (!(c >= 0)) throw new Error("pacote estragado"); v = v * B + c; } return v; } get fim() { return this.i >= this.t.length; } }

// ---------- do aparelho para a sala: o número do primeiro comando e até 8 comandos seguidos ----------
export const MAX = 8, SEQ = 700000;
export function empacota(seq, cmds) { const e = new Escreve().n(seq % SEQ, 3); for (const c of cmds) e.n(c.d + 33 * (c.c ? 1 : 0) + 66 * c.a + 792 * Math.round(c.p * 9), 2); return e.t; }
/** Lê e confere; null se qualquer coisa estiver fora do lugar. */
export function desempacota(t) {
  if (typeof t !== "string" || t.length < 5 || t.length > 3 + 2 * MAX || (t.length - 3) % 2) return null;
  try { const l = new Le(t), r = { seq: l.n(3), c: [] }; if (r.seq >= SEQ) return null; while (!l.fim) { let v = l.n(2); if (v >= 7920) return null; const p = Math.floor(v / 792); v %= 792; const a = Math.floor(v / 66); v %= 66; r.c.push({ d: v % 33, c: v > 32 ? 1 : 0, a, p: p / 9 }); } return r; } catch { return null; }
}

// ---------- da sala para todos: o campo inteiro numa linha ----------
export const FASES = ["saida", "jogo", "parada", "gol", "intervalo", "fim", "pen"], TIPOS = ["", "saida", "lateral", "escanteio", "meta", "falta", "penalti", "gol"];
const V2 = 2 * Math.PI, P = 60, ang = (r) => ((r % V2) + V2) % V2, vel = (v) => (v + 40) * 100;
export function foto(w) {
  const e = new Escreve(), b = w.b, q = w.par; e.n(w.tk, 3).n(FASES.indexOf(w.fs)).n(Math.min(w.ft, 8000), 2).n(w.rel, 3).n(w.parte).n(w.pl[0]).n(w.pl[1]).n(w.pos);
  e.n((b.x + P) * 67, 2).n((b.z + P) * 67, 2).n(b.y * 200, 2).n(vel(b.vx), 2).n(vel(b.vz), 2).n(vel(b.vy), 2).n(b.g * 60 + 45).n(b.q + 1).n(b.u + 1).n(b.al + 1).n(b.ut).n(b.tp);
  e.n(q ? TIPOS.indexOf(q.tipo) : 0).n(q ? q.quem + 1 : 0).n(q?.ok ? 1 : 0).n(q ? q.t : 0);
  for (const j of w.j) e.n((j.x + P) * 67, 2).n((j.z + P) * 67, 2).n((ang(j.r) / V2) * 90 % 90).n(j.ac).n(j.ac === 4 || j.ac === 3 ? Math.min(j.at, 80) : Math.min(j.at, 89)).n((j.ex ? 1 : 0) + (j.am ? 2 : 0) + (j.ac >= 8 ? (Math.max(-1, Math.min(1, j.ad)) + 1) * 10 : 10) * 4);
  for (const p of w.p) { const j = p.j >= 0 ? w.j[p.j] : null; e.n(p.j + 1).n((p.gui ? 1 : 0) + (p.fora ? 2 : 0) + (p.facil ? 4 : 0) + p.modo * 8 + (j?.can ? 32 : 0)).n(p.ack, 3).n(vel(j?.vx ?? 0), 2).n(vel(j?.vz ?? 0), 2).n((j ? ang(j.r) : 0) * 1200, 2).n((j?.f ?? 0) * 89); }
  return e.t;
}
export function leFoto(t, tam, pessoas) {
  const l = new Le(t), w = { tk: l.n(3), fs: FASES[l.n()], ft: l.n(2), rel: l.n(3), parte: l.n(), pl: [l.n(), l.n()], pos: l.n() }, v = () => l.n(2) / 100 - 40;
  w.b = { x: l.n(2) / 67 - P, z: l.n(2) / 67 - P, y: l.n(2) / 200, vx: v(), vz: v(), vy: v(), g: (l.n() - 45) / 60, q: l.n() - 1, u: l.n() - 1, al: l.n() - 1, ut: l.n(), tp: l.n(), t0: 0, nao: -1, ate: 0, imp: [], te: 0 };
  w.par = { tipo: TIPOS[l.n()], quem: l.n() - 1, ok: l.n(), t: l.n() }; if (!w.par.tipo) w.par = null; w.j = [];
  for (let i = 0; i < tam * 2; i++) { const j = { t: i < tam ? 0 : 1, x: l.n(2) / 67 - P, z: l.n(2) / 67 - P, r: (l.n() / 90) * V2, ac: l.n(), at: l.n() }, f = l.n(); j.ex = f & 1; j.am = (f >> 1) & 1; j.ad = (f >> 2) / 10 - 1; w.j.push(j); }
  w.p = []; for (let k = 0; k < pessoas; k++) { const p = { j: l.n() - 1 }, f = l.n(); p.gui = f & 1; p.fora = (f >> 1) & 1; p.facil = (f >> 2) & 1; p.modo = (f >> 3) & 3; p.can = (f >> 5) & 1; p.ack = l.n(3); p.vx = v(); p.vz = v(); p.r = l.n(2) / 1200; p.f = l.n() / 89; w.p.push(p); }
  return w;
}
/** Quem é cada um em campo: time, camisa e papel. É igual em todo aparelho, então nem precisa viajar. */
export const elenco = (tam, esq) => [0, 1].flatMap((t) => lugares(tam, esq[t]).map((l, n) => ({ t, n, pa: l.papel, u: l.u })));
export const direcao = (x, y) => (x || y ? ((Math.round((Math.atan2(y, x) * DIRS) / (2 * Math.PI)) + DIRS) % DIRS) + 1 : 0);
void TAM;
