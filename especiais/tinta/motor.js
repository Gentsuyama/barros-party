// O motor do Lambança: passos fixos, contas que dão o mesmo número em qualquer aparelho. A sala e cada aparelho rodam ESTE arquivo,
// então pela rede só passam os comandos de cada um ("no passo 812 a Ana andou para lá, atirando"). A tinta nunca viaja: cada um pinta a sua cópia igual.
// Regras para não divergir: nada de Math.random, sin, cos, hypot ou relógio aqui dentro; ângulos saem de tabelas arredondadas; posições são arredondadas a cada passo.
import { ATIRA, CHEIO, ESPECIAL, FERRAMENTAS, MERGULHA, PULA, SUJINHOS, TANQUE } from "./ferramentas.js?v=4ee0696329";
import { C, montarMapa, noTrilho, POR_M } from "./mapas.js?v=4ee0696329";

export const TQ = 50, DT = TQ / 1000, YAW = 2160, PITS = 40, DIRS = 36, RAIO = 0.4; // ms por passo; ângulos numa volta; inclinações; direções de andar; corpo
export const VEL = 5.3, NADA = 9.2, DEGRAU = 0.3, GRAV = 17, PULO = 6.5, VOLTA = 66, VOLTA_FACIL = 46, NOVATO = 40; // m/s; passos fora depois de virar poça; proteção ao voltar
export const MODOS = ["pintar", "zona", "carrinho", "juntos"], ZONA_T = 60 * 20; // passos que a zona precisa ser sua
const Q = 1024, arr = (v) => Math.round(v * Q) / Q, tab = (f, n, a) => Array.from({ length: n }, (_, i) => Math.round(f(a(i)) * 65536) / 65536);
const SEN = tab(Math.sin, YAW, (i) => (i * 2 * Math.PI) / YAW), inclina = (p) => -0.6 + (p * 1.3) / (PITS - 1), SP = tab(Math.sin, PITS, inclina), CP = tab(Math.cos, PITS, inclina);
export const sen = (i) => SEN[((i % YAW) + YAW) % YAW], cos = (i) => sen(i + YAW / 4), grauDe = inclina;
/** Um número de 0 a 1 que só depende da semente e de dois inteiros: a previsão do aparelho sorteia igual à sala. */
const acaso = (v, a, b) => { let h = Math.imul(v.sem ^ Math.imul(a + 1, 0x9e3779b1), 0x85ebca6b) ^ Math.imul(b + 11, 0xc2b2ae35); h ^= h >>> 15; h = Math.imul(h, 0x2c1b3c6d); h ^= h >>> 12; h = Math.imul(h, 0x297a2d39); return ((h ^ (h >>> 15)) >>> 0) / 4294967296; };

/** cfg: { mapa, modo, n (times), bases: [base de cada time], sem (semente), nivel, gente: [{ time, facil, f }] }. Não muda durante a partida. */
export function criar(cfg) {
  const M = montarMapa(cfg.mapa), v = novo(cfg, M);
  v.j = cfg.gente.map((g, i) => ({ tm: g.time, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, ch: 1, yaw: 0, pit: 20, b: 0, d: 0, ba: 0, hp: 100, tq: TANQUE, f: g.f ?? 0, qf: g.f ?? 0, vi: 1, vol: 0, cg: 0, cd: 0, esp: 0, tu: 0, bo: 0, pr: 0, mg: 0, sb: 0, ul: 0, de: 0, por: -1, pt: 0, sp: 0, mo: 0, us: 0, fa: g.facil ? 1 : 0 }));
  for (const i of v.j.keys()) nascer(v, M, i); v.ev = [];
  return v;
}
function novo(cfg, M) {
  const v = { cfg, M, passo: 0, sem: cfg.sem, n: cfg.n, g: new Uint8Array(M.tudo), area: Array(cfg.n).fill(0), zc: Array(cfg.n).fill(0), j: [], t: [], c: [], m: [], nm: 0, zd: -1, zf: Array(cfg.n).fill(ZONA_T), cr: { r: -1, s: 0, mx: Array(cfg.n).fill(0), e: -1 }, on: 0, lv: 0, ev: [], mud: null, ov: null, ol: null };
  v.dona = new Int8Array(M.bases.length).fill(-1); cfg.bases.forEach((b, t) => { v.dona[b] = t; });
  v.total = M.total + M.bases.reduce((s, b, k) => s + (v.dona[k] < 0 ? b.l.length * C * C * POR_M * POR_M : 0), 0); return v;
}

