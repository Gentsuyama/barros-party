// A conta da Guerra de Piões. A mesma fita de impulsos dá sempre a mesma arena, em qualquer aparelho: só + - * / e raiz, tudo arredondado a cada passo.
import { acaso, cos, DT, SEG, seg, sen } from "../ultimo/conta.js?v=76cacd76d3";
import { ARENAS } from "./arenas.js?v=76cacd76d3";
import { PIOES } from "./pioes.js?v=76cacd76d3";

export const VOLTAS = 128, FORCAS = 32; // o impulso é um número só: direção (0 a 127) vezes 32, mais a força (1 a 31)
export const DX = [], DZ = []; for (let i = 0; i < VOLTAS; i++) { const a = (i * 6.283185307179586) / VOLTAS; DX.push(ar(cos(a))); DZ.push(ar(sen(a))); }
export const juntar = (a, f) => a * FORCAS + f;
export const FORA = 0, GIRANDO = 1, GUDE = 2, CAINDO = 3, TOMBADO = 4; // como está cada um
export const ANEIS = [1, 0.86, 0.72, 0.58, 0.45], AVISO = seg(2.5), RECARGA = 17, FIM_NORMAL = seg(60), MAX_NIVEL = 4, CREDITO = seg(4), CEDO = seg(6), LONGA = [78, 20], LONGA_CALMO = [110, 22], FAMILIA_LONGA = seg(120); // LONGA: na partida com vidas, quando cai o primeiro anel e de quanto em quanto caem os outros
export function ar(v) { return Math.round(v * 1e4) / 1e4; }
export const raioDaArena = (n) => 6.4 + 0.38 * Math.min(16, n);

/** As normais dos polígonos, uma vez só. */
const LADOS = {}; for (const n of [4, 6, 8]) LADOS[n] = Array.from({ length: n }, (_, k) => { const a = ((k + 0.5) * 6.283185307179586) / n; return [ar(cos(a)), ar(sen(a))]; });
/** A que distância do meio está o ponto, na forma da arena: a borda é onde isto vale R. */
export function longe(A, x, z) { if (!A.lados) return Math.sqrt(x * x + z * z); let m = 0; for (const [a, b] of LADOS[A.lados]) { const d = a * x + b * z; if (d > m) m = d; } return m; }
export const raioAgora = (w) => w.R * ANEIS[w.an];
/** Onde ficam as molas. */
export function pinos(w) { if (!w.A.pinos) return []; if (!w.pin) w.pin = Array.from({ length: w.A.pinos }, (_, k) => { const a = (k * 6.283185307179586) / w.A.pinos + 0.3, d = w.R * 0.36; return [ar(cos(a) * d), ar(sen(a) * d)]; }); return w.pin; }
export const RP = 0.45;

export const peso = (j) => (j.vivo === GUDE ? 0.3 : PIOES[j.k].peso * (1 + 0.2 * j.n));
export const raio = (j) => (j.vivo === GUDE || j.era === GUDE ? 0.32 : PIOES[j.k].r * (1 + 0.12 * j.n));

