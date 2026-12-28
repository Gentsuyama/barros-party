// O motor das Cobrinhas: passos fixos e só contas que dão o mesmo resultado em todo aparelho. A sala e cada celular rodam ESTE arquivo,
// então pela rede só passam as viradas, nunca o corpo das cobras: dezesseis cobras compridas custam o mesmo que dezesseis curtas.
// Sem relógio, sem Math.random, sem tela. A ideia (sala atrasada, aparelho adiantado) vem do jogo 52.
import { ARENAS } from "./arenas.js?v=e68027fb61";
export const PASSO = 50, U = 128, DIRS = 128, ANDA = 36; // ms por passo; pedacinhos por casa; direções na volta inteira; quanto se anda por passo (5,6 casas por segundo)
const cos = (i, k) => Math.round(Math.cos((i * 2 * Math.PI) / DIRS) * k), sen = (i, k) => Math.round(Math.sin((i * 2 * Math.PI) / DIRS) * k), todas = Array.from({ length: DIRS }, (_, i) => i);
const VX = todas.map((i) => cos(i, ANDA)), VY = todas.map((i) => sen(i, ANDA)), GX = todas.map((i) => cos(i, 1024)), GY = todas.map((i) => sen(i, 1024));
export const MIN = 10, ESPERA = 26, PROTEGE = 44, GRACA = 4, DEVOLVE = 60, CALMA = 200; // menor tamanho; passos até voltar; passos sem bater ao voltar; pontos novos do corpo que ainda não derrubam; % que vira comida; no mata-mata, os 10 segundos da largada em que ninguém derruba ninguém
export const PODERES = ["turbo", "ima", "escudo", "fantasma", "dobro", "gelo"], DURA = [100, 200, 400, 100, 200, 70], FUJONA = 6;
export const FACIL = 256; // código da virada: 0 a 127 direção, +128 acelerando, 256 modo normal, 257 modo fácil
const VALE = [1, 3, 8, 1]; // bolinha, docinho, bolo, farelo; de 4 em diante é o que sobrou de uma cobrinha
const RESTO = 4, valor = (t) => VALE[t] ?? RESTO, BASE = 3.6 * U;
export const NOME_MODO = ["livre", "equipes", "frutas", "encolhe", "gigante"];

function sorte(v, ate) { // mulberry32
  v.rng = (v.rng + 0x6d2b79f5) >>> 0;
  let t = v.rng; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) % ate;
}
/** Quantos pontos o corpo tem e a grossura, pelo tamanho. */
export const pontosDe = (p) => (p.giga ? Math.min(420, 60 + (p.m >> 1)) : p.m <= 100 ? 16 + p.m : p.m <= 400 ? 116 + ((p.m - 100) >> 1) : Math.min(420, 266 + ((p.m - 400) >> 2)));
export const raioDe = (p) => (p.giga ? 150 : 50 + Math.min(56, Math.floor(3 * Math.sqrt(p.m))));
/** A direção mais perto de (dx, dy), sem arco tangente. */
export function dirDe(dx, dy) { let m = -Infinity, r = 0; for (let i = 0; i < DIRS; i++) { const q = GX[i] * dx + GY[i] * dy; if (q > m) { m = q; r = i; } } return r; }
const dist = (dx, dy) => Math.sqrt(dx * dx + dy * dy);