// ---------- o chão ----------
const casaT = (M, x, z) => Math.floor(z / C) * M.W + Math.floor(x / C);
export function altura(M, x, z) { const a = Math.floor(x / C), b = Math.floor(z / C); if (a < 0 || b < 0 || a >= M.W || b >= M.H) return 99; const i = b * M.W + a; return M.h0[i] + M.sx[i] * (x - a * C) + M.sz[i] * (z - b * C); }
const celula = (M, x, z) => Math.floor(z * POR_M) * M.gw + Math.floor(x * POR_M);
/** De quem é a tinta aqui: 0 ninguém, 1 o time 0... A base é sempre do time dela. */
export function dono(v, M, x, z) { const b = M.base[casaT(M, x, z)]; if (b >= 0 && v.dona[b] >= 0) return v.dona[b] + 1; const c = celula(M, x, z); return (v.ov && v.ov[c]) || v.g[c]; }
/** Pinta um quadradinho. Na previsão (ov) só anota por cima, sem mexer na tinta de verdade. */
function pinta(v, M, c, t) {
  if (v.ov) { if ((v.ov[c] || v.g[c]) === t) return 0; if (!v.ov[c]) v.ol.push(c); v.ov[c] = t; return 1; }
  const era = v.g[c]; if (era === t) return 0; v.g[c] = t; if (v.mud) v.mud.push(c);
  if (M.conta[c] !== 2) { if (era) v.area[era - 1]--; v.area[t - 1]++; if (M.zona[c]) { if (era) v.zc[era - 1]--; v.zc[t - 1]++; } return 1; }
  return 0.35; // parede não vale ponto, mas ajuda um pouco no especial
}
function rende(v, q, n) { if (q < 0 || !n) return; const j = v.j[q]; j.pt += n; if (j.tu < v.passo) j.esp = Math.min(CHEIO, j.esp + n * (j.fa ? 0.95 : 0.72)); }
/** Uma mancha no chão, de beirada ondulada. `y`: a altura de onde caiu (não pinta o andar de cima nem o de baixo). */
export function mancha(v, M, x, z, y, r, tm, q = -1) {
  const gw = M.gw, x0 = Math.max(0, Math.floor((x - r) * POR_M)), x1 = Math.min(gw - 1, Math.floor((x + r) * POR_M)), z0 = Math.max(0, Math.floor((z - r) * POR_M)), z1 = Math.min(M.gh - 1, Math.floor((z + r) * POR_M)); let n = 0;
  for (let b = z0; b <= z1; b++) for (let a = x0; a <= x1; a++) {
    const c = b * gw + a, k = M.conta[c]; if (!k) continue; const dx = (a + 0.5) / POR_M - x, dz = (b + 0.5) / POR_M - z, l = r * (0.74 + 0.4 * M.ru[c]);
    if (dx * dx + dz * dz > l * l || Math.abs(M.alt[c] - y) > 0.95) continue; if (k === 3 && v.dona[M.base[casaT(M, (a + 0.5) / POR_M, (b + 0.5) / POR_M)]] >= 0) continue;
    n += pinta(v, M, c, tm + 1);
  }
  rende(v, q, n); if (v.pi && r > 0.45) v.pi.push(x, y, z, r, tm); return n;
}
/** Uma mancha na parede entre o quadrado `i` e o vizinho mais alto. d: 0 +x, 1 -x, 2 +z, 3 -z. */
function naParede(v, M, i, d, u, y, r, tm, q) {
  const f = M.face[i * 4 + d]; if (f < 0) return; const cu = u * 2, cy = y * 2, R = r * 2; let n = 0;
  for (let b = Math.max(0, Math.floor(cy - R)); b <= Math.min(7, Math.floor(cy + R)); b++) for (let a = Math.floor(cu - R); a <= Math.floor(cu + R); a++) { const c = f + b * M.gw + a; if (M.conta[c] !== 2 || Math.floor(c / M.gw) !== Math.floor(f / M.gw) + b) continue; const e = a + 0.5 - cu, g = b + 0.5 - cy, l = R * (0.8 + 0.4 * M.ru[c]); if (e * e + g * g <= l * l) n += pinta(v, M, c, tm + 1); }
  rende(v, q, n); if (v.pi) v.pi.push((i % M.W) * C + (d === 0 ? C : d === 1 ? 0 : u), y, Math.floor(i / M.W) * C + (d === 2 ? C : d === 3 ? 0 : u), r, tm);
}
/** A cor da parede em que este corpo encosta. */
function corDaParede(v, M, x, y, z, d) { const i = casaT(M, x, z), f = M.face[i * 4 + d]; if (f < 0 || y > 3.9) return 0; const u = d < 2 ? z - Math.floor(z / C) * C : x - Math.floor(x / C) * C, c = f + Math.floor(Math.max(0, y) * 2) * M.gw + Math.floor(u * 2); return (v.ov && v.ov[c]) || v.g[c]; }

// ---------- andar ----------
/** Um passo de andar num eixo (0 x, 1 z). Devolve 1 se bateu em parede. */
function eixo(M, o, e, d, R) {
  if (!d) return 0; const lado = d > 0 ? R : -R, novo = (e ? o.z : o.x) + d, ponta = novo + lado; let bate = false;
  for (const s of [-R * 0.92, 0, R * 0.92]) { const h = e ? altura(M, o.x + s, ponta) : altura(M, ponta, o.z + s); if (h > o.y + DEGRAU) { bate = true; break; } }
  if (!bate) { if (e) o.z = novo; else o.x = novo; return 0; }
  const quina = d > 0 ? Math.floor(ponta / C) * C - R - 1 / Q : (Math.floor(ponta / C) + 1) * C + R + 1 / Q, agora = e ? o.z : o.x, para = d > 0 ? Math.max(agora, Math.min(novo, quina)) : Math.min(agora, Math.max(novo, quina)); if (e) o.z = para; else o.x = para; return 1;
}
/** O chão embaixo do corpo: o do meio, ou a beirada de um bloco em que ainda se apoia. */
function apoio(M, o, R) { const m = altura(M, o.x, o.z); let h = m; for (const a of [-R * 0.9, R * 0.9]) for (const b of [-R * 0.9, R * 0.9]) { const q = altura(M, o.x + a, o.z + b); if (q > m + 0.24 && q <= o.y + DEGRAU && q > h) h = q; } return h; }
function mover(M, o, R, desceDegrau) {
  const bx = eixo(M, o, 0, o.vx * DT, R), bz = eixo(M, o, 1, o.vz * DT, R); if (bx) o.vx = 0; if (bz) o.vz = 0;
  o.vy = Math.max(-16, o.vy - GRAV * DT); const era = o.ch, y = o.y + o.vy * DT, h = apoio(M, o, R);
  if (y <= h || (era && o.vy <= 0 && desceDegrau && o.y - h < 0.34)) { o.y = h; o.vy = 0; o.ch = 1; } else { o.y = y; o.ch = 0; }
  o.x = arr(o.x); o.y = arr(o.y); o.z = arr(o.z); o.vx = arr(o.vx); o.vy = arr(o.vy); o.vz = arr(o.vz); return bx || bz;
}

export function nascer(v, M, i) {
  const j = v.j[i], b = M.bases[v.cfg.bases[j.tm]], meus = v.j.reduce((s, q, k) => s + (k < i && q.tm === j.tm ? 1 : 0), 0), l = b.l[(meus * 4 + 1) % b.l.length];
  Object.assign(j, { x: l[0], z: l[1], y: altura(M, l[0], l[1]), vx: 0, vy: 0, vz: 0, ch: 1, hp: 100, tq: TANQUE, vi: 1, cg: 0, cd: 0, mg: 0, sb: 0, pr: v.passo + NOVATO, f: j.qf, ba: j.b }); v.ev.push(["nasce", i]);
}
const naBase = (v, M, j) => { const b = M.base[casaT(M, j.x, j.z)]; return b >= 0 && v.dona[b] === j.tm; };

