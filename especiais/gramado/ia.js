// A cabeça dos jogadores que ninguém comanda: onde ficar, quem marcar, quando abrir para o passe, quando chutar, e o goleiro.
import { AC, agir, bolaAnda, chao, chutar, cruza, dono, DT, escolherAlvo, EV, avisar, finta, gauss, lado, linha, ocupado, PEDE, real, TAM, velocidade } from "./motor.js?v=4dcc2e86f7";

const lim = (v, a, b) => Math.max(a, Math.min(b, v)), hip = Math.hypot, sig = (x) => 1 / (1 + Math.exp(-x));
// Os quatro níveis: passos para reagir, erro de julgamento, vontade de dar o bote, distância da marcação, e o goleiro (reação e mãos).
export const NV = [
  { re: 15, er: 0.16, bo: 0.022, cola: 2.6, gr: 8, gm: 0.72, press: 0.8 },
  { re: 11, er: 0.11, bo: 0.04, cola: 2, gr: 5, gm: 0.92, press: 0.92 },
  { re: 8, er: 0.065, bo: 0.062, cola: 1.6, gr: 4, gm: 1, press: 1 },
  { re: 5, er: 0.03, bo: 0.09, cola: 1.25, gr: 3, gm: 1.07, press: 1.06 },
];
/** Contra uma pessoa o robô dá menos bote: ela precisa de um instante para pensar. */
const CALMA = [0.4, 0.55, 0.8, 1];
/** No campo maior chega menos chute: a mão do goleiro compensa, para a partida curta ter gols. */
const MAOS = { 5: 1, 7: 0.84, 11: 0.78 };
/** O que todos olham neste passo: o caminho da bola e quem chega primeiro. Não vai para o estado. */
export function contexto(w) {
  const b = w.b, T = TAM[w.tam], c = chao(w), prev = [], tta = Array(w.j.length).fill(99), onde = Array(w.j.length).fill(null);
  if (b.q < 0) { const q = { ...b }; for (let k = 0; k < 27; k++) { prev.push([q.x, q.y, q.z]); for (let i = 0; i < 3; i++) bolaAnda(q, c, T); if (Math.abs(q.x) > T.L / 2 || Math.abs(q.z) > T.W / 2) { prev.push([lim(q.x, -T.L / 2, T.L / 2), q.y, lim(q.z, -T.W / 2, T.W / 2)]); break; } } } else { const d = w.j[b.q]; prev.push([b.x + d.vx * 0.25, 0.1, b.z + d.vz * 0.25]); }
  for (const [i, j] of w.j.entries()) {
    if (j.ex) continue; const v = 6.9 * T.extra * velocidade(w, i), at = (j.ac === AC.CAI ? 34 - j.at : j.ac === AC.CARRINHO ? 30 - j.at : 0) * DT;
    for (const [k, p] of prev.entries()) { const t = k * 3 * DT, d = Math.max(0, hip(p[0] - j.x - j.vx * 0.12, p[2] - j.z - j.vz * 0.12) - 0.5), preciso = at + d / v; if (preciso <= t && p[1] < 1.9 || k === prev.length - 1) { tta[i] = Math.max(t, preciso) + (p[1] > 1.9 ? 0.3 : 0); onde[i] = p; break; } }
  }
  const ordem = [0, 1].map((t) => w.j.flatMap((j, i) => (j.t === t && !j.ex && j.pa !== "G" ? [i] : [])).sort((x, y) => tta[x] - tta[y])), com = b.q >= 0 ? w.j[b.q].t : b.al >= 0 && w.j[b.al].t === b.ut ? b.ut : tta[ordem[0][0]] < tta[ordem[1][0]] ? 0 : 1;
  return { prev, tta, onde, ordem, com, lin: [linha(w, 0), linha(w, 1)], marca: marcar(w, 1 - com, ordem[1 - com]) };
}
/** Cada um da defesa pega um atacante perto do seu lugar. Os dois mais perto da bola ficam livres para ela. */
function marcar(w, t, ordem) {
  const m = Array(w.j.length).fill(-1), T = TAM[w.tam], s = lado(t), eles = w.j.flatMap((j, i) => (j.t !== t && !j.ex && j.pa !== "G" && i !== w.b.q ? [i] : [])).sort((a, b) => (w.j[a].x - w.j[b].x) * s), nos = new Set(ordem.slice(1));
  for (const e of eles) { const o = w.j[e]; let q = -1, n = T.L * 0.24; for (const i of nos) { const [x, z] = ondeFicar(w, i, false), d = hip(x - o.x, (z - o.z) * 1.1) * 0.7 + hip(w.j[i].x - o.x, w.j[i].z - o.z) * 0.3; if (d < n) { n = d; q = i; } } if (q >= 0) { m[q] = e; nos.delete(q); } }
  return m;
}
/** O lugar do esquema, que anda junto com a bola: aberto com ela, fechado sem ela. */
export function ondeFicar(w, i, at) {
  const j = w.j[i], T = TAM[w.tam], s = lado(j.t), bu = lim((w.b.x * s) / T.L + 0.5, 0, 1), u = lim(at ? bu * 0.6 + j.u * 0.78 - 0.17 : bu * 0.56 + j.u * 0.5 - 0.115, 0.07, 0.94);
  return [(u - 0.5) * T.L * s, lim(j.z0 * (T.W / 2) * (at ? 0.94 : 0.66) + w.b.z * (at ? 0.1 : 0.3), -T.W / 2 + 1, T.W / 2 - 1)];
}
/** O quanto vale chutar dali: de 0 a 1, perto de uma chance de gol sem goleiro bom. */
export function chance(w, t, x, z) { const T = TAM[w.tam], dx = lado(t) * T.L / 2 - x, d = hip(dx, z); if (dx * lado(t) < 0.5) return 0; const a = Math.abs(Math.atan2(z + T.gol, Math.abs(dx)) - Math.atan2(z - T.gol, Math.abs(dx))); return lim(a * 0.95 * Math.exp(-d / (T.L * 0.3)), 0, 0.8); }
const valor = (w, t, x, z) => { const T = TAM[w.tam], u = lim((x * lado(t)) / T.L + 0.5, 0, 1); return 0.04 + 0.16 * u + 0.18 * u * u + chance(w, t, x, z) * 0.9; };
/** A chance de a bola rasteira chegar, olhando quem pode cortar no caminho. */
function passa(w, t, ax, az, bx, bz, v = 13) { const dx = bx - ax, dz = bz - az, d = hip(dx, dz) || 1; let m = 6; for (const o of w.j) { if (o.t === t || o.ex) continue; const q = ((o.x - ax) * dx + (o.z - az) * dz) / (d * d); if (q < 0.02 || q > 1.12) continue; const p = hip(ax + dx * q - o.x, az + dz * q - o.z) - 0.65 - Math.min(1.1, (q * d) / v) * 4.4; if (p < m) m = p; } return sig((m + 0.45) * 2.3) * (d > 26 ? 0.8 : 1); }
const folga = (w, t, x, z) => { let m = 12; for (const o of w.j) if (o.t !== t && !o.ex) m = Math.min(m, hip(o.x - x, o.z - z)); return m; };
const ir = (j, x, z, c, pe = 1.2) => { const dx = x - j.x, dz = z - j.z, d = hip(dx, dz); if (d < 0.18) return { ux: 0, uz: 0, c: 0 }; const f = Math.min(1, d / pe); return { ux: (dx / d) * f, uz: (dz / d) * f, c: c && d > 1.5 ? 1 : 0 }; };
const PARADO = { ux: 0, uz: 0, c: 0 };