/** cfg: { n, modo, arena, lados, facil[], gente (quantas cobras são de pessoas), giga, poderes, dura } */
const mundos = new Map();
function mundo(cfg) { // a arena em pedacinhos; igual para toda partida do mesmo tamanho
  const chave = cfg.arena + ":" + cfg.n; let w = mundos.get(chave); if (w) return w;
  const a = ARENAS[cfg.arena], R = (cfg.n * U) / 2, f = (q) => Math.round(q * R), g = (q) => Math.round(q * R + R);
  w = { a, R, zonas: (a.zonas ?? []).map((z) => ({ ...z, x: g(z.x), y: g(z.y), ...(z.r ? { r: f(z.r), dentro: f(z.dentro ?? 0) } : { w: f(z.w), h: f(z.h) }) })), muros: (a.muros ?? []).map(([x, y, l, h, t]) => ({ x: g(x), y: g(y), w: f(l), h: f(h), t })),
    bolas: (a.bolas ?? []).map(([x, y, r]) => ({ x: g(x), y: g(y), r: Math.round(r * U) })), portas: (a.portas ?? []).map(([x, y, z, k]) => [[g(x), g(y)], [g(z), g(k)]]), bases: [{ x: g(-0.76), y: R, r: BASE }, { x: g(0.76), y: R, r: BASE }] };
  if (mundos.size > 12) mundos.clear(); mundos.set(chave, w); return w;
}
export const mundoDe = (v) => mundo(v.cfg);
/** A porteira está fechada neste passo? Troca a cada 8 segundos. */
export const fechado = (m, passo) => !m.t || (((passo / 160) | 0) % 2 === 0) === (m.t === "fecha");
/** O raio da arena neste passo: só encolhe no modo de sobreviver. */
export function raioDaArena(cfg, passo) {
  const R = (cfg.n * U) / 2; if (cfg.modo !== 3) return R;
  const min = Math.min(R, 7 * U), f = Math.max(0, passo - 200) / Math.max(1, cfg.dura * 0.85 - 200); return Math.round(R - (R - min) * Math.min(1, f));
}
export function livre(v, x, y, folga) {
  const w = mundo(v.cfg), R = raioDaArena(v.cfg, v.passo); if (dist(x - w.R, y - w.R) > R - folga) return false;
  for (const m of w.muros) if (x > m.x - folga && x < m.x + m.w + folga && y > m.y - folga && y < m.y + m.h + folga) return false;
  for (const b of w.bolas) if (dist(x - b.x, y - b.y) < b.r + folga) return false;
  return true;
}
const na = (z, x, y) => { if (!z.r) return x >= z.x && x < z.x + z.w && y >= z.y && y < z.y + z.h; const d = dist(x - z.x, y - z.y); return d < z.r && d >= z.dentro; };

/** No mata-mata (renasce: false) e na arena que encolhe, as vidas acabam: quem fica sem nenhuma sai, e a pessoa vira vaga-lume. Campo ausente = renasce. */
export const contaVidas = (cfg) => cfg.modo === 3 || cfg.renasce === false;
const vidasDe = (cfg, i) => (cfg.renasce === false ? (cfg.facil[i] ? 3 : 1) : cfg.facil[i] ? 4 : 2);
const nova = (i, cfg) => ({ x: 0, y: 0, dir: 0, quer: 0, boost: false, m: 12, vivo: false, volta: 0, prot: 0, facil: !!cfg.facil[i], ef: [0, 0, 0, 0, 0, 0], salto: 0, porta: 0, gasta: 0, morde: 0, caiu: 0, cercou: 0, maior: 12, leva: false, saiu: 0, vidas: vidasDe(cfg, i), giga: cfg.giga === i, fant: false, tonta: 0, bx: [], by: [], ini: 0, sal: [] });
export function criar(cfg, semente) {
  const k = cfg.lados.length, v = { cfg, passo: 0, rng: semente >>> 0, ev: [], p: cfg.lados.map((_, i) => nova(i, cfg)), cx: [], cy: [], ct: [], itens: [], pontos: [0, 0], frutas: [-1, -1], cora: 6 + 3 * cfg.gente, chuva: null, vidaG: 0 };
  if (cfg.giga >= 0) { const g = v.p[cfg.giga]; g.m = v.vidaG = 110 + 90 * (k - 1); g.maior = g.m; }
  for (let q = quantaComida(v); q; q--) semear(v);
  for (let i = 0; i < k; i++) nascer(v, i, true);
  return v;
}
const quantaComida = (v) => Math.round(v.p.length * 24 * Math.min(1, 0.3 + 0.7 * (raioDaArena(v.cfg, v.passo) / mundo(v.cfg).R) ** 2));
function lugar(v, folga) { // um ponto livre ao acaso
  const R = raioDaArena(v.cfg, v.passo), c = mundo(v.cfg).R;
  for (let q = 0; q < 30; q++) { const x = c - R + sorte(v, 2 * R), y = c - R + sorte(v, 2 * R); if (livre(v, x, y, folga)) return [x, y]; }
  return [c, c + 2 * U];
}
const grao = (q) => (q >> 2) << 2; // a comida mora numa grade fina: cabe em duas letras
function comida(v, x, y, t) { if (v.cx.length < 900) { v.cx.push(grao(x)); v.cy.push(grao(y)); v.ct.push(t); } }
function semear(v) {
  const w = mundo(v.cfg), bons = w.zonas.filter((z) => z.comida); let x, y;
  if (bons.length && sorte(v, 100) < 45) { const z = bons[sorte(v, bons.length)], r = z.r >> 1; x = z.x - r + sorte(v, 2 * r); y = z.y - r + sorte(v, 2 * r); if (!livre(v, x, y, U)) [x, y] = lugar(v, U); } else [x, y] = lugar(v, U);
  const s = sorte(v, 100); comida(v, x, y, s < 82 ? 0 : s < 97 ? 1 : 2);
}
function tirar(v, q) { const u = v.cx.length - 1; v.cx[q] = v.cx[u]; v.cy[q] = v.cy[u]; v.ct[q] = v.ct[u]; v.cx.pop(); v.cy.pop(); v.ct.pop(); }