/** Um comando que chegou. que: 0 andar/atirar (número empacotado), 1 trocar de ferramenta, 2 modo Fácil, 3 sinal. */
export const juntar = (b, d, pit, yaw) => ((b * 37 + d) * PITS + pit) * YAW + yaw, MAX_CMD = 16 * 37 * PITS * YAW;
export function comandar(v, i, que, n) {
  const j = v.j[i]; if (!j) return;
  if (que === 0) { j.yaw = n % YAW; n = Math.floor(n / YAW); j.pit = n % PITS; n = Math.floor(n / PITS); j.d = n % 37; j.b = Math.floor(n / 37); }
  else if (que === 1) { j.qf = n % FERRAMENTAS.length; if (j.vi && (v.passo < 80 || naBase(v, v.M, j))) { j.f = j.qf; j.cg = 0; } }
  else if (que === 2) j.fa = n ? 1 : 0; else if (que === 3) v.ev.push(["sinal", i, n]);
}

// ---------- acertar alguém ----------
/** `de`: quem jogou (-1 um sujinho). */
function ferir(v, M, k, dano, de) {
  const j = v.j[k]; if (!j.vi || v.passo < j.pr || v.passo < j.bo) return false; if (v.ov) return true; // a previsão nunca derruba ninguém: isso só a sala diz
  j.hp -= dano * (j.fa ? 0.65 : 1); j.ul = v.passo; j.por = de; v.ev.push(["levou", k, de]); if (j.hp > 0) return true;
  j.vi = 0; j.mo++; j.cg = 0; j.esp = Math.floor(j.esp * 0.75); j.vol = v.passo + (j.fa ? VOLTA_FACIL : VOLTA); const tm = de >= 0 ? v.j[de].tm : 1; v.ev.push(["poca", k, de, j.x, j.y, j.z]);
  mancha(v, M, j.x, j.z, j.y, 2.1, tm, de); if (de >= 0) v.j[de].sp++; return true;
}
function lavar(v, M, k, dano, de) { const m = v.m[k]; if (v.ov) return; m.hp -= dano; m.ul = v.passo; if (m.hp > 0) return; m.fim = 1; v.lv++; v.ev.push(["lavou", m.k, m.x, m.y, m.z, de]); mancha(v, M, m.x, m.z, m.y, SUJINHOS[m.k].r * 2.2 + 0.8, 0, de); if (de >= 0) v.j[de].sp++; }
/** Quem está neste ponto e não é do time `tm`: índice da pessoa, 1000 + sujinho, ou -1. */
function quemEsta(v, x, y, z, tm, folga) {
  for (let k = 0; k < v.j.length; k++) { const j = v.j[k]; if (!j.vi || j.tm === tm) continue; const dx = x - j.x, dz = z - j.z, dy = y - j.y, R = 0.42 + folga; if (dy > -0.35 && dy < (j.mg ? 0.75 : 1.55) && dx * dx + dz * dz < R * R) return k; }
  if (tm === 0) for (let k = 0; k < v.m.length; k++) { const m = v.m[k], s = SUJINHOS[m.k]; if (m.fim) continue; const dx = x - m.x, dz = z - m.z, dy = y - m.y, R = s.r + 0.15 + folga; if (dy > -0.4 && dy < s.r * 2 + 0.3 && dx * dx + dz * dz < R * R) return 1000 + k; }
  return -1;
}
function atingir(v, M, k, dano, de) { if (k >= 1000) lavar(v, M, k - 1000, dano, de); else ferir(v, M, k, dano, de); }
function estourar(v, M, x, y, z, r, dano, tm, q) {
  mancha(v, M, x, z, y, r, tm, q); v.ev.push(["estoura", x, y, z, tm, r]);
  for (let k = 0; k < v.j.length; k++) { const j = v.j[k]; if (!j.vi || j.tm === tm) continue; const dx = j.x - x, dz = j.z - z, dy = j.y - y, d2 = dx * dx + dz * dz + dy * dy, R = r + 0.3; if (d2 < R * R) ferir(v, M, k, dano * (d2 < 0.8 ? 1.3 : d2 < R * R * 0.4 ? 0.85 : 0.5), q); }
  if (tm === 0) for (let k = 0; k < v.m.length; k++) { const m = v.m[k]; if (m.fim) continue; const dx = m.x - x, dz = m.z - z, R = r + 0.4; if (dx * dx + dz * dz < R * R && Math.abs(m.y - y) < 1.6) lavar(v, M, k, dano, q); }
}

