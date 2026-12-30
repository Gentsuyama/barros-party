// O motor do Toboágua Maluco: passos fixos, a mesma conta na sala e em cada aparelho (como no Último de Pé). Pela rede só passam os botões.
// Na água a pessoa é (s, u): quantos metros já desceu e quanto está para o lado. No ar é (x, y, z) com um rumo. Ninguém muda de lugar sem passar por uma dessas duas contas, robô também não.
import { acaso, cos, DT, SEG, seg, sen } from "../ultimo/conta.js?v=54c78d4f9d";
import { altura, BOIA, casa, JATO, MOLA, PAD, PATO, planta, R, sortearCoisas } from "./percursos.js?v=54c78d4f9d";

export { PASSO, SEG, seg } from "../ultimo/conta.js?v=54c78d4f9d";
/** O botão é um número: 0 a 8 é o lado (4 = reto), e mais 16 é mergulhar. */
export const RETO = 4, DESCE = 16, AGUA = 0, AR = 1, VOLTANDO = 2, CHEGOU = 3;
export const QUEDA = 17, ATALHO = 40, NO_AR = 13, SOBE = 7.4; // metros abaixo da borda até errar; metros pulados para valer como atalho; velocidade planando; impulso da cama elástica
const NUMEROS = ["s", "u", "v", "vu", "x", "y", "z", "fx", "fz", "vy", "g", "T"];
const CAMPOS = [...NUMEROS, "c", "m", "bo", "firme", "tb", "tt", "cd", "prot", "volta", "sl", "yl", "ar", "por", "pe", "aj", "nAta", "nErr", "nEmp", "nCima", "gan"];
const ar = (v) => Math.round(v * 4096) / 4096, lim = (v, a, b) => (v < a ? a : v > b ? b : v);

/** Põe em j o lugar no mundo do ponto (s, u). */
export function lugar(P, j) {
  const s = lim(j.s, 0, P.L - 0.001), i = Math.floor(s), f = s - i, k = i + 1, tx = P.tx[i] + (P.tx[k] - P.tx[i]) * f, tz = P.tz[i] + (P.tz[k] - P.tz[i]) * f, kp = P.kp[i] + (P.kp[k] - P.kp[i]) * f;
  j.x = P.x[i] + (P.x[k] - P.x[i]) * f - tz * j.u; j.z = P.z[i] + (P.z[k] - P.z[i]) * f + tx * j.u; j.y = P.y[i] + (P.y[k] - P.y[i]) * f + altura(kp, j.u); j.fx = tx; j.fz = tz; return j;
}
const boas = new Map();
/** Os metros em que cabe uma cama elástica: dali, quem não mexe o dedo cai de volta no toboágua. */
function lugaresDeMola(P) {
  if (boas.has(P.k)) return boas.get(P.k); const r = [];
  for (let s = 62; s < P.L - 90; s += 4) { let ok = true; for (const d of [0, 1, -0.6]) for (const u of [-1.4, -0.7, 0, 0.7, 1.4]) for (const v of [9, 11, 13, 15, 17]) { if (!ok) break; const j = lugar(P, { s: s + d, u, v, g: 0, ar: 0 }), w = { P, passo: 0, j: [j] }; decola(w, 0, 0, SOBE); ok = mira(P, j, RETO).r !== 2; } if (ok) r.push(s); }
  boas.set(P.k, r); return r;
}
/** As coisas desta corrida, com até duas camas elásticas (quatro na descida comprida). */
function coisasDe(P, sem) {
  let r = sortearCoisas(P, sem); const l = lugaresDeMola(P);
  const foi = []; for (let k = 0; k < (P.longo ? 4 : 2) && l.length; k++) { const s = l[Math.floor(acaso(sem, 6, k) * l.length)]; if (foi.some((q) => Math.abs(s - q) < 100)) continue; foi.push(s); r = r.filter((o) => Math.abs(o[1] - s) > 9); r.push([MOLA, s, 0, 0]); }
  return r.sort((a, b) => a[1] - b[1]);
}
/** cfg: { percurso, semente, n, gente (é pessoa?), facil, calmo, lugar (vaga na largada) } */
export function criar(cfg) {
  const P = planta(cfg.percurso), w = { cfg, P, coisas: coisasDe(P, cfg.semente), passo: 0, fimEm: 0, fim: 0, j: [], ev: [] };
  for (let i = 0; i < cfg.n; i++) { const v = cfg.lugar[i]; w.j.push(lugar(P, { s: 24 - Math.floor(v / 3) * 3, u: (v % 3) * 1.7 - 1.7, v: 6, vu: 0, x: 0, y: 0, z: 0, fx: 0, fz: 0, vy: 0, g: 0, T: 0, c: RETO, m: AGUA, bo: 0, firme: seg(2), tb: 0, tt: 0, cd: 0, prot: seg(1.5), volta: 0, sl: 0, yl: 0, ar: 0, por: -1, pe: 0, aj: -1, nAta: 0, nErr: 0, nEmp: 0, nCima: 0, gan: 0 })); }
  arredondar(w); return w;
}
export const clonar = (w) => ({ ...w, j: w.j.map((j) => ({ ...j })), ev: [] });
export const tirarFoto = (w) => JSON.stringify([w.passo, w.fimEm, w.fim, w.j.map((j) => CAMPOS.map((k) => j[k]))]);
export function daFoto(cfg, foto) { const w = criar(cfg), [p, e, f, j] = JSON.parse(foto); w.passo = p; w.fimEm = e; w.fim = f; j.forEach((c, i) => CAMPOS.forEach((k, n) => { w.j[i][k] = c[n]; })); return w; }
export function resumo(w) { let h = w.passo; const mais = (x) => { h = Math.imul(h ^ (x | 0), 0x01000193); h ^= h >>> 13; }; for (const j of w.j) { for (const k of ["s", "u", "v", "x", "y", "z", "vy"]) mais(j[k] * 4096); mais(j.m); mais(j.nErr); } return h >>> 0; }
function arredondar(w) { for (const j of w.j) for (const k of NUMEROS) j[k] = ar(j[k]); }
const avisa = (w, t, i, o) => { w.ev.push({ t, i, ...o }); };

