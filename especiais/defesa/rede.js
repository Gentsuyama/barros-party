// Os recados: números viram letras (base 90), sem aspas nem barra. Escreve e Le vieram de esquadrao/rede.js (ramo esquadrao, 7048029).
// Todos defendem juntos e não há segredo: o mesmo recado serve a todos os aparelhos e à TV.
import { FOTO, MONSTROS } from "./dados.js?v=4ee0696329";
import { vida } from "./mundo.js?v=4ee0696329";

const LETRAS = Array.from({ length: 95 }, (_, i) => String.fromCharCode(32 + i)).filter((c) => !"\"\\<>&".includes(c)).join(""), B = 90, VALE = new Int16Array(128).fill(-1);
for (let i = 0; i < B; i++) VALE[LETRAS.charCodeAt(i)] = i;
const TETO = [1, B, B ** 2, B ** 3, B ** 4];
export class Escreve { constructor() { this.t = ""; } n(v, k) { v = Math.max(0, Math.min(TETO[k] - 1, Math.round(v))); let r = ""; for (let i = 0; i < k; i++) { r = LETRAS[v % B] + r; v = Math.floor(v / B); } this.t += r; return this; } }
export class Le { constructor(t) { this.t = t; this.i = 0; } n(k) { let v = 0; while (k--) { const c = VALE[this.t.charCodeAt(this.i++)]; if (!(c >= 0)) throw new Error("pacote estragado"); v = v * B + c; } return v; } get fim() { return this.i >= this.t.length; } }

// ---------- do aparelho para a sala: 3 letras de número e 5 por comando ----------
export const MAX_CMD = 10, VOLTA = 2 * Math.PI, YAWS = 8000;
const yawEm = (y) => ((Math.round((y / VOLTA) * YAWS) % YAWS) + YAWS) % YAWS, pitEm = (p) => Math.round(((Math.max(-1.2, Math.min(1.2, p)) + 1.2) / 2.4) * 88);
export const arredonda = (yaw, pit) => [(yawEm(yaw) / YAWS) * VOLTA, (pitEm(pit) / 88) * 2.4 - 1.2]; // o aparelho usa o ângulo já arredondado: a conta dele fica igual à da sala
export function empacota(seq, cmds) { const e = new Escreve().n(seq % 700000, 3); for (const c of cmds) e.n(c.b, 1).n(c.d, 1).n(yawEm(c.yaw), 2).n(pitEm(c.pit), 1); return e.t; }
/** Lê e confere tudo; null se qualquer coisa estiver fora do lugar. */
export function desempacota(t) {
  if (typeof t !== "string" || t.length < 8 || t.length > 3 + 5 * MAX_CMD || (t.length - 3) % 5) return null;
  try { const l = new Le(t), r = { seq: l.n(3), c: [] }; while (!l.fim) { const b = l.n(1), d = l.n(1), y = l.n(2), p = l.n(1); if (b > 63 || d > 32 || y >= YAWS || p > 88) return null; r.c.push({ b, d, yaw: (y / YAWS) * VOLTA, pit: (p / 88) * 2.4 - 1.2 }); } return r; } catch { return null; }
}

// ---------- da sala para todos ----------