// ---------- as ferramentas ----------
function gota(v, q, k, yaw, sobe, vel, reto, r, dano, pinga, lado = 0) {
  const j = v.j[q], p = j.pit, cp = CP[p], s = sen(yaw), c = cos(yaw), sy = SP[p] + sobe, x = j.x + c * lado, z = j.z - s * lado, y = j.y + 0.95;
  v.t.push({ q, tm: j.tm, k, x, y, z, ox: x, oy: y, oz: z, vx: -s * cp * vel, vy: sy * vel, vz: -c * cp * vel, a: 0, re: reto, r, d: dano, pp: pinga, ds: 0 });
}
function leque(v, q, F, forca = 1) { const j = v.j[q], n = F.n; for (let k = 0; k < n; k++) { const a = acaso(v, v.passo * 16 + k, q), b = acaso(v, v.passo * 16 + k, q + 50), bal = F.balanca ? Math.round(F.balanca * (Math.abs((v.passo % 14) - 7) / 3.5 - 1)) : 0; gota(v, q, 0, j.yaw + Math.round((k - (n - 1) / 2) * F.leque + (a - 0.5) * F.abre) + bal, F.sobe ?? 0.05, F.vel * forca * (1 - (F.varia ?? 0.06) * b), F.reto, F.r, F.dano, F.pinga, F.duplo ? (v.passo % (F.cd * 2) < F.cd ? 0.28 : -0.28) : 0); } }
function usar(v, M, i, j) {
  const F = FERRAMENTAS[j.f], turbo = v.passo < j.tu, quer = !!(j.b & ATIRA) && !(j.mg && !(j.b & ATIRA)), novo = quer && !(j.ba & ATIRA), gasta = (n) => { if (turbo) return true; const c = n * (j.fa ? 0.62 : 1); if (j.tq < c) { if (novo) v.ev.push(["seco", i]); j.seca = v.passo; return false; } j.tq -= c; return true; };
  if (j.cd > 0) j.cd -= turbo ? 1.6 : 1; if (quer && j.tq >= F.custo * (j.fa ? 0.62 : 1)) j.us = v.passo; const pronto = j.cd <= 0;
  if (F.tipo === "jato" || F.tipo === "guarda") { if (quer && pronto && gasta(F.custo)) { j.cd += F.cd; leque(v, i, F); v.ev.push(["usa", i]); } }
  else if (F.tipo === "balao") { if (quer && pronto && gasta(F.custo)) { j.cd += F.cd; gota(v, i, 1, j.yaw, F.sobe, F.vel, F.reto, F.r, F.dano, 0); v.ev.push(["usa", i]); } }
  else if (F.tipo === "disco") { if (quer && pronto && gasta(F.custo)) { j.cd += F.cd; gota(v, i, 2, j.yaw, 0, F.vel, F.reto, F.r, F.dano, F.pinga); const t = v.t.at(-1); t.vy = 0; v.ev.push(["usa", i]); } }
  else if (F.tipo === "pipoca") { if (quer) { j.cg = Math.min(14, j.cg + 1); if (j.cg >= 10 && pronto && gasta(F.custo)) { j.cd += F.cd; leque(v, i, F); v.ev.push(["usa", i]); } } else j.cg = Math.max(0, j.cg - 1.5); }
  else if (F.tipo === "canudo") {
    if (quer) j.cg = Math.min(18, j.cg + (turbo ? 1.6 : 1));
    else if (j.cg > 0) { const f = Math.max(0.2, j.cg / 18); j.cg = 0; if (pronto && gasta(F.custo * f)) { j.cd = F.cd; gota(v, i, 0, j.yaw, 0.02, 20 + 22 * f, 3 + Math.round(8 * f), F.r * (0.6 + 0.4 * f), f > 0.95 ? F.dano : 22 + 60 * f, F.pinga * (0.55 + 0.45 * f)); v.t.at(-1).cn = 1; v.ev.push(["usa", i]); } }
  } else if (F.tipo === "pincel") {
    if (quer && pronto && gasta(F.custo)) { j.cd += F.cd; leque(v, i, F, 0.9); v.ev.push(["usa", i]); } if (quer && j.ch && j.tq > 20) passar(v, M, i, j, 0.62, 1, 26, 1.4);
  } else if (F.tipo === "rolo") {
    if (novo && pronto && gasta(34)) { j.cd = F.cd; leque(v, i, F); v.ev.push(["usa", i]); }
    else if (quer && j.ch && (j.vx * j.vx + j.vz * j.vz) > 1.5) passar(v, M, i, j, 0.92, 3, 95, F.custo);
  }
  if (j.cd < 0) j.cd = 0;
}
/** Passar o rolo ou o pincel no chão, um pouco à frente. Quem está no caminho leva tinta. */
function passar(v, M, i, j, r, n, dano, custo) {
  if (v.passo >= j.tu) { const c = custo * (j.fa ? 0.62 : 1); if (j.tq < c) return; j.tq -= c; } const s = sen(j.yaw), c = cos(j.yaw), x = j.x - s * 0.95, z = j.z - c * 0.95;
  for (let k = 0; k < n; k++) { const o = (k - (n - 1) / 2) * 0.85, X = x + c * o, Z = z - s * o, h = altura(M, X, Z); if (Math.abs(h - j.y) < 0.9) mancha(v, M, X, Z, h, r, j.tm, i); if ((v.passo + i) % 7 === 0) { const q = quemEsta(v, X, h + 0.5, Z, j.tm, 0.15); if (q >= 0) atingir(v, M, q, dano, i); } }
}
/** Uma gota até o fim deste passo. Devolve false quando acabou. */
function voar(v, M, t) {
  t.ox = t.x; t.oy = t.y; t.oz = t.z; t.a++;
  if (t.k === 2) return disco(v, M, t);
  if (t.a > t.re) { if (t.k === 0) { t.vx *= 0.74; t.vz *= 0.74; } t.vy -= (t.k === 1 ? 17 : 24) * DT; } if (t.a > 70) return false;
  const V = Math.sqrt(t.vx * t.vx + t.vy * t.vy + t.vz * t.vz) * DT, n = Math.max(1, Math.ceil(V / 0.3)), dx = (t.vx * DT) / n, dy = (t.vy * DT) / n, dz = (t.vz * DT) / n;
  for (let s = 0; s < n; s++) {
    const x = t.x + dx, y = t.y + dy, z = t.z + dz, h = altura(M, x, z);
    if (escudo(v, t, x, y, z)) return false;
    const q = quemEsta(v, x, y, z, t.tm, v.j[t.q].fa ? 0.3 : 0.12);
    if (q >= 0) { if (t.k === 1) estourar(v, M, x, Math.max(y - 0.5, Math.min(h, y)), z, t.r, t.d, t.tm, t.q); else { atingir(v, M, q, t.d, t.q); mancha(v, M, x, z, Math.min(h, y), t.r * 0.8, t.tm, t.q); } return false; }
    if (y <= h) { bater(v, M, t, x, y, z, h); return false; }
    t.x = arr(x); t.y = arr(y); t.z = arr(z);
    if (t.pp) { t.ds += V / n; if (t.ds > (t.cn ? 0.7 : 1.9)) { t.ds = 0; if (y - h < 2.4) mancha(v, M, x, z, h, t.pp * (t.cn ? 1.25 : 0.85 + 0.6 * acaso(v, v.passo, t.q + s)), t.tm, t.q); } }
  }
  return true;
}
function bater(v, M, t, x, y, z, h) {
  const a = Math.floor(t.x / C), b = Math.floor(t.z / C), A = Math.floor(x / C), B = Math.floor(z / C);
  if ((a !== A || b !== B) && h - t.y > 0.12) { // parede: a mancha fica do lado de cá, e um pouco escorre para o chão
    const emX = a !== A && (b === B || altura(M, x, t.z) > y), d = emX ? (A > a ? 0 : 1) : B > b ? 2 : 3, chao = altura(M, t.x, t.z); naParede(v, M, b * M.W + a, d, emX ? t.z - b * C : t.x - a * C, y, Math.max(0.55, t.r * 0.85), t.tm, t.q);
    if (h < 90 && h - y < 0.45) mancha(v, M, x, z, h, t.r * 0.7, t.tm, t.q); if (t.k === 1) estourar(v, M, t.x, chao, t.z, t.r * (y - chao < 1.6 ? 1 : 0.6), t.d, t.tm, t.q); else if (y - chao < 1.7) mancha(v, M, t.x, t.z, chao, t.r * 0.55, t.tm, t.q); return;
  }
  if (t.k === 1) estourar(v, M, x, h, z, t.r, t.d, t.tm, t.q); else mancha(v, M, x, z, h, t.r, t.tm, t.q);
}
/** O guarda-chuva aberto segura a tinta que vem de frente. */
function escudo(v, t, x, y, z) {
  for (let k = 0; k < v.j.length; k++) { const j = v.j[k]; if (!j.vi || j.tm === t.tm || FERRAMENTAS[j.f].tipo !== "guarda" || !(j.b & ATIRA) || j.mg) continue; const s = sen(j.yaw), c = cos(j.yaw), dx = x - (j.x - s * 0.7), dz = z - (j.z - c * 0.7), f = -dx * s - dz * c, l = dx * c - dz * s; if (Math.abs(f) < 0.32 && Math.abs(l) < 0.95 && y - j.y < 1.9 && y > j.y && t.vx * -s + t.vz * -c < 0) return true; }
  return false;
}
function disco(v, M, t) {
  const j = v.j[t.q], volta = t.a > 11 || t.vt; if (volta) { const dx = j.x - t.x, dz = j.z - t.z, d = Math.sqrt(dx * dx + dz * dz); if (d < 0.9 || t.a > 44 || !j.vi) return false; const V = 15 / d; t.vx = dx * V; t.vz = dz * V; t.y += (j.y + 0.8 - t.y) * 0.2; }
  const n = 3, dx = (t.vx * DT) / n, dz = (t.vz * DT) / n;
  for (let s = 0; s < n; s++) { const x = t.x + dx, z = t.z + dz, h = altura(M, x, z); if (h > t.y && !volta) { bater(v, M, t, x, t.y, z, h); t.vt = 1; return true; } t.x = arr(x); t.z = arr(z); if (escudo(v, t, x, t.y, z)) { t.vt = 1; return true; } const q = quemEsta(v, x, t.y - 0.3, z, t.tm, 0.35); if (q >= 0 && t.ac !== q) { t.ac = q; atingir(v, M, q, t.d, t.q); } if (h < 5) mancha(v, M, x, z, h, t.pp * 1.25, t.tm, t.q); }
  t.y = arr(t.y); return true;
}

