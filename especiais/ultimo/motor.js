// O motor do Último de Pé: passos fixos, a mesma conta na sala e em cada aparelho. Pela rede só passam os botões de cada um ("no passo 812 a Ana foi para cá e pulou").
// O que cada arena faz mora em arenas.js. Sem relógio, sem Math.random, sem tela.
import { ARENAS, planta } from "./arenas.js?v=33adc944dd";
import { acaso, cos, DEVAGAR, DIRS, DT, DX, DZ, EMPURRA, L, perto, PULA, SEG, seg, sen } from "./conta.js?v=33adc944dd";

export const VEL = 4.7, G = 22, PULO = 8.4, RAIO = 0.36, ALTO = 1.15, DEGRAU = 0.44, PONTES = 4;
export const PODERES = ["pulo", "firme", "balao", "raio"], DURA_PODER = seg(8);
// Na partida com vidas o piso que se foi de vez volta depois de REFAZ, até começar o aperto; e o que piora com o tempo piora LENTO vezes mais devagar.
export const REFAZ = seg(10), LENTO = 2.4, ESPERA = seg(2);
const NUMEROS = ["x", "y", "z", "vx", "vy", "vz", "fx", "fz"]; // o que é arredondado no fim de cada passo
const CAMPOS = [...NUMEROS, "c", "era", "k", "uk", "ag", "at", "sg", "sb", "lx", "lz", "bp", "cy", "em", "to", "bt", "vivo", "saiu", "quedas", "volta", "prot", "pq", "mo", "pd", "pa", "aj", "por", "pe", "nEmp", "nDer", "nPul", "vidas"];

/** cfg: { arena, semente, n, lados, gente (é pessoa?), facil, familia, poderes, calmo, lugar, vidas (1 se faltar) } — tudo por boneco, na mesma ordem. */
export function criar(cfg) {
  const longa = cfg.vidas > 1 || !!cfg.mata; // com vidas, ou de uma vida só sem ser no Campeonato
  const P = planta(cfg), A = ARENAS[cfg.arena];
  const w = { cfg, P, A, passo: 0, q: new Int32Array(P.n), m: new Uint8Array(P.n), v: new Int16Array(P.n), yy: new Float64Array(A.sobe ? P.n : 0), x: Array(10).fill(0), b: [], pt: Array.from({ length: PONTES }, () => [0, 0, 0, 0]), it: [-1, 0, -1, 0], ai: 0, af: 0, lento: longa ? LENTO : 1, ap: longa ? [A.ap[0] + 75, 34] : A.ap, ap0: seg((longa ? A.ap[0] + 75 : A.ap[0]) * (cfg.calmo ? 1.3 : 1)), pressa: 0, fimEm: 0, fim: 0, j: [], ev: [] };
  for (let i = 0; i < cfg.n; i++) {
    const [x, y, z] = inicio(w, cfg.lugar[i], cfg.n), d = Math.sqrt(x * x + z * z) || 1;
    w.j.push({ x, y, z, vx: 0, vy: 0, vz: 0, fx: -x / d, fz: -z / d, c: 0, era: 0, k: -1, uk: -1, ag: -1, at: 0, sg: 0, sb: 0, lx: 0, lz: 0, bp: 0, cy: 0, em: 0, to: 0, bt: 0, vivo: 1, saiu: 0, quedas: 0, volta: 0, prot: seg(1.5), pq: 0, mo: 0, pd: 0, pa: 0, aj: 0, por: -1, pe: 0, nEmp: 0, nDer: 0, nPul: 0, vidas: cfg.vidas ?? 1 });
  }
  A.comeca?.(w); arredondar(w); return w;
}
/** Em roda, todos à mesma distância do meio; cada um cai em cima da peça mais perto do seu lugar. */
function inicio(w, vaga, n) {
  const { P } = w, a = (vaga / n) * 6.283185307179586 + acaso(w.cfg.semente, 901) * 6.28, x = sen(a) * P.r0, z = -cos(a) * P.r0; let m = -1, d = 1e9;
  for (let k = 0; k < P.n; k++) { if (P.nv[k] || P.y[k] > (P.ymax ?? 1e9)) continue; pose(w, k, 0); const q = (O.x - x) * (O.x - x) + (O.z - z) * (O.z - z); if (q < d) { d = q; m = k; } }
  pose(w, m, 0); const dx = x - O.x, dz = z - O.z, lx = dx * O.c + dz * O.s, lz = dz * O.c - dx * O.s; perto(P.f[m], P.a[m], P.b[m], P.h[m], lx, lz);
  const cx = P.f[m] === 3 ? (P.a[m] + P.b[m]) / 2 : 0, qx = cx + (L.x - cx) * 0.6, qz = L.z * 0.6; // nunca bem na beirada
  return [O.x + qx * O.c - qz * O.s, topo(w, m, x, z), O.z + qx * O.s + qz * O.c];
}

