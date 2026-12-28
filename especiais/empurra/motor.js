// O motor do Pega Bumerangue: a mesma fita de botões dá o mesmo jogo na sala e em todos os aparelhos (só + - * / e raiz).
// O bumerangue vai numa curva, volta para a mão de quem jogou e joga na água quem estiver no caminho, na ida e na volta. A base (pedaços, foto, recados) veio do Bola de Neve (neve/motor.js).
import { acaso, cos, DT, DX, DZ, FATIA, perto, sen } from "../ultimo/conta.js?v=2917761bb5";
import { Monta, NUNCA, PLATAFORMAS } from "./plataformas.js?v=2917761bb5";

/** Os botões: 0 a 24 a direção; LANCA; DEVAGAR; CARTA vezes 1 a 3, a carta escolhida; FACIL, o modo Fácil desta pessoa. */
export const LANCA = 32, DEVAGAR = 128, CARTA = 256, FACIL = 1024, TODOS = 31 | LANCA | DEVAGAR | CARTA * 3 | FACIL;
export const VIDAS = 3, CORPO = 0.42, AVISO = 90, CHAO = 0.24, LARGADA = 60, AGUA = -1.5, NADA = 80, PERDEU = 66; // NADA: passos na água antes de voltar. PERDEU: passos sem o bumerangue que não voltou para a mão
export const JANELA = 270, ONDAS = [15, 38, 62, 86, 110].map((s) => s * 30), LIMITE = 205 * 30; // quando as cartas aparecem, e quanto tempo esperam. LIMITE: o fim de tudo
export const MELHORIAS = [
  { k: "forca", emoji: "💪", nome: "Força", faz: "Empurra mais longe", max: 4 }, { k: "pe", emoji: "👟", nome: "Pés rápidos", faz: "Você corre mais", max: 4 }, { k: "volta", emoji: "🌀", nome: "Volta maior", faz: "Vai mais longe", max: 4 },
  { k: "mais", emoji: "🪃", nome: "Mais um", faz: "Outro bumerangue", max: 2 }, { k: "firme", emoji: "⚓", nome: "Pé firme", faz: "Você voa menos", max: 4 },
];
const raiz = Math.sqrt, IDA = 20, V0 = 14, V1 = 6.5, VOLTA = 13, CURVA = 0.04, GIRA = [0.21, 0.13]; // passos de ida; velocidade ao sair, no fim da ida e na volta; quanto vira por passo
export const escala = (n) => (n <= 4 ? 0.86 : n <= 8 ? 1 : 1.16);
export const idaDe = (j) => Math.round(IDA * (1 + 0.24 * j.m2)), raioDe = (j) => 0.38 * (1 + 0.28 * j.m2), quantos = (j) => (j.vidas > 0 ? 1 + j.m3 : 1), andaDe = (j) => 5 * (1 + 0.2 * j.m1);
/** Até onde o bumerangue de j chega. */
export const alcance = (j) => idaDe(j) * DT * ((V0 + V1) / 2) * 0.97;