/** A partida longa: com vidas, ou de uma vida só sem ser no Campeonato (mata). */
/** Uma vida só: até AQUECE ninguém sai de vez; e, para a partida durar, mesa maior, pião que escorrega menos, pancada e gasto de giro menores. */
export const AQUECE = seg(20), UMA = { mesa: 1.5, ader: 1.6, batida: 0.5, voo: 0.2, gasto: 0.4 };
/** Até este passo, quem cai é relançado sem perder nada. */
const cedoDe = (w) => (w.cfg.mata ? AQUECE : CEDO);
const longa = (cfg) => cfg.vidas > 1 || !!cfg.mata;
/** cfg: { arena, semente, n, pioes[], gente[], facil[], familia, calmo, lugar[], vidas (1 se faltar) } */
export function criar(cfg) {
  const A = ARENAS[cfg.arena], R = ar((cfg.mata ? UMA.mesa : longa(cfg) ? 1.2 : 1) *raioDaArena(cfg.n) * (A.lados === 4 ? 0.9 : 1)), [a1, a2] = longa(cfg) ? (cfg.calmo ? LONGA_CALMO : LONGA) : cfg.calmo ? [65, 10] : [24, 7], t1 = seg(a1), t2 = seg(a2);
  const w = { cfg, A, R, passo: 0, an: 0, q: cfg.familia ? [] : [0, t1, t1 + t2, t1 + 2 * t2, t1 + 3 * t2], ti: [0, 0], fi: [], pressa: 0, fimEm: 0, fim: 0, j: [], ev: [], pin: null };
  const vira = acaso(cfg.semente, 800, 0, 0) * 6.283185307179586; // a roda da largada cai cada vez num ângulo: nenhum lugar é melhor
  for (let i = 0; i < cfg.n; i++) { const a = (cfg.lugar[i] * 6.283185307179586) / cfg.n + vira, d = R * 0.7; w.j.push({ k: cfg.pioes[i], x: ar(cos(a) * d), z: ar(sen(a) * d), y: 0, vx: 0, vz: 0, vy: 0, g: 100, n: 0, vivo: GIRANDO, era: GIRANDO, rec: 0, fila: 0, por: -1, porEm: -9999, saiu: 0, ate: 0, der: 0, quedas: 0, tr: 0, prot: 0, sal: cfg.facil[i] ? 1 : 0, rev: 0, vidas: cfg.vidas ?? 1 }); }
  const nf = 2 + Math.floor(cfg.n / 4); for (let k = 0; k < nf; k++) { w.fi.push([0, 0, 0, 0]); novaFieira(w, k, seg(1.5) * k); }
  return w;
}
/** Um lugar bom do chão, longe da borda, do buraco e das molas. */
function lugarLivre(w, a, b) {
  const R = raioAgora(w), d0 = w.A.buraco ? w.A.buraco * w.R + 0.9 : 0.6; let x = 0, z = 0;
  for (let t = 0; t < 8; t++) { const g = acaso(w.cfg.semente, a, b, t) * 6.283185307179586, d = d0 + (R * 0.82 - d0) * Math.sqrt(acaso(w.cfg.semente, a + 50, b, t)); x = ar(cos(g) * d); z = ar(sen(g) * d); if (!pinos(w).some((p) => (p[0] - x) * (p[0] - x) + (p[1] - z) * (p[1] - z) < 1.2)) break; }
  return [x, z];
}
/** Fieira: [x, z, passo em que aparece, quantas já saíram neste lugar]. */
function novaFieira(w, k, espera) { const f = w.fi[k], [x, z] = lugarLivre(w, 900 + k, f[3]); w.fi[k] = [x, z, w.passo + espera, f[3] + 1]; }

const CAMPOS = ["k", "x", "z", "y", "vx", "vz", "vy", "g", "n", "vivo", "era", "rec", "fila", "por", "porEm", "saiu", "ate", "der", "quedas", "tr", "prot", "sal", "rev", "vidas"];
export const tirarFoto = (w) => JSON.stringify([w.passo, w.an, w.q, w.ti, w.fi, w.pressa, w.fimEm, w.fim, w.j.map((j) => CAMPOS.map((c) => j[c]))]);
export function daFoto(cfg, t) { const w = criar(cfg), v = JSON.parse(t); [w.passo, w.an, w.q, w.ti, w.fi, w.pressa, w.fimEm, w.fim] = v; v[8].forEach((l, i) => CAMPOS.forEach((c, k) => { w.j[i][c] = l[k]; })); return w; }
export const clonar = (w) => ({ ...w, q: [...w.q], ti: [...w.ti], fi: w.fi.map((f) => [...f]), j: w.j.map((j) => ({ ...j })), ev: [] });
/** Um número que resume a arena: se o do aparelho for diferente do da sala, ele pede a foto. */
export function resumo(w) { let h = w.passo * 31 + w.an; for (const j of w.j) for (const v of [j.x, j.z, j.vx, j.vz, j.g, j.vivo, j.n]) h = (Math.imul(h, 16777619) ^ Math.round(v * 1e4)) | 0; return h; }