// ---------- a cópia, a foto e a conferência ----------
export function clonar(w) { return { ...w, q: w.q.slice(), m: w.m.slice(), v: w.v.slice(), yy: w.yy.slice(), x: w.x.slice(), b: w.b.map((b) => b.slice()), pt: w.pt.map((b) => b.slice()), it: w.it.slice(), j: w.j.map((j) => ({ ...j })), ev: [], rot: null }; }
const curto = (a) => { const r = []; for (let i = 0; i < a.length;) { let k = i; while (k < a.length && a[k] === a[i]) k++; r.push(k - i, a[i]); i = k; } return r; }; // "12 zeros, 3 uns..."
const longo = (r, a) => { let i = 0; for (let k = 0; k < r.length; k += 2) for (let n = r[k]; n--;) a[i++] = r[k + 1]; return a; };
const SOLTOS = ["passo", "ai", "af", "ap0", "pressa", "fimEm", "fim"];
export const tirarFoto = (w) => JSON.stringify([SOLTOS.map((k) => w[k]), curto(w.q), curto(w.m), curto(w.v), curto(w.yy), w.x, w.b, w.pt, w.it, w.j.map((j) => CAMPOS.map((k) => j[k]))]);
export function daFoto(cfg, foto) {
  const w = criar(cfg), [s, q, m, v, yy, x, b, pt, it, j] = JSON.parse(foto); SOLTOS.forEach((k, i) => { w[k] = s[i]; });
  longo(q, w.q); longo(m, w.m); longo(v, w.v); longo(yy, w.yy); Object.assign(w, { x, b, pt, it }); j.forEach((c, i) => CAMPOS.forEach((k, n) => { w.j[i][k] = c[n]; })); return w;
}
export function resumo(w) {
  let h = w.passo; const mais = (x) => { h = Math.imul(h ^ (x | 0), 0x01000193); h ^= h >>> 13; };
  for (const q of w.q) mais(q); for (const v of w.v) mais(v); for (const x of w.x) mais(x * 1024); for (const j of w.j) { mais(j.x * 4096); mais(j.y * 4096); mais(j.z * 4096); mais(j.vy * 4096); mais(j.vivo); mais(j.quedas); mais(j.ag); } return h >>> 0;
}
const ar = (v) => Math.round(v * 4096) / 4096;
function arredondar(w) { for (const j of w.j) for (const k of NUMEROS) j[k] = ar(j[k]); for (let i = 0; i < w.x.length; i++) w.x[i] = ar(w.x[i]); for (let i = 0; i < w.yy.length; i++) w.yy[i] = ar(w.yy[i]); }