/** Quanto do caminho cada um já fez. No ar vale o ponto de onde saiu: só ganha quem pousa. */
export const feito = (w, j) => (j.m === CHEGOU ? w.P.L : j.m === AGUA ? j.s : j.sl);
/** O lugar de cada um, de 0 em diante. */
export function lugares(w) { const nota = (j) => (j.m === CHEGOU ? 1e7 - j.T : feito(w, j)), n = w.j.map(nota); return n.map((v) => n.filter((q) => q > v).length); }

// ---------- no ar ----------
/** O toboágua que passa em (x, z) entre as alturas y1 (agora) e y0 (antes): põe s e u em j. */
function pousa(P, j, y0) {
  const l = P.casas.get(casa(j.x, j.z)); if (!l) return false;
  for (const i of l) {
    const dy = P.y[i] - j.y; if (dy > 2 || dy < -2.6) continue; const dx = j.x - P.x[i], dz = j.z - P.z[i], ao = dx * P.tx[i] + dz * P.tz[i]; if (ao > 0.7 || ao < -0.7) continue; const u = dz * P.tx[i] - dx * P.tz[i]; if (u > R + 0.45 || u < -R - 0.45) continue;
    const y = P.y[i] + altura(P.kp[i], u) - ao * P.inc[i]; if (j.y > y + 0.02 || y0 < y - 0.45) continue; j.s = lim(i + ao, 0, P.L - 0.01); j.u = lim(u, -R + 0.2, R - 0.2); return true;
  } return false;
}
/** Um passo no ar. 0 voando, 1 pousou no toboágua, 2 errou, 3 caiu na piscina da chegada. */
function voar(P, j, vira, desce) {
  const a = vira * 2.1 * DT, c = cos(a), s = sen(a), fx = j.fx * c - j.fz * s, fz = j.fz * c + j.fx * s, n = Math.sqrt(fx * fx + fz * fz), y0 = j.y; j.fx = fx / n; j.fz = fz / n; j.ar++;
  j.v += (NO_AR - j.v) * 0.06; const queda = desce ? -14 : -6.5; j.vy = Math.max(queda, j.vy - (desce ? 30 : 10) * DT); if (!desce && j.vy < -6.5) j.vy = Math.min(-6.5, j.vy + 1);
  j.x += j.fx * j.v * DT; j.z += j.fz * j.v * DT; j.y += j.vy * DT;
  if (j.vy < 0 && j.ar > 5 && pousa(P, j, y0)) return 1;
  if (j.y < 0.3) { const dx = j.x - P.pis.x, dz = j.z - P.pis.z; return dx * dx + dz * dz < P.pis.r * P.pis.r ? 3 : 2; }
  return j.y < j.yl - QUEDA ? 2 : 0;
}
/** Onde vai cair quem continuar com o botão c. Volta { r, s, x, y, z, n } e, se quiser, o caminho. */
export function mira(P, j0, c, caminho = null) {
  const j = { x: j0.x, y: j0.y, z: j0.z, fx: j0.fx, fz: j0.fz, v: j0.v, vy: j0.vy, ar: j0.ar, yl: j0.yl, s: 0, u: 0, g: j0.g }, alvo = ((c & 15) - 4) / 4; let r = 0, n = 0;
  while (!r && n < 200) { j.g += (alvo - j.g) * 0.4; r = voar(P, j, j.g, c & DESCE); n++; if (caminho && n % 4 === 0) caminho.push(j.x, j.y, j.z); } return { r, s: r === 3 ? P.L : j.s, x: j.x, y: j.y, z: j.z, n };
}
const TENTA = [4, 0, 8, 2, 6, 1, 7, 3, 5];
/** O melhor botão para quem está no ar: o que pousa mais adiante. -1 se nenhum pousa. */
export function melhorNoAr(P, j, passo = 1) { let m = -1, s = -1; for (let k = 0; k < TENTA.length; k += passo) for (const d of [0, DESCE]) { const q = mira(P, j, TENTA[k] | d); if ((q.r === 1 || q.r === 3) && q.s - q.n * 0.3 > s) { s = q.s - q.n * 0.3; m = TENTA[k] | d; } } return m; }
function decola(w, i, lado, vy, por = -1) {
  const { P } = w, j = w.j[i], a = lado * 0.42, c = cos(a), s = sen(a), fx = j.fx, fz = j.fz; j.sl = j.s; j.yl = j.y; j.fx = fx * c - fz * s; j.fz = fz * c + fx * s; j.vy = vy; j.v = Math.min(j.v, 17); j.m = AR; j.ar = 0; j.bo = 0; j.aj = -1; j.tb = 0; if (por >= 0) { j.por = por; j.pe = w.passo; } void P;
}
function noAr(w, i, c) {
  const { P } = w, j = w.j[i]; if (w.cfg.facil[i]) { if (j.ar % 8 === 1) j.aj = mira(P, j, c).r === 2 ? melhorNoAr(P, j, 2) : -1; if (j.aj >= 0) c = j.aj; } // no Fácil, se a pessoa ia errar, o voo se ajeita
  j.g += (((c & 15) - 4) / 4 - j.g) * 0.4; const r = voar(P, j, j.g, c & DESCE); if (!r) return;
  if (r === 2) { j.m = VOLTANDO; j.volta = w.passo + seg(w.cfg.facil[i] ? 0.5 : 1); j.nErr++; avisa(w, "errou", i, { x: j.x, y: j.y, z: j.z, por: w.passo - j.pe < 150 ? j.por : -1 }); return; }
  if (r === 3) { const g = P.L - j.sl; if (g > ATALHO) { j.nAta++; j.gan += g; avisa(w, "atalho", i, { g, seg: g / 15 - j.ar / SEG }); } return chega(w, i, w.passo); }
  const g = j.s - j.sl; j.m = AGUA; j.firme = seg(1.6); j.vu = 0; j.vy = 0; j.v = Math.max(9, Math.min(j.v, 11.5)); lugar(P, j); avisa(w, "pousa", i);
  if (g > ATALHO) { j.nAta++; j.gan += g; avisa(w, "atalho", i, { g, seg: g / 15 - j.ar / SEG }); }
  for (let k = 0; k < w.j.length; k++) { const o = w.j[k]; if (k === i || o.m !== AGUA || o.prot || Math.abs(o.s - j.s) > 1.7 || Math.abs(o.u - j.u) > 1.3) continue; o.v *= w.cfg.facil[k] ? 0.8 : 0.55; o.tt = 12; o.prot = 40; j.tb = seg(1.2); j.nCima++; avisa(w, "cima", k, { por: i }); break; }
}
function chega(w, i, T) { const j = w.j[i]; j.m = CHEGOU; j.T = T; j.v = 0; j.vu = 0; j.vy = 0; avisa(w, "chegou", i, { n: w.j.filter((o) => o.m === CHEGOU).length }); }