function escreveGente(e, w, j, i) {
  e.n(i, 1).n(j.seq % 700000, 3).n(j.x * 100, 2).n(j.z * 100, 2).n(yawEm(j.ya), 2).n(pitEm(j.pi), 1).n(j.hp ? Math.max(1, (j.hp / 100) * 89) : 0, 1).n(j.est | ((j.b & 1) << 2) | ((j.rec ? 1 : 0) << 3) | ((j.ol > w.tk ? 1 : 0) << 4) | (j.mao << 5), 2);
  e.n(j.pe[j.mao], 1).n(j.ro, 1).n(j.rc, 1).n(j.rd, 1).n(Math.max(0, (j.hb - w.tk) / 20), 1).n(j.est === 1 ? (j.re / 50) * 89 : 0, 1).n(j.est === 1 ? (j.t - w.tk) / 20 : 0, 1);
}
function leGente(l) {
  const j = { i: l.n(1), seq: l.n(3), x: l.n(2) / 100, z: l.n(2) / 100, ya: (l.n(2) / YAWS) * VOLTA, pi: (l.n(1) / 88) * 2.4 - 1.2, hp: Math.round((l.n(1) / 89) * 100) }, f = l.n(2); Object.assign(j, { est: f & 3, atira: (f >> 2) & 1, rec: (f >> 3) & 1, ol: (f >> 4) & 1, mao: (f >> 5) & 3 });
  j.pe = l.n(1); j.ro = l.n(1); j.rc = l.n(1); j.rd = l.n(1); j.hb = l.n(1); j.re = l.n(1) / 89; j.falta = l.n(1); return j;
}
const estadoDe = (w, m) => { const T = MONSTROS[m.t]; return (m.l > w.tk ? 1 : 0) | (m.q > w.tk ? 2 : 0) | (w.tk - (m.w ?? -99) < 8 ? 4 : 0) | (T.cava && !m.a ? 8 : 0) | (T.rouba && m.a === 1 ? 16 : 0) | (T.chefe === 2 && m.a - w.tk > 116 ? 32 : 0); };
export const faseDe = (w) => [w.fase, w.onda, w.ate, w.bolo, w.bolos, w.moedas, w.m.length + w.f.length, w.ondas];
const turmaDe = (w, x) => w.j.map((j, i) => [j.of, j.es, j.a, j.nv, j.pr, j.k, j.lv, j.mo, j.facil, x.fora.has(i) ? 1 : 0]);
const obrasDe = (w) => w.c.map((c) => [c.c, c.o, c.nv, Math.ceil((c.h / 100)), c.tu > w.tk ? 1 : 0]);

/** O recado de agora, igual para todos; null se não é hora. `tudo`: para quem acabou de chegar. */
export function recado(w, tudo = false) {
  const x = vida(w); if (!tudo && w.tk < (x.disse ?? -9) + FOTO && w.tk >= (x.disse ?? 0)) return null; if (!tudo) x.disse = w.tk;
  const vez = (x.vez = tudo ? x.vez ?? 0 : ((x.vez ?? 0) + 1) % 2), e = new Escreve(); e.n(w.j.length, 1); w.j.forEach((j, i) => escreveGente(e, w, j, i));
  // Cada monstrinho vai a cada dois recados (5 por segundo): entre um e outro, o aparelho segue o rumo dele. Quem acabou de nascer vai já.
  for (const m of w.m) if (m.h > 0 && (tudo || m.n % 2 === vez || (x.ditos?.get(m.n) !== m.t))) { e.n(m.n, 2).n(m.t, 1).n(m.x * 100, 2).n(m.z * 100, 2).n(estadoDe(w, m), 1).n(Math.max(1, (m.h / m.H) * 89), 1); if (!tudo) (x.ditos ??= new Map()).set(m.n, m.t); }
  if (x.ditos?.size > 400) x.ditos.clear();
  const r = { k: w.tk, e: e.t }, campos = { r: faseDe(w), p: turmaDe(w, x), c: obrasDe(w), q: [w.vem, w.por] };
  if (tudo) return Object.assign(r, campos, { tudo: 1 });
  for (const [k, v] of Object.entries(campos)) { const t = JSON.stringify(v); if (x.conta[k] !== t) { x.conta[k] = t; r[k] = v; } } if (x.ev.length) { r.v = x.ev.slice(-120); x.ev = []; } return r;
}
export function leRecado(m) {
  const l = new Le(m.e), n = l.n(1), gente = [], monstros = []; for (let i = 0; i < n; i++) gente.push(leGente(l));
  while (!l.fim) { const q = { n: l.n(2), t: l.n(1), x: l.n(2) / 100, z: l.n(2) / 100 }, f = l.n(1); Object.assign(q, { lento: f & 1, tonto: (f >> 1) & 1, morde: (f >> 2) & 1, fundo: (f >> 3) & 1, foge: (f >> 4) & 1, corre: (f >> 5) & 1, h: l.n(1) / 89 }); if (!MONSTROS[q.t]) throw new Error("pacote estragado"); monstros.push(q); }
  return { gente, monstros };
}