// ---------- o piso ----------
/** Onde a peça k está no passo p: O.x, O.y (o topo), O.z e o giro (O.c, O.s). As pontes das nuvens são as peças depois da última. */
export const O = { x: 0, y: 0, z: 0, c: 1, s: 0 };
export function pose(w, k, p) {
  const { P } = w; if (k >= P.n) { const t = w.pt[k - P.n]; O.x = t[0]; O.y = t[1]; O.z = t[2]; O.c = 1; O.s = 0; return O; }
  O.x = P.x[k]; O.y = P.y[k]; O.z = P.z[k]; O.c = P.c[k]; O.s = P.s[k]; if (w.yy.length) O.y += w.yy[k]; w.A.lugar?.(w, k, p, O); return O;
}
/** A altura do topo da peça k debaixo de (x, z), depois de `pose`. */
export const topo = (w, k, x, z) => (w.A.inclina && k < w.P.n ? O.y + w.x[0] * x + w.x[1] * z : O.y);
export const firme = (w, k) => (k >= w.P.n ? w.pt[k - w.P.n][3] > w.passo : !(w.q[k] && w.passo >= w.q[k]));
/** Quantos passos faltam para a peça cair (0 = ninguém mandou cair). */
export const falta = (w, k) => (k < w.P.n && w.q[k] ? Math.max(0, w.q[k] - w.passo) : 0);
export function derruba(w, k, em, some = false) { if (some) w.m[k] = 1; if (!w.q[k]) w.q[k] = w.passo + Math.max(1, Math.round(em)); }
const F = (P, k, x, z) => (k < P.n ? perto(P.f[k], P.a[k], P.b[k], P.h[k], x, z) : perto(2, 1.2, 0, 0, x, z));
/** As peças que podem interessar em (x, z). Arena parada tem um índice por casa; a que anda, olha todas (são poucas). */
function* pontesDe(w) { for (let m = 0; m < PONTES; m++) if (w.pt[m][3] > w.passo) yield w.P.n + m; }
export function perToDe(w, x, z) { const { P } = w; const c = P.casas ? P.casas.get(Math.floor(x / 2.4) * 4096 + Math.floor(z / 2.4)) ?? VAZIA : P.todas; return c; }
const VAZIA = [];
/** A peça mais alta debaixo de (x, z) com o topo até `ate`. Volta o número dela, ou -1; a altura fica em C.y. */
export const C = { y: 0 };
export function chaoEm(w, x, z, ate, folga = 0.2) {
  let m = -1; C.y = -1e9; const f2 = folga * folga;
  const olha = (k) => { if (!firme(w, k)) return; pose(w, k, w.passo); const dx = x - O.x, dz = z - O.z; if (dx * dx + dz * dz > 81) return; const y = topo(w, k, x, z); if (y > ate || y <= C.y) return; if (F(w.P, k, dx * O.c + dz * O.s, dz * O.c - dx * O.s) <= f2) { m = k; C.y = y; } };
  for (const k of perToDe(w, x, z)) olha(k); for (const k of pontesDe(w)) olha(k); return m;
}

// ---------- um passo do jogo ----------
const avisa = (w, t, i, o) => { w.ev.push({ t, i, ...o }); };
/** entradas: [[quem, botões], ...] que valem a partir deste passo. */
export function andar(w, entradas) {
  w.ev = []; if (w.fim) return; if (entradas) for (const [i, c] of entradas) w.j[i].c = c;
  w.passo++; const { A, P } = w, n = P.n, volta = A.volta ? A.volta(w) : 0;
  A.passo?.(w);
  if (w.passo === w.ap0 && w.lento > 1 && !w.cfg.familia && !w.cfg.mata) { for (const j of w.j) if (j.vidas > 1) j.vidas = 1; avisa(w, "subita", -1); }
  // O aperto do fim: o piso vai embora de vez, de fora para dentro. É ele que garante que toda rodada acaba.
  if (w.passo >= w.ap0 && w.ai < n) { w.af += (n / (seg(w.ap[1]) * (w.cfg.calmo ? 1.3 : 1))) * (w.pressa ? 4 : 1); while (w.ai < n && w.ai < w.af) derruba(w, P.ordem[w.ai++], seg(1.5), true); }
  for (let k = 0; k < n; k++) if (w.q[k] && w.passo >= w.q[k]) { if (w.passo === w.q[k]) avisa(w, "foi", -1, { k }); if (volta && !w.m[k] && w.passo >= w.q[k] + volta) { w.q[k] = 0; w.v[k] = 0; if (w.yy.length) w.yy[k] = 0; } else if (w.lento > 1 && w.m[k] && w.passo < w.ap0 && w.passo >= w.q[k] + REFAZ) { w.q[k] = w.m[k] = w.v[k] = 0; if (w.yy.length) w.yy[k] = 0; } }
  if (w.cfg.poderes) poderes(w);
  const coisas = A.coisas ? A.coisas(w, w.passo) : null;
  for (let i = 0; i < w.j.length; i++) um(w, i, coisas);
  encostar(w); acabou(w); arredondar(w);
}

/** Um tranco. Quem acabou de voltar não leva; com o poder Firme ou no Fácil, leva menos. */
export function bate(w, i, nx, nz, forca, sobe, por = -1) {
  const j = w.j[i]; if (j.prot > 0 || j.bt > 0 || j.ag >= 0 || j.sb) return false;
  const k = (j.pd === 2 ? 0.3 : 1) * (w.cfg.facil[i] ? 0.6 : 1); j.vx = nx * forca * k; j.vz = nz * forca * k; j.vy = Math.max(j.vy, sobe * k); j.k = -1; j.cy = 0; j.to = 9; j.bt = 12; if (por >= 0) { j.por = por; j.pe = w.passo; }
  avisa(w, "bate", i, { por }); return true;
}