// ---------- na água ----------
/** Onde está o pato e se o jato está ligado, no passo p. */
export const patoEm = (o, p) => 1.75 * sen((p + o[3]) * 0.055);
export const jatoLigado = (o, p) => (p + o[3]) % 84 < 50;
/** A primeira coisa com s maior ou igual a `s`. */
export function daqui(w, s) { let a = 0, b = w.coisas.length; while (a < b) { const m = (a + b) >> 1; if (w.coisas[m][1] < s) a = m + 1; else b = m; } return a; }
function naAgua(w, i, c) {
  const { P } = w, j = w.j[i], facil = w.cfg.facil[i], k = Math.min(P.n - 1, Math.floor(j.s)), kp = P.kp[k], vira = ((c & 15) - 4) / 4;
  j.g += ((j.tt ? 0 : vira) - j.g) * 0.4;
  let alvo = 9.5 + P.inc[k] * 45; if (j.tb) alvo *= 1.42;
  else for (const o of w.j) if (o !== j && o.m === AGUA) { const d = o.s - j.s; if (d > 1.5 && d < 11 && Math.abs(o.u - j.u) < 1.1) { alvo *= 1.07; break; } } // no rastro de quem vai na frente a água empurra
  j.v += (alvo - j.v) * (j.tb ? 0.12 : 0.035);
  j.vu += (j.g * 30 - j.u * 7 - j.vu * 5 - lim(j.v * j.v * kp * 0.42, -9, 9)) * DT;
  // o que há na água
  if (!j.cd) for (let q = daqui(w, j.s - 3); q < w.coisas.length && w.coisas[q][1] < j.s + 3; q++) {
    const o = w.coisas[q], ds = j.s - o[1], u = o[0] === PATO ? patoEm(o, w.passo) : o[2], du = j.u - u;
    if (o[0] === PAD) { if (ds > -0.8 && ds < 1.6 && Math.abs(du) < 1.15) { if (j.tb < 20) avisa(w, "acelera", i); j.tb = seg(1.7); } }
    else if (o[0] === JATO) { if (ds > -2 && ds < 2.2 && jatoLigado(o, w.passo)) { j.vu += o[2] * (facil ? 0.8 : 1.7); if (!j.tt) { avisa(w, "jato", i); j.tt = 4; } } }
    else if (o[0] === MOLA) { if (ds > -0.6 && ds < 1.2 && Math.abs(du) < 1.1) { decola(w, i, 0, SOBE); j.cd = 40; avisa(w, "mola", i); return; } }
    else if (ds > -1.3 && ds < 1 && Math.abs(du) < (o[0] === BOIA ? 1.25 : 1.35) && !j.prot) { j.v *= facil ? 0.75 : 0.5; j.vu = (du >= 0 ? 1 : -1) * 6; j.tt = 7; j.cd = 24; j.tb = 0; avisa(w, "boing", i, { q }); break; }
  }
  j.u += j.vu * DT; j.s += (j.v * DT) / (1 - 0.5 * kp * lim(j.u, -R, R));
  if (j.s >= P.L) { const T = w.passo - (j.s - P.L) / (j.v * DT); j.s = P.L; lugar(P, j); return chega(w, i, T); }
  // a borda: segura quem só esbarra; solta quem insiste para fora
  const f = j.u > 0 ? 1 : -1; if (j.u * f > R - 0.25) { j.u = (R - 0.25) * f; if (j.vu * f > 0) j.vu = 0; if (vira * f >= 1 && !j.firme && !j.tt && (!facil || naJanela(P, j.s, f))) j.bo++; else j.bo = 0; if (j.bo >= (facil ? 9 : 6)) { lugar(P, j); decola(w, i, f, 4.6); avisa(w, "pulou", i); return; } } else j.bo = 0;
  lugar(P, j);
}