// ---------- os especiais ----------
function especial(v, M, i, j) {
  const k = FERRAMENTAS[j.f].esp, s = sen(j.yaw), c = cos(j.yaw); j.esp = 0; j.mg = 0; v.ev.push(["especial", i, k, j.x, j.y, j.z]);
  if (k === 0) { let d = 7; const x = Math.max(3, Math.min(M.larg - 3, j.x - s * d)), z = Math.max(3, Math.min(M.fundo - 3, j.z - c * d)); v.c.push({ k: 0, q: i, tm: j.tm, x, y: 6, z, ox: x, oy: 6, oz: z, vx: -s * 1.1, vz: -c * 1.1, ate: v.passo + 110 }); }
  else if (k === 1) { j.pr = v.passo + 14; j.vy = 5; j.ch = 0; estourar(v, M, j.x, altura(M, j.x, j.z), j.z, 4.6, 115, j.tm, i); }
  else if (k === 2) { for (const q of v.j) { const dx = q.x - j.x, dz = q.z - j.z; if (q.vi && q.tm === j.tm && dx * dx + dz * dz < 49) { q.bo = v.passo + 90; q.hp = 100; q.tq = TANQUE; } } estourar(v, M, j.x, j.y, j.z, 2.4, 40, j.tm, i); }
  else if (k === 3) v.c.push({ k: 1, q: i, tm: j.tm, x: j.x, y: j.y, z: j.z, ox: j.x, oy: j.y, oz: j.z, vx: -s * 8.5, vy: 0, vz: -c * 8.5, ch: 1, ate: v.passo + 60 });
  else if (k === 4) for (let q = 0; q < 10; q++) { gota(v, i, 1, j.yaw + q * 216, 0.95 + (q % 2) * 0.25, 7.5 + (q % 2) * 3.2, 1, 2, 70, 0); }
  else if (k === 5) j.tu = v.passo + 130;
  else v.c.push({ k: 2, q: i, tm: j.tm, x: j.x, y: j.y, z: j.z, ox: j.x, oy: j.y, oz: j.z, vx: 0, vz: 0, ate: v.passo + 170 });
}
function coisa(v, M, o, ix) {
  o.ox = o.x; o.oy = o.y; o.oz = o.z; if (v.passo > o.ate) return false;
  if (o.k === 0) { o.x = arr(Math.max(2.5, Math.min(M.larg - 2.5, o.x + o.vx * DT))); o.z = arr(Math.max(2.5, Math.min(M.fundo - 2.5, o.z + o.vz * DT))); for (let k = 0; k < 2; k++) chover(v, M, o, 3.4, 0.62, 13, v.passo * 4 + k, ix); }
  else if (o.k === 1) { const p = { ...o }; const vx = o.vx, vz = o.vz; mover(M, p, 0.85, true); o.x = p.x; o.y = p.y; o.z = p.z; o.vy = p.vy; o.ch = p.ch; o.vx = p.vx || -vx; o.vz = p.vz || -vz; mancha(v, M, o.x, o.z, altura(M, o.x, o.z), 1.7, o.tm, o.q); for (let k = 0; k < v.j.length; k++) { const j = v.j[k], dx = j.x - o.x, dz = j.z - o.z; if (j.vi && j.tm !== o.tm && dx * dx + dz * dz < 1.9 && Math.abs(j.y - o.y) < 1.5) ferir(v, M, k, 60, o.q); } if (o.tm === 0) for (let k = 0; k < v.m.length; k++) { const m = v.m[k], dx = m.x - o.x, dz = m.z - o.z; if (!m.fim && dx * dx + dz * dz < 3) lavar(v, M, k, 40, o.q); } }
  else { const h = altura(M, o.x, o.z); if (o.y > h) o.y = Math.max(h, o.y - 0.4); chover(v, M, o, 3.9, 0.68, 9, v.passo * 4 + 1, ix); chover(v, M, o, 3.9, 0.6, 9, v.passo * 4 + 2, ix); }
  return true;
}
function chover(v, M, o, R, r, dano, k, ix) {
  const g = Math.floor(acaso(v, k, ix + 300) * YAW), a = acaso(v, k, ix + 400), d = R * (a + (1 - a) * a), x = o.x + sen(g) * d, z = o.z + cos(g) * d, h = altura(M, x, z); if (h > 5) return; if (o.k === 2 && Math.abs(h - o.y) > 1.3) return; mancha(v, M, x, z, h, r, o.tm, o.q);
  if (v.passo % 4 === 0) { const q = quemEsta(v, x, h + 0.4, z, o.tm, 0.9); if (q >= 0) atingir(v, M, q, dano * 2, o.q); }
}