/** Nasce longe dos outros. Em equipe, do lado da sua cesta; na largada, em roda. */
function nascer(v, i, largada = false) {
  const p = v.p[i], w = mundo(v.cfg), { modo, lados } = v.cfg, k = lados.length; let bx = w.R, by = w.R, nota = -1;
  if (p.giga) { by = Math.round(w.R * 0.55); if (!livre(v, bx, by, 2 * U)) [bx, by] = lugar(v, 2 * U); }
  else for (let q = 0; q < 14; q++) {
    let [x, y] = lugar(v, 2 * U);
    if (modo === 1 || modo === 2) { const meu = lados[i] === 0; if ((x < w.R) !== meu) { const z = 2 * w.R - x; if (livre(v, z, y, 2 * U)) x = z; } }
    let d = 4e4; for (const [j, o] of v.p.entries()) { if (j === i || !o.vivo && !(largada && j < i)) continue; d = Math.min(d, dist(o.x - x, o.y - y)); for (let c = o.ini; c < o.bx.length; c += 12) d = Math.min(d, dist(o.bx[c] - x, o.by[c] - y) * 1.5); }
    if (d > nota) { nota = d; bx = x; by = y; }
  }
  const dir = dirDe(w.R - bx || 1, w.R - by);
  Object.assign(p, { x: bx, y: by, dir, quer: dir, boost: false, vivo: true, prot: v.passo + (largada && v.cfg.renasce === false ? CALMA : PROTEGE), bx: [bx], by: [by], ini: 0, sal: [], salto: 0, porta: 0, gasta: 0, tonta: 0 });
}

/**
 * Anda uma cobrinha um passo. `q` é a cobra (ou a cópia leve com que o aparelho adivinha o que vem). Não sorteia nada nem mexe nos outros.
 * Devolve quantos pontos entraram no corpo.
 */