function um(w, i, coisas) {
  const j = w.j[i], { A, P, cfg } = w, c = w.fimEm ? 0 : j.c, d = c & 31, novo = c & ~j.era; j.era = c;
  if (j.em) j.em--;
  if (j.vivo === 0) return nuvem(w, i, d, novo);
  if (j.vivo === 2) { if (w.passo >= j.volta && !resgatar(w, i)) { if (w.lento > 1 && !cfg.familia) { j.vivo = 0; j.vidas = 0; j.saiu = w.passo; } else j.volta = w.passo + 15; } return; }
  if (novo & PULA) j.bp = 5; else if (j.bp) j.bp--;
  if (j.to) j.to--; if (j.bt) j.bt--; if (j.prot) j.prot--; if (j.pd && j.pd !== 3 && w.passo >= j.pa) j.pd = 0;
  const ux = DX[d], uz = DZ[d]; if (d && !j.to) { j.fx = ux; j.fz = uz; }
  if (j.ag >= 0) return beirada(w, i, ux, uz);
  const noChao = j.k >= 0;
  // andar
  const freio = A.freio ? A.freio(w, i) : 1, vmax = VEL * (j.pd === 4 ? 1.35 : 1) * (c & DEVAGAR ? 0.5 : 1) * freio, ac = (j.to ? 5 : noChao ? A.pega ?? 45 : A.ar ?? 17) * DT;
  let ax = ux * vmax - j.vx, az = uz * vmax - j.vz; const al = Math.sqrt(ax * ax + az * az); if (al > ac) { ax *= ac / al; az *= ac / al; } j.vx += ax; j.vz += az;
  if (A.vento && !j.prot) { const v = A.vento(w); const f = (j.pd === 2 ? 0.3 : 1) * (cfg.facil[i] ? 0.7 : 1) * DT; j.vx += v[0] * f; j.vz += v[1] * f; }
  if (A.inclina && noChao) { const f = G * 0.9 * DT * (cfg.facil[i] ? 0.75 : 1); j.vx -= w.x[0] * f; j.vz -= w.x[1] * f; }
  // empurrar de leve
  if (novo & EMPURRA && !j.em && !j.to) empurrar(w, i);
  // pular
  if (noChao) j.cy = 4; else if (j.cy) j.cy--;
  if (j.bp && j.cy && !A.quica) { j.vy = PULO * (j.pd === 1 ? 1.25 : 1) * (A.salto ?? 1); j.bp = 0; j.cy = 0; j.k = -1; j.nPul++; avisa(w, "pulo", i); }
  // ir junto com o piso que anda
  let x = j.x, z = j.z;
  if (j.k >= 0) {
    if (A.anda && j.k < P.n) { pose(w, j.k, w.passo - 1); const dx = x - O.x, dz = z - O.z, lx = dx * O.c + dz * O.s, lz = dz * O.c - dx * O.s; pose(w, j.k, w.passo); x = O.x + lx * O.c - lz * O.s; z = O.z + lx * O.s + lz * O.c; }
    if (A.esteira && j.k < P.n) { const e = A.esteira(w, j.k); x += e[0] * DT; z += e[1] * DT; }
  }
  x += j.vx * DT; z += j.vz * DT;
  const g = G * (A.grav ?? 1); if (j.k < 0 || A.quica) j.vy -= g * DT; else j.vy = 0; if (j.pq && j.vy < -3.2) j.vy = -3.2; if (j.vy < -18) j.vy = -18;
  let y = j.y + j.vy * DT; const antes = j.k;
  // paredes: o lado das peças mais altas que um degrau
  if (P.paredes) for (const k of perToDe(w, x, z)) {
    if (!firme(w, k)) continue; pose(w, k, w.passo); const t = topo(w, k, x, z); if (t <= Math.max(y, j.y) + (antes >= 0 ? DEGRAU : 0.12) || t - P.e[k] > y + ALTO) continue;
    const dx = x - O.x, dz = z - O.z, lx = dx * O.c + dz * O.s, lz = dz * O.c - dx * O.s, d2 = F(P, k, lx, lz); if (d2 >= RAIO * RAIO || d2 < 1e-9) continue;
    const di = Math.sqrt(d2), nx = (lx - L.x) / di, nz = (lz - L.z) / di, wx = nx * O.c - nz * O.s, wz = nx * O.s + nz * O.c; x += wx * (RAIO - di); z += wz * (RAIO - di); const dentro = j.vx * wx + j.vz * wz; if (dentro < 0 && j.ag < 0) { j.vx -= wx * dentro; j.vz -= wz * dentro; }
  }
  // o chão
  const k = j.vy > 0.01 && antes < 0 ? -1 : chaoEm(w, x, z, (antes >= 0 && !A.quica ? j.y + DEGRAU : Math.max(y, j.y) + 0.14));
  if (k >= 0 && (y <= C.y || (antes >= 0 && !A.quica && y - C.y < 0.5))) {
    if (antes < 0) { if (j.vy < -5 && !A.quica) avisa(w, "pousa", i); j.pq = 0; }
    y = C.y; j.k = k; j.sg = 0; j.vy = 0;
    if (A.quica) { const forte = j.bp || c & PULA; j.vy = A.quica * (forte ? 1.12 : 1) * (j.pd === 1 ? 1.15 : 1); j.bp = 0; j.k = -1; j.nPul++; avisa(w, "quica", i, { k }); }
    if (k < P.n && !j.prot) A.pisou?.(w, i, k, k !== j.uk || !!A.quica); j.uk = k;
  } else j.k = -1;
  j.x = x; j.y = y; j.z = z;
  if (j.k < 0 && j.vy < 0.5) agarrar(w, i);
  if (coisas) for (const o of coisas) trombar(w, i, o);
  if (cfg.poderes) pegar(w, i);
  if (A.toca?.(w, i)) return cair(w, i);
  if (j.y < P.fundo) cair(w, i);
}