const avisa = (w, t, i, mais) => w.ev.push({ t, i, ...mais });
export const podeAgir = (j) => j.vivo === GIRANDO || j.vivo === GUDE;
function lancar(w, i, c) {
  const j = w.j[i], a = Math.floor(c / FORCAS), f = (c % FORCAS) / (FORCAS - 1), P = PIOES[j.k], v = (j.vivo === GUDE ? 9 : P.forca * (1 - 0.035 * j.n) * (j.g < 25 ? 0.85 : 1)) * w.A.impulso * (0.3 + 0.7 * f);
  j.vx = j.vx * 0.35 + DX[a] * v; j.vz = j.vz * 0.35 + DZ[a] * v; j.rec = w.passo + RECARGA; j.fila = 0; if (j.vivo === GIRANDO) j.g -= 0.4 + 1.1 * f; avisa(w, "vai", i, { f });
}
/** Um passo. impulsos: [[quem, código], ...] */
export function andar(w, impulsos) {
  w.passo++; w.ev = []; const { A, cfg } = w;
  if (impulsos) for (const [i, c] of impulsos) if (podeAgir(w.j[i]) && !w.fimEm) w.j[i].fila = c;
  for (let i = 0; i < w.j.length; i++) { const j = w.j[i]; if (j.fila && podeAgir(j) && w.passo >= j.rec && !w.fimEm) lancar(w, i, j.fila); }
  if (A.inclina) { let sx = 0, sz = 0; for (const j of w.j) if (podeAgir(j)) { const m = peso(j); sx += m * j.x; sz += m * j.z; } const lim = (v) => (v > 0.26 ? 0.26 : v < -0.26 ? -0.26 : v), k = 0.09 / Math.sqrt(cfg.n * 8); w.ti = [ar(w.ti[0] + (lim(sx * k) - w.ti[0]) * 0.05), ar(w.ti[1] + (lim(sz * k) - w.ti[1]) * 0.05)]; }
  for (let i = 0; i < w.j.length; i++) mexer(w, i);
  trombar(w); if (A.pinos) molas(w);
  for (let i = 0; i < w.j.length; i++) chao(w, i);
  if (cfg.mata && w.passo === AQUECE) { for (const j of w.j) if (j.vivo === GIRANDO) j.g = 100; avisa(w, "valendo", -1); }
  catar(w); aneis(w); acabou(w);
  for (const j of w.j) { j.x = ar(j.x); j.z = ar(j.z); j.y = ar(j.y); j.vx = ar(j.vx); j.vz = ar(j.vz); j.vy = ar(j.vy); j.g = ar(j.g); }
}
function mexer(w, i) {
  const j = w.j[i], { A } = w;
  if (j.vivo === FORA) return; if (j.vivo === CAINDO) { j.vy -= 16 * DT; j.y += j.vy * DT; j.x += j.vx * DT; j.z += j.vz * DT; if (w.passo >= j.ate) voltar(w, i); return; }
  if (j.vivo === TOMBADO) { j.vx *= 0.9; j.vz *= 0.9; j.x += j.vx * DT; j.z += j.vz * DT; if (w.passo >= j.ate) voltar(w, i); return; }
  const at = A.at * (j.vivo === GUDE ? 1.1 : PIOES[j.k].ader) * (w.fimEm ? 3 : 1) * (w.cfg.mata ? UMA.ader : 1); let ax = 0, az = 0, fx = 0, fz = 0;
  if (A.puxa) { ax = -A.puxa * j.x; az = -A.puxa * j.z; } if (A.inclina) { ax += w.ti[0] * 4.5; az += w.ti[1] * 4.5; } if (A.gira) { fx = -A.gira * j.z; fz = A.gira * j.x; } if (w.fimEm) ax = az = fx = fz = 0;
  j.vx += ((fx - j.vx) * at + ax) * DT; j.vz += ((fz - j.vz) * at + az) * DT; const v = Math.sqrt(j.vx * j.vx + j.vz * j.vz); if (v > 17) { j.vx *= 17 / v; j.vz *= 17 / v; }
  if (j.vivo === GIRANDO && !w.fimEm) { const ult = w.q[4] ?? 1e9; j.g -= PIOES[j.k].gasto * (w.cfg.mata ? UMA.gasto : 1) * (w.cfg.facil[i] ? 0.6 : 1) * (w.pressa ? 2 : 1) * (w.passo > ult ? 1 + (w.passo - ult) / 90 : 1) * DT; }
}
function trombar(w) {
  for (let s = 0; s < 2; s++) {
    for (const j of w.j) if (podeAgir(j)) { j.x += j.vx * DT * 0.5; j.z += j.vz * DT * 0.5; }
    for (let i = 0; i < w.j.length; i++) { const a = w.j[i]; if (!podeAgir(a) || a.prot > w.passo) continue;
      for (let k = i + 1; k < w.j.length; k++) { const b = w.j[k]; if (!podeAgir(b) || b.prot > w.passo) continue;
        const dx = b.x - a.x, dz = b.z - a.z, rr = raio(a) + raio(b), d2 = dx * dx + dz * dz; if (d2 >= rr * rr) continue;
        const d = Math.sqrt(d2) || 0.001, nx = d2 ? dx / d : 1, nz = d2 ? dz / d : 0, ma = peso(a), mb = peso(b), so = (rr - d) / (ma + mb); a.x -= nx * so * mb; a.z -= nz * so * mb; b.x += nx * so * ma; b.z += nz * so * ma;
        const va = a.vx * nx + a.vz * nz, vb = -(b.vx * nx + b.vz * nz), rel = va + vb; if (rel > 0) pancada(w, i, k, nx, nz, va, vb, rel, ma, mb);
      } }
  }
}
/** Nos primeiros segundos ninguém voa longe: dá tempo de achar o próprio pião. Na partida com vidas, as pancadas crescem até os 40 s. */
const aquece = (w) => w.cfg.mata ? Math.max(0.15, Math.min(1, 0.15 + (0.85 * (w.passo - AQUECE)) / seg(40))) : longa(w.cfg) ? Math.min(1, 0.15 + 0.85 * w.passo / seg(40)) : (w.passo >= seg(8) ? 1 : 0.15 + (0.85 * w.passo) / seg(8));
function pancada(w, i, k, nx, nz, va, vb, rel, ma, mb) {
  const a = w.j[i], b = w.j[k], J = ((1.1 + 0.38 * aquece(w)) * rel * (w.cfg.mata ? UMA.batida : 1)) / (1 / ma + 1 / mb); a.vx -= (J / ma) * nx; a.vz -= (J / ma) * nz; b.vx += (J / mb) * nx; b.vz += (J / mb) * nz; if (rel < 2 || w.fimEm) return;
  // Quem vinha mais depressa é quem bate: velocidade é força.
  const ai = va >= vb ? i : k, vi = va >= vb ? k : i, sinal = va >= vb ? 1 : -1, A = w.j[ai], V = w.j[vi], mA = va >= vb ? ma : mb, mV = va >= vb ? mb : ma, clara = Math.min(va, vb) < 0.55 * Math.max(va, vb), razao = Math.sqrt(mA / mV), forte = rel > 14 ? 14 : rel;
  // Quem está com pouco giro voa mais longe.
  const q = (w.cfg.mata ? UMA.voo : longa(w.cfg) ? 0.6 : 1) * aquece(w) * forte * razao * (V.vivo === GIRANDO ? 0.06 + 0.42 * (1 - V.g / 100) : 0.2) * (w.cfg.facil[vi] ? 0.6 : 1); V.vx += q * nx * sinal; V.vz += q * nz * sinal; A.vx -= q * 0.12 * nx * sinal; A.vz -= q * 0.12 * nz * sinal;
  if (rel > 3) { V.por = ai; V.porEm = w.passo; } if (rel > 3 && !clara) { A.por = vi; A.porEm = w.passo; }
  if (A.vivo === GIRANDO && V.vivo === GIRANDO && rel > 3.5) { let d = (forte - 3.5) * 2.2; if (d > 20) d = 20; if (clara) { V.g -= d * razao * (w.cfg.facil[vi] ? 0.6 : 1); A.g += d * 0.75; if (A.g > 100) A.g = 100; A.tr++; } else { A.g -= d * 0.3; V.g -= d * 0.3; } }
  avisa(w, "bate", vi, { por: ai, f: ar(rel), x: ar(a.x + nx * raio(a)), z: ar(a.z + nz * raio(a)), clara: clara && rel > 3.5 && A.vivo === GIRANDO && V.vivo === GIRANDO });
}
function molas(w) {
  const R = raioAgora(w); for (const [m, [px, pz]] of pinos(w).entries()) if (longe(w.A, px, pz) < R) for (let i = 0; i < w.j.length; i++) {
    const j = w.j[i]; if (!podeAgir(j)) continue; const dx = j.x - px, dz = j.z - pz, rr = RP + raio(j), d2 = dx * dx + dz * dz; if (d2 >= rr * rr) continue; const d = Math.sqrt(d2) || 0.001, nx = dx / d, nz = dz / d, v = j.vx * nx + j.vz * nz; j.x = px + nx * rr; j.z = pz + nz * rr;
    if (v < 0) { const sai = Math.max(5.5, Math.min(11, -v * 1.15)) * (0.5 + 0.5 * aquece(w)) / Math.sqrt(peso(j)); j.vx += (sai - v) * nx; j.vz += (sai - v) * nz; avisa(w, "mola", i, { x: px, z: pz, m }); }
  }
}
function chao(w, i) {
  const j = w.j[i]; if (!podeAgir(j)) return; const d = longe(w.A, j.x, j.z), fora = d > raioAgora(w) || (w.A.buraco && d < w.A.buraco * w.R);
  if (fora) { if (w.fimEm) { j.vx = j.vz = 0; const f = (raioAgora(w) - 0.1) / (d || 1); if (d > raioAgora(w)) { j.x *= f; j.z *= f; } return; } sair(w, i, CAINDO); } else if (j.vivo === GIRANDO && j.g <= 0 && !w.fimEm) { j.g = 0; sair(w, i, TOMBADO); }
}
function sair(w, i, como) {
  const j = w.j[i], por = w.passo - j.porEm < CREDITO && j.por !== i ? j.por : -1; j.era = j.vivo; j.vivo = como; j.vy = 1.5; j.ate = w.passo + (como === CAINDO ? 26 : 36); j.fila = 0;
  if (j.era === GUDE) return avisa(w, "gudecaiu", i);
  j.quedas++; j.saiu = w.passo; if (!w.cfg.familia && !j.sal && w.passo > cedoDe(w) && j.vidas > 0) j.vidas--; const m = por >= 0 ? w.j[por] : null; let vida = 0;
  if (m) { if (m.vivo === GIRANDO) { m.der++; if (m.n < MAX_NIVEL) m.n++; m.g = Math.min(100, m.g + 35); if (w.cfg.vidas > 1 && w.an < 4 && m.vidas < w.cfg.vidas) { m.vidas++; vida = 1; } avisa(w, "cresceu", por, { n: m.n }); } else if (m.rev < 2) { m.der++; m.rev++; } }
  avisa(w, como === CAINDO ? "caiu" : "parou", i, { por, vida, x: ar(j.x), z: ar(j.z) });
}
function voltar(w, i) {
  const j = w.j[i], cedo = j.saiu <= cedoDe(w), salvo = j.era === GIRANDO && (j.sal || cedo) && !w.cfg.familia, resta = j.era === GIRANDO && !w.cfg.familia && j.vidas > 0 && !salvo;
  if (j.era === GIRANDO && !salvo && !resta && !w.cfg.familia && !w.cfg.gente[i]) { j.vivo = FORA; return; }
  const p = lugarLivre(w, 700 + i, w.passo); j.x = p[0]; j.z = p[1]; j.y = 0; j.vx = j.vz = j.vy = 0; j.por = -1; j.porEm = -9999; j.prot = w.passo + seg(resta ? 2 : 1.5); j.rec = w.passo + 6;
  if (j.era === GIRANDO && (salvo || resta || w.cfg.familia)) { j.vivo = GIRANDO; j.g = Math.max(j.g, 70); j.n = Math.max(0, j.n - 1); if (salvo) { if (!cedo) j.sal = 0; j.saiu = 0; } avisa(w, "volta", i, { salvo: !!salvo }); } else { j.vivo = j.era = GUDE; avisa(w, "gude", i); }
}
function catar(w) {
  const acabaram = w.q.length && w.passo > w.q[4]; const R = raioAgora(w);
  for (let k = 0; k < w.fi.length; k++) { const f = w.fi[k]; if (f[2] > w.passo || f[2] < 0) continue; if (longe(w.A, f[0], f[1]) > R - 0.2) { if (acabaram) f[2] = -1; else novaFieira(w, k, seg(1)); continue; }
    for (let i = 0; i < w.j.length; i++) { const j = w.j[i]; if (j.vivo !== GIRANDO) continue; const dx = j.x - f[0], dz = j.z - f[1], r = raio(j) + 0.42; if (dx * dx + dz * dz > r * r) continue; j.g = Math.min(100, j.g + 28); avisa(w, "fieira", i, { x: f[0], z: f[1] }); if (acabaram) f[2] = -1; else novaFieira(w, k, seg(4)); break; } }
}
/** Quando cai o último anel, na partida com vidas, começa a morte súbita: ninguém volta mais. */
function aneis(w) { while (w.an < 4 && w.q.length && w.passo >= w.q[w.an + 1]) { w.an++; avisa(w, "anel", -1, { n: w.an }); if (w.an === 4 && w.cfg.vidas > 1) { for (const j of w.j) { j.sal = 0; if (j.vidas > 1) j.vidas = 1; } avisa(w, "subita", -1); } } }
function acabou(w) {
  if (w.fimEm) { if (w.passo >= w.fimEm) w.fim = 1; return; }
  if (w.cfg.familia) { if (w.passo >= (w.cfg.vidas > 1 ? FAMILIA_LONGA : seg(w.cfg.calmo ? 75 : 50))) { w.fimEm = w.passo + seg(2); avisa(w, "venceu", -1); } return; }
  let vivos = 0, gente = 0; w.j.forEach((j, i) => { const conta = j.vivo === GIRANDO || devolve(j); if (conta) { vivos++; if (w.cfg.gente[i]) gente++; } });
  if (vivos <= 1 || (!w.cfg.calmo && w.passo >= (longa(w.cfg) ? w.q[4] + seg(26) : FIM_NORMAL - seg(2)))) { w.fimEm = w.passo + seg(2); avisa(w, "venceu", -1); }
  else if (!gente && !w.pressa) { w.pressa = 1; let t = w.passo + seg(2); for (let k = w.an + 1; k < 5; k++) { w.q[k] = Math.min(w.q[k], t); t += seg(1.5); } } // só sobraram robôs: o chão corre
}
/** Caiu, mas volta (não valeu, ou ainda tem vida): continua na disputa. */
export const devolve = (j) => j.era === GIRANDO && (j.sal > 0 || j.saiu <= CEDO || j.vidas > 0) && (j.vivo === CAINDO || j.vivo === TOMBADO);
/** A nota de cada um na rodada e o lugar (0 = primeiro; empate divide). */
export const nota = (w, i) => { const j = w.j[i]; return w.cfg.familia ? j.der - j.quedas : j.vivo === GIRANDO || devolve(j) ? 1e6 + j.vidas * 1e3 + j.g : j.saiu; };
export function lugares(w) { const n = w.j.map((_, i) => nota(w, i)); return n.map((v) => n.filter((o) => o > v).length); }