export function mover(v, q, passo) {
  const cfg = v.cfg, w = mundo(cfg), R = raioDaArena(cfg, passo), r = q.fant ? 20 : Math.round(raioDe(q) * 0.8);
  if (q.tonta > passo) return 0;
  let vezes = 1, f = 16, giro = q.giga ? 2 : q.m > 160 ? 3 : 4;
  if (q.boost && podeCorrer(q, passo)) vezes = 2;
  if (q.salto > passo) vezes = 2;
  if (q.giga) f = 11; else if (q.leva) f = 14;
  if (q.ef[5] > passo) { f = 9; vezes = 1; } // gelado por um rival
  let dx = 0, dy = 0;
  if (!q.fant && !q.giga) for (const z of w.zonas) if (na(z, q.x, q.y)) {
    if (z.t === "gelo") giro = 1; else if (z.t === "areia") f = 9; else if (z.t === "turbo") vezes = 2; else if (z.t === "corrente") { dx = z.dx; dy = z.dy; }
    else { const a = q.x - z.x, b = q.y - z.y, d = Math.max(1, dist(a, b)), t = z.t === "anel" ? z.forca : 5, m = z.t === "anel" ? 0 : 5; dx = Math.round((-b * t - a * m) / d); dy = Math.round((a * t - b * m) / d); }
  }
  for (let k = 0; k < vezes; k++) {
    let g = (q.quer - q.dir) & (DIRS - 1); if (g > DIRS / 2) g -= DIRS;
    q.dir = (q.dir + Math.max(-giro, Math.min(giro, g))) & (DIRS - 1);
    q.x += Math.round((VX[q.dir] * f) / 16) + dx; q.y += Math.round((VY[q.dir] * f) / 16) + dy;
    if (!q.fant) {
      for (const m of w.muros) if (fechado(m, passo)) encostar(q, m, r);
      for (const b of w.bolas) { const a = q.x - b.x, c = q.y - b.y, d = dist(a, c); if (d < b.r + r) { const e = Math.max(1, d); q.x = b.x + Math.round((a * (b.r + r)) / e); q.y = b.y + Math.round((c * (b.r + r)) / e); q.dir = dirDe(a || 1, c); if (!q.giga) { q.quer = q.dir; q.salto = passo + 8; } } }
      if (passo > q.porta && !q.giga) for (const par of w.portas) for (const [t, o] of [[0, 1], [1, 0]]) if (passo > q.porta && dist(q.x - par[t][0], q.y - par[t][1]) < U * 1.1) { q.x = par[o][0]; q.y = par[o][1]; q.porta = passo + 30; }
    }
    const a = q.x - w.R, b = q.y - w.R, d = dist(a, b); // a beirada não machuca: a cobrinha corre encostada nela
    if (d > R - r) { q.x = w.R + Math.round((a * (R - r)) / d); q.y = w.R + Math.round((b * (R - r)) / d); if (GX[q.dir] * a + GY[q.dir] * b > 0) correrRente(q, a, b); }
    const u = q.bx.length - 1; if (dist(q.x - q.bx[u], q.y - q.by[u]) > 50) q.sal.push(q.bx.length);
    q.bx.push(q.x); q.by.push(q.y);
  }
  return vezes;
}
function correrRente(q, nx, ny) { const s = GX[q.dir] * -ny + GY[q.dir] * nx >= 0 ? 1 : -1; q.dir = dirDe(-ny * s, nx * s); }
function encostar(q, m, r) {
  const px = Math.max(m.x, Math.min(m.x + m.w, q.x)), py = Math.max(m.y, Math.min(m.y + m.h, q.y)); let a = q.x - px, b = q.y - py, d = dist(a, b);
  if (d >= r) return;
  if (d === 0) { // a porteira fechou em cima: sai pelo lado mais perto
    const e = [q.x - m.x, m.x + m.w - q.x, q.y - m.y, m.y + m.h - q.y], z = e.indexOf(Math.min(...e));
    if (z === 0) { q.x = m.x - r; a = -1; } else if (z === 1) { q.x = m.x + m.w + r; a = 1; } else if (z === 2) { q.y = m.y - r; b = -1; } else { q.y = m.y + m.h + r; b = 1; }
  } else { q.x = px + Math.round((a * r) / d); q.y = py + Math.round((b * r) / d); }
  if (GX[q.dir] * a + GY[q.dir] * b < 0) correrRente(q, a, b);
}
export const podeCorrer = (q, passo) => q.giga || q.ef[0] > passo || (q.m > MIN && !q.leva);

/** A cabeça em (x, y) encosta no corpo de `o`? Anda pelo corpo aos saltos: se o ponto está longe, os vizinhos também estão. `ate` e `de`: que pedaço conta. */
export function encosta(o, x, y, lim, de = o.ini, ate = o.bx.length - GRACA) {
  for (let c = de, s = 0; c < ate;) {
    const d = dist(o.bx[c] - x, o.by[c] - y); if (d < lim) return c;
    let pula = Math.max(1, Math.floor((d - lim) / 50)); // dois pontos seguidos nunca distam mais que isso, a não ser num portal
    while (s < o.sal.length && o.sal[s] <= c) s++;
    if (s < o.sal.length && c + pula > o.sal[s]) pula = Math.max(1, o.sal[s] - c);
    c += pula;
  }
  return -1;
}
export const alcance = (p, o) => Math.round(raioDe(p) * 0.6 + raioDe(o) * 0.88);
const ABOCANHA = 16; // a ponta do rabo da gigante, que se morde
export const rabo = (g) => Math.min(g.bx.length - 1, g.ini + 4);