/** Para onde vai um jogador neste passo; e o que ele faz com a bola. `p`: a pessoa que o comanda, quando ele está indo sozinho. */
export function pensar(w, i, cx, p) {
  const j = w.j[i], b = w.b; if (j.pa === "G") return goleiro(w, i, cx); if (b.q === i) return p ? levar(w, i, cx, true) : comBola(w, i, cx);
  if (ocupado(j)) return PARADO; const t = j.t, N = NV[w.nv[t]], ord = cx.ordem[t], pos0 = ord.indexOf(i), pos = pos0 === 1 && dono(w, ord[0]) >= 0 && !p ? 0 : pos0, T = TAM[w.tam], s = lado(t); // se quem está mais perto é uma pessoa, o robô seguinte vai junto: ninguém fica assistindo
  if (b.q < 0) { // bola solta
    const meu = b.al === i, a = w.j[b.al]; if (meu || (pos === 0 && !(a && a.t === t && b.al !== i))) { const o = cx.onde[i] ?? cx.prev[0]; return ir(j, o[0], o[2], true, 0.35); }
    if (a && a.t !== t && pos === 0) return ir(j, cx.onde[i][0], cx.onde[i][2], true, 0.35);
    if (cx.com !== t && pos === 1) { const e = cx.prev.at(-1); return ir(j, e[0] - s * 3.5, e[2] * 0.85, true); }
  } else if (w.j[b.q].t !== t && w.j[b.q].pa !== "G") { // o rival está com ela
    const o = w.j[b.q], gx = -s * T.L / 2, dg = hip(gx - o.x, o.z) || 1, gx1 = (gx - o.x) / dg, gz1 = -o.z / dg, d = hip(o.x - j.x, o.z - j.z);
    if (pos === 0) {
      const longe = dg > T.L * 0.62 && w.nv[t] < 2, cerca = longe ? 5 : N.cola * 0.55, dentro = (j.x - o.x) * gx1 + (j.z - o.z) * gz1 > -0.2; if (d < 1.75 && !ocupado(o) || (d < 1.6 && o.ac === AC.DOMINA)) { const quer = N.bo * (dono(w, b.q) >= 0 ? CALMA[w.nv[t]] : 1) * (dg < T.L * 0.3 ? 1.5 : 1) * (o.ac === AC.DOMINA ? 1.7 : 1); if (real(w) < quer) { j.r = Math.atan2(b.z - j.z, b.x - j.x); agir(j, AC.BOTE); return PARADO; } }
      if (!dentro && d < 2.4 && d > 1.2 && w.faltas && w.nv[t] > 0 && real(w) < 0.004) { j.r = Math.atan2(b.z - j.z, b.x - j.x); agir(j, AC.CARRINHO); return PARADO; }
      const lead = Math.min(0.5, d * 0.07), r = ir(j, o.x + o.vx * lead + gx1 * cerca * (dentro ? 1 : 1.6), o.z + o.vz * lead + gz1 * cerca * (dentro ? 1 : 1.6), d > 2.2 || hip(o.vx, o.vz) > 5, 0.5); r.v = N.press; return r;
    }
    if (pos === 1) return ir(j, o.x + gx1 * 4.6, o.z + gz1 * 4.6 + Math.sign(j.z0 || 0.1) * 0.6, dg < T.L * 0.55, 1.4);
  }
  const at = cx.com === t; if (!at) {
    let [x, z] = ondeFicar(w, i, false); const e = cx.marca[i]; if (e >= 0) { const o = w.j[e], gx = -s * T.L / 2, d = hip(gx - o.x, o.z) || 1, k = N.cola * (d > T.L * 0.45 ? 1.9 : 1), mx = o.x + ((gx - o.x) / d) * k + o.vx * 0.2, mz = o.z + (-o.z / d) * k * 0.8 + (w.b.z - o.z) * 0.05 + o.vz * 0.2, f = lim(1.25 - d / (T.L * 0.75), 0.25, 0.92); x += (mx - x) * f; z += (mz - z) * f; }
    const d = hip(x - j.x, z - j.z); return ir(j, x, z, d > 5 || (d > 2.2 && (j.x - x) * s > 0 && w.b.x * s < 0), 1.6);
  }
  return apoiar(w, i, cx, pos);
}
/** Com o time na bola: abre linha de passe, sobe para o espaço ou corre nas costas da defesa. */
function apoiar(w, i, cx, pos) {
  const j = w.j[i], b = w.b, T = TAM[w.tam], t = j.t, s = lado(t), lin = w.imped ? Math.max(cx.lin[t], b.x * s) - 0.5 : T.L / 2 - 3, N = w.nv[t];
  if (w.tk < j.inf) { const r = ir(j, s * Math.min(T.L / 2 - 3.5, lin + 8), j.az, true, 0.5); if (w.imped && j.x * s > lin + 0.4 && b.al !== i) { j.inf = 0; } return r; }
  if ((w.tk + i * 3) % 10 === 0 || !j.ax) {
    const [hx, hz] = ondeFicar(w, i, true), raio = T.L * 0.085; let m = -9, X = hx, Z = hz; const area = j.pa !== "D" && b.x * s > T.L * 0.22;
    for (let k = 0; k < 8; k++) {
      const a = k * 0.9 + (i % 4), r = k === 0 ? 0 : raio * (0.6 + real(w) * 0.7); let x = k === 7 ? j.ax : hx + Math.cos(a) * r, z = k === 7 ? j.az : hz + Math.sin(a) * r; if (area && k > 4) { x = s * (T.L / 2 - T.pen * (0.6 + real(w) * 0.7)); z = (real(w) * 2 - 1) * (T.gol + 2.5); }
      x = s * Math.min(x * s, lin, T.L / 2 - 2); z = lim(z, -T.W / 2 + 1.2, T.W / 2 - 1.2); let ap = 0; for (const [q, o] of w.j.entries()) if (q !== i && o.t === t && !o.ex) { const d = hip(o.x - x, o.z - z); if (d < 5.5) ap += (5.5 - d) * (q === b.q ? 0.05 : 0.09); }
      const nota = passa(w, t, b.x, b.z, x, z) * 1.1 + Math.min(5, folga(w, t, x, z)) * 0.13 + valor(w, t, x, z) * (0.9 + N * 0.15) - hip(x - hx, z - hz) * 0.035 - ap - (k === 7 ? -0.08 : 0); if (nota > m) { m = nota; X = x; Z = z; }
    }
    j.ax = X; j.az = Z;
    const o = b.q >= 0 ? w.j[b.q] : null; if (o && o.t === t && j.pa !== "D" && j.x * s < lin && j.x * s > lin - 9 && folga(w, t, b.x, b.z) > 1.8 && real(w) < 0.05 + N * 0.035) { j.inf = w.tk + 45; j.az = lim(j.z + (real(w) - 0.5) * 7, -T.W / 2 + 2, T.W / 2 - 2); }
  }
  const d = hip(j.ax - j.x, j.az - j.z); return ir(j, j.ax, j.az, d > 6 && (j.ax - j.x) * s > 0, 1.6); void pos;
}
/** Levando a bola: para o espaço, de preferência para a frente. */
function levar(w, i, cx, calmo = false) {
  const j = w.j[i], T = TAM[w.tam], s = lado(j.t), N = NV[w.nv[j.t]]; if ((w.tk + i) % (calmo ? 5 : 4) === 0 || (!j.lx && !j.lz)) {
    let m = -99; const gx = s * T.L / 2, ag = Math.atan2(-j.z, gx - j.x);
    for (let k = 0; k < 14; k++) {
      const a = (k * Math.PI) / 7, c = Math.cos(a), n = Math.sin(a), x = j.x + c * 4, z = j.z + n * 4; let v = Math.cos(a - ag) * 0.62 + c * s * 0.25 + Math.cos(a - j.r) * 0.26; for (const o of w.j) { if (o.t === j.t || o.ex || o.pa === "G") continue; const dx = o.x + o.vx * 0.2 - j.x, dz = o.z + o.vz * 0.2 - j.z, d = hip(dx, dz); if (d < 7) v -= Math.max(0, (dx * c + dz * n) / (d || 1)) ** 2 * (7 - d) * 0.3 + (d < 2.2 ? 0.2 : 0) * ((dx * c + dz * n) / (d || 1)); }
      if (Math.abs(z) > T.W / 2 - 1) v -= 1.2 + (Math.abs(z) - T.W / 2) * 0.5; if (x * s > T.L / 2 - 1) v -= 1.5; v += gauss(w) * N.er * 0.6; if (v > m) { m = v; j.lx = c; j.lz = n; }
    }
  }
  const livre = folga(w, j.t, j.x + j.lx * 4, j.z + j.lz * 4); return { ux: j.lx * (calmo ? 0.95 : 1), uz: j.lz * (calmo ? 0.95 : 1), c: !calmo && livre > 2.6 && j.f > 0.25 ? 1 : 0 };
}
function comBola(w, i, cx) {
  const j = w.j[i], T = TAM[w.tam], N = NV[w.nv[j.t]], s = lado(j.t); if (ocupado(j)) return { ux: Math.cos(j.r) * 0.6, uz: Math.sin(j.r) * 0.6, c: 0 };
  if (w.tk >= j.pz) { j.pz = w.tk + N.re + Math.floor(real(w) * 4); const k = decidir(w, i, cx); if (k) { chutar(w, i, k.a, k.p, k.ux, k.uz, k.al); return { ux: k.ux, uz: k.uz, c: 0 }; } }
  const r = levar(w, i, cx); let perto = 9; for (const o of w.j) if (o.t !== j.t && !o.ex) { const d = hip(o.x - j.x, o.z - j.z), f = ((o.x - j.x) * r.ux + (o.z - j.z) * r.uz) / (d || 1); if (f > 0.35) perto = Math.min(perto, d); }
  if (perto < 1.9 && real(w) < 0.02 + w.nv[j.t] * 0.022) { const a = j.r + (real(w) < 0.5 ? -1 : 1) * 1.1; finta(w, i, Math.cos(a), Math.sin(a)); } void T; void s; return r;
}
/** Chutar, passar ou seguir com ela: fica com o que vale mais. null = seguir. */
function decidir(w, i, cx, obriga = false) {
  const j = w.j[i], T = TAM[w.tam], t = j.t, s = lado(t), N = NV[w.nv[t]], xg = chance(w, t, j.x, j.z), aperto = folga(w, t, j.x, j.z), gx = s * T.L / 2; let bar = 0; for (const o of w.j) if (o.t !== t && !o.ex && o.pa !== "G") { const dx = gx - j.x, dz = -j.z, q = ((o.x - j.x) * dx + (o.z - j.z) * dz) / (dx * dx + dz * dz); if (q > 0 && q < 1 && hip(j.x + dx * q - o.x, j.z + dz * q - o.z) < 0.85) bar += q < 0.35 ? 0.8 : 0.45; }
  const frente = lim((j.x * s) / T.L + 0.5, 0, 1), lento = w.nv[t] === 0 ? 0.03 : 0; let melhor = (aperto > 2.6 ? 1 : 0.5 + aperto * 0.19) * valor(w, t, j.x + s * 3.2, j.z * 0.93) + (aperto > 4 ? 0.05 : 0) - lento, o = null; if (obriga) melhor = -9;
  const chuta = (0.1 + xg * 2.3) * Math.max(0.3, 1 - bar * 0.4) + gauss(w) * N.er * 0.5; if (!obriga || w.par?.tipo === "falta") if (xg > 0.08 && chuta > melhor) { melhor = chuta; const d = hip(gx - j.x, j.z); o = { a: d < T.L * 0.2 && real(w) < 0.55 ? PEDE.COLOCA : PEDE.FORTE, p: lim(0.3 + d / (T.L * 0.55) + gauss(w) * 0.1, 0.25, 0.9), ux: s, uz: 0, al: -1 }; }
  const lin = w.imped ? Math.max(cx.lin[t], j.x * s) : 999;
  for (const [k, q] of w.j.entries()) {
    if (k === i || q.t !== t || q.ex || q.ac === AC.CAI) continue; if (q.pa === "G" && (frente > 0.35 || aperto > 2.2)) continue; if (q.x * s > lin + 0.35 && q.x * s > 0) continue;
    const x = q.x + q.vx * 0.5, z = q.z + q.vz * 0.5, d = hip(x - j.x, z - j.z); if (d < 2.6 || d > T.L * 0.62) continue; const dx = (x - j.x) / d, dz = (z - j.z) / d, ok = passa(w, t, j.x, j.z, x, z), fo = folga(w, t, x, z), vira = Math.cos(Math.atan2(dz, dx) - j.r);
    const v = valor(w, t, x, z), risco = 0.14 + 0.24 * (1 - frente); let n = ok * (v + Math.min(3, fo) * 0.02) - (1 - ok) * risco - 0.05 - (d < 6 ? 0.03 : 0) + (aperto < 1.6 ? 0.07 : aperto < 2.6 ? 0.02 : 0) - (vira < -0.3 ? 0.03 : 0) + gauss(w) * N.er * 0.55 - (d > 22 ? 0.03 : 0); let a = PEDE.PASSE;
    if ((q.inf > w.tk || (q.vx * s > 3.5 && q.pa !== "D")) && q.x * s > j.x * s - 2) { const fx = q.x + s * (4 + T.L * 0.04), f = passa(w, t, j.x, j.z, fx, q.z) * lim(folga(w, t, fx, q.z) / 3.2, 0.15, 1), m = f * (valor(w, t, fx, q.z) + 0.07) - (1 - f) * risco * 0.8 + gauss(w) * N.er * 0.55; if (m > n) { n = m; a = PEDE.FUNDO; } }
    if (d > T.L * 0.19 && ok < 0.62) { const m = lim(fo / 3.6, 0.1, 0.92) * (v + 0.02) - (1 - lim(fo / 3.6, 0.1, 0.92)) * risco * 0.9 - 0.03 + gauss(w) * N.er * 0.55; if (m > n) { n = m; a = PEDE.LONGO; } }
    if (n > melhor) { melhor = n; o = { a, p: 0.5, ux: dx, uz: dz, al: k }; }
  }
  if (cruza(w, j) && j.x * s > T.L * 0.3) { let na = 0; for (const [k, q] of w.j.entries()) if (k !== i && q.t === t && !q.ex && Math.abs(q.x - gx) < T.ax && Math.abs(q.z) < T.gol + 3.5) na++; const n = 0.1 + na * 0.13 + gauss(w) * N.er; if (na && n > melhor) o = { a: PEDE.LONGO, p: 0.6, ux: 0, uz: -Math.sign(j.z), al: -1 }; }
  return o;
}
/** Quem cobra (ou o goleiro com a bola na mão) escolhe para quem mandar. */
export function distribuir(w, i, cx) {
  const j = w.j[i], tipo = w.fs === "parada" ? w.par.tipo : w.fs, s = lado(j.t), T = TAM[w.tam]; if (j.k) return;
  if (tipo === "penalti") { chutar(w, i, real(w) < 0.5 ? PEDE.COLOCA : PEDE.FORTE, 0.35 + real(w) * 0.4, s, 0); if (j.k) j.k.zt = (real(w) < 0.12 ? 0 : real(w) < 0.5 ? -1 : 1) * (T.gol - 0.5); return; }
  if (tipo === "escanteio" && real(w) < 0.8) { chutar(w, i, PEDE.LONGO, 0.6, 0, -Math.sign(j.z)); return; }
  const g = w.j.findIndex((o) => o.t === j.t && o.pa === "G"); let o = decidir(w, i, cx, true); if (!o || o.al === g) { const al = escolherAlvo(w, i, s, 0, PEDE.PASSE, true); o = { a: PEDE.PASSE, p: 0.5, ux: s, uz: 0, al }; }
  if (tipo === "lateral" && o.a > 3) o.a = PEDE.PASSE; chutar(w, i, o.a, o.p, o.ux, o.uz, o.al);
}