const plantas = new WeakMap(); // a planta não muda durante a partida: fica fora do estado
export function planta(cfg) {
  let P = plantas.get(cfg); if (P) return P; const A = PLATAFORMAS[cfg.arena], sorte = (k) => acaso(cfg.semente, k, 7), ft = cfg.calmo ? 1.45 : 1.18, m = new Monta(escala(cfg.n), sorte, ft); A.monta(m); const { p, e } = m;
  P = { A, e, ft, sorte, n: p.length, p, raio: 0, nasce: m.nasce * e, postes: [] };
  for (const q of p) { q.c = cos(q.ang); q.s = sen(q.ang); q.mx = q.f === FATIA ? (q.a + q.b) / 2 : 0; P.raio = Math.max(P.raio, q.f === FATIA ? q.b : raiz(q.x * q.x + q.z * q.z) + q.a); } if (m.raio) P.raio = m.raio * e;
  for (const [x, z, r] of m.postes) P.postes.push({ x: x * e, z: z * e, r, k: acha(P, x * e, z * e, 0, 0.1) });
  plantas.set(cfg, P); return P;
}
/** Onde o pedaço está no instante t: O.x, O.z, giro (O.c, O.s). */
export const O = { x: 0, z: 0, c: 1, s: 0 };
export function pose(q, t) { O.x = q.x; O.z = q.z; O.c = q.c; O.s = q.s; if (q.w) { const a = q.ang + q.w * t; O.c = cos(a); O.s = sen(a); } }
/** O miolo vai encolhendo: de 1 (inteiro) até a metade. */
export const encolhe = (q, t) => (!q.enc || t <= q.enc ? 1 : 1 - 0.5 * Math.min(1, (t - q.enc) / (q.fim - q.enc)));
const dentro = (q, t, x, z) => { pose(q, t); const u = x - O.x, v = z - O.z, f = q.enc ? encolhe(q, t) : 1; return perto(q.f, q.a * f, q.b * f, q.h, u * O.c + v * O.s, v * O.c - u * O.s); };
export const firme = (P, k, t) => t < P.p[k].cai;
/** Quantos passos faltam para o pedaço afundar. */
export const falta = (P, k, t) => P.p[k].cai - t;
/** O pedaço debaixo do ponto, ou -1. */
export function acha(P, x, z, t, folga = CHAO) { let m = folga * folga + 1e-9, r = -1; for (let k = 0; k < P.n; k++) { if (t >= P.p[k].cai) continue; const d = dentro(P.p[k], t, x, z); if (d < m) { m = d; r = k; if (!d) break; } } return r; }
/** O meio do pedaço, em O. */
export function meio(P, k, t) { const q = P.p[k]; pose(q, t); O.x += q.mx * O.c; O.z += q.mx * O.s; }
/** O raio do que ainda não afundou: quem está de boia fica logo depois dele. */
export function raioAgora(P, t) { let r = 0; for (const q of P.p) if (t < q.cai) { const f = encolhe(q, t), d = q.f === FATIA ? q.b : raiz(q.x * q.x + q.z * q.z) + q.a * f; if (d > r) r = d; } return r; }

export function criar(cfg) {
  const P = planta(cfg), w = { cfg, P, passo: 0, t: 0, onda: 0, j: [], b: [], fimEm: 0, fim: 0, ev: [] };
  for (let i = 0; i < cfg.n; i++) {
    const l = cfg.lugar[i]; let x, z; if (P.A.lugar) { [x, z] = P.A.lugar(l, cfg.n); x *= P.e; z *= P.e; } else { const a = ((l + 0.5) / cfg.n) * 6.283185307179586; x = sen(a) * P.nasce; z = cos(a) * P.nasce; }
    const d = raiz(x * x + z * z) || 1; w.j.push({ x, y: 0, z, vx: 0, vy: 0, vz: 0, fx: -x / d, fz: -z / d, c: 0, est: 1, vidas: cfg.vidas ?? VIDAS, saiu: 0, to: 0, prot: LARGADA, por: -1, ate: 0, imune: 0, k: acha(P, x, z, 0), em: 0, rec: 0, salvo: 0, facil: cfg.facil[i] ? 1 : 0, m0: 0, m1: 0, m2: 0, m3: 0, m4: 0, of: 0, ouro: 0, o0: 0, o1: 0, o2: 0, nDer: 0, nTiro: 0, nIda: 0, nVolta: 0, nPega: 0 });
  }
  return w;
}
// est: 1 em pé, 2 caindo, 3 nadando (vai voltar), 0 fora, de boia. of: até que passo as cartas esperam (0: não há cartas).
const CJ = ["x", "y", "z", "vx", "vy", "vz", "fx", "fz", "c", "est", "vidas", "saiu", "to", "prot", "por", "ate", "imune", "k", "em", "rec", "salvo", "facil", "m0", "m1", "m2", "m3", "m4", "of", "ouro", "o0", "o1", "o2", "nDer", "nTiro", "nIda", "nVolta", "nPega"];
const CB = ["x", "z", "vx", "vz", "d", "f", "v", "ida", "l", "r", "pegou", "n"]; // bumerangue: dono, fase (0 ida, 1 volta, 2 perdido), passos na fase, passos de ida, lado da curva, raio, quem já levou nesta fase, número
export const tirarFoto = (w) => JSON.stringify([w.passo, w.t, w.onda, w.fimEm, w.fim, w.j.map((j) => CJ.map((k) => j[k])), w.b.map((b) => CB.map((k) => b[k]))]);
export function daFoto(cfg, foto) { const [passo, t, onda, fimEm, fim, j, b] = JSON.parse(foto), abre = (C, l) => l.map((v) => Object.fromEntries(C.map((k, i) => [k, v[i]]))); return { cfg, P: planta(cfg), passo, t, onda, fimEm, fim, j: abre(CJ, j), b: abre(CB, b), ev: [] }; }
export const clonar = (w) => ({ ...w, j: w.j.map((j) => ({ ...j })), b: w.b.map((b) => ({ ...b })), ev: [] });
export function resumo(w) { let h = w.passo + w.b.length * 7919; for (const o of [...w.j, ...w.b]) h = (Math.imul(h, 31) + Math.round(o.x * 512) + Math.imul(Math.round(o.z * 512), 131)) | 0; for (const j of w.j) h = (Math.imul(h, 31) + j.vidas + j.m0 * 5 + j.m1 * 25 + j.m2 * 125 + j.m3 * 625 + j.m4 * 3125) | 0; return h; }