// ---------- uma pessoa ----------
function pessoa(v, M, i) {
  const j = v.j[i]; j.ox = j.x; j.oy = j.y; j.oz = j.z; if (!j.vi) { if (v.passo >= j.vol && !v.ov) { nascer(v, M, i); j.ox = j.x; j.oy = j.y; j.oz = j.z; } j.ba = j.b; return; }
  const F = FERRAMENTAS[j.f], turbo = v.passo < j.tu, atira = !!(j.b & ATIRA), chao = j.ch ? dono(v, M, j.x, j.z) : 0, meu = chao === j.tm + 1, alheio = chao > 0 && !meu, facil = j.fa;
  j.mg = (j.b & MERGULHA) && !atira ? 1 : 0; const nada = j.mg && (meu || j.sb || !j.ch);
  let vel = VEL * (atira ? F.anda : 1) * (turbo ? 1.25 : 1); if (j.mg) vel = nada ? NADA : 2.4; else if (alheio) vel *= turbo ? 0.85 : facil ? 0.68 : 0.5;
  let wx = 0, wz = 0; if (j.d) { const g = j.yaw - (j.d - 1) * (YAW / DIRS); wx = -sen(g); wz = -cos(g); } const k = j.ch ? 0.42 : j.d ? 0.16 : 0.03; j.vx += (wx * vel - j.vx) * k; j.vz += (wz * vel - j.vz) * k;
  if ((j.b & PULA) && !(j.ba & PULA) && (j.ch || j.sb)) { if (F.desliza && atira && j.d && j.tq > 60) { j.vx = wx * 13; j.vz = wz * 13; j.vy = 2.8; if (!turbo) j.tq -= 50; } else j.vy = PULO; j.ch = 0; j.sb = 0; v.ev.push(["pula", i]); }
  // Mergulhado e empurrando uma parede da própria cor: sobe por ela.
  if (j.mg && j.d) { let sobe = false; for (const [d, w] of [[0, wx > 0.35], [1, wx < -0.35], [2, wz > 0.35], [3, wz < -0.35]]) { if (!w) continue; const e = RAIO + 0.12, ax = d < 2 ? (d ? -e : e) : 0, az = d > 1 ? (d === 3 ? -e : e) : 0; if (altura(M, j.x + ax, j.z + az) > j.y + DEGRAU && j.y < 3.6 && corDaParede(v, M, j.x, j.y + 0.35, j.z, d) === j.tm + 1) sobe = true; } if (sobe) { j.vy = 5.6 + GRAV * DT; j.sb = 1; j.ch = 0; } else j.sb = 0; } else j.sb = 0;
  mover(M, j, RAIO, true);
  if (j.b & ESPECIAL && !(j.ba & ESPECIAL) && j.esp >= CHEIO) especial(v, M, i, j); usar(v, M, i, j);
  const parou = v.passo - j.us; j.tq = Math.min(TANQUE, j.tq + (nada && (meu || j.sb) ? 38 : parou > 8 ? (j.fa ? 16 : 8) : 0));
  if (!v.ov) { if (alheio && !turbo && v.passo % 4 === 0 && j.hp > 55) j.hp -= facil ? 1 : 3; else if (v.passo - j.ul > 26) j.hp = Math.min(100, j.hp + (nada ? 7 : 2.5)); }
  j.ba = j.b;
}

