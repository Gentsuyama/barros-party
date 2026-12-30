// Do desenho em dados ao percurso de verdade: a largada, os obstáculos na ordem, os descansos com checkpoint e a chegada.
import { montarArena } from "./arenas.js?v=02de06fb7f";
import { Obra, terminar } from "./obra.js?v=02de06fb7f";
import { OBSTACULOS } from "./pecas.js?v=02de06fb7f";

/** def: { id, nome, tema, tipo, regra, seq: [["martelos", {...}], "dir", ...], semente } */
export function montar(def) {
  const k = new Obra(def.semente ?? def.id * 31 + 7); if (def.arena) { montarArena(k, def.arena); if (def.regra === "ficar" && !k.mem) k.arena.acel = 540; return terminar(k, { def, meta: 0 }); }
  k.larg = 9; k.chao(0, 4.5, 11, 9, { cor: "d", vis: "largada" }); k.cps.push({ ...local(k, 0, 4.4), y: 0, a: 0, w: 9.4, ri: 0, largada: 1 }); k.r(0, 4.4, { l: 3.6 }); k.enfeite(0, 0, 8.6, { vis: "faixa" }); k.anda(9);
  const seq = def.seq; for (const [i, q] of seq.entries()) {
    if (q === "dir" || q === "esq") { k.vira(q === "dir" ? 1 : -1); k.seq.push(q); continue; } const [nome, o] = Array.isArray(q) ? q : [q], O = OBSTACULOS[nome]; if (!O) throw new Error("obstáculo desconhecido: " + nome); const v0 = k.w(0, 0);
    O.f(k, o); k.seq.push(nome); k.trechos ??= []; k.trechos.push({ nome, de: v0 }); if (i < seq.length - 1 && !["dir", "esq"].includes(seq[i + 1])) k.descanso(o?.descanso ?? 3.6);
  }
  k.chao(0, 5, 11, 10, { cor: "d", vis: "chegada" }); k.cps.push({ ...local(k, 0, 2), y: k.y, a: k.a, w: 8, ri: k.rota.length - 1 }); k.r(0, 2.6, { l: 3 }); k.enfeite(0, 0, 3.4, { vis: "arco" }); k.r(0, 7.6, { l: 3.4 });
  const P = terminar(k, { def }); P.meta = P.comprimento - 4.2; return P;
}
const local = (k, u, v) => { const [x, z] = k.w(u, v); return { x, z }; };

/** Onde o boneco número i nasce no checkpoint q. */
export function lugarDe(P, q, i) { const c = P.cps[q], col = c.largada ? 8 : 5, lin = c.largada ? Math.floor(i / 8) : Math.floor(i / 5) % 2, u = ((i % col) / (col - 1) - 0.5) * c.w, v = c.largada ? 2.6 - lin * 1.9 : -lin * 0.7; return { x: c.x + u * Math.cos(c.a) + v * Math.sin(c.a), y: c.y + (c.largada ? 0 : 1.2), z: c.z + u * Math.sin(c.a) - v * Math.cos(c.a), a: c.a }; }
/** De volta ao último checkpoint. */
export function renascer(P, c, i) { const l = lugarDe(P, c.cp, i); Object.assign(c, { x: l.x, y: l.y, z: l.z, a: l.a, vx: 0, vy: 0, vz: 0, st: 0, tm: 0, ch: 9, gr: -1, im: 30, seg: -1, rec: 0, qd: 0, vo: 0, ri: P.cps[c.cp].ri }); }