function empurrar(w, i) {
  const j = w.j[i]; j.em = seg(0.9); let m = -1, md = 1.45 * 1.45;
  for (let q = 0; q < w.j.length; q++) { const o = w.j[q]; if (q === i || o.vivo !== 1 || w.cfg.lados[q] === w.cfg.lados[i] || Math.abs(o.y - j.y) > 0.9) continue; const dx = o.x - j.x, dz = o.z - j.z, d = dx * dx + dz * dz; if (d < md && dx * j.fx + dz * j.fz > 0.1 * Math.sqrt(d)) { md = d; m = q; } }
  avisa(w, "empurra", i, { em: m }); if (m < 0) return; const o = w.j[m], dx = o.x - j.x, dz = o.z - j.z, d = Math.sqrt(dx * dx + dz * dz) || 1;
  if (bate(w, m, dx / d, dz / d, 5.4, 2.6, i)) j.nEmp++;
}
/** Dois bonecos não ocupam o mesmo lugar: cada um cede metade. */
function encostar(w) {
  const js = w.j; for (let a = 0; a < js.length; a++) { const p = js[a]; if (p.vivo !== 1) continue; for (let b = a + 1; b < js.length; b++) { const q = js[b]; if (q.vivo !== 1) continue; const dy = p.y - q.y; if (dy > 0.95 || dy < -0.95) continue; let dx = q.x - p.x, dz = q.z - p.z, d2 = dx * dx + dz * dz; if (d2 >= 0.5) continue; if (d2 < 1e-6) { dx = 0.01 * (1 + a); dz = 0.01; d2 = dx * dx + dz * dz; } const d = Math.sqrt(d2), f = ((0.7071 - d) * 0.32) / d; if (p.ag < 0 && !p.sb) { p.x -= dx * f; p.z -= dz * f; } if (q.ag < 0 && !q.sb) { q.x += dx * f; q.z += dz * f; } } }
}