// ---------- os modos ----------
function zona(v, M) {
  const t = v.zc.indexOf(Math.max(...v.zc)); if (v.zd >= 0 && v.zc[v.zd] < M.naZona * 0.42) { v.ev.push(["zona", -1, v.zd]); v.zd = -1; } if (v.zd !== t && v.zc[t] >= M.naZona * 0.62) { v.zd = t; v.ev.push(["zona", t]); } if (v.zd >= 0 && v.zf[v.zd] > 0) v.zf[v.zd]--;
}
export const PERTO_CARRO = 3.4;
export function carroEm(v) { const c = v.cr, tr = v.M.trilhos[v.cfg.bases[Math.max(0, c.r)]]; return noTrilho(tr, c.s); }
function carrinho(v, M) {
  const c = v.cr, [x, z] = carroEm(v), n = Array(v.n).fill(0), h = altura(M, x, z); for (const j of v.j) { const dx = j.x - x, dz = j.z - z; if (j.vi && dx * dx + dz * dz < PERTO_CARRO * PERTO_CARRO && Math.abs(j.y - h) < 2) n[j.tm]++; }
  const o = [...n.keys()].sort((a, b) => n[b] - n[a] || a - b), t = n[o[0]] > (n[o[1]] ?? 0) ? o[0] : -1; if (t !== c.e) { c.e = t; if (t >= 0) v.ev.push(["carro", t]); } if (t < 0) return;
  const V = arr((0.95 + 0.22 * Math.min(4, n[t] - (n[o[1]] ?? 0))) * Math.min(1, M.trilhos[v.cfg.bases[t]].fim / 36) * DT); if (c.r !== t) { if (c.s > 0) c.s = Math.max(0, arr(c.s - V * 1.25)); else c.r = t; } else { const f = M.trilhos[v.cfg.bases[t]].fim; c.s = Math.min(f, arr(c.s + V)); c.mx[t] = Math.max(c.mx[t], arr(c.s / f)); }
  if (v.passo % 5 === 0) mancha(v, M, x, z, h, 1.5, t);
}
/** As ondas do modo "juntos": quantos sujinhos já deviam ter saído até este passo. */
const POR_ONDA = [[14, 0, 0], [12, 8, 2], [12, 10, 4]], ONDA = 60 * 20;
function sujinhos(v, M) {
  const gente = v.j.length, forca = 0.3 + gente * 0.26 + [0, 0.25, 0.55][v.cfg.nivel ?? 1], onda = Math.min(2, Math.floor(v.passo / ONDA)), na = v.passo - onda * ONDA; if (!v.ov) {
    if (na === 1 && v.passo < ONDA * 3) { v.on = onda + 1; v.ev.push(["onda", v.on]); }
    const soma = POR_ONDA[onda].reduce((a, b) => a + b, 0) * forca, cada = Math.max(5, Math.floor((ONDA * 0.72) / soma)); if (v.passo < ONDA * 3 && na >= 10 && (na - 10) % cada === 0 && na < ONDA * 0.78 && v.m.length < 28) { let r = acaso(v, v.passo, 7) * POR_ONDA[onda].reduce((a, b) => a + b, 0), k = 0; while (k < 2 && r >= POR_ONDA[onda][k]) r -= POR_ONDA[onda][k++]; brotar(v, M, k); }
    if (onda === 2 && na === 200) brotar(v, M, 3);
  }
  for (let q = 0; q < v.m.length; q++) { const m = v.m[q], s = SUJINHOS[m.k]; m.ox = m.x; m.oy = m.y; m.oz = m.z; if (m.fim) continue;
    if (v.passo >= m.muda) { // escolhe o rumo mais limpo: é lá que ele quer sujar
      let melhor = -9, g = m.g; for (let a = 0; a < 8; a++) { const G = (a * 270 + Math.floor(acaso(v, v.passo + a, m.n) * 200)) % YAW, d = 1.6 + acaso(v, v.passo + a, m.n + 90) * 3, x = m.x - sen(G) * d, z = m.z - cos(G) * d, h = altura(M, x, z); if (h > m.y + 1.1 || altura(M, m.x - sen(G) * 1.2, m.z - cos(G) * 1.2) > m.y + 1.1) continue; const cor = dono(v, M, x, z), nota = (cor === 1 ? 1.3 : cor === 0 ? 0.8 : 0) + acaso(v, v.passo + a, m.n + 50) * 0.8 - (M.base[casaT(M, x, z)] >= 0 ? 3 : 0); if (nota > melhor) { melhor = nota; g = G; } } m.g = g; m.muda = v.passo + 14 + Math.floor(acaso(v, v.passo, m.n) * 16);
    }
    const V = s.vel * (v.passo - m.ul < 6 ? 0.45 : 1); m.vx = -sen(m.g) * V; m.vz = -cos(m.g) * V; if (mover(M, m, Math.min(0.7, s.r), true)) { if (m.ch) m.vy = 6.2; m.pa = (m.pa ?? 0) + 1; if (m.pa > 16) { m.muda = v.passo; m.pa = 0; } }
    if ((v.passo + q) % 3 === 0 && m.ch) mancha(v, M, m.x, m.z, m.y, s.mancha, 1);
    if ((v.passo + q) % 10 === 0) for (let k = 0; k < v.j.length; k++) { const j = v.j[k], dx = j.x - m.x, dz = j.z - m.z, R = s.r + 0.5; if (j.vi && dx * dx + dz * dz < R * R && Math.abs(j.y - m.y) < 1.4) ferir(v, M, k, m.k === 3 ? 45 : 26, -1); }
  }
  if (!v.ov) v.m = v.m.filter((m) => !m.fim);
}
function brotar(v, M, k) { let x = 0, z = 0; const b = M.bases[v.cfg.bases[0]]; for (let t = 0; t < 40; t++) { const i = Math.floor(acaso(v, v.passo * 41 + t, k) * M.n); x = (i % M.W) * C + 1; z = Math.floor(i / M.W) * C + 1; const dx = x - b.x, dz = z - b.z; if (!M.sol[i] && M.base[i] < 0 && dx * dx + dz * dz > 190) break; if (t === 39) { x = M.larg / 2; z = M.fundo / 2; } } const s = SUJINHOS[k], y = altura(M, x, z); v.m.push({ n: ++v.nm, k, x, y, z, ox: x, oy: y, oz: z, vx: 0, vy: 0, vz: 0, ch: 1, hp: k === 3 ? s.hp * (0.5 + v.j.length * 0.14) : s.hp * (0.84 + v.j.length * 0.08), g: 0, muda: v.passo, ul: -99, em: v.passo }); v.ev.push(["brota", x, y, z, k]); }

/** Um passo. `cs`: comandos deste passo, em trincas [quem, que, número]. */
export function andar(v, cs) {
  const M = v.M; v.passo++; v.ev = []; if (cs) for (let k = 0; k < cs.length; k += 3) comandar(v, cs[k], cs[k + 1], cs[k + 2]);
  const n = v.j.length; for (let k = 0; k < n; k++) pessoa(v, M, (k + v.passo) % n); // cada passo começa por outro: ninguém pinta sempre por último
  if (v.c.length) v.c = v.c.filter((o, k) => coisa(v, M, o, k)); if (v.t.length) v.t = v.t.filter((t) => voar(v, M, t));
  const m = v.cfg.modo; if (m === 3) sujinhos(v, M); else if (!v.ov) { if (m === 1) zona(v, M); else if (m === 2) carrinho(v, M); }
  return v;
}
/** Uma cópia para adiantar o que ainda não chegou. A tinta de verdade é só lida: o que se pinta aqui vai para `ov`, que é descartado. */
export function adiantar(v, usado) {
  const w = { ...v, j: v.j.map((q) => ({ ...q })), t: v.t.map((q) => ({ ...q })), c: v.c.map((q) => ({ ...q })), m: v.m.map((q) => ({ ...q })), ev: [], mud: null, pi: null };
  if (usado) { for (const c of usado.ol) usado.ov[c] = 0; w.ov = usado.ov; } else w.ov = new Uint8Array(v.M.tudo); w.ol = []; return w;
}