function cortar(v, i, tira, cor) { // perde `tira` de tamanho; o que perdeu cai no chão, no lugar em que estava o corpo
  const p = v.p[i], antes = p.bx.length - p.ini; p.m = Math.max(MIN, p.m - tira);
  const fica = p.vivo ? Math.min(antes, pontosDe(p)) : 0, larga = antes - fica, bolas = Math.min(50, Math.ceil(tira / RESTO));
  for (let q = 0; q < bolas; q++) { const c = p.ini + Math.floor((q * Math.max(1, larga)) / bolas), z = Math.min(c, p.bx.length - 1), x = p.bx[z] + sorte(v, 90) - 45, y = p.by[z] + sorte(v, 90) - 45; if (livre(v, x, y, 20)) comida(v, x, y, 4 + cor); }
  p.ini += larga;
}
function bater(v, i, por) {
  const p = v.p[i], { modo } = v.cfg, conta = contaVidas(v.cfg);
  if (p.ef[2] > v.passo) { p.ef[2] = 0; p.prot = v.passo + 34; v.ev.push({ t: "escudo", i }); return; }
  for (let t = 0; t < 2; t++) if (v.frutas[t] === i) { v.frutas[t] = -1; p.leva = false; v.ev.push({ t: "perdeu", i, f: t }); }
  p.caiu++; if (por >= 0) v.p[por].cercou++;
  if (p.facil && (!conta || --p.vidas > 0)) { cortar(v, i, Math.floor(p.m * 0.2), i); p.prot = v.passo + 40; v.ev.push({ t: "bate", i, por }); return; }
  if (modo === 4 && i < v.cfg.gente) v.cora--;
  p.vivo = false; p.boost = false; v.ev.push({ t: "cai", i, por, x: p.x, y: p.y, m: p.m });
  cortar(v, i, Math.floor((p.m * DEVOLVE) / 100), i); p.bx = [p.x]; p.by = [p.y]; p.ini = 0; p.sal = []; p.ef = [0, 0, 0, 0, 0, 0];
  p.volta = v.passo + ESPERA;
  if (conta && (p.facil || --p.vidas <= 0)) { p.volta = 0; p.saiu = v.passo; p.vivo = false; if (i < v.cfg.gente) Object.assign(p, { fant: true, m: MIN, gasta: v.passo }); v.ev.push({ t: "fora", i, por }); }
}