/** O empurrão cresce com o tempo: no fim, qualquer pancada leva longe. */
export const cresce = (w) => 0.6 + 0.85 * Math.min(1, w.t / (220 * 30));
function empurra(w, i, ux, uz, J, por, volta) {
  const j = w.j[i]; if (j.est !== 1 || j.prot > 0 || w.passo < j.imune) return false; J *= cresce(w) * (1 - 0.05 * j.m4); if (w.j.length <= 3) J *= 0.85; if (j.facil) J *= 0.75;
  const v = j.vx * ux + j.vz * uz; j.vx = (j.vx - v * ux) * 0.3 + ux * (J + Math.max(0, v) * 0.3); j.vz = (j.vz - v * uz) * 0.3 + uz * (J + Math.max(0, v) * 0.3); j.to = Math.round(5 + J * 1.1); j.imune = w.passo + 14; j.por = por; j.ate = w.passo + 150;
  w.ev.push({ t: "bate", i, por, volta, J, x: j.x, z: j.z }); return true;
}
/** A mira ajuda um pouco quem é gente, e bastante no Fácil. */
function mirar(w, i) {
  const j = w.j[i]; if (!w.cfg.gente[i]) return [j.fx, j.fz]; let m = j.facil ? 0.6 : 0.9, r = null; const longe = alcance(j) + 1.2;
  for (let q = 0; q < w.j.length; q++) { const o = w.j[q]; if (q === i || o.est !== 1) continue; let x = o.x - j.x, z = o.z - j.z, d = raiz(x * x + z * z); if (d > longe || d < 0.4) continue; x += o.vx * (d / 12) * 0.8; z += o.vz * (d / 12) * 0.8; d = raiz(x * x + z * z) || 1; const c = (x * j.fx + z * j.fz) / d - d * 0.004; if (c > m) { m = c; r = [x / d, z / d]; } }
  if (!r) return [j.fx, j.fz]; const f = j.facil ? 0.95 : 0.65, x = j.fx + (r[0] - j.fx) * f, z = j.fz + (r[1] - j.fz) * f, d = raiz(x * x + z * z) || 1; return [x / d, z / d];
}
const vira = (o, a, kx, kz) => { const c = cos(a), s = sen(a), x = o[kx], z = o[kz]; o[kx] = x * c - z * s; o[kz] = x * s + z * c; };
export const noAr = (w, i) => { let n = 0; for (const b of w.b) if (b.d === i) n++; return n; };
/** Dá para lançar agora? */
export const pode = (w, i) => { const j = w.j[i]; return (j.est === 1 && !j.to || j.est === 0) && !w.fimEm && w.passo >= j.rec && noAr(w, i) < quantos(j); };
function lancar(w, i) {
  if (!pode(w, i)) return; const j = w.j[i], [x, z] = mirar(w, i), ida = idaDe(j), l = noAr(w, i) % 2 ? -1 : 1, b = { x: j.x + x * 0.5, z: j.z + z * 0.5, vx: x * V0, vz: z * V0, d: i, f: 0, v: 0, ida, l, r: raioDe(j), pegou: 0, n: w.passo * 32 + i };
  vira(b, (-l * CURVA * ida) / 2, "vx", "vz"); /* sai um pouco para o lado: a curva traz de volta para a mira */ w.b.push(b); j.rec = w.passo + (j.est ? 13 : 45); j.nTiro++; w.ev.push({ t: "lanca", i, x: j.x, z: j.z });
}