/** Quem encosta empurra. O que vem com mais força de lado manda o outro para longe, até para fora. */
function encostar(w) {
  const { j, P } = w; for (let a = 0; a < j.length; a++) for (let b = a + 1; b < j.length; b++) {
    const A = j[a], B = j[b]; if (A.m !== AGUA || B.m !== AGUA || A.prot || B.prot) continue; const ds = B.s - A.s, du = B.u - A.u; if (ds > 1.25 || ds < -1.25 || du > 1.05 || du < -1.05) continue;
    const f = du > 0 || du === 0 && a % 2 ? 1 : -1, fecha = (A.vu - B.vu) * f, falta2 = (1.05 - Math.abs(du)) * 0.25; A.u = lim(A.u - f * falta2, -R, R); B.u = lim(B.u + f * falta2, -R, R);
    if (ds > 0.5 && A.v > B.v || ds < -0.5 && B.v > A.v) { const m = (A.v - B.v) * 0.3; A.v -= m; B.v += m; } // de trás: passa um pouco da pressa
    if (fecha < 1.6) continue; const forte = A.vu * f > -B.vu * f ? a : b, q = forte === a ? b : a, F = j[forte], V = j[q], d = forte === a ? f : -f, k = w.cfg.facil[q] ? 0.55 : 1; if (V.tt) continue;
    V.vu = d * (6.5 + fecha * 0.5) * k; V.tt = 8; F.vu = -d * 1.5; V.por = forte; V.pe = w.passo; F.nEmp++; avisa(w, "bate", q, { por: forte });
    if (!w.cfg.facil[q] && V.u * d > R - 1.15) { lugar(P, V); decola(w, q, d, 5.2, forte); V.cd = 10; avisa(w, "expulso", q, { por: forte }); }
  }
}