// ---------- o goleiro ----------
/** Fica entre a bola e o gol; sai quando ninguém da defesa chega; fecha o ângulo cara a cara. */
function goleiro(w, i, cx) {
  const j = w.j[i], b = w.b, T = TAM[w.tam], s = lado(j.t), gx = -s * T.L / 2, N = NV[w.nv[j.t]]; if (b.q === i || (ocupado(j) && j.ac !== AC.NADA)) return PARADO;
  const d = hip(gx - b.x, b.z), chute = b.q < 0 && (b.tp === PEDE.FORTE || b.tp === PEDE.COLOCA) && b.ut !== j.t && b.vx * -s > 4;
  if (chute) return j.gm !== undefined && w.tk - b.t0 >= N.gr ? ir(j, j.x, lim(j.gm, -T.gol, T.gol), 1, 0.4) : PARADO;
  const dentro = (x, z, f = 1) => Math.abs(x - gx) < T.ax * f && Math.abs(z) < T.az * f;
  if (b.q < 0) { const o = cx.onde[i], eles = cx.tta[cx.ordem[1 - j.t][0]], nos = cx.tta[cx.ordem[j.t][0]]; if (o && dentro(o[0], o[2], 0.95) && cx.tta[i] < eles - 0.05 && (cx.tta[i] < nos || nos > eles - 0.3) && !(b.al >= 0 && w.j[b.al].t === j.t && nos < eles - 0.4)) return ir(j, o[0], o[2], true, 0.3); }
  else if (w.j[b.q].t !== j.t) { const o = w.j[b.q]; let marc = 9; for (const q of w.j) if (q.t === j.t && !q.ex && q !== j) if ((q.x - o.x) * -s > -0.3) marc = Math.min(marc, hip(q.x - o.x, q.z - o.z)); if (d < T.ax * 1.15 && marc > 1.9 && Math.abs(b.z) < T.az) { const e = hip(b.x - j.x, b.z - j.z); if (e < 1.7 && real(w) < 0.09 * N.gm) { b.q = -1; b.u = i; b.ut = j.t; b.vx = s * (3 + real(w) * 3); b.vz = (real(w) - 0.5) * 9; b.al = -1; b.nao = w.j.indexOf(o); b.ate = w.tk + 12; b.tp = 0; o.k = null; agir(j, AC.PULA, 0); avisar(w, EV.ESPALMA, i); return PARADO; } const f = lim((T.ax * 1.15 - d) / T.ax + 0.25, 0.25, 0.62); return ir(j, gx + (b.x - gx) * f, b.z * f, true, 0.6); } }
  const sai = lim(0.6 + d * 0.055, 0.6, T.ax * 0.42), dd = d || 1; return ir(j, gx + ((b.x - gx) / dd) * sai, lim((b.z / dd) * sai * 1.15, -T.gol, T.gol), d < T.L * 0.4, 0.8);
}
/** A bola vai no gol: calcula onde ela cruza, pula e tenta pegar ou espalmar. true = pegou nela. */
export function defesaDoGoleiro(w, cx) {
  const b = w.b, T = TAM[w.tam]; if (Math.abs(b.vx) < 3) return false; const t = b.vx > 0 ? 1 : 0; if (b.ut === t && b.tp !== 0) return false; const i = w.j.findIndex((j) => j.t === t && j.pa === "G"), g = w.j[i]; if (!g || g.ex) return false;
  const N = NV[w.nv[t]], vai = hip(b.vx, b.vz), dt = (g.x - b.x) / b.vx; if (w.tk - b.t0 < N.gr || dt < -0.04 || dt > 1.2 || vai < 7) return false;
  const q = { ...b }, c = chao(w); for (let k = 0; k < Math.min(40, Math.round(dt / DT)); k++) bolaAnda(q, c, T); const gz = b.z + ((lado(t) * -T.L / 2 - b.x) / b.vx) * b.vz; g.gm = q.z; if (Math.abs(gz) > T.gol + 0.8 || q.y > T.alt + 0.5) return false; const dz = q.z - g.z, longe = Math.abs(dz);
  if (g.ac !== AC.PULA && !ocupado(g) && longe > 0.75 && dt < 0.12 + longe / 6.4) agir(g, AC.PULA, Math.sign(dz) * lim(0.55 + longe * 0.28, 0.6, 1));
  if (Math.abs(b.x - g.x) > vai * DT * 0.8 + 0.25 || b.te) return false; const pula = g.ac === AC.PULA, mz = pula ? g.z + Math.sign(g.ad) * 0.7 : g.z, e = Math.abs(b.z - mz), al = pula ? 1.02 : 0.8; if (e > al || b.y > 2.55) return false;
  b.te = 1; const bom = lim((1.12 - (vai - 14) * 0.022 - e * 0.28 - (pula ? 0.06 : 0) - (Math.abs(g.x - lado(t) * -T.L / 2) > 3 ? 0.05 : 0)) * N.gm * MAOS[w.tam] * (0.4 + 0.6 * g.de), 0.08, 0.97); if (real(w) > bom) return false;
  w.n.defesas[t]++; if (b.tp) w.n.certos[1 - t]++; const s = lado(t); if (!pula && vai < 21 || (pula && vai < 16 && real(w) < 0.5)) { b.q = i; b.u = i; b.ut = t; b.al = -1; b.tp = 0; b.imp = []; b.pa = -1; agir(g, AC.SEGURA); g.vx = g.vz = 0; g.r = s > 0 ? 0 : Math.PI; g.pz = w.tk + 32; avisar(w, EV.DEFESA, i); return true; }
  const fora = Math.sign(b.z - g.z || g.ad || 1); b.vx = s * (1.5 + real(w) * 4) * (real(w) < 0.35 ? -0.8 : 1); b.vz = fora * (5 + real(w) * 5); b.vy = 1.5 + real(w) * 2.5; b.u = i; b.ut = t; b.tp = 0; b.al = -1; b.imp = []; b.pa = -1; b.nao = i; b.ate = w.tk + 12; avisar(w, EV.ESPALMA, i); return true;
}