// ---------- a beirada ----------
function agarrar(w, i) {
  const j = w.j[i], { P } = w; if (j.sg || j.to > 4 || j.pq) return; const alcance = w.cfg.facil[i] ? 0.95 : 0.66; let m = -1, md = alcance * alcance, lx = 0, lz = 0;
  const olha = (k) => { if (!firme(w, k)) return; pose(w, k, w.passo); const dx = j.x - O.x, dz = j.z - O.z, t = topo(w, k, j.x, j.z) - j.y; if (t < 0.3 || t > 1.45) return; const ax = dx * O.c + dz * O.s, az = dz * O.c - dx * O.s, d2 = F(P, k, ax, az); if (d2 > 0.0025 && d2 < md) { md = d2; m = k; const f = RAIO / Math.sqrt(d2); lx = L.x + (ax - L.x) * f; lz = L.z + (az - L.z) * f; } };
  for (const k of perToDe(w, j.x, j.z)) olha(k); for (const k of pontesDe(w)) olha(k); if (m < 0) return;
  Object.assign(j, { ag: m, at: seg(w.cfg.facil[i] ? 5 : 2.6), lx, lz, vx: 0, vy: 0, vz: 0, bp: 0, sb: 0 }); segura(w, j); avisa(w, "agarra", i);
}
function segura(w, j) { pose(w, j.ag, w.passo); j.x = O.x + j.lx * O.c - j.lz * O.s; j.z = O.z + j.lx * O.s + j.lz * O.c; j.y = topo(w, j.ag, j.x, j.z) - 1; }
function beirada(w, i, ux, uz) {
  const j = w.j[i], { P } = w;
  if (!firme(w, j.ag) || --j.at <= 0) { j.ag = -1; j.sg = 1; j.sb = 0; return; }
  segura(w, j); const cx = O.x, cz = O.z; // para dentro da peça
  F(P, j.ag, j.lx, j.lz); const ix = L.x - j.lx, iz = L.z - j.lz, il = Math.sqrt(ix * ix + iz * iz) || 1, wx = (ix * O.c - iz * O.s) / il, wz = (ix * O.s + iz * O.c) / il; void cx; void cz; j.fx = wx; j.fz = wz;
  if (!j.sb) { const quer = ux * wx + uz * wz; if (j.bp || quer > 0.5) { if (j.at < seg(w.cfg.facil[i] ? 5 : 2.6) - 5) j.sb = 1; } else if (quer < -0.6 && j.at < 60) { j.ag = -1; j.sg = 1; } return; }
  j.sb++; j.at = Math.max(j.at, 5); const t = j.sb / 9; j.y += Math.min(1.04, t * 1.3); if (t > 0.6) { const q = ((t - 0.6) / 0.4) * 0.75; j.x += wx * q; j.z += wz * q; }
  if (j.sb >= 9) { j.ag = -1; j.sb = 0; j.sg = 0; j.k = -1; j.cy = 0; j.bp = 0; avisa(w, "subiu", i); }
}