// ---------- a foto: a partida inteira num texto curto (para guardar e para quem chega) ----------
export const LETRAS = Array.from({ length: 95 }, (_, i) => String.fromCharCode(32 + i)).filter((c) => !"\"\\<>&".includes(c)).join(""), B = 90;
const VALE = new Int16Array(128).fill(-1); for (let i = 0; i < B; i++) VALE[LETRAS.charCodeAt(i)] = i;
export const escreve = (n, k) => { let r = ""; for (; k; k--) { r = LETRAS[n % B] + r; n = Math.floor(n / B); } return r; };
export const le = (t, i, k) => { let n = 0; for (; k; k--) { const c = VALE[t.charCodeAt(i++)] ?? -1; if (!(c >= 0)) return -1; n = n * B + c; } return n; };
/** Trechos da mesma cor viram uma letra (até 17 seguidos) ou três (até 8.100). As células que não se pintam são puladas. */
function apertar(g, conta) { let r = "", era = -1, n = 0; const solta = () => { while (n > 0) { if (n <= 17) { r += LETRAS[era * 18 + n]; n = 0; } else { const k = Math.min(8099, n); r += LETRAS[era * 18] + escreve(k, 2); n -= k; } } }; for (let c = 0; c < g.length; c++) { if (!conta[c]) continue; if (g[c] !== era) { solta(); era = g[c]; } n++; } solta(); return r; }
const CAMPOS = ["x", "y", "z", "vx", "vy", "vz", "ch", "yaw", "pit", "b", "d", "ba", "hp", "tq", "f", "qf", "vi", "vol", "cg", "cd", "esp", "tu", "bo", "pr", "mg", "sb", "ul", "por", "pt", "sp", "mo", "us", "fa"];
export function tirarFoto(v) { return JSON.stringify([v.passo, apertar(v.g, v.M.conta), v.j.map((j) => CAMPOS.map((k) => j[k])), v.t, v.c, v.m, v.nm, v.zd, v.zf, v.cr, v.on, v.lv]); }
export function daFoto(cfg, foto) {
  const M = montarMapa(cfg.mapa), v = novo(cfg, M), [passo, g, js, t, c, m, nm, zd, zf, cr, on, lv] = JSON.parse(foto); Object.assign(v, { passo, t, c, m, nm, zd, zf, cr, on, lv });
  v.j = js.map((a, i) => { const j = { tm: cfg.gente[i].time, de: 0 }; CAMPOS.forEach((k, q) => { j[k] = a[q]; }); j.ox = j.x; j.oy = j.y; j.oz = j.z; return j; });
  let p = 0; const poe = (cor, n) => { while (n > 0) { while (!M.conta[p]) p++; v.g[p] = cor; if (cor && M.conta[p] !== 2) { v.area[cor - 1]++; if (M.zona[p]) v.zc[cor - 1]++; } p++; n--; } };
  for (let i = 0; i < g.length;) { const q = VALE[g.charCodeAt(i++)], cor = Math.floor(q / 18); let n = q % 18; if (!n) { n = le(g, i, 2); i += 2; } poe(cor, n); } return v;
}
/** Um número que resume tudo: se o do aparelho difere do da sala, ele pede a foto de novo. */
export function resumo(v) { let h = v.passo; const mais = (x) => { h = Math.imul(h ^ (x | 0), 0x01000193); }; for (const c of v.g) mais(c); for (const j of v.j) { mais(j.x * Q); mais(j.y * Q); mais(j.z * Q); mais(j.hp * 8); mais(j.tq); mais(j.vi); } mais(v.t.length); for (const m of v.m) { mais(m.x * Q); mais(m.z * Q); } return h >>> 0; }

/** Quem está na frente, e se já acabou por meta. pontos: porcentagem, segundos que faltam da zona, quanto do caminho. */
export function placar(v) { const m = v.cfg.modo; return m === 1 ? v.zf.map((t) => Math.round(((ZONA_T - t) * 100) / ZONA_T)) : m === 2 ? v.cr.mx.map((x) => Math.round(x * 100)) : v.area.map((a) => (a * 100) / v.total); }
/** Onde a tinta deste boneco cairia agora (só para a tela mostrar): [x, y, z, distância]. */
export function ondeCai(v, i) {
  const M = v.M, j = v.j[i], F = FERRAMENTAS[j.f], s = sen(j.yaw), c = cos(j.yaw), k = F.tipo === "balao" ? 1 : 0, f = F.tipo === "canudo" ? Math.max(0.2, j.cg / 18) : 0;
  if (F.tipo === "rolo") { const x = j.x - s * 1, z = j.z - c * 1; return [x, Math.min(j.y + 0.9, altura(M, x, z)), z, 1]; } if (F.tipo === "disco") { let d = 1; while (d < 7.5 && altura(M, j.x - s * (d + 0.4), j.z - c * (d + 0.4)) < j.y + 0.95) d += 0.4; const x = j.x - s * d, z = j.z - c * d; return [x, altura(M, x, z), z, d]; }
  const vel = f ? 20 + 22 * f : F.vel * (1 - (F.varia ?? 0) * 0.35) * (F.tipo === "pincel" ? 0.9 : 1), re = f ? 3 + Math.round(8 * f) : F.reto, cp = CP[j.pit]; let vy = (SP[j.pit] + (f ? 0.02 : F.sobe ?? 0.05)) * vel, V = cp * vel, x = j.x, y = j.y + 0.95, z = j.z;
  for (let a = 1; a < 70; a++) { if (a > re) { if (!k) V *= 0.74; vy -= (k ? 17 : 24) * DT; } for (let q = 0; q < 4; q++) { const X = x - s * V * DT * 0.25, Z = z - c * V * DT * 0.25, Y = y + vy * DT * 0.25, h = altura(M, X, Z); if (Y <= h) { const p = h - y > 0.12 && h > altura(M, x, z) + 0.3; return p ? [x, Math.max(altura(M, x, z), Math.min(3.8, Y)), z, Math.hypot(x - j.x, z - j.z)] : [X, h, Z, Math.hypot(X - j.x, Z - j.z)]; } x = X; y = Y; z = Z; } }
  return [x, y, z, 9];
}