export function andar(w, entradas) {
  w.ev = []; if (w.fim) return; if (entradas) for (const [i, c] of entradas) w.j[i].c = c; w.passo++;
  for (let i = 0; i < w.j.length; i++) {
    const j = w.j[i]; for (const k of ["firme", "tb", "tt", "cd", "prot"]) if (j[k]) j[k]--;
    if (j.m === AGUA) naAgua(w, i, j.c); else if (j.m === AR) noAr(w, i, j.c);
    else if (j.m === VOLTANDO && w.passo >= j.volta) { j.m = AGUA; j.s = Math.max(1, j.sl - 6); j.u = 0; j.vu = 0; j.v = 9; j.vy = 0; j.g = 0; j.firme = seg(1.6); j.prot = seg(1.6); j.tt = 0; j.cd = seg(1.5); lugar(w.P, j); avisa(w, "volta", i); }
  }
  encostar(w); acabou(w); arredondar(w);
}
const espera = (w) => seg(w.P.longo ? 40 : 25), maximo = (w) => seg(w.P.longo ? 260 : 150);
/** Quantos passos faltam para fechar a corrida para quem ainda desce (null = ninguém chegou, ou sem tempo). */
export function faltaFechar(w) { if (w.cfg.calmo || w.fimEm) return null; let t = 1e9; for (const [i, j] of w.j.entries()) if (w.cfg.gente[i] && j.m === CHEGOU) t = Math.min(t, j.T); return t > 1e8 ? null : Math.max(0, Math.ceil(t) + espera(w) - w.passo); }
function acabou(w) {
  if (w.fimEm) { if (w.passo >= w.fimEm) w.fim = 1; return; } const { gente, calmo } = w.cfg, tem = gente.some((g) => g);
  if (w.j.every((j, i) => j.m === CHEGOU || tem && !gente[i]) || w.passo > (calmo ? 2 : 1) * maximo(w) || faltaFechar(w) === 0) { w.fimEm = w.passo + seg(2.4); avisa(w, "acabou", -1); }
}

// ---------- as janelas: os pedaços de borda de onde dá para pular e pousar mais adiante ----------
const cheias = new Map();
/** [de, até, lado], achadas voando de verdade de cada ponto. É a borda verde da tela. */
export function janelas(P) {
  if (cheias.has(P.k)) return cheias.get(P.k); const r = [], w = { P, passo: 0, j: [null], ev: [] };
  for (const f of [-1, 1]) {
    let de = -1, ate = -1; const fecha = () => { if (de >= 0 && ate - de >= 6) r.push([de - 2, ate + 2, f]); de = -1; };
    for (let s = 60; s < P.L - 12; s += 3) { let bom = 0; for (const [q, d] of [[1, 0], [0.75, 0], [0.5, 0], [0.25, 0], [0, 0], [1, DESCE], [0.75, DESCE], [0.5, DESCE]]) { const j = (w.j[0] = lugar(P, { s, u: (R - 0.25) * f, v: 15.5, g: f, ar: 0 })); decola(w, 0, f, 4.6); const m = mira(P, j, (4 + 4 * q * f) | d); if ((m.r === 1 || m.r === 3) && m.s - s > ATALHO + 8) bom++; } if (bom >= 2) { if (de < 0) de = s; ate = s; } else fecha(); }
    fecha();
  }
  r.sort((a, b) => a[0] - b[0]); cheias.set(P.k, r); return r;
}
export const naJanela = (P, s, f) => janelas(P).some((q) => q[2] === f && s >= q[0] && s <= q[1]);