/** Um passo do jogo. `viradas`: [[quem, código], ...]. O que aconteceu fica em `v.ev`. */
export function andar(v, viradas = []) {
  const { cfg } = v, w = mundo(cfg), n = ++v.passo; v.ev = [];
  for (const [i, c] of viradas) { const p = v.p[i]; if (!p) continue; if (c >= FACIL) { p.facil = c === FACIL + 1; continue; } p.quer = c & 127; const b = c >= 128; if (b && !p.boost && p.fant && n >= p.gasta) { p.gasta = n + 50; comida(v, p.x, p.y, 1); v.ev.push({ t: "presente", i }); } p.boost = b; }
  for (const [i, p] of v.p.entries()) {
    if (p.fant) { mover(v, p, n); p.bx = [p.x]; p.by = [p.y]; p.sal = []; continue; }
    if (!p.vivo) { if (p.volta && n >= p.volta) { nascer(v, i); p.volta = 0; p.ef[4] = n + 120; v.ev.push({ t: "volta", i }); } continue; } // volta com fome: por 6 segundos a comida vale o dobro
    const vezes = mover(v, p, n), alvo = pontosDe(p);
    if (p.boost && vezes > 1 && !p.giga && p.ef[0] <= n && p.salto <= n && ++p.gasta % 5 === 0) { p.m--; if (p.gasta % 10 === 0) comida(v, p.bx[p.ini], p.by[p.ini], 3); }
    for (let k = 0; k < vezes * 3 && p.bx.length - p.ini > alvo; k++) p.ini++;
    while (p.sal.length && p.sal[0] <= p.ini) p.sal.shift();
    if (p.ini > 300) { p.bx.splice(0, p.ini); p.by.splice(0, p.ini); p.sal = p.sal.map((s) => s - p.ini); p.ini = 0; }
  }
  comer(v, n);
  baterTodos(v, n);
  if (cfg.modo === 2) carregar(v, w);
  // o que nasce na arena
  const quer = quantaComida(v); if (v.cx.length < quer && n % Math.max(1, Math.round(26 / v.p.length)) === 0) semear(v);
  if (cfg.modo === 3) for (let k = 0; k < 8 && v.cx.length; k++) { const q = (n * 8 + k) % v.cx.length; if (!livre(v, v.cx[q], v.cy[q], 0)) tirar(v, q); }
  if (cfg.poderes && n % 90 === 0 && v.itens.filter((i) => i.t < FUJONA).length < 1 + v.p.length / 3) { const [x, y] = lugar(v, 2 * U); v.itens.push({ t: sorte(v, 6), x, y, d: 0 }); }
  if (n % 260 === 0 && !v.itens.some((i) => i.t === FUJONA)) { const [x, y] = lugar(v, 2 * U); v.itens.push({ t: FUJONA, x, y, d: sorte(v, DIRS) }); v.ev.push({ t: "fujona" }); }
  for (const it of v.itens) if (it.t === FUJONA) fugir(v, it, n);
  const ch = w.a.chuva;
  if (ch) { if (n % ch === 0) { const [x, y] = lugar(v, 4 * U); v.chuva = [x, y, n + 80]; v.ev.push({ t: "chuva", x, y }); } if (v.chuva && n > v.chuva[2] - 60 && n % 3 === 0) { const x = v.chuva[0] + sorte(v, 6 * U) - 3 * U, y = v.chuva[1] + sorte(v, 6 * U) - 3 * U; if (livre(v, x, y, U)) comida(v, x, y, 1); } if (v.chuva && n >= v.chuva[2]) v.chuva = null; }
  for (const p of v.p) if (p.vivo && p.m > p.maior) p.maior = p.m;
}
function fugir(v, it, n) { // foge de quem chega perto; dá para pegar correndo ou em dois
  let perto = null, m = 6 * U; for (const p of v.p) if (p.vivo && !p.giga) { const d = dist(p.x - it.x, p.y - it.y); if (d < m) { m = d; perto = p; } }
  if (n % 5 === 0) it.d = perto ? (dirDe(it.x - perto.x || 1, it.y - perto.y) + sorte(v, 25) - 12) & 127 : (it.d + sorte(v, 21) - 10) & 127;
  const k = perto ? 1.25 : 0.6, x = it.x + Math.round(VX[it.d] * k), y = it.y + Math.round(VY[it.d] * k);
  if (livre(v, x, y, U)) { it.x = x; it.y = y; } else it.d = (it.d + 41) & 127;
}
function comer(v, n) {
  for (const [i, p] of v.p.entries()) {
    if (!p.vivo || p.giga) continue;
    const boca = raioDe(p) + 52 + (p.ef[1] > n ? 3 * U : 0), b2 = boca * boca; let ganho = 0;
    for (let q = v.cx.length - 1; q >= 0; q--) { const a = v.cx[q] - p.x, b = v.cy[q] - p.y; if (a * a + b * b < b2) { ganho += valor(v.ct[q]); tirar(v, q); } }
    if (ganho) p.m = Math.min(2000, p.m + ganho * (p.ef[4] > n ? 2 : 1));
    for (let q = v.itens.length - 1; q >= 0; q--) {
      const it = v.itens[q]; if (dist(it.x - p.x, it.y - p.y) > raioDe(p) + 90) continue;
      v.itens.splice(q, 1); v.ev.push({ t: "poder", i, b: it.t });
      if (it.t === FUJONA) p.m += 20;
      else if (it.t === 5) { for (const [j, o] of v.p.entries()) if (o.vivo && j !== i && v.cfg.lados[j] !== v.cfg.lados[i] && dist(o.x - p.x, o.y - p.y) < 14 * U) o.ef[5] = n + DURA[5]; }
      else p.ef[it.t] = n + DURA[it.t];
    }
  }
}
export const solta = (p, n) => p.prot > n || p.ef[3] > n; // sem encostar em ninguém
function baterTodos(v, n) {
  const { lados, modo, giga } = v.cfg, hits = [];
  // A calma da largada acaba só quando a cobrinha não está por cima de ninguém: assim ninguém sai do mata-mata sem ter culpa.
  if (v.cfg.renasce === false && n < CALMA * 2) for (const [i, p] of v.p.entries()) if (p.vivo && p.prot === n + 1 && v.p.some((o, j) => j !== i && o.vivo && lados[i] !== lados[j] && encosta(o, p.x, p.y, alcance(p, o) + U, o.ini, o.bx.length) >= 0)) p.prot++;
  for (const [i, p] of v.p.entries()) {
    if (!p.vivo || solta(p, n)) continue;
    for (const [j, o] of v.p.entries()) {
      if (i === j || !o.vivo || lados[i] === lados[j] || solta(o, n)) continue;
      const de = o.giga ? Math.min(o.bx.length, o.ini + ABOCANHA) : o.ini;
      if (encosta(o, p.x, p.y, alcance(p, o), de, o.bx.length - (o.giga ? 0 : GRACA)) >= 0) { hits.push([i, j]); break; }
    }
  }
  const tam = v.p.map((p) => p.m); // o tamanho antes das quedas deste passo
  for (const [i, j] of hits) {
    if (hits.some(([a, b]) => a === j && b === i) && (tam[i] > tam[j] || v.p[i].giga)) continue; // de frente: a maior fica
    if (i === giga) { const g = v.p[i]; g.tonta = n + 24; g.prot = n + 60; ferir(v, 12 + (v.vidaG >> 5), j); v.ev.push({ t: "tonta", i, por: j }); continue; }
    bater(v, i, j);
  }
  if (modo === 4 && v.p[giga].vivo) { const g = v.p[giga], r = rabo(g); for (const [i, p] of v.p.entries()) if (i !== giga && p.vivo && n >= p.morde && dist(g.bx[r] - p.x, g.by[r] - p.y) < 1.7 * U) { p.morde = n + 24; p.m += 3; p.cercou++; ferir(v, 6, i); v.ev.push({ t: "mordeu", i, x: g.bx[r], y: g.by[r] }); if (!g.vivo) break; } }
}
function ferir(v, q) { const g = v.p[v.cfg.giga]; g.m = Math.max(0, g.m - q); if (!g.m) { g.vivo = false; g.volta = 0; v.ev.push({ t: "venceram", x: g.x, y: g.y }); } }
function carregar(v, w) { // frutas: pegar na cesta do rival e trazer para a minha
  for (const [i, p] of v.p.entries()) {
    if (!p.vivo) continue; const eu = v.cfg.lados[i], ele = 1 - eu, em = (b) => dist(p.x - b.x, p.y - b.y) < b.r;
    if (!p.leva && v.frutas[ele] === -1 && p.prot <= v.passo && em(w.bases[ele])) { v.frutas[ele] = i; p.leva = true; v.ev.push({ t: "pegou", i, f: ele }); }
    else if (p.leva && em(w.bases[eu])) { v.frutas[ele] = -1; p.leva = false; v.pontos[eu]++; p.m += 10; v.ev.push({ t: "ponto", i, f: ele }); }
  }
}