// ---------- as cartas ----------
function abrirCartas(w) {
  w.onda++; const vivos = w.j.filter((j) => j.vidas > 0), media = vivos.reduce((q, j) => q + j.vidas, 0) / (vivos.length || 1);
  for (let i = 0; i < w.j.length; i++) { const j = w.j[i]; if (j.vidas <= 0) continue; if (j.of) aplica(w, i, 0, 1); const q = [0, 1, 2, 3, 4].filter((k) => j["m" + k] < MELHORIAS[k].max).map((k) => [k, acaso(w.cfg.semente, i * 8 + k, w.onda, 3)]).sort((a, b) => a[1] - b[1]); [j.o0, j.o1, j.o2] = [0, 1, 2].map((k) => q[k % q.length][0]); j.ouro = j.vidas < media ? 1 : 0; j.of = w.passo + JANELA; w.ev.push({ t: "cartas", i, ouro: j.ouro }); }
}
/** Carta dourada vale por duas. */
function aplica(w, i, k, sozinha = 0) { const j = w.j[i], q = [j.o0, j.o1, j.o2][k]; j["m" + q] = Math.min(MELHORIAS[q].max, j["m" + q] + 1 + j.ouro); j.of = 0; w.ev.push({ t: "melhorou", i, q, ouro: j.ouro, sozinha }); }

/** Quem está em cima de pedaço que gira vai junto. */
function leva(w, o, k) {
  const q = w.P.p[k]; if (!q.w) return; pose(q, w.t - 1); const x = o.x, z = o.z, a = x * O.c + z * O.s, b = z * O.c - x * O.s, c = O.c, s = O.s; pose(q, w.t); o.x = a * O.c - b * O.s; o.z = a * O.s + b * O.c;
  const dc = c * O.c + s * O.s, ds = c * O.s - s * O.c, fx = o.fx * dc - o.fz * ds; o.fz = o.fx * ds + o.fz * dc; o.fx = fx;
}
/** Volta para o pedaço que vai durar mais, longe de quem já está lá. */
function refugio(w, i) {
  let m = -1, r = 0; for (let k = 0; k < w.P.n; k++) { const f = Math.min(NUNCA - 1e6, falta(w.P, k, w.t)) + acaso(w.cfg.semente, k, w.passo, i) * 900; if (f > m) { m = f; r = k; } }
  meio(w.P, r, w.t); const cx = O.x, cz = O.z; let bx = cx, bz = cz, bd = -1; for (let a = 0; a < 8; a++) for (const e of [0, 0.9, 1.7]) { const x = cx + DX[a * 3 + 1] * e, z = cz + DZ[a * 3 + 1] * e; if (acha(w.P, x, z, w.t, 0.01) < 0 || w.P.postes.some((s) => (s.x - x) * (s.x - x) + (s.z - z) * (s.z - z) < 1.3)) continue; let d = 9; for (const o of w.j) if (o.est === 1) d = Math.min(d, (o.x - x) * (o.x - x) + (o.z - z) * (o.z - z)); if (d > bd) { bd = d; bx = x; bz = z; } }
  const j = w.j[i]; j.x = bx; j.z = bz; j.y = 0; j.vx = j.vy = j.vz = 0; j.to = 0; j.est = 1; j.prot = 60; j.por = -1; j.k = acha(w.P, bx, bz, w.t); const d = raiz(bx * bx + bz * bz); if (d > 0.5) { j.fx = -bx / d; j.fz = -bz / d; }
}