// ---------- cair, voltar, virar nuvem ----------
function cair(w, i) { if (w.fimEm) return;
  const j = w.j[i], fam = w.cfg.familia; if (j.pd === 3 || (w.cfg.facil[i] && !j.aj && !fam)) { const balao = j.pd === 3; if (resgatar(w, i)) { if (balao) j.pd = 0; else j.aj = 1; avisa(w, "salvo", i, { balao }); return; } }
  if (j.por >= 0 && w.passo - j.pe < seg(3)) w.j[j.por].nDer++; else j.por = -1;
  if (!fam && w.lento > 1) j.vidas = w.passo >= w.ap0 ? 0 : j.vidas - 1; const resta = w.lento > 1 && !fam && j.vidas > 0;
  avisa(w, "caiu", i, { por: j.por, x: j.x, y: j.y, z: j.z }); j.por = -1; j.quedas++; j.ag = -1; j.k = -1; j.uk = -1; j.sb = 0; j.vx = j.vy = j.vz = 0;
  if (fam || resta) { j.vivo = 2; j.saiu = w.passo; j.pd = 0; j.volta = w.passo + (resta ? ESPERA : seg(1.1)); return; }
  j.vivo = 0; j.saiu = w.passo; j.pd = 0; j.em = seg(1); const d = Math.sqrt(j.x * j.x + j.z * j.z), m = w.P.raio * 0.8; if (d > m) { j.x *= m / d; j.z *= m / d; } j.y = 0;
}
/** De volta de paraquedas numa peça que não vai cair já. Sem peça nenhuma, não dá. */
function resgatar(w, i) {
  const { P } = w, j = w.j[i]; let m = -1, md = 1e9; for (let t = 0; t < 24; t++) { const k = Math.floor(acaso(w.cfg.semente, w.passo, i, t) * P.n); if (w.q[k] || w.m[k]) continue; pose(w, k, w.passo); const d = O.x * O.x + O.z * O.z - O.y * 40 + (w.A.ruim?.(w, k) ? 500 : 0); if (d < md) { md = d; m = k; } }
  if (m < 0) for (let k = 0; k < P.n; k++) if (!w.q[k]) { m = k; break; } if (m < 0) return false;
  pose(w, m, w.passo); const meio = P.f[m] === 3 ? (P.a[m] + P.b[m]) / 2 : 0;
  Object.assign(j, { x: O.x + meio * O.c, z: O.z + meio * O.s, vx: 0, vz: 0, vy: 0, vivo: 1, k: -1, uk: -1, ag: -1, sb: 0, sg: 0, to: 0, bt: 0, mo: 0, prot: seg(3), pq: 1, por: -1 }); j.y = topo(w, m, j.x, j.z) + 4.5; avisa(w, "volta", i); return true;
}
/** Quem caiu passeia por cima. Pular: uma ponte de nuvem (ajuda, só antes do aperto). Empurrar: um sopro (atrapalha de leve). */
function nuvem(w, i, d, novo) {
  const j = w.j[i], r = w.P.raio + 1; j.vx += (DX[d] * 6.5 - j.vx) * 0.2; j.vz += (DZ[d] * 6.5 - j.vz) * 0.2; j.x += j.vx * DT; j.z += j.vz * DT; const q = Math.sqrt(j.x * j.x + j.z * j.z); if (q > r) { j.x *= r / q; j.z *= r / q; } if (d) { j.fx = DX[d]; j.fz = DZ[d]; }
  if (j.em || w.fimEm) return;
  if (novo & PULA && w.passo < w.ap0) {
    const m = w.pt.findIndex((t) => t[3] <= w.passo); if (m < 0) return; let y = null, md = 9; for (const o of w.j) if (o.vivo === 1) { const e = (o.x - j.x) * (o.x - j.x) + (o.z - j.z) * (o.z - j.z); if (e < md) { md = e; y = o.ag >= 0 ? o.y + 0.2 : o.k >= 0 ? o.y - 0.06 : o.y - 0.6; } }
    if (y === null) { const k = chaoEm(w, j.x, j.z, 50, 0.6); y = k >= 0 ? C.y - 0.06 : w.P.y[w.P.ordem[w.P.n - 1]]; } w.pt[m] = [ar(j.x), ar(y), ar(j.z), w.passo + seg(3)]; j.em = seg(8); avisa(w, "ponte", i);
  } else if (novo & EMPURRA) { j.em = seg(4.5); avisa(w, "sopro", i); for (let q2 = 0; q2 < w.j.length; q2++) { const o = w.j[q2]; if (o.vivo !== 1) continue; const dx = o.x - j.x, dz = o.z - j.z, e = Math.sqrt(dx * dx + dz * dz); if (e < 2.3) bate(w, q2, e < 0.05 ? j.fx : dx / e, e < 0.05 ? j.fz : dz / e, 3.4, 1.6, i); } }
}

// ---------- poderes ----------
function poderes(w) {
  const { P } = w; for (let s = 0; s < 2; s++) { const k = w.it[s * 2]; if (k >= 0 && !firme(w, k)) w.it[s * 2] = -1; }
  if (w.passo % seg(6) !== seg(4) || w.fimEm) return; const c = w.passo / seg(1) | 0, s = w.it[0] < 0 ? 0 : w.cfg.n > 7 && w.it[2] < 0 ? 1 : -1; if (s < 0) return;
  for (let t = 0; t < 12; t++) { const k = Math.floor(acaso(w.cfg.semente, 5001, c, t) * P.n); if (w.q[k] || w.m[k] || (w.A.agua && P.y[k] < w.A.agua(w, w.passo) + 0.1)) continue; w.it[s * 2] = k; w.it[s * 2 + 1] = Math.floor(acaso(w.cfg.semente, 5002, c) * 4); return; }
}
function pegar(w, i) {
  const j = w.j[i]; for (let s = 0; s < 2; s++) { const k = w.it[s * 2]; if (k < 0) continue; meio(w, k); if ((O.x - j.x) * (O.x - j.x) + (O.z - j.z) * (O.z - j.z) > 0.8 || Math.abs(topo(w, k, O.x, O.z) - j.y) > 1.6) continue; j.pd = w.it[s * 2 + 1] + 1; j.pa = w.passo + DURA_PODER; w.it[s * 2] = -1; avisa(w, "poder", i, { p: j.pd - 1 }); }
}
/** `pose`, mas O.x e O.z ficam no meio da peça (a fatia do carrossel mora longe do eixo dela). */
export function meio(w, k) { pose(w, k, w.passo); if (k < w.P.n && w.P.f[k] === 3) { const m = (w.P.a[k] + w.P.b[k]) / 2; O.x += m * O.c; O.z += m * O.s; } return O; }