// ---------- a foto: tudo que um aparelho que acabou de chegar precisa ----------
const LETRAS = Array.from({ length: 95 }, (_, i) => String.fromCharCode(32 + i)).filter((c) => c !== '"' && c !== "\\"), VAL = new Map(LETRAS.map((c, i) => [c, i])); // 93 letras de um byte que o JSON não alonga
const L = LETRAS.length, FUGA = LETRAS[L - 1], dois = (q) => LETRAS[Math.floor(q / L)] + LETRAS[q % L], le2 = (s, i) => VAL.get(s[i]) * L + VAL.get(s[i + 1]);
const CAMPOS = ["x", "y", "dir", "quer", "boost", "m", "vivo", "volta", "prot", "facil", "ef", "salto", "porta", "gasta", "morde", "caiu", "cercou", "maior", "vidas", "fant", "tonta", "leva", "saiu"];
export function tirarFoto(v) {
  const corpo = (p) => { let s = ""; for (let i = p.bx.length - 1; i > p.ini; i--) { const a = p.bx[i - 1] - p.bx[i], b = p.by[i - 1] - p.by[i]; s += Math.abs(a) <= 45 && Math.abs(b) <= 45 ? LETRAS[a + 45] + LETRAS[b + 45] : FUGA + tres(a) + tres(b); } return s; };
  return { n: v.passo, r: v.rng, p: v.p.map((p) => [...CAMPOS.map((c) => (typeof p[c] === "boolean" ? +p[c] : c === "ef" ? [...p.ef] : p[c] ?? 0)), corpo(p)]), c: v.cx.map((x, i) => dois(x >> 2) + dois(v.cy[i] >> 2) + LETRAS[v.ct[i]]).join(""), i: v.itens.map((i) => [i.t, i.x, i.y, i.d]), o: [[...v.pontos], [...v.frutas], v.cora, v.chuva && [...v.chuva], v.vidaG] }; // cópias: o jogo continua andando
}
const tres = (q) => { const z = q + 400000; return LETRAS[Math.floor(z / L / L)] + dois(z % (L * L)); }, le3 = (s, i) => VAL.get(s[i]) * L * L + le2(s, i + 1) - 400000;
export function daFoto(cfg, f) {
  const v = { cfg, passo: f.n, rng: f.r, ev: [], cx: [], cy: [], ct: [], itens: f.i.map(([t, x, y, d]) => ({ t, x, y, d })), pontos: [...f.o[0]], frutas: [...f.o[1]], cora: f.o[2], chuva: f.o[3] && [...f.o[3]], vidaG: f.o[4] };
  v.p = f.p.map((l, i) => {
    const p = nova(i, cfg); CAMPOS.forEach((c, k) => { p[c] = ["boost", "vivo", "facil", "fant", "leva"].includes(c) ? !!l[k] : c === "ef" ? [...l[k]] : l[k]; });
    const s = l[CAMPOS.length], bx = [], by = []; let x = p.x, y = p.y; bx.push(x); by.push(y);
    for (let k = 0; k < s.length;) { if (s[k] === FUGA) { x += le3(s, k + 1); y += le3(s, k + 4); k += 7; } else { x += VAL.get(s[k]) - 45; y += VAL.get(s[k + 1]) - 45; k += 2; } bx.push(x); by.push(y); }
    p.bx = bx.reverse(); p.by = by.reverse(); p.sal = []; for (let k = 1; k < bx.length; k++) if (dist(bx[k] - bx[k - 1], by[k] - by[k - 1]) > 50) p.sal.push(k);
    return p;
  });
  for (let k = 0; k < f.c.length; k += 5) { v.cx.push(le2(f.c, k) << 2); v.cy.push(le2(f.c, k + 2) << 2); v.ct.push(VAL.get(f.c[k + 4])); }
  return v;
}
/** Um número que só é igual se o jogo for igual. */
export function resumo(v) {
  let h = v.rng | 0; const m = (q) => { h = Math.imul(h ^ q, 16777619); h ^= h >>> 13; };
  m(v.passo); m(v.cx.length); for (const p of v.p) { m(p.x); m(p.y); m(p.m); m(p.dir); m(p.bx.length - p.ini); m(p.bx[p.ini]); }
  for (let i = 0; i < v.cx.length; i += 7) m(v.cx[i] ^ (v.cy[i] << 12)); for (const i of v.itens) m(i.x ^ (i.y << 12));
  return h >>> 0;
}