/** Um passo de 33 ms. `botoes`: [[quem, botões]] que mudaram agora. */
export function andar(w, botoes) {
  const { P, cfg, j: J } = w, n = J.length; w.ev = []; w.passo++; if (w.fim) return;
  const antes = w.t; w.t += !w.fimEm && !J.some((j, i) => j.vidas > 0 && cfg.gente[i]) ? 3 : 1; // só restam robôs: o tempo voa
  if (!w.fimEm) { for (let k = 0; k < P.n; k++) if (P.p[k].cai <= w.t && P.p[k].cai > antes) w.ev.push({ t: "foi", k }); if (w.onda < ONDAS.length && w.t >= ONDAS[w.onda] * P.ft) abrirCartas(w); }
  if (botoes) for (const [i, c] of botoes) { const j = J[i]; if (!j) continue; const era = j.c; j.c = c; if (cfg.facil[i] || c & FACIL) j.facil = 1; else j.facil = 0; const k = (c >> 8) & 3; if (k && j.of && !((era >> 8) & 3)) aplica(w, i, k - 1); }
  for (let i = 0; i < n; i++) if (J[i].c & LANCA) lancar(w, i); // segurar o botão lança de novo assim que dá
  const R = J.some((j) => j.est === 0) ? raioAgora(P, w.t) + 1.7 : 0;
  for (let i = 0; i < n; i++) {
    const j = J[i], d = j.c & 31; if (j.prot > 0) j.prot--; if (j.of && w.passo >= j.of) aplica(w, i, 0, 1);
    if (j.est === 0) { j.x += DX[d] * 6 * DT; j.z += DZ[d] * 6 * DT; const q = raiz(j.x * j.x + j.z * j.z) || 1, f = (q + (R - q) * 0.12) / q; j.x *= f; j.z *= f; j.fx = -j.x / (q * f); j.fz = -j.z / (q * f); continue; }
    if (j.est === 2) { j.vy -= 20 * DT; j.x += j.vx * DT; j.y += j.vy * DT; j.z += j.vz * DT; if (j.y < AGUA) { j.y = AGUA; j.vx = j.vz = j.vy = 0; j.est = j.vidas > 0 ? 3 : 0; j.em = w.passo + NADA; j.rec = w.passo + 45; w.ev.push({ t: "splash", i, x: j.x, z: j.z }); } continue; }
    if (j.est === 3) { if (w.passo >= j.em && !w.fimEm) { refugio(w, i); w.ev.push({ t: "voltou", i, x: j.x, z: j.z }); } continue; }
    const solto = j.to > 0, vm = andaDe(j);
    if (solto) { j.to--; const a = 1 - 1.5 * DT; j.vx *= a; j.vz *= a; if (d) { j.vx += DX[d] * 3.5 * DT; j.vz += DZ[d] * 3.5 * DT; } }
    else {
      let tx = 0, tz = 0; if (d && !w.fimEm) { const c = j.fx * DX[d] + j.fz * DZ[d]; let x = j.fx + (DX[d] - j.fx) * 0.5, z = j.fz + (DZ[d] - j.fz) * 0.5; if (c < -0.9) { x = DX[d]; z = DZ[d]; } const q = raiz(x * x + z * z) || 1; j.fx = x / q; j.fz = z / q; const v = vm * (j.c & DEVAGAR ? 0.55 : 1); tx = DX[d] * v; tz = DZ[d] * v; }
      const ax = tx - j.vx, az = tz - j.vz, q = raiz(ax * ax + az * az), a = (d ? 34 : 26) * DT; if (q > a) { j.vx += (ax / q) * a; j.vz += (az / q) * a; } else { j.vx = tx; j.vz = tz; }
    }
    const nx = j.x + j.vx * DT, nz = j.z + j.vz * DT;
    // Andando ninguém cai: a beirada segura. Só cai quem é empurrado, ou quem fica no pedaço que afunda.
    if (!solto && j.k >= 0 && j.vx * j.vx + j.vz * j.vz < (vm + 0.6) * (vm + 0.6) && acha(P, nx, nz, w.t) < 0) { if (acha(P, nx, j.z, w.t) >= 0) { j.x = nx; j.vz = 0; } else if (acha(P, j.x, nz, w.t) >= 0) { j.z = nz; j.vx = 0; } else j.vx = j.vz = 0; } else { j.x = nx; j.z = nz; }
    if (j.k >= 0) leva(w, j, j.k);
  }
  voam(w); encosta(w);
  // ---------- o chão ----------
  for (let i = 0; i < n; i++) {
    const j = J[i]; if (j.est !== 1) continue; j.k = acha(P, j.x, j.z, w.t); if (j.k >= 0 || w.fimEm) continue; const por = j.por >= 0 && w.passo <= j.ate ? j.por : -1;
    if (j.facil && !j.salvo) { j.salvo = 1; refugio(w, i); w.ev.push({ t: "salvo", i }); continue; }
    j.vidas--; j.est = 2; j.vy = 2; if (!j.vidas) { j.saiu = w.passo; j.of = 0; } if (por >= 0) J[por].nDer++; w.ev.push({ t: "caiu", i, por, vidas: j.vidas, x: j.x, z: j.z });
  }
  const vivos = J.filter((j) => j.vidas > 0).length; if (!w.fimEm && (vivos <= (n > 1 ? 1 : 0) || w.t >= LIMITE * P.ft)) { w.fimEm = w.passo + 60; w.ev.push({ t: "venceu", i: -1 }); } if (w.fimEm && w.passo >= w.fimEm) w.fim = 1;
}
function voltar(b) { b.f = 1; b.v = 0; b.pegou = 0; }
function voam(w) {
  const { P, j: J } = w;
  for (const b of w.b) {
    b.v++; if (b.f === 2) { if (b.v >= PERDEU) b.f = 9; continue; } const j = J[b.d], fraco = j.vidas <= 0; let s = raiz(b.vx * b.vx + b.vz * b.vz) || 1;
    if (b.f === 0) { vira(b, b.l * CURVA, "vx", "vz"); const q = (V0 + ((V1 - V0) * b.v) / b.ida) / s; b.vx *= q; b.vz *= q; if (b.v >= b.ida) voltar(b); }
    else {
      const x = j.x - b.x, z = j.z - b.z, d = raiz(x * x + z * z) || 1, ux = b.vx / s, uz = b.vz / s, da = j.est === 1 || j.est === 0;
      if (da) { const g = GIRA[b.v < 16 ? 0 : 1], c = (x * ux + z * uz) / d; if (c > cos(g)) { b.vx = (x / d) * s; b.vz = (z / d) * s; } else vira(b, (ux * z - uz * x || b.l) > 0 ? g : -g, "vx", "vz"); const q = Math.min(VOLTA, s + 0.45) / s; b.vx *= q; b.vz *= q; }
      if (da && b.v > 3 && d < 0.95) { b.f = 9; if (!fraco) j.rec = Math.min(j.rec, w.passo + 2); j.nPega++; w.ev.push({ t: "pega", i: b.d, x: j.x, z: j.z }); continue; }
      if (b.v > (da ? 85 : 30)) { b.f = 2; b.v = 0; w.ev.push({ t: "perdeu", i: b.d, x: b.x, z: b.z }); continue; } // quem caiu não pega: o bumerangue some na água
    }
    b.x += b.vx * DT; b.z += b.vz * DT; s = raiz(b.vx * b.vx + b.vz * b.vz) || 1;
    if (b.f === 0) for (const p of P.postes) { if (!firme(P, p.k, w.t)) continue; const x = b.x - p.x, z = b.z - p.z, d = raiz(x * x + z * z) || 1, vai = (b.vx * x + b.vz * z) / d; if (d < b.r + p.r && vai < 0) { b.vx -= 1.8 * vai * (x / d); b.vz -= 1.8 * vai * (z / d); voltar(b); w.ev.push({ t: "poste", x: p.x, z: p.z }); break; } }
    for (let i = 0; i < J.length; i++) {
      const o = J[i]; if (o.est !== 1 || i === b.d || b.pegou & (1 << i)) continue; const x = o.x - b.x, z = o.z - b.z, d = raiz(x * x + z * z) || 1; if (d > b.r + CORPO) continue;
      let ux = b.vx / s + (x / d) * 0.35, uz = b.vz / s + (z / d) * 0.35; const q = raiz(ux * ux + uz * uz) || 1; ux /= q; uz /= q; b.pegou |= 1 << i;
      if (empurra(w, i, ux, uz, (b.f ? 7.2 : 6.4) * (1 + 0.1 * j.m0) * (fraco ? 0.55 : 1), b.d, b.f)) { if (b.f) j.nVolta++; else j.nIda++; }
    }
  }
  for (let a = 0; a < w.b.length; a++) for (let c = a + 1; c < w.b.length; c++) { const p = w.b[a], q = w.b[c]; if (p.d === q.d || p.f > 1 || q.f > 1 || p.f && q.f) continue; const x = p.x - q.x, z = p.z - q.z, r = p.r + q.r; if (x * x + z * z < r * r) { if (!p.f) voltar(p); if (!q.f) voltar(q); w.ev.push({ t: "clang", x: q.x + x / 2, z: q.z + z / 2 }); } } // dois bumerangues batem: os dois voltam mais cedo
  if (w.b.some((b) => b.f === 9)) w.b = w.b.filter((b) => b.f !== 9);
}
function encosta(w) {
  const J = w.j, n = J.length;
  for (let i = 0; i < n; i++) for (let k = i + 1; k < n; k++) { const a = J[i], b = J[k]; if (a.est !== 1 || b.est !== 1) continue; const dx = b.x - a.x, dz = b.z - a.z, d2 = dx * dx + dz * dz; if (d2 >= CORPO * CORPO * 4) continue; const d = raiz(d2) || 1, ux = dx / d, uz = dz / d, f = (CORPO * 2 - d) * 0.25; for (const [o, s] of [[a, -1], [b, 1]]) { const x = o.x + ux * f * s, z = o.z + uz * f * s; if (o.to || acha(w.P, x, z, w.t) >= 0) { o.x = x; o.z = z; } } } // encostar não derruba ninguém
  for (const s of w.P.postes) { if (!firme(w.P, s.k, w.t)) continue; for (const j of J) { if (j.est !== 1) continue; const x = j.x - s.x, z = j.z - s.z, d = raiz(x * x + z * z) || 1, r = s.r + CORPO; if (d < r) { const ux = x / d, uz = z / d, v = j.vx * ux + j.vz * uz; j.x = s.x + ux * r; j.z = s.z + uz * r; if (v < 0) { const q = j.to ? 1.5 : 1; j.vx -= v * ux * q; j.vz -= v * uz * q; } } } }
}
/** O lugar de cada um: 0 é quem ficou até o fim. Se o tempo acabar, mais vidas vale mais; depois, mais derrubadas. Quem sai junto empata. */
export function lugares(w) { const nota = w.j.map((j) => (j.vidas > 0 ? 1e9 + j.vidas * 1000 + Math.min(999, j.nDer) : j.saiu)); return nota.map((v) => nota.filter((x) => x > v).length); }
/** Para onde iria o bumerangue lançado agora: pontos da ida, para desenhar no chão. */
export function previa(j, de, pontos = 6) { const ida = idaDe(j), o = { vx: j.fx, vz: j.fz }, r = []; vira(o, (-CURVA * ida) / 2, "vx", "vz"); let x = de.x, z = de.z; for (let k = 1; k <= ida; k++) { vira(o, CURVA, "vx", "vz"); const v = (V0 + ((V1 - V0) * k) / ida) * DT; x += o.vx * v; z += o.vz * v; if (k % Math.ceil(ida / pontos) === 0) r.push([x, z, o.vx, o.vz]); } return r; }