// ---------- o que bate nos bonecos: barra que gira, onda ou parede que atravessa, bola ----------
function trombar(w, i, o) {
  const j = w.j[i]; if (j.vivo !== 1 || j.prot || j.ag >= 0) return;
  if (o.t === "barra") {
    const dx = j.x, dz = j.z, a = dx * o.c + dz * o.s, b = dz * o.c - dx * o.s; if (Math.abs(b) > o.r + 0.3 || (o.dois ? Math.abs(a) : a) > o.l || (o.dois ? Math.abs(a) : a) < 0.9 || j.y > o.y + o.r || j.y + ALTO < o.y - o.r) return;
    const s = (o.om > 0 ? 1 : -1) * (a < 0 ? -1 : 1); bate(w, i, -o.s * s, o.c * s, Math.min(8.5, 4 + Math.abs(o.om * a) * 0.55), 3.4);
  } else if (o.t === "onda") {
    const f = j.x * o.dx + j.z * o.dz - o.s, l = -j.x * o.dz + j.z * o.dx; if (Math.abs(f) > o.e + 0.3 || j.y > o.h) return; for (const v of o.vaos ?? []) if (Math.abs(l - v[0]) < v[1] - 0.12) return;
    bate(w, i, o.dx, o.dz, o.v + (o.forca ?? 1.5), o.sobe ?? 2.4);
  } else if (o.t === "bola") {
    const dx = j.x - o.x, dz = j.z - o.z, d = Math.sqrt(dx * dx + dz * dz) || 1; if (d > o.r + 0.3 || j.y > o.r * 1.75) return; const nx = dx / d + o.vx * 0.12, nz = dz / d + o.vz * 0.12, nl = Math.sqrt(nx * nx + nz * nz) || 1; bate(w, i, nx / nl, nz / nl, 7, 3.6);
  }
}

// ---------- quando acaba ----------
/** De pé, ou voltando porque ainda tem vida. */
export const noJogo = (j) => j.vivo === 1 || j.vivo === 2;
/** Quem sobrou não cai mais: ganha uma nuvem embaixo dos pés para comemorar. */
function podio(w) { for (let i = 0; i < w.j.length; i++) if (w.j[i].vivo === 2 && !w.cfg.familia && !resgatar(w, i)) Object.assign(w.j[i], { vivo: 1, x: 0, z: 0, y: w.P.alto + 1 }); let n = 0; for (const j of w.j) if (j.vivo === 1) { j.prot = 999; j.vx = j.vz = 0; if (n < PONTES) { j.ag = -1; j.sb = 0; j.vy = 0; w.pt[n++] = [j.x, j.y, j.z, w.fimEm + 30]; } } }
function acabou(w) {
  if (w.fimEm) { if (w.passo >= w.fimEm) w.fim = 1; return; }
  if (w.cfg.familia) { if (w.passo >= w.ap0 && w.ai >= w.P.n * 0.72) { w.fimEm = w.passo + seg(1.6); podio(w); } return; }
  let lado = -1, lados = 0, gente = 0; for (let i = 0; i < w.j.length; i++) if (noJogo(w.j[i])) { if (w.cfg.lados[i] !== lado) { if (lado < 0 || lados === 1) lados++; if (lado < 0) lado = w.cfg.lados[i]; } if (w.cfg.gente[i]) gente++; }
  if (lados <= 1) { w.fimEm = w.passo + seg(2.2); podio(w); avisa(w, "venceu", -1); }
  else if (!gente && !w.pressa) { w.pressa = 1; w.ap0 = Math.min(w.ap0, w.passo + SEG); } // só sobraram robôs: o chão corre, para ninguém ficar esperando
}
/** O lugar de cada um na rodada (0 = primeiro; empate divide o lugar). No modo família vale quem caiu menos. */
export function lugares(w) {
  const nota = w.j.map((j, i) => (w.cfg.familia ? -j.quedas : noJogo(j) ? 1e6 : j.saiu)); void DIRS;
  return nota.map((v) => nota.filter((o) => o > v).length);
}
