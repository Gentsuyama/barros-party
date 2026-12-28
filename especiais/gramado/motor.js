// O jogo de futebol em contas: campo, corpo, bola, regras e quem comanda quem. Sem tela, sem relógio de fora e sem sorteio de fora.
// A sala roda `passo` 30 vezes por segundo. O aparelho usa `corpo` e `bolaAnda` para adiantar o próprio jogador e a bola.
import { CAMPOS, lugares, TIMES } from "./times.js";
import { contexto, defesaDoGoleiro, distribuir, ondeFicar, pensar } from "./ia.js";

export const DT = 1 / 30, DIRS = 32;
export const TAM = {
  5: { L: 46, W: 30, gol: 2.2, alt: 2.35, ax: 7.5, az: 8, pen: 7.5, dist: 4, extra: 1.12 },
  7: { L: 60, W: 40, gol: 2.7, alt: 2.45, ax: 10, az: 11.5, pen: 9, dist: 5.5, extra: 1.18 },
  11: { L: 80, W: 52, gol: 3.6, alt: 2.6, ax: 14, az: 16.5, pen: 10.5, dist: 7.5, extra: 1.32 },
};
/** O que o corpo está fazendo, e por quantos passos. */
export const AC = { NADA: 0, CHUTA: 1, DOMINA: 2, BOTE: 3, CARRINHO: 4, CAI: 5, FINTA: 6, CABECA: 7, PULA: 8, SEGURA: 9, FESTA: 10, LAMENTA: 11, ARREMESSA: 12 };
export const DURA = [0, 9, 5, 12, 30, 34, 11, 12, 30, 9999, 9999, 9999, 10];
const SOLTA = 3; // passos entre o toque no botão e a bola sair
/** O que a pessoa pede. */
export const PEDE = { NADA: 0, PASSE: 1, LONGO: 2, FUNDO: 3, FORTE: 4, COLOCA: 5, DRIBLE: 6, BOTE: 7, CARRINHO: 8, TROCA: 9, AQUI: 10, ESPACO: 11 };
export const ANDA = 5.2, CORRE = 7.5, RAIO = 0.42, G = 10;
/** Avisos: viram som, narração e enfeite nos aparelhos. */
export const EV = { CHUTE: 1, PASSE: 2, DEFESA: 3, TRAVE: 4, GOL: 5, FALTA: 6, AMARELO: 7, VERMELHO: 8, IMPED: 9, LATERAL: 10, ESCANTEIO: 11, META: 12, PENALTI: 13, APITO: 14, ROUBO: 15, DRIBLE: 16, CABECA: 17, FORA: 18, PEN_GOL: 19, PEN_FORA: 20, PEDIU: 21, ESPALMA: 22, CORTE: 23, INTERVALO: 24, FIM: 25, EXTRA: 26, PENALTIS: 27, CARRINHO: 28 };
export const real = (w) => { w.sem = (w.sem + 0x6d2b79f5) >>> 0; let t = w.sem; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
export const gauss = (w) => (real(w) + real(w) + real(w) + real(w) - 2) * 1.73;
const lim = (v, a, b) => Math.max(a, Math.min(b, v)), hip = Math.hypot;
/** Para que lado o time ataca. */
export const lado = (t) => (t ? -1 : 1);
const giro = (a) => { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; };

/** op: { tam, times: [a, b], esquemas, niveis, dura (segundos por tempo, 0 = até a meta de gols), meta, faltas, cartoes, imped, campo, semente, pessoas: [{ t, facil, modo }], desempate, soPenaltis } */
export function criar(op) {
  const w = { tam: op.tam, sem: op.semente >>> 0, tk: 0, fs: "saida", ft: 0, rel: 0, parte: 1, dura: op.dura, meta: op.meta ?? 0, faltas: op.faltas !== false, cartoes: op.cartoes !== false, imped: !!op.imped, campo: op.campo ?? 0, desempate: !!op.desempate, times: op.times, esq: op.esquemas ?? [0, 0], nv: op.niveis, pl: [0, 0], pos: 0, j: [], p: [], b: null, par: null, pen: null, ev: [], gols: [], n: { chutes: [0, 0], certos: [0, 0], passes: [0, 0], bons: [0, 0], posse: [0, 0], faltas: [0, 0], defesas: [0, 0], imped: [0, 0] } };
  for (const t of [0, 1]) lugares(w.tam, w.esq[t]).forEach((l, n) => { const f = TIMES[w.times[t]].forca; w.j.push({ t, n, u: l.u, z0: l.z, pa: l.papel, x: 0, z: 0, vx: 0, vz: 0, r: t ? Math.PI : 0, f: 1, can: 0, ac: 0, at: 0, ad: 0, k: null, am: 0, ex: 0, at_: 1 + (f[0] - 3) * 0.04, me: 1 + (f[1] - 3) * 0.04, de: 1 + (f[2] - 3) * 0.04, ax: 0, az: 0, pz: 0, inf: 0, esp: 0 }); });
  w.p = op.pessoas.map((p) => ({ t: p.t, facil: p.facil ? 1 : 0, modo: p.modo ?? 0, fora: 0, j: -1, tt: 0, gui: 0, gd: 0, d: 0, c: 0, q: null, ack: 0, gols: 0, pas: 0, rou: 0 }));
  w.b = bolaNova(0, 0); if (op.soPenaltis) comecarPenaltis(w); else saida(w, 0); for (const k of w.p.keys()) darJogador(w, k); return w;
}
const bolaNova = (x, z) => ({ x, y: 0.11, z, vx: 0, vy: 0, vz: 0, g: 0, q: -1, u: -1, ut: 0, al: -1, tp: 0, t0: -99, nao: -1, ate: 0, imp: [], te: 0 });
export const avisar = (w, ...e) => { w.ev.push(e); };
export const chao = (w) => CAMPOS[w.campo] ?? CAMPOS[0];
export const dono = (w, j) => w.p.findIndex((p) => p.j === j && !p.fora);
const vivos = (w, t) => w.j.flatMap((j, i) => (j.t === t && !j.ex ? [i] : []));

// ---------- o corpo: a mesma conta na sala e no aparelho ----------
/** Anda um passo. (ux, uz) é para onde, com força de 0 a 1. `mul`: velocidade deste jogador; `com`: está com a bola. */
export function corpo(j, ux, uz, corre, mul, com, tam) {
  const quer = hip(ux, uz); let v = ANDA, a = 26;
  if (j.can && j.f > 0.22) j.can = 0; const corr = corre && quer > 0.3 && !j.can;
  if (corr) { v = CORRE; j.f -= 0.0036; if (j.f <= 0) { j.f = 0; j.can = 1; } } else j.f = Math.min(1, j.f + (quer > 0.3 ? 0.0019 : 0.0036));
  if (j.can) v *= 0.92; if (com) v *= 0.9; v *= mul * TAM[tam].extra;
  if (j.ac) { // o corpo ocupado anda diferente
    if (j.ac === AC.CHUTA || j.ac === AC.CABECA) { v *= 0.45; a = 14; } else if (j.ac === AC.CAI || j.ac === AC.SEGURA || j.ac === AC.ARREMESSA) { v = 0; a = 12; }
    else if (j.ac === AC.FINTA) { v = CORRE * 1.12 * mul * TAM[tam].extra; a = 60; }
    else if (j.ac === AC.BOTE) { const f = j.at < 6 ? 1.15 : 0.35; ux = Math.cos(j.r) * f; uz = Math.sin(j.r) * f; v = CORRE * mul * TAM[tam].extra; }
    else if (j.ac === AC.CARRINHO) { const f = j.at < 13 ? 1.25 - j.at * 0.045 : 0; ux = Math.cos(j.r) * f; uz = Math.sin(j.r) * f; v = CORRE * mul * TAM[tam].extra; a = 40; }
    else if (j.ac === AC.PULA) { const f = j.at < 15 ? 1 : 0; ux = 0; uz = j.ad * f; v = 5.6 + mul; a = 55; }
    if (++j.at >= DURA[j.ac]) { j.ac = 0; j.at = 0; }
  }
  let dx = ux * v - j.vx, dz = uz * v - j.vz; const l = hip(dx, dz), p = a * DT; if (l > p) { dx *= p / l; dz *= p / l; }
  j.vx += dx; j.vz += dz; j.x += j.vx * DT; j.z += j.vz * DT;
  const T = TAM[tam], mx = T.L / 2 + 2.2, mz = T.W / 2 + 2; if (Math.abs(j.x) > mx) { j.x = Math.sign(j.x) * mx; j.vx = 0; } if (Math.abs(j.z) > mz) { j.z = Math.sign(j.z) * mz; j.vz = 0; }
  if (j.ac !== AC.PULA && j.ac !== AC.CARRINHO && j.ac !== AC.CAI && hip(j.vx, j.vz) > 0.5 && quer > 0.1) j.r = giro(j.r + lim(giro(Math.atan2(j.vz, j.vx) - j.r), -0.42, 0.42));
}
export const agir = (j, ac, ad = 0) => { j.ac = ac; j.at = 0; j.ad = ad; };
export const ocupado = (j) => j.ac !== 0 && j.ac !== AC.DOMINA;
/** Onde a bola fica no pé de quem a leva. */
export function noPe(j, b) { const v = hip(j.vx, j.vz), d = 0.5 + v * 0.055; b.x = j.x + Math.cos(j.r) * d; b.z = j.z + Math.sin(j.r) * d; b.y = 0.11; b.vx = j.vx; b.vz = j.vz; b.vy = 0; if (j.ac === AC.SEGURA || j.ac === AC.ARREMESSA) { b.y = j.ac === AC.SEGURA ? 1.05 : 2.05; b.x = j.x + Math.cos(j.r) * 0.35; b.z = j.z + Math.sin(j.r) * 0.35; } }

// ---------- a bola ----------
export function bolaAnda(b, c, T) {
  const v = hip(b.vx, b.vz), ax = b.x;
  if (b.y > 0.13 || b.vy > 0.6) { b.vy -= G * DT; const f = 0.9965; b.vx *= f; b.vz *= f; if (c.vento) b.vz += c.vento * DT; if (b.g) { const a = b.g * DT, cs = Math.cos(a), sn = Math.sin(a), x = b.vx; b.vx = x * cs - b.vz * sn; b.vz = x * sn + b.vz * cs; } }
  else if (v > 0) { const p = Math.min(v, (0.9 + 0.36 * v) * c.atr * DT); b.vx -= (b.vx / v) * p; b.vz -= (b.vz / v) * p; b.g *= 0.9; }
  b.x += b.vx * DT; b.y += b.vy * DT; b.z += b.vz * DT;
  if (b.y < 0.11) { b.y = 0.11; if (b.vy < -1.3) { b.vy = -b.vy * c.quica; b.vx *= 0.86; b.vz *= 0.86; b.g *= 0.4; } else b.vy = 0; }
  // Trave, travessão e rede.
  const L = T.L / 2, s = Math.sign(b.x) || 1; let bateu = false;
  if (Math.abs(ax) < L && Math.abs(b.x) >= L && b.y < T.alt + 0.2 && Math.abs(b.z) < T.gol + 0.2) {
    if (Math.abs(Math.abs(b.z) - T.gol) < 0.13 && b.y < T.alt) { b.vx *= -0.55; b.vz = b.vz * 0.5 + (Math.abs(b.z) > T.gol ? 1 : -1) * Math.sign(b.z) * 3; b.x = s * (L - 0.05); bateu = true; }
    else if (Math.abs(b.y - T.alt) < 0.12) { b.vx *= -0.5; b.vy = b.y > T.alt ? 3.5 : -3; b.x = s * (L - 0.05); bateu = true; }
  }
  if (Math.abs(b.x) > L && Math.abs(b.z) < T.gol + 0.1 && b.y < T.alt + 0.1) { // dentro da rede
    if (Math.abs(b.x) > L + 1.5) { b.x = s * (L + 1.5); b.vx *= -0.1; b.vz *= 0.4; } if (Math.abs(b.z) > T.gol - 0.12) { b.z = Math.sign(b.z) * (T.gol - 0.12); b.vz *= -0.1; b.vx *= 0.5; } if (b.y > T.alt - 0.15) { b.y = T.alt - 0.15; b.vy = Math.min(0, b.vy); } b.vx *= 0.93; b.vz *= 0.93;
  }
  return bateu;
}
/** Velocidade de saída para a bola rasteira chegar a `d` metros ainda com `va`. */
const rasteira = (d, va, atr) => Math.sqrt(va * va + 1.8 * atr * d) + 0.36 * atr * d;

// ---------- chutar e passar ----------
/** Quem recebe: o companheiro mais perto da direção pedida, sem ser longe demais. -1 = ninguém por ali. */
export function escolherAlvo(w, i, ux, uz, tipo, facil) {
  const j = w.j[i], T = TAM[w.tam], s = lado(j.t); let m = -1, nota = 1e9; if (!ux && !uz) { ux = Math.cos(j.r); uz = Math.sin(j.r); }
  const abre = facil ? 1.75 : 1.05, bom = tipo === PEDE.LONGO ? T.L * 0.34 : tipo === PEDE.FUNDO ? T.L * 0.26 : T.L * 0.17;
  for (const [k, o] of w.j.entries()) {
    if (k === i || o.t !== j.t || o.ex) continue; const ex = o.x + o.vx * 0.35 + (tipo === PEDE.FUNDO ? s * 3 : 0), dx = ex - j.x, dz = o.z + o.vz * 0.35 - j.z, d = hip(dx, dz); if (d < 1.5) continue;
    const a = Math.abs(giro(Math.atan2(dz, dx) - Math.atan2(uz, ux))); if (a > abre) continue;
    let c = a * (facil ? 7 : 13) + Math.abs(d - bom) * 0.16 + (o.pa === "G" ? 9 : 0) + (tipo === PEDE.LONGO && d < T.L * 0.16 ? 5 : 0);
    if (tipo === PEDE.FUNDO) c -= (o.x - j.x) * s * 0.12; if (o.ac === AC.CAI) c += 8;
    if (tipo === PEDE.PASSE) { let f = 9; for (const r of w.j) if (r.t !== j.t && !r.ex) { const q = lim(((r.x - j.x) * dx + (r.z - j.z) * dz) / (d * d), 0, 1); f = Math.min(f, hip(j.x + dx * q - r.x, j.z + dz * q - r.z)); } if (f < 1.3) c += (facil ? 6 : 2.5) * (1.3 - f); }
    if (c < nota) { nota = c; m = k; }
  }
  return m;
}
/** Está na ponta, perto da linha de fundo: a bola longa vira cruzamento. */
export const cruza = (w, j) => { const T = TAM[w.tam]; return j.x * lado(j.t) > T.L * 0.2 && Math.abs(j.z) > T.gol + 3; };
/** Combina o chute: a bola sai uns passos depois, no meio do movimento da perna. */
export function chutar(w, i, a, p, ux, uz, al = -1) { const j = w.j[i]; if (w.b.q !== i || (ocupado(j) && j.ac !== AC.SEGURA)) return false; const mao = w.fs === "parada" && w.par?.tipo === "lateral"; agir(j, mao ? AC.ARREMESSA : AC.CHUTA); j.k = { a, p, ux, uz, al }; if (a <= 5 && (ux || uz) && !mao) j.esp = 0; return true; }
/** A bola sai do pé (ou da cabeça, ou da mão). Só mexe na bola: o aparelho usa a mesma conta para adiantar. `erro` 0 = sem sorteio. */
export function saiBola(w, i, k, erro = 1, cabeca = false) {
  const j = w.j[i], b = w.b, T = TAM[w.tam], s = lado(j.t), c = chao(w), sorte = () => (erro ? gauss(w) * erro : 0); let { ux, uz } = k; const pess = dono(w, i), facil = pess >= 0 && w.p[pess].facil, robo = pess < 0, sem = !ux && !uz; if (sem) { ux = Math.cos(j.r); uz = Math.sin(j.r); }
  let perto = 9; for (const o of w.j) if (o.t !== j.t && !o.ex && o.ac !== AC.CAI) perto = Math.min(perto, hip(o.x - j.x, o.z - j.z)); const aperto = lim((2.2 - perto) / 2.2, 0, 1), er = robo ? [1.7, 1.25, 1, 0.8][w.nv[j.t]] : facil ? 0.7 : 0.95;
  b.q = -1; b.u = i; b.ut = j.t; b.t0 = w.tk; b.nao = i; b.ate = w.tk + 9; b.g = 0; b.te = 0; b.al = -1; b.tp = k.a;
  if (k.a === PEDE.FORTE || k.a === PEDE.COLOCA) {
    const gx = s * T.L / 2, d = hip(gx - b.x, b.z), go = w.j.find((o) => o.t !== j.t && o.pa === "G"), longe = Math.sign((b.z * 0.3 || 0.1) - (go?.z ?? 0)) || 1; let zt = k.zt ?? (!robo && !facil && !sem && Math.abs(uz) > 0.3 ? Math.sign(uz) * (T.gol - 0.42) * lim(Math.abs(uz) * 1.3, 0.5, 1) : longe * (T.gol - (facil ? 0.6 : 0.45)));
    const p = k.p, forte = k.a === PEDE.FORTE, v = (forte ? 18.5 + 11.5 * p : 15 + Math.min(5, d * 0.16)) * (cabeca ? 0.72 : 1) * j.at_; let yt = cabeca ? 0.7 : forte ? 0.35 + p * 1.35 + (p > 0.92 ? 1 : 0) : 0.4 + (erro ? real(w) : 0.5) * 1.1;
    const frente = Math.abs(giro(Math.atan2(zt - b.z, gx - b.x) - j.r)), dp = (forte ? 0.034 + 0.05 * p * p : 0.026) * (1 + aperto * 0.8 + frente * 0.25 + (cabeca ? 0.7 : 0) + (k.prim ? 0.5 : 0)) * er * (2 - j.at_);
    zt += sorte() * dp * d; yt = Math.max(0.12, yt + sorte() * dp * d * 0.55); const dx = gx - b.x, dz = zt - b.z, dd = hip(dx, dz) || 1, t = (dd / v) * 1.05; let ang = Math.atan2(dz, dx);
    if (!forte && !cabeca) { const cv = -Math.sign(zt - b.z || 1) * 0.28 * s; b.g = -cv; ang += (cv * t) / 2; } // a curva sai para um lado e volta
    b.vx = Math.cos(ang) * v; b.vz = Math.sin(ang) * v; b.vy = (yt - b.y + 0.5 * G * t * t) / t; if (dd > T.L * 0.55) b.vy = Math.min(b.vy, 9); return -1;
  }
  let al = k.al >= 0 && !w.j[k.al].ex ? k.al : escolherAlvo(w, i, ux, uz, k.a, facil), o = al >= 0 ? w.j[al] : null; const mao = j.ac === AC.ARREMESSA, crz = k.a === PEDE.LONGO && cruza(w, j) && !mao;
  if (crz) { const gx = s * (T.L / 2 - T.pen * 0.75); let m = 1e9; for (const [q, r] of w.j.entries()) if (q !== i && r.t === j.t && !r.ex && r.pa !== "G") { const d = hip(r.x + r.vx * 0.7 - gx, (r.z + r.vz * 0.7) * 1.1); if (d < m && d < T.ax) { m = d; al = q; o = r; } } }
  let tx, tz, er2 = 0.045 * er * (1 + aperto) * (2 - j.me) * (k.prim ? 1.5 : 1);
  if (!o) { const d = k.a === PEDE.LONGO ? T.L * 0.36 : T.L * 0.2; tx = b.x + ux * d; tz = b.z + uz * d; } else { tx = o.x; tz = o.z; }
  let d = hip(tx - b.x, tz - b.z);
  if (k.a === PEDE.LONGO || (mao && d > 9)) {
    let t = 0.75 + d * (crz ? 0.03 : 0.026); if (o) { tx += o.vx * t * 0.85; tz += o.vz * t * 0.85; } d = hip(tx - b.x, tz - b.z); if (mao && d > T.L * 0.3) { const f = (T.L * 0.3) / d; tx = b.x + (tx - b.x) * f; tz = b.z + (tz - b.z) * f; d *= f; } t = 0.75 + d * (crz ? 0.03 : 0.026); const y1 = crz ? 1.95 : 0.5; tx += sorte() * er2 * d * 0.8; tz += sorte() * er2 * d * 0.8;
    b.vx = ((tx - b.x) / t) * 1.05; b.vz = ((tz - b.z) / t) * 1.05; b.vy = (y1 - b.y + 0.5 * G * t * t) / t;
  } else {
    const fundo = k.a === PEDE.FUNDO, va = fundo ? 4.2 : mao ? 4 : 6.2; let v = rasteira(d, va, c.atr), t = d / ((v + va) / 2);
    if (o) { if (fundo) { const f = lim((T.L / 2 - 3 - o.x * s) * 0.6, 2, 5 + T.L * 0.07); tx += s * f + o.vx * 0.4; tz += o.vz * 0.6 + (Math.abs(o.z) > T.gol + 4 ? -Math.sign(o.z) * 1 : 0); } else { tx += o.vx * t * 0.9; tz += o.vz * t * 0.9; } }
    d = hip(tx - b.x, tz - b.z) || 1; v = lim(rasteira(d, va, c.atr) * (robo || !k.p ? 1 : 0.94 + k.p * 0.12), 6, 25); const a = Math.atan2(tz - b.z, tx - b.x) + sorte() * er2; b.vx = Math.cos(a) * v; b.vz = Math.sin(a) * v; b.vy = mao ? -2 : cabeca ? 1 : 0;
  }
  b.al = al; return al;
}
/** Na sala: solta a bola e cuida do que vem junto (impedimento, troca de jogador, números). */
function soltar(w, i, cabeca = false) {
  const j = w.j[i], b = w.b, k = j.k; j.k = null; if (!k) return; if (b.q === i) { noPe(j, b); if (w.fs === "parada") { b.x = w.par.x; b.z = w.par.z; } }
  const eraMao = w.fs === "parada" && ["lateral", "escanteio", "meta"].includes(w.par.tipo), meta = w.fs === "parada" && w.par.tipo === "penalti"; const al = saiBola(w, i, k, 1, cabeca), chute = k.a === PEDE.FORTE || k.a === PEDE.COLOCA, s = lado(j.t);
  if (w.fs === "parada" || w.fs === "saida") { w.fs = "jogo"; w.par = null; b.nao = i; b.ate = w.tk + 4000; } // quem cobra não toca duas vezes
  b.imp = []; if (w.imped && !eraMao && !chute) { const lin = linha(w, j.t); for (const [q, o] of w.j.entries()) if (o.t === j.t && q !== i && !o.ex && o.x * s > 0 && o.x * s > lin + 0.5 && o.x * s > b.x * s + 0.3) b.imp.push(q); }
  if (chute) { w.n.chutes[j.t]++; avisar(w, EV.CHUTE, i, Math.round(k.p * 9)); b.cert = 0; b.pn = meta ? 1 : 0; } else { w.n.passes[j.t]++; avisar(w, EV.PASSE, i, k.a); b.pn = 0; }
  const p = dono(w, i); if (p >= 0 && !chute && al >= 0 && w.p[p].modo === 0 && w.j[al].pa !== "G" && dono(w, al) < 0) assumir(w, p, al, true);
  b.pq = p; b.pa = chute ? -1 : i;
}
/** A linha do impedimento: o penúltimo do outro time, ou o meio do campo. Em metros, no sentido do ataque. */
export function linha(w, t) { const s = lado(t); let a = -99, c = -99; for (const o of w.j) if (o.t !== t && !o.ex) { const x = o.x * s; if (x > a) { c = a; a = x; } else if (x > c) c = x; } return Math.max(0, c); }

// ---------- quem comanda quem ----------
export function assumir(w, k, j, guia = false) { const p = w.p[k]; if (p.fora || w.j[j].t !== p.t || w.j[j].ex || w.j[j].pa === "G") return false; const d = dono(w, j); if (d >= 0) return d === k; p.j = j; p.tt = w.tk; p.q = null; p.gui = guia ? 1 : 0; p.gd = p.d; return true; }
const livres = (w, t) => vivos(w, t).filter((i) => w.j[i].pa !== "G" && dono(w, i) < 0);
function darJogador(w, k) { const p = w.p[k], l = livres(w, p.t).sort((a, b) => (w.b.q === b) - (w.b.q === a) || hip(w.j[a].x - w.b.x, w.j[a].z - w.b.z) - hip(w.j[b].x - w.b.x, w.j[b].z - w.b.z)); if (l.length) assumir(w, k, l[0]); }
/** O botão: o mais bem colocado que ninguém comanda. Tocar de novo passa ao seguinte. */
function trocar(w, k, cx) { const p = w.p[k]; if (p.modo === 2 && p.j >= 0) return; if (p.j >= 0 && w.b.q === p.j) return; const s = lado(p.t), l = livres(w, p.t).map((i) => ({ i, c: cx.tta[i] + (w.b.q >= 0 && w.j[w.b.q].t !== p.t && (w.j[i].x - w.b.x) * s > 0.5 ? 0.5 : 0) })).sort((a, b) => a.c - b.c); if (!l.length) return; const seg = w.tk - (p.bt ?? -99) < 36 ? (p.nt = ((p.nt ?? 0) + 1) % Math.min(3, l.length)) : (p.nt = 0); p.bt = w.tk; assumir(w, k, l[seg].i); }
export function sair(w, k, fora) { const p = w.p[k]; if (!!p.fora === fora) return; p.fora = fora ? 1 : 0; if (fora) { p.j = -1; p.q = null; } else darJogador(w, k); }
function trocaSozinha(w, cx) {
  for (const [k, p] of w.p.entries()) if (p.j < 0 && !p.fora) darJogador(w, k); // ficou sem ninguém (expulsão com o time todo ocupado): pega o primeiro que vagar
  const q = w.b.q, da = q >= 0 ? w.j[q].t : -1;
  if (q >= 0 && w.j[q].pa !== "G" && dono(w, q) < 0) { let m = -1, n = 1e9; for (const [k, p] of w.p.entries()) if (p.t === da && !p.fora && p.modo === 0) { const j = w.j[p.j], d = j ? hip(j.x - w.b.x, j.z - w.b.z) : 99; if (d < n) { n = d; m = k; } } if (m >= 0) assumir(w, m, q); return; }
  if (q >= 0 && w.j[q].pa === "G") return;
  for (const [k, p] of w.p.entries()) {
    if (p.fora || p.modo !== 0 || p.j < 0 || da === p.t || (q < 0 && w.b.al === p.j) || w.tk - p.tt < 40 || ocupado(w.j[p.j])) continue;
    let m = -1, n = 1e9; for (const i of livres(w, p.t)) if (cx.tta[i] < n) { n = cx.tta[i]; m = i; } if (m < 0) continue; const outro = Math.min(9, ...w.p.filter((o, i) => i !== k && o.t === p.t && !o.fora && o.j >= 0).map((o) => cx.tta[o.j]));
    if (cx.tta[p.j] - n > (da < 0 ? 0.7 : 1) && outro > n + 0.3) assumir(w, k, m);
  }
}

// ---------- bola parada ----------
function parar(w, tipo, t, x, z) {
  const T = TAM[w.tam]; w.fs = "parada"; w.ft = 0; const de = vivos(w, t).filter((i) => tipo === "meta" ? w.j[i].pa === "G" : w.j[i].pa !== "G"); de.sort((a, b) => hip(w.j[a].x - x, w.j[a].z - z) - hip(w.j[b].x - x, w.j[b].z - z)); let quem = de[0];
  if (tipo === "penalti") quem = de.slice().sort((a, b) => (dono(w, b) >= 0) - (dono(w, a) >= 0) || w.j[b].u - w.j[a].u)[0]; else if (tipo !== "meta") { const perto = de.slice(0, 3).find((i) => dono(w, i) >= 0); if (perto !== undefined) quem = perto; }
  w.par = { tipo, t, x: lim(x, -T.L / 2, T.L / 2), z: lim(z, -T.W / 2, T.W / 2), quem, ok: 0 }; w.b = { ...bolaNova(w.b.x, w.b.z), ut: t, u: w.b.u, vx: w.b.vx * 0.4, vz: w.b.vz * 0.4 };
  for (const j of w.j) { j.k = null; if (j.ac === AC.SEGURA) agir(j, 0); }
  if (tipo !== "meta" && dono(w, quem) < 0) { let m = -1, n = 1e9; for (const [k, p] of w.p.entries()) if (p.t === t && !p.fora && p.modo === 0) { const j = w.j[p.j], d = j ? hip(j.x - x, j.z - z) : 99; if (d < n) { n = d; m = k; } } if (m >= 0) assumir(w, m, quem); }
}
function saida(w, t) {
  const T = TAM[w.tam]; w.fs = "saida"; w.ft = 0; w.b = { ...bolaNova(0, 0), ut: t }; const at = vivos(w, t).filter((i) => w.j[i].pa !== "G"), quem = at.sort((a, b) => w.j[b].u - w.j[a].u || Math.abs(w.j[a].z0) - Math.abs(w.j[b].z0))[0]; w.par = { tipo: "saida", t, x: 0, z: 0, quem, ok: 0 }; w.pos = t;
  for (const [i, j] of w.j.entries()) { const s = lado(j.t); j.ax = i === quem ? -s * 0.5 : -s * Math.max(j.t === t ? 1.5 : T.dist, (1 - j.u * 0.95) * T.L * 0.5); j.az = i === quem ? 0 : (j.z0 * T.W) / 2 * 0.85; if (w.tk === 0) { j.x = j.ax; j.z = j.az; } j.k = null; if (j.ac) agir(j, 0); }
}
function falta(w, i, v, forte) { // i fez falta em v
  const j = w.j[i], T = TAM[w.tam], s = lado(j.t), gx = -s * T.L / 2, x = w.j[v].x, z = w.j[v].z; agir(w.j[v], AC.CAI); if (!w.faltas) { w.b.q = -1; w.b.vx *= 0.3; w.b.vz *= 0.3; w.b.nao = i; w.b.ate = w.tk + 25; return; }
  w.n.faltas[j.t]++; avisar(w, EV.FALTA, i, v);
  if (w.cartoes && real(w) < (forte ? 0.5 : 0.16)) { if (j.am && vivos(w, j.t).length > Math.max(3, w.tam - 2)) { j.ex = 1; avisar(w, EV.VERMELHO, i); const k = dono(w, i); if (k >= 0) { w.p[k].j = -1; darJogador(w, k); } } else if (!j.am) { j.am = 1; avisar(w, EV.AMARELO, i); } }
  const area = Math.abs(x - gx) < T.ax && Math.abs(z) < T.az; if (area) { avisar(w, EV.PENALTI, i); parar(w, "penalti", 1 - j.t, gx + s * T.pen, 0); } else parar(w, "falta", 1 - j.t, x, z);
}
/** Os lugares de cada um numa bola parada. */
function lugarParado(w, i) {
  const j = w.j[i], T = TAM[w.tam], p = w.par, s = lado(j.t), at = j.t === p.t; if (i === p.quem) { const e = p.tipo === "penalti" ? 1.1 : 0.55, gx = lado(p.t) * T.L / 2, a = p.tipo === "lateral" ? Math.atan2(-p.z, 0) : p.tipo === "escanteio" ? Math.atan2(-p.z, -p.x * 0.2) : Math.atan2(-p.z, gx - p.x); return [p.x - Math.cos(a) * e, p.z - Math.sin(a) * e]; }
  if (j.pa === "G") return p.tipo === "penalti" && !at ? [-s * (T.L / 2 - 0.2), 0] : [-s * (T.L / 2 - (at ? 5 : 1)), lim(p.z * 0.08, -1, 1)];
  let [x, z] = ondeFicar(w, i, at); const gx = lado(p.t) * T.L / 2, sg = lado(p.t);
  if (p.tipo === "penalti") { x = gx - sg * (T.ax + 1.5 + (j.n % 3)); z = (j.n - w.tam / 2) * ((2 * T.az) / w.tam); }
  else if (p.tipo === "escanteio") { if (at && j.pa !== "D") { const q = j.n % 4; x = gx - sg * [3, 5.5, 4, 7.5][q] * (T.ax / 12); z = Math.sign(p.z) * [1.4, -1, -3, 1][q] * (T.gol / 3); } else if (!at && j.u < 0.75) { const q = j.n % 5; x = gx - sg * [1.8, 3.6, 2.6, 5, 4.4][q] * (T.ax / 12); z = Math.sign(p.z) * [2, 0.4, -1.6, 1.6, -3][q] * (T.gol / 3); } }
  else if (p.tipo === "falta" && !at && hip(gx - p.x, p.z) < T.L * 0.36) { const mur = vivos(w, j.t).filter((q) => w.j[q].pa !== "G").sort((a, b) => w.j[a].n - w.j[b].n).slice(0, w.tam > 5 ? 3 : 2).indexOf(i); if (mur >= 0) { const a = Math.atan2(-p.z * 0.85, gx - p.x); x = p.x + Math.cos(a) * T.dist - Math.sin(a) * (mur - 0.8) * 0.75; z = p.z + Math.sin(a) * T.dist + Math.cos(a) * (mur - 0.8) * 0.75; } }
  if (!at) { const d = hip(x - p.x, z - p.z); if (d < T.dist && d > 0.01) { const f = T.dist / d; x = p.x + (x - p.x) * f; z = p.z + (z - p.z) * f; } } else if (p.tipo === "lateral" && j.u > 0.3 && hip(x - p.x, z - p.z) > T.L * 0.3 && j.n % 2) { z = p.z * 0.55; x = p.x + sg * (j.u - 0.4) * 14; }
  return [lim(x, -T.L / 2 + 0.5, T.L / 2 - 0.5), lim(z, -T.W / 2 + 0.5, T.W / 2 - 0.5)];
}

// ---------- os pênaltis ----------
function comecarPenaltis(w) { w.fs = "pen"; w.ft = 0; w.pen = { v: 0, r: [[], []], fila: [0, 1].map((t) => { const l = w.j.flatMap((j, i) => (j.t === t && !j.ex && j.pa !== "G" ? [i] : [])).sort((a, b) => w.j[b].u - w.j[a].u); return l; }), est: "mira", quem: -1, go: -1, lado: null, cob: -1, def: -1 }; avisar(w, EV.PENALTIS); prepararPenalti(w); }
function prepararPenalti(w) {
  const T = TAM[w.tam], P = w.pen, t = P.v, k = P.r[t].length; P.quem = P.fila[t][k % P.fila[t].length]; P.go = w.j.findIndex((j) => j.t !== t && j.pa === "G"); P.est = "mira"; P.lado = null; w.ft = 0;
  const de = (q) => w.p.flatMap((p, i) => (p.t === q && !p.fora ? [i] : [])), ba = de(t), df = de(1 - t); P.cob = ba.length ? ba[k % ba.length] : -1; P.def = df.length ? df[k % df.length] : -1;
  for (const [i, j] of w.j.entries()) { if (j.ex) continue; j.k = null; agir(j, 0); j.vx = j.vz = 0; j.f = 1; if (i === P.quem) { j.x = T.L / 2 - T.pen - 1.2; j.z = 0; j.r = 0; } else if (i === P.go) { j.x = T.L / 2 - 0.25; j.z = 0; j.r = Math.PI; } else { j.x = (j.t ? 2 : -2) + (j.n % 2) * (j.t ? 1 : -1); j.z = (j.n - w.tam / 2) * 1.3; j.r = 0; } }
  for (const [i, p] of w.p.entries()) p.j = i === P.cob ? P.quem : i === P.def ? P.go : -1;
  w.b = { ...bolaNova(T.L / 2 - T.pen, 0), ut: t, u: P.quem };
}
function passoPenalti(w) {
  const P = w.pen, T = TAM[w.tam], j = w.j[P.quem], g = w.j[P.go], b = w.b, c = P.cob >= 0 ? w.p[P.cob] : null, d = P.def >= 0 ? w.p[P.def] : null;
  if (P.est === "mira") {
    if (d?.q && d.d) { const v = Math.sin(((d.d - 1) / DIRS) * 2 * Math.PI); P.lado = Math.abs(v) < 0.35 ? 0 : Math.sign(v); d.q = null; }
    if (w.ft < 30) { if (c) c.q = null; return; }
    let k = null; if (c?.q && (c.q.a === PEDE.FORTE || c.q.a === PEDE.COLOCA || c.q.a === PEDE.PASSE)) { const uz = c.q.ux || c.q.uz ? c.q.uz : 0; k = { a: c.q.a === PEDE.PASSE ? PEDE.COLOCA : c.q.a, p: c.q.p, ux: 1, uz, al: -1, zt: Math.abs(uz) < 0.3 ? 0 : Math.sign(uz) * (T.gol - 0.5) }; c.q = null; }
    else if ((!c && w.ft > 55 && real(w) < 0.06) || w.ft > (c ? 300 : 100)) k = { a: real(w) < 0.5 ? PEDE.FORTE : PEDE.COLOCA, p: 0.3 + real(w) * 0.5, ux: 1, uz: 0, al: -1, zt: (real(w) < 0.12 ? 0 : real(w) < 0.5 ? -1 : 1) * (T.gol - 0.45) };
    if (k) { P.k = k; P.est = "corre"; P.te = w.ft; } return;
  }
  if (P.est === "corre") { corpo(j, 1, 0, 1, 1, false, w.tam); if (j.x > b.x - 0.55) { agir(j, AC.CHUTA); const k = P.k; j.r = 0; b.q = P.quem; const nv = w.nv[1 - j.t]; if (P.lado === null || (!d && true)) { const viu = real(w) < [0.22, 0.34, 0.45, 0.55][nv]; P.lado = viu ? Math.sign(k.zt) : [-1, 0, 1][Math.floor(real(w) * 3)]; } b.q = -1; saiBola(w, P.quem, k, 1); b.x = T.L / 2 - T.pen; b.z = 0; P.est = "voa"; w.ft = 0; avisar(w, EV.CHUTE, P.quem, Math.round(k.p * 9)); } return; }
  if (P.est === "voa") {
    corpo(j, 0, 0, 0, 1, false, w.tam); if (w.ft === 2) { if (P.lado) agir(g, AC.PULA, P.lado); } const antes = b.x; if (bolaAnda(b, { ...chao(w), vento: 0 }, T)) { avisar(w, EV.TRAVE); P.bateu = 1; }
    corpo(g, 0, 0, 0, 0.9, false, w.tam);
    let fim = null; if (!P.tocou && b.vx > 0 && b.x > g.x - 0.5 && antes < T.L / 2 && b.y < 2.3) { const z0 = g.ac === AC.PULA ? g.z + g.ad * 0.75 : g.z; if (Math.abs(b.z - z0) < (g.ac === AC.PULA ? 0.95 : 0.75)) { P.tocou = 1; b.vx = -5; b.vz = (g.ad || (b.z > 0 ? 1 : -1)) * 5; b.vy = 2; avisar(w, EV.ESPALMA, P.go); fim = 0; } }
    if (fim === null && antes < T.L / 2 && b.x >= T.L / 2 && !P.tocou) fim = Math.abs(b.z) < T.gol && b.y < T.alt ? 1 : 0; if (fim === null && (w.ft > 60 || (P.bateu && w.ft > 25))) fim = 0;
    if (fim !== null && P.est === "voa") { P.r[P.v].push(fim); avisar(w, fim ? EV.PEN_GOL : EV.PEN_FORA, P.quem); agir(j, fim ? AC.FESTA : AC.LAMENTA); if (!fim) { if (g.ac !== AC.PULA) agir(g, AC.FESTA); } else if (P.cob >= 0) w.p[P.cob].gols++; P.est = "viu"; w.ft = 0; } return;
  }
  bolaAnda(b, chao(w), T); corpo(g, 0, 0, 0, 1, false, w.tam); if (w.ft < 45) return; P.tocou = P.bateu = 0;
  const [a, z] = P.r, g0 = a.reduce((x, y) => x + y, 0), g1 = z.reduce((x, y) => x + y, 0), N = 5; let fim = false; if (a.length <= N && z.length <= N) fim = g0 > g1 + (N - z.length) || g1 > g0 + (N - a.length); else fim = a.length === z.length && g0 !== g1; if (a.length === N && z.length === N) fim = g0 !== g1;
  if (fim) { w.fs = "fim"; w.ft = 0; avisar(w, EV.FIM); return; } P.v = 1 - P.v; prepararPenalti(w);
}
/** 0, 1 ou -1 (empate). */
export function vencedor(w) { if (w.pl[0] !== w.pl[1]) return w.pl[0] > w.pl[1] ? 0 : 1; if (w.pen) { const s = w.pen.r.map((r) => r.reduce((x, y) => x + y, 0)); if (s[0] !== s[1]) return s[0] > s[1] ? 0 : 1; } return -1; }

// ---------- um passo do jogo ----------
/** cmds[k]: { d: 0 a 32, c: correndo, a: pedido, p: força de 0 a 1 } de cada pessoa, ou null (repete o último). */
export function passo(w, cmds = []) {
  w.tk++; w.ft++; const T = TAM[w.tam];
  for (const [k, p] of w.p.entries()) { const c = cmds[k]; if (p.fora) continue; if (c) { p.d = c.d; p.c = c.c; if (c.a) { const a = c.d ? ((c.d - 1) / DIRS) * 2 * Math.PI : 0; p.q = { a: c.a, p: c.p, ux: c.d ? Math.cos(a) : 0, uz: c.d ? Math.sin(a) : 0, ate: w.tk + 20 }; } } if (p.q && w.tk > p.q.ate) p.q = null; }
  if (w.fs === "pen") return passoPenalti(w);
  if (w.fs === "fim") { for (const [i, j] of w.j.entries()) if (!j.ex) { corpo(j, 0, 0, 0, 1, false, w.tam); if (w.ft === 1 && j.t === vencedor(w)) agir(j, AC.FESTA, i % 3); } return; }
  if (w.fs === "gol") {
    for (const [i, j] of w.j.entries()) { if (j.ex) continue; const f = w.par; let ux = 0, uz = 0; if (j.t === f.t) { const alvo = i === f.quem ? [f.x, f.z] : [w.j[f.quem].x, w.j[f.quem].z], d = hip(alvo[0] - j.x, alvo[1] - j.z), pe = i === f.quem ? 0.6 : 1.5 + (j.n % 3) * 0.7; if (j.pa !== "G" && d > pe && w.ft < 85) { ux = (alvo[0] - j.x) / d; uz = (alvo[1] - j.z) / d; } else if (j.ac !== AC.FESTA) agir(j, AC.FESTA, j.n % 3); } else if (j.ac !== AC.LAMENTA && w.ft > 12) agir(j, AC.LAMENTA); corpo(j, ux, uz, 1, 1, false, w.tam); j.f = 1; }
    bolaAnda(w.b, chao(w), T); if (w.ft > 110 && (w.pular || w.ft > 330)) { w.pular = 0; if (w.meta && Math.max(...w.pl) >= w.meta) return acabar(w); if (w.parte === 3 && w.ouro) return acabar(w); saida(w, 1 - w.par.t); } return;
  }
  if (w.fs === "intervalo") { for (const j of w.j) if (!j.ex) corpo(j, 0, 0, 0, 1, false, w.tam); if (w.ft > 100 || (w.pular && w.ft > 20)) { w.pular = 0; for (const j of w.j) { j.f = 1; } saida(w, 1); avisar(w, EV.APITO); } return; }

  const cx = contexto(w), b = w.b, parado = w.fs === "parada" || w.fs === "saida"; if (w.fs === "jogo") trocaSozinha(w, cx);
  // 1. O que as pessoas pedem.
  for (const [k, p] of w.p.entries()) if (!p.fora && p.j >= 0 && p.q) pedido(w, k, cx, parado);
  // 2. Cada um anda.
  for (let n = 0; n < w.j.length; n++) { const i = w.tk % 2 ? w.j.length - 1 - n : n, j = w.j[i]; // um passo de cada lado começa: nenhum time leva vantagem
    if (j.ex) { if (Math.abs(j.z) < T.W / 2 + 1.9) { corpo(j, 0, 1, 0, 1, false, w.tam); } else { j.vx = j.vz = 0; } continue; }
    const k = dono(w, i), p = k >= 0 ? w.p[k] : null, com = b.q === i; let ux = 0, uz = 0, corre = 0, mul = [0.86, 0.93, 0.98, 1.02][w.nv[j.t]] * (0.75 + 0.25 * j.me) * chao(w).anda; if (p) mul = velocidade(w, i);
    if (parado && !w.par) { corpo(j, 0, 0, 0, mul, false, w.tam); continue; } // a bola acabou de sair, neste passo
    if (parado) {
      const [x, z] = w.fs === "saida" ? [j.ax, j.az] : lugarParado(w, i), dx = x - j.x, dz = z - j.z, d = hip(dx, dz), livre = p && i !== w.par.quem && w.fs === "parada" && w.ft > 25 && p.d; if (i === w.par.quem && w.par.ok) { if (p?.d) { const a = ((p.d - 1) / DIRS) * 2 * Math.PI; j.r = giro(j.r + lim(giro(a - j.r), -0.2, 0.2)); } corpo(j, 0, 0, 0, mul, false, w.tam); if (j.k && j.at === SOLTA) soltar(w, i); continue; }
      if (livre) { const a = ((p.d - 1) / DIRS) * 2 * Math.PI; ux = Math.cos(a); uz = Math.sin(a); corre = p.c; if (j.t !== w.par.t) { const e = hip(j.x - w.par.x, j.z - w.par.z); if (e < T.dist) { ux = (j.x - w.par.x) / (e || 1); uz = (j.z - w.par.z) / (e || 1); } } }
      else if (d > 0.25) { const f = Math.min(1, d / 1.5); ux = (dx / d) * f; uz = (dz / d) * f; corre = d > 4 ? 1 : 0; mul *= i === w.par.quem ? 1.7 : w.fs === "saida" ? 1.9 : 1.25; } else j.r = giro(j.r + lim(giro(Math.atan2(b.z - j.z, b.x - j.x) - j.r), -0.3, 0.3));
      const f0 = j.f; corpo(j, ux, uz, corre, mul, false, w.tam); if (!livre) j.f = Math.max(f0, j.f); continue;
    }
    const mao = sozinho(p, w.b, i) ; if (p && !mao) { if (p.d) { const a = ((p.d - 1) / DIRS) * 2 * Math.PI; ux = Math.cos(a); uz = Math.sin(a); } corre = p.facil ? 1 : p.c; }
    else { const r = pensar(w, i, cx, p); ux = r.ux; uz = r.uz; corre = r.c; if (r.v) mul *= r.v; }
    corpo(j, ux, uz, corre, mul, com, w.tam);
    if (j.k && (j.ac === AC.CHUTA || j.ac === AC.ARREMESSA) && j.at === SOLTA) { if (b.q === i) soltar(w, i); else j.k = null; }
    if (com && b.q === i && j.pa === "G" && (!ocupado(j) || j.ac === AC.SEGURA) && j.pz <= w.tk) distribuir(w, i, cx);
  }
  // 3. Ninguém entra no corpo do outro.
  for (let i = 0; i < w.j.length; i++) for (let q = i + 1; q < w.j.length; q++) { const a = w.j[i], c = w.j[q], dx = c.x - a.x, dz = c.z - a.z; if (Math.abs(dx) > 0.8 || Math.abs(dz) > 0.8 || a.ex || c.ex) continue; const d = hip(dx, dz); if (d < 0.8 && d > 0.001) { const f = (0.8 - d) * 0.28; if (i !== w.par?.quem) { a.x -= (dx / d) * f; a.z -= (dz / d) * f; } if (q !== w.par?.quem) { c.x += (dx / d) * f; c.z += (dz / d) * f; } } }
  // 4. A bola.
  if (parado) { if (w.par) bolaParada(w, cx); return; }
  if (b.q >= 0) { const j = w.j[b.q]; if (j.ex) b.q = -1; else { noPe(j, b); w.pos = j.t; w.n.posse[j.t]++; if (j.ac !== AC.SEGURA) disputar(w, cx); } }
  else { if (bolaAnda(b, chao(w), T)) { avisar(w, EV.TRAVE); b.te = 0; b.al = -1; } w.n.posse[b.ut]++; if (!defesaDoGoleiro(w, cx)) pegar(w); }
  if (w.fs !== "jogo") return; if (saiu(w)) return;
  if (!w.dura) { w.rel++; return; } w.rel++; const fim = w.parte < 3 ? w.dura * 30 : Math.max(30, w.dura / 2) * 30; if (w.rel >= fim && (w.rel > fim + 240 || !perigo(w))) fimDaParte(w);
}
/** Não se apita no meio de um ataque. */
const perigo = (w) => { const T = TAM[w.tam]; return Math.abs(w.b.x) > T.L * 0.3 && Math.sign(w.b.x) === lado(w.b.q >= 0 ? w.j[w.b.q].t : w.b.ut); };
/** Quem está sem mandar: recebendo o passe que acabou de pedir, ou no Fácil sem o dedo na tela. O corpo vai sozinho. */
export const sozinho = (p, b, i) => { if (!p) return true; if (p.gui) { if (b.q >= 0 || b.al !== i || (p.d && p.gd && Math.min(Math.abs(p.d - p.gd), DIRS - Math.abs(p.d - p.gd)) > 5) || (p.d && !p.gd)) p.gui = 0; else return true; } return !!p.facil && !p.d; };
export const velocidade = (w, i) => { const j = w.j[i]; return (0.99 + (j.pa === "A" ? 0.02 : 0)) * (0.75 + 0.25 * j.me) * chao(w).anda; };
function fimDaParte(w) {
  if (w.parte === 1) { w.parte = 2; w.rel = 0; w.fs = "intervalo"; w.ft = 0; w.par = null; for (const j of w.j) { j.k = null; agir(j, 0); } avisar(w, EV.INTERVALO); return; }
  if (w.pl[0] === w.pl[1] && w.desempate) { if (w.parte === 2) { w.parte = 3; w.rel = 0; avisar(w, EV.EXTRA); return saida(w, 0); } return comecarPenaltis(w); } acabar(w);
}
export function acabar(w) { w.fs = "fim"; w.ft = 0; for (const j of w.j) { j.k = null; j.ac = 0; j.at = 0; } avisar(w, EV.FIM); }

function pedido(w, k, cx, parado) {
  const p = w.p[k], i = p.j, j = w.j[i], b = w.b, q = p.q, P = PEDE;
  if (parado) { if (i === w.par.quem && w.par.ok && !j.k) { let a = q.a; if (a > 5) { p.q = null; return; } if (w.par.tipo === "lateral" && a > 3) a = P.LONGO; if (w.par.tipo === "penalti" && a < 4) a = P.COLOCA; if (chutar(w, i, a, q.p, q.ux, q.uz)) { if (w.par.tipo === "penalti") j.k.zt = Math.abs(q.uz) < 0.3 ? 0 : Math.sign(q.uz) * (TAM[w.tam].gol - 0.5); p.q = null; } } else if (q.a === P.TROCA) { trocar(w, k, cx); p.q = null; } return; }
  if (b.q === i) { if (q.a <= P.COLOCA) { if (!ocupado(j) && chutar(w, i, q.a, q.p, q.ux, q.uz)) p.q = null; } else { if (q.a === P.DRIBLE || q.a === P.BOTE) finta(w, i, q.ux, q.uz); p.q = null; } return; }
  const nossa = b.q >= 0 ? w.j[b.q].t === p.t : b.ut === p.t;
  if (q.a === P.TROCA) { trocar(w, k, cx); p.q = null; } else if (q.a === P.BOTE || (q.a === P.DRIBLE && !nossa)) { if (!ocupado(j)) { if (b.q >= 0 && w.j[b.q].t !== j.t) virarPara(j, b, p.facil ? 3 : 1.2); agir(j, AC.BOTE); } p.q = null; } else if (q.a === P.CARRINHO) { if (!ocupado(j)) { virarPara(j, b, 0.7); agir(j, AC.CARRINHO); avisar(w, EV.CARRINHO, i); } p.q = null; }
  else if (q.a === P.AQUI || q.a === P.ESPACO || (nossa && b.q >= 0 && q.a === P.PASSE)) { if (nossa && b.q >= 0 && dono(w, b.q) < 0 && !ocupado(w.j[b.q])) { const o = w.j[b.q]; if (o.ac === AC.SEGURA) { o.pz = Math.min(o.pz, w.tk + 5); } else { const d = hip(j.x - o.x, j.z - o.z); chutar(w, b.q, q.a === P.ESPACO ? P.FUNDO : d > TAM[w.tam].L * 0.4 ? P.LONGO : P.PASSE, 0.5, (j.x - o.x) / (d || 1), (j.z - o.z) / (d || 1), i); } } if (nossa) avisar(w, EV.PEDIU, i); p.q = null; }
  // Passe e chute ficam guardados um instante: valem de primeira, quando a bola chegar.
}
const virarPara = (j, b, max) => { const d = giro(Math.atan2(b.z - j.z, b.x - j.x) - j.r); j.r = giro(j.r + lim(d, -max, max)); };
export function finta(w, i, ux, uz) { const j = w.j[i]; if (ocupado(j) || j.f < 0.12 || w.tk < j.esp) return; if (ux || uz) j.r = Math.atan2(uz, ux); agir(j, AC.FINTA); j.f -= 0.08; j.esp = w.tk + 24; avisar(w, EV.DRIBLE, i); }

/** Alguém tenta tirar a bola do pé de quem a leva. */
function disputar(w, cx) {
  const b = w.b, q = b.q, j = w.j[q], T = TAM[w.tam], quemP = dono(w, q);
  for (const [i, o] of w.j.entries()) {
    if (o.t === j.t || o.ex || o.ac === AC.CAI || o.pa === "G" && o.ac === AC.PULA) continue; const db = hip(o.x - b.x, o.z - b.z), dj = hip(o.x - j.x, o.z - j.z); if (db > 1.9) continue;
    const p = dono(w, i), nv = p >= 0 ? 2.5 : w.nv[o.t], tras = Math.cos(giro(Math.atan2(o.z - j.z, o.x - j.x) - j.r)) < -0.35, finte = j.ac === AC.FINTA;
    if (o.ac === AC.BOTE && o.at < 8 && !o.ad) {
      if (db > 1.15 && dj > 1.05) continue; o.ad = 1; const escapa = finte ? 0.12 : (tras ? 0.4 : 0.68) * (2 - j.me) * o.de * (0.82 + nv * 0.08) * (p >= 0 && w.p[p].facil ? 1.15 : 1) * (quemP >= 0 ? (w.p[quemP].facil ? 0.7 : 1) * [0.5, 0.6, 0.82, 1][w.nv[o.t]] : 1);
      if (real(w) < escapa) return tomar(w, i, q); if (tras && real(w) < 0.16) return falta(w, i, q, false); if (finte) { agir(o, AC.CAI); o.at = 14; } continue;
    }
    if (o.ac === AC.CARRINHO && o.at < 14 && !o.ad) {
      if (db < 1.0) { o.ad = 1; const f = finte ? 0.35 : tras ? 0.55 : 0.8; if (real(w) < f) { b.q = -1; const a = o.r + (real(w) - 0.5) * 1.4; b.vx = Math.cos(a) * 7; b.vz = Math.sin(a) * 7; b.ut = o.t; b.u = i; b.al = -1; b.nao = q; b.ate = w.tk + 14; b.tp = 0; b.imp = []; b.pa = -1; if (dj < 0.8) agir(j, AC.CAI); if (p >= 0) w.p[p].rou++; avisar(w, EV.ROUBO, i); return; } }
      if (dj < 0.85 && o.ad !== 2) { o.ad = 2; if (real(w) < (tras ? 0.75 : 0.4)) return falta(w, i, q, tras); } continue;
    }
    if (!ocupado(o) && db < 0.72 && !finte && real(w) < (0.012 + nv * 0.006) * o.de * (p >= 0 ? (w.p[p].facil ? 3 : 1.7) : 1)) return tomar(w, i, q); // encostou: às vezes sai com ela
  }
}
function tomar(w, i, q) { const b = w.b, o = w.j[i]; b.q = i; b.ut = o.t; b.u = i; b.al = -1; b.imp = []; b.pa = -1; if (w.j[q].k) w.j[q].k = null; agir(w.j[q], AC.DOMINA); w.j[q].esp = w.tk + 20; if (o.ac === AC.BOTE) agir(o, 0); o.pz = w.tk + 6; w.n.roubos = (w.n.roubos ?? 0) + 1; const p = dono(w, i); if (p >= 0) w.p[p].rou++; avisar(w, EV.ROUBO, i); }

/** A bola solta: quem está perto domina, cabeceia, chuta de primeira ou desvia. */
function pegar(w) {
  const b = w.b, v = hip(b.vx, b.vz), T = TAM[w.tam]; let m = -1, n = 1e9;
  for (const [i, j] of w.j.entries()) { if (j.ex || (i === b.nao && w.tk < b.ate) || j.ac === AC.CAI || j.ac === AC.PULA || (j.ac === AC.CARRINHO && j.at > 14)) continue; const p = dono(w, i), al = b.al === i, d = hip(j.x - b.x, j.z - b.z), r = b.y > 1.3 ? 1 : al ? 1 : p >= 0 ? 0.92 : 0.72; if (d > r || b.y > 2.5) continue; const c = d - (al ? 0.25 : 0) - (p >= 0 ? 0.15 : 0) + real(w) * 0.25; if (c < n) { n = c; m = i; } }
  if (m < 0) return; const j = w.j[m], p = dono(w, m), q = p >= 0 ? w.p[p].q : null, deOutro = b.ut !== j.t, k = b.pa;
  if (b.imp.includes(m)) { w.n.imped[j.t]++; avisar(w, EV.IMPED, m); return parar(w, "falta", 1 - j.t, j.x, j.z); }
  const chute = b.tp === PEDE.FORTE || b.tp === PEDE.COLOCA; if (chute && v > 13 && w.tk - b.t0 < 40) { // na frente do chute: desvia
    if (!deOutro && m !== b.al) { b.nao = m; b.ate = w.tk + 6; return; } if (real(w) < 0.6) { const a = Math.atan2(b.vz, b.vx) + (real(w) - 0.5) * 3; b.vx = Math.cos(a) * v * 0.4; b.vz = Math.sin(a) * v * 0.4; b.vy = 1 + real(w) * 3; b.u = m; b.ut = j.t; b.tp = 0; b.al = -1; b.nao = m; b.ate = w.tk + 8; b.te = 0; avisar(w, EV.CORTE, m); } else { b.nao = m; b.ate = w.tk + 4; } return; }
  if (deOutro && v > 15 && b.y < 1.3 && real(w) < 0.35) { b.vx *= 0.45; b.vz *= 0.45; b.vx += (real(w) - 0.5) * 5; b.vz += (real(w) - 0.5) * 5; b.u = m; b.ut = j.t; b.nao = m; b.ate = w.tk + 7; b.al = -1; b.tp = 0; b.imp = []; b.pa = -1; avisar(w, EV.CORTE, m); return; }
  const contou = () => { if (k >= 0 && !deOutro && w.j[k].t === j.t && k !== m) { w.n.bons[j.t]++; j.assist = k; if (b.pq >= 0) w.p[b.pq].pas++; } };
  if (b.y > 1.25) { // pelo alto: cabeça
    contou(); const s = lado(j.t), gx = s * T.L / 2, dg = hip(gx - j.x, j.z), a = q && q.a <= 5 ? q : p >= 0 ? (dg < T.ax && w.p[p].facil ? { a: PEDE.COLOCA, p: 0.5, ux: 0, uz: 0 } : null) : j.pa === "G" ? null : dg < T.ax * 0.9 ? { a: PEDE.COLOCA, p: 0.5, ux: s, uz: 0 } : -s * j.x > T.L * 0.3 ? { a: PEDE.PASSE, p: 0.6, ux: s, uz: Math.sign(j.z) * 0.6, longe: 1 } : null;
    if (a) { agir(j, AC.CABECA); j.k = { a: a.a === PEDE.FORTE ? PEDE.COLOCA : a.a, p: a.p, ux: a.ux, uz: a.uz, al: -1 }; if (p >= 0) w.p[p].q = null; b.q = m; const y = b.y; b.u = m; j.r = Math.atan2(a.uz || -j.z * 0.1, a.ux || s); const xx = b.x, zz = b.z; soltarDeCabeca(w, m, xx, y, zz); avisar(w, EV.CABECA, m); return; }
    if (b.y > 1.75) { b.vx *= 0.35; b.vz *= 0.35; b.vy = Math.min(b.vy, 0.5); b.u = m; b.ut = j.t; b.nao = m; b.ate = w.tk + 5; b.al = m; b.imp = []; b.tp = 0; b.pa = -1; agir(j, AC.CABECA); return; }
  }
  contou(); const roub = deOutro; b.q = m; b.u = m; b.ut = j.t; b.al = -1; b.imp = []; b.te = 0; b.tp = 0; b.pa = -1; b.nao = -1; if (roub) avisar(w, EV.ROUBO, m, 1); if (j.pa === "G") { const dentro = Math.abs(j.x) > T.L / 2 - T.ax && Math.abs(j.z) < T.az; agir(j, dentro ? AC.SEGURA : 0); j.pz = w.tk + 28; j.vx = j.vz = 0; return; }
  if (p >= 0) { w.p[p].gui = 0; if (q && q.a <= 5) { if (chutar(w, m, q.a, q.p, q.ux, q.uz)) { j.k.prim = 1; w.p[p].q = null; } return; } } else j.pz = w.tk + [13, 9, 6, 4][w.nv[j.t]]; if (v > 8 && !ocupado(j)) agir(j, AC.DOMINA);
}
function soltarDeCabeca(w, i, x, y, z) { const j = w.j[i], b = w.b, k = j.k; j.k = null; b.x = x; b.y = y; b.z = z; const al = saiBola(w, i, k, 1, true), chute = k.a === PEDE.COLOCA; b.x = x; b.z = z; b.y = y; if (!chute) { const v = hip(b.vx, b.vz); b.vx *= Math.min(1, 13 / (v || 1)); b.vz *= Math.min(1, 13 / (v || 1)); b.vy = 2.2; } else { w.n.chutes[j.t]++; avisar(w, EV.CHUTE, i, 5); } b.imp = []; b.pq = dono(w, i); b.pa = chute ? -1 : i; void al; }

/** Bola fora, gol. true = o jogo parou. */
function saiu(w) {
  const b = w.b, T = TAM[w.tam], L = T.L / 2, W = T.W / 2; if (b.q >= 0) { const j = w.j[b.q]; if (Math.abs(b.x) < L + 0.1 && Math.abs(b.z) < W + 0.1) return false; if (Math.abs(b.x) >= L && Math.abs(b.z) < T.gol) { b.x = Math.sign(b.x) * (L - 0.1); if (Math.sign(b.x) === lado(j.t)) { b.q = -1; b.u = w.j.indexOf(j); return gol(w, j.t); } return false; } }
  if (Math.abs(b.x) > L + 0.11 && Math.abs(b.z) < T.gol && b.y < T.alt) return gol(w, b.x > 0 ? 0 : 1);
  if (Math.abs(b.z) > W + 0.1) { b.q = -1; avisar(w, EV.LATERAL, 1 - b.ut); parar(w, "lateral", 1 - b.ut, lim(b.x, -L + 1, L - 1), Math.sign(b.z) * W); return true; }
  if (Math.abs(b.x) > L + 0.1) { const s = Math.sign(b.x), def = s > 0 ? 1 : 0; const chute = b.tp === PEDE.FORTE || b.tp === PEDE.COLOCA; b.q = -1; if (b.ut === def) { avisar(w, EV.ESCANTEIO, 1 - def); parar(w, "escanteio", 1 - def, s * (L - 0.15), (Math.sign(b.z) || 1) * (W - 0.15)); } else { avisar(w, chute ? EV.FORA : EV.META, def, b.u); parar(w, "meta", def, s * (L - T.ax * 0.45), Math.sign(b.z) * T.gol); } return true; }
  return false;
}
function gol(w, t) {
  const b = w.b, contra = b.u >= 0 && w.j[b.u].t !== t, T = TAM[w.tam]; w.pl[t]++; if (!contra) w.n.certos[t]++; let quem = b.u; if (contra || quem < 0) quem = vivos(w, t).filter((i) => w.j[i].pa !== "G").sort((x, y) => hip(w.j[x].x - b.x, w.j[x].z - b.z) - hip(w.j[y].x - b.x, w.j[y].z - b.z))[0];
  const p = contra ? -1 : b.pq !== undefined && b.pq >= 0 && w.p[b.pq].t === t ? b.pq : dono(w, b.u); if (p >= 0) w.p[p].gols++; b.q = -1; b.pq = -1; w.gols.push([t, contra ? b.u : quem, p, Math.floor(w.rel / 30) + (w.parte - 1) * w.dura, contra ? 1 : 0]); avisar(w, EV.GOL, t, contra ? b.u : quem, p, contra ? 1 : 0);
  const s = lado(t); w.fs = "gol"; w.ft = 0; w.pular = 0; w.par = { tipo: "gol", t, quem, x: s * (T.L / 2 - 3), z: (Math.sign(w.j[quem].z) || 1) * (T.W / 2 - 2.5), ok: 0 }; for (const j of w.j) { j.k = null; if (j.ac) agir(j, 0); } return true;
}
function bolaParada(w, cx) {
  const p = w.par, b = w.b, j = w.j[p.quem], T = TAM[w.tam]; if (j.ex || w.fs === "jogo") return;
  if (!p.ok) { const [x, z] = w.fs === "saida" ? [j.ax, j.az] : lugarParado(w, p.quem); if (w.ft > 8) { const f = 0.25; b.x += (p.x - b.x) * f; b.z += (p.z - b.z) * f; b.y += (0.11 - b.y) * f; b.vx = b.vz = b.vy = 0; } else bolaAnda(b, chao(w), T);
    const pronto = hip(j.x - x, j.z - z) < 0.5 && w.ft > (w.fs === "saida" ? (w.tk < 60 ? 40 : 45) : p.tipo === "penalti" ? 60 : 26); if (pronto || w.ft > 110) { if (w.ft > 110) { j.x = x; j.z = z; } j.vx = j.vz = 0; j.ac = 0; j.at = 0; j.r = Math.atan2(p.z - j.z, p.x - j.x); if (w.fs === "saida") { j.r = lado(j.t) > 0 ? 0 : Math.PI; if (p.ap === undefined) { p.ap = 1; avisar(w, EV.APITO); } } p.ok = w.ft; b.x = p.x; b.z = p.z; b.y = 0.11; b.q = p.quem; b.u = p.quem; b.ut = p.t; j.pz = w.tk + 14 + Math.floor(real(w) * 14) + (p.tipo === "escanteio" || p.tipo === "falta" ? 16 : 0); } return; }
  b.x = p.x; b.z = p.z; b.q = p.quem; b.vx = b.vz = b.vy = 0; b.y = p.tipo === "lateral" ? 2 : 0.11; if (p.tipo === "lateral") { b.x = j.x + Math.cos(j.r) * 0.2; b.z = j.z + Math.sin(j.r) * 0.2; } if (j.k) return;
  const k = dono(w, p.quem); if (k < 0 ? w.tk >= j.pz : w.ft - p.ok > (w.p[k].facil ? 75 : 150)) distribuir(w, p.quem, cx);
}
