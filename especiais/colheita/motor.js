// O motor do Trator Comilão: a mesma conta na sala e em todo aparelho. Lugares em milésimos de casa, sempre inteiros; tempo em passos de 50 ms.
import { acaso, cos, sen } from "../ultimo/conta.js?v=54c78d4f9d";
import { FAZENDAS, mapa } from "./fazendas.js?v=54c78d4f9d";

export const PASSO = 50, SEG = 20, U = 1000, DIRS = 32, FACIL = 64; // entrada: 0 parado, 1 a 32 a direção; 64 e 65 desligam e ligam o Fácil
export const MAX = 20, ELO = 1300, CAPAC = 12, CAPAC_FACIL = 9; // carretinhas, a distância entre elas e quantos pés enchem uma
export const PEDIDO = 25 * SEG, VALE = 3, DOBRO = 30 * SEG; // o pedido da feira muda a cada 25 s, vale 3 por carretinha; nos últimos 30 s a entrega vale o dobro
export const VEL = 310, UN = 10, CRESCE = 46; // casa/1000 por passo; a roça conta o tempo de meio em meio segundo e leva 23 s ou mais para voltar
export const PODERES = [{ nome: "Turbo", emoji: "⚡", dura: 6 * SEG }, { nome: "Colheita larga", emoji: "🌀", dura: 8 * SEG }, { nome: "Fila blindada", emoji: "🛡️", dura: 10 * SEG }];
const MIGALHA = 650, NMIG = 46, CHAO = 22 * SEG, TREM = 22 * SEG, CHUVA = 30 * SEG;
export const DX = [], DZ = []; for (let i = 0; i < 64; i++) { DX.push(Math.round(sen((i * 6.283185307179586) / 64) * 1e4) / 1e4); DZ.push(-Math.round(cos((i * 6.283185307179586) / 64) * 1e4) / 1e4); }

/** O prêmio por fila comprida: 5, 10, 15 e 20 carretinhas. */
export const premio = (n) => [0, 4, 12, 24, 40][Math.min(4, Math.floor(n / 5))];
export const pedidoEm = (cfg, k) => { const s = cfg.semente; let t = Math.floor(acaso(s, 90) * 5); for (let i = 1; i <= k; i++) t = (t + 1 + Math.floor(acaso(s, 91, i) * 4)) % 5; return t; }; // nunca repete o de antes
export const pedido = (w, mais = 0) => { const k = Math.floor(w.passo / PEDIDO) + mais, m = w.peds; while (m.length <= k) m.push(m.length ? (m[m.length - 1] + 1 + Math.floor(acaso(w.cfg.semente, 91, m.length) * 4)) % 5 : pedidoEm(w.cfg, 0)); return m[k]; };
export const noFim = (w) => w.cfg.dura > 0 && w.passo >= w.cfg.dura - DOBRO;
export const vale = (w, p) => { const q = pedido(w); let v = premio(p.n); for (const c of p.ca) v += (c & 7) === q ? VALE : 1; return noFim(w) ? v * 2 : v; };
export const madura = (w, c) => w.M.pl[c] >= 0 && w.g[c] <= Math.floor(w.passo / UN);
/** O celeiro i está aberto para este lado? */
export const aberto = (w, i, lado = -1) => { const { M, cfg } = w, c = M.cel[i]; if (cfg.equipes && lado >= 0 && c.lado !== lado) return false; if (!M.F.reveza) return true; const k = Math.floor(w.passo / PEDIDO); return cfg.equipes ? (i >> 1) === k % (M.cel.length >> 1) : i === k % M.cel.length; };
/** O trem: null, ou { avisa } antes de passar, ou { x } com a frente dele. Anda para a direita e, na vez seguinte, para a esquerda. */
export const TREM_LONGO = 13;
export const trem = (w, p = w.passo) => { if (!w.M.F.trem) return null; const t = p % TREM, k = Math.floor(p / TREM), n = w.M.n; if (t < TREM - 15 * SEG) return null; const q = t - (TREM - 15 * SEG), s = k % 2 ? -1 : 1; if (q < 3.5 * SEG) return { avisa: true, s }; const x = (q - 3.5 * SEG) * 0.8 - 1; return x > n + TREM_LONGO + 2 ? null : { x: s > 0 ? x : n - x, s }; };

function carretas(p) { // cada carretinha passa exatamente por onde o trator passou
  const { mi } = p; let x = p.x, z = p.z, i = mi.length - 2, falta = ELO, k = 0; p.cx.length = p.cz.length = p.n;
  while (k < p.n) {
    if (i < 0) { p.cx[k] = x; p.cz[k] = z; k++; continue; } const dx = mi[i] - x, dz = mi[i + 1] - z, d = Math.sqrt(dx * dx + dz * dz);
    if (d >= falta) { x += (dx * falta) / d; z += (dz * falta) / d; p.cx[k] = Math.round(x); p.cz[k] = Math.round(z); k++; falta = ELO; } else { falta -= d; x = mi[i]; z = mi[i + 1]; i -= 2; }
  }
}
export function criar(cfg) {
  const M = mapa(cfg), n = M.n, p = cfg.lados.map((_, i) => {
    const [cx, cz] = M.nas[i], x = cx * U + 500, z = cz * U + 500, a = Math.round((Math.atan2(n / 2 - cx, -(n / 2 - cz)) * 64) / 6.283185307179586); // atan2 só aqui, arredondado para uma de 64 direções
    return { x, z, d: (a + 64) % 64, q: 0, v: 0, n: 0, ca: [], ac: [0, 0, 0, 0, 0], pt: 0, zz: 0, pr: 0, ps: 0, ef: [0, 0, 0], fa: cfg.facil[i] ? 1 : 0, mi: [x, z], cortou: 0, perdeu: 0, entr: 0, maior: 0, roub: 0, pes: 0, rec: 0, cx: [], cz: [] };
  });
  return { cfg, M, passo: 0, g: new Uint16Array(n * n), p, ch: [], it: M.sp.map((_, i) => [-1, (4 + i * 3) * SEG]), peds: [], ev: [], fim: false };
}
/** O que muda, num objeto pequeno: é o que a sala guarda e manda a quem chega. */
const CAMPOS = ["x", "z", "d", "q", "v", "zz", "pr", "ps", "fa", "pt", "cortou", "perdeu", "entr", "maior", "roub", "pes", "rec"], LETRAS = "0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ-_";
export function tirarFoto(w) {
  const u = Math.floor(w.passo / UN); let g = ""; for (let i = 0, z = 0; i <= w.g.length; i++) { const v = i < w.g.length ? Math.max(0, w.g[i] - u) : -1; if (v === 0) { z++; continue; } if (z) { g += z > 3 ? `(${z})` : "0".repeat(z); z = 0; } if (v > 0) g += LETRAS[Math.min(63, v)]; }
  return { p: w.passo, g, j: w.p.map((p) => [CAMPOS.map((c) => p[c]), p.ca.map((c) => LETRAS[c]).join(""), p.ac.slice(), p.ef.slice(), p.mi.map((v, i) => (i < 2 ? v : v - p.mi[i - 2]))]), c: w.ch.flat(), i: w.it.flat(), f: w.fim ? 1 : 0 };
}
export function daFoto(cfg, f) {
  const w = criar(cfg), u = Math.floor(f.p / UN); w.passo = f.p; w.fim = !!f.f; let k = 0; for (let i = 0; i < f.g.length; i++) { if (f.g[i] === "(") { const q = f.g.indexOf(")", i), n = Number(f.g.slice(i + 1, q)); w.g.fill(u, k, k + n); k += n; i = q; } else w.g[k++] = u + LETRAS.indexOf(f.g[i]); }
  f.j.forEach(([c, ca, ac, ef, mi], i) => { const p = w.p[i]; CAMPOS.forEach((n, q) => { p[n] = c[q]; }); p.ca = [...ca].map((l) => LETRAS.indexOf(l)); p.n = p.ca.length; p.ac = [...ac]; p.ef = [...ef]; p.mi = [...mi]; for (let q = 2; q < mi.length; q++) p.mi[q] += p.mi[q - 2]; carretas(p); });
  w.ch = []; for (let i = 0; i < f.c.length; i += 5) w.ch.push(f.c.slice(i, i + 5)); w.it = []; for (let i = 0; i < f.i.length; i += 2) w.it.push(f.i.slice(i, i + 2)); return w;
}
export const clonar = (w) => ({ ...w, g: w.g.slice(), p: w.p.map((p) => ({ ...p, ca: p.ca.slice(), ac: p.ac.slice(), ef: p.ef.slice(), mi: p.mi.slice(), cx: p.cx.slice(), cz: p.cz.slice() })), ch: w.ch.slice(), it: w.it.map((q) => q.slice()), ev: [] });
/** Um número que só é igual se a partida for igual. */
export function resumo(w) { let h = w.passo; const u = Math.floor(w.passo / UN), m = (v) => { h = Math.imul(h ^ v, 0x01000193) + 0x9e37; }; for (const p of w.p) { m(p.x); m(p.z); m(p.d); m(p.pt); m(p.n); m(p.ps); for (const c of p.ca) m(c); for (const c of p.ac) m(c); } for (let i = 0; i < w.g.length; i++) if (w.g[i] > u) m(w.g[i] * 7 + i); for (const c of w.ch) { m(c[0]); m(c[1]); } for (const i of w.it) m(i[0] * 99 + i[1]); return h >>> 0; }

const RAIO = 420;
const tranca = (M, x, z) => { const n = M.n * U; if (x < RAIO || z < RAIO || x > n - RAIO || z > n - RAIO) return true; for (const a of [-RAIO, RAIO]) for (const b of [-RAIO, RAIO]) if (M.so[Math.floor((z + b) / U) * M.n + Math.floor((x + a) / U)]) return true; return false; };

/** Solta no chão as carretinhas de k para trás. Qualquer um pega. */
function soltar(w, j, k) {
  const p = w.p[j], quantas = p.n - k; for (let i = k; i < p.n; i++) { if (w.ch.length >= 110) w.ch.shift(); w.ch.push([p.cx[i], p.cz[i], p.ca[i] & 7, j, w.passo + CHAO]); }
  p.ca.length = p.n = k; p.cx.length = p.cz.length = k; p.perdeu += quantas; return quantas;
}
function tranco(p, passo, dura = 5) { p.zz = dura; p.v = 0; p.ps = passo + 24; } // recua um pouquinho e, por um instante, passa por todos: ninguém fica preso
function engatar(w, i, cod) { const p = w.p[i]; p.ca.push(cod); p.n++; w.ev.push({ t: "engata", i, n: p.n, c: cod & 7 }); }

/** Um passo. `entradas`: [[quem, direção]]. */
export function andar(w, entradas) {
  const p0 = ++w.passo, { M, cfg } = w, n = M.n, un = Math.floor(p0 / UN); w.ev = [];
  if (entradas) for (const [i, c] of entradas) { const p = w.p[i]; if (!p) continue; if (c >= FACIL) p.fa = c - FACIL; else p.q = c; }
  if (p0 % PEDIDO === 0) w.ev.push({ t: "pedido", c: pedido(w), i: -1 }); if (cfg.dura && p0 === cfg.dura - DOBRO) w.ev.push({ t: "dobro", i: -1 });
  if (M.F.chuva && p0 % CHUVA === 0) { w.ev.push({ t: "chuva", i: -1 }); for (let c = 0; c < w.g.length; c++) if (w.g[c] > un + 2) w.g[c] = Math.min(w.g[c], un + 2 + Math.floor(acaso(cfg.semente, c, p0) * 8)); }
  if (cfg.poderes) for (const [k, it] of w.it.entries()) if (it[0] < 0 && p0 >= it[1]) { it[0] = Math.floor(acaso(cfg.semente, 40 + k, p0) * 3); w.ev.push({ t: "nasce", k, i: -1 }); }
  if (w.ch.length && w.ch[0][4] <= p0) w.ch = w.ch.filter((c) => c[4] > p0);

  for (let o = 0; o < w.p.length; o++) { // a vez de começar roda, para ninguém ter vantagem
    const i = (o + p0) % w.p.length, p = w.p[i]; let v;
    if (p.zz > 0) { p.zz--; v = -170; } else {
      if (p.q) { let d = ((p.q - 1) * 2 - p.d + 96) % 64 - 32; d = d > 5 ? 5 : d < -5 ? -5 : d; p.d = (p.d + d + 64) % 64; p.v = Math.min(100, p.v + 20); } else p.v = Math.max(0, p.v - 25);
      v = (VEL * p.v * (100 - p.n)) / 10000; if (p.ef[0] > p0) v *= 1.45; else if (M.la[Math.floor(p.z / U) * n + Math.floor(p.x / U)]) v *= 0.62;
    }
    if (v) {
      const nx = Math.round(p.x + DX[p.d] * v), nz = Math.round(p.z + DZ[p.d] * v); let foi = false; // bateu de lado: escorrega
      if (nx !== p.x && !tranca(M, nx, p.z)) { p.x = nx; foi = true; } if (nz !== p.z && !tranca(M, p.x, nz)) { p.z = nz; foi = true; }
      if (foi) { const m = p.mi, k = m.length, dx = p.x - m[k - 2], dz = p.z - m[k - 1]; if (dx * dx + dz * dz >= MIGALHA * MIGALHA) { m.push(p.x, p.z); if (m.length > NMIG * 2) m.splice(0, 2); } carretas(p); }
    }
    // colher: as casas maduras debaixo da boca do trator
    if (p.n < MAX && p.v > 0 && !p.zz) {
      const r = p.ef[1] > p0 ? 1950 : 1180, bx = p.x + DX[p.d] * 550, bz = p.z + DZ[p.d] * 550, x0 = Math.max(0, Math.floor((bx - r) / U)), x1 = Math.min(n - 1, Math.floor((bx + r) / U)), z0 = Math.max(0, Math.floor((bz - r) / U)), z1 = Math.min(n - 1, Math.floor((bz + r) / U)); let cortou = 0;
      for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) { const c = z * n + x; if (M.pl[c] < 0 || w.g[c] > un) continue; const dx = x * U + 500 - bx, dz = z * U + 500 - bz; if (dx * dx + dz * dz > r * r) continue; w.g[c] = un + CRESCE + Math.floor(acaso(cfg.semente, c, p0) * 14); p.ac[M.pl[c]] += M.la[c] ? 2 : 1; p.pes++; cortou++; }
      if (cortou) { w.ev.push({ t: "corta", i, q: cortou }); const cabe = p.fa ? CAPAC_FACIL : CAPAC; if (p.ac[0] + p.ac[1] + p.ac[2] + p.ac[3] + p.ac[4] >= cabe) { let m = 0; for (let k = 1; k < 5; k++) if (p.ac[k] > p.ac[m]) m = k; engatar(w, i, m); p.ac = [0, 0, 0, 0, 0]; carretas(p); } }
    }
    // a carga solta no chão
    if (w.ch.length && p.n < MAX && !p.zz) { let pegou = false; for (let k = w.ch.length - 1; k >= 0 && p.n < MAX; k--) { const c = w.ch[k], dx = c[0] - p.x, dz = c[1] - p.z; if (dx * dx + dz * dz < 1.21e6) { w.ch.splice(k, 1); const meu = c[3] === i; if (meu) p.rec++; else p.roub++; engatar(w, i, c[2] | (meu ? 0 : 8)); pegou = true; } } if (pegou) carretas(p); }
    if (cfg.poderes) for (const [k, it] of w.it.entries()) if (it[0] >= 0) { const dx = M.sp[k][0] * U + 500 - p.x, dz = M.sp[k][1] * U + 500 - p.z; if (dx * dx + dz * dz < 1.5e6) { p.ef[it[0]] = p0 + PODERES[it[0]].dura; w.ev.push({ t: "poder", i, k: it[0] }); it[0] = -1; it[1] = p0 + 14 * SEG; } }
    // entregar: basta encostar no celeiro
    if (p.n) for (const [k, c] of M.cel.entries()) { const dx = c.x * U - p.x, dz = c.z * U - p.z; if (dx * dx + dz * dz < 1.09e7 && aberto(w, k, cfg.lados[i])) {
      const q = pedido(w), pts = vale(w, p); w.ev.push({ t: "entrega", i, k, n: p.n, pts, ped: p.ca.filter((a) => (a & 7) === q).length, ca: p.ca.slice(), cx: p.cx.slice(), cz: p.cz.slice() }); p.pt += pts; p.entr++; p.maior = Math.max(p.maior, p.n); p.ca = []; p.n = 0; p.cx = []; p.cz = []; p.pr = p0 + 30; break;
    } }
  }
  // as batidas: a fila menor corta a maior (cai no máximo a metade de trás); quem tem a maior e bate perde a ponta da própria
  for (let o = 0; o < w.p.length; o++) {
    const i = (o + p0) % w.p.length, p = w.p[i]; if (p.ps > p0 || p.zz) continue;
    for (let j = 0; j < w.p.length; j++) {
      const a = w.p[j]; if (j === i || cfg.lados[i] === cfg.lados[j] || a.ps > p0) continue; let dx = a.x - p.x, dz = a.z - p.z;
      if (dx * dx + dz * dz < 9e5) { if (j > i || a.zz) { w.ev.push({ t: "bum", i, j }); tranco(p, p0); if (!a.zz) tranco(a, p0); } break; }
      if (dx * dx + dz * dz > 9.5e8) continue; let k = -1; for (let q = 0; q < a.n; q++) { dx = a.cx[q] - p.x; dz = a.cz[q] - p.z; if (dx * dx + dz * dz < 8.1e5) { k = q; break; } } if (k < 0) continue;
      if (p.n < a.n && a.pr <= p0 && a.ef[2] <= p0) { const de = Math.max(k, a.fa ? a.n - 2 : a.n >> 1), q = soltar(w, j, de); a.pr = p0 + 120; p.cortou += q; w.ev.push({ t: "cortou", i, j, q }); }
      else if (p.n > a.n && p.pr <= p0 && p.ef[2] <= p0) { const q = soltar(w, i, p.fa ? Math.max(0, p.n - 1) : p.n - Math.ceil(p.n / 3)); p.pr = p0 + 60; w.ev.push({ t: "perdeu", i, j, q }); tranco(p, p0); }
      else { w.ev.push({ t: "quica", i, j }); tranco(p, p0, 4); }
      break;
    }
  }
  const tr = trem(w); if (tr) { if (tr.avisa) { if (!trem(w, p0 - 1)) w.ev.push({ t: "apito", i: -1 }); } else {
    const a = (tr.s > 0 ? tr.x - TREM_LONGO : tr.x) * U, b = (tr.s > 0 ? tr.x : tr.x + TREM_LONGO) * U, m = (n / 2) * U, pega = (x, z) => x > a - 300 && x < b + 300 && Math.abs(z - m) < 1250;
    for (const [i, p] of w.p.entries()) {
      if (pega(p.x, p.z) && !p.zz) { const de = p.n - (p.fa ? Math.min(1, p.n) : Math.ceil(p.n / 3)), q = p.pr > p0 ? 0 : soltar(w, i, de); p.pr = p0 + 60; p.z = p.z < m ? Math.round(m - 1700) : Math.round(m + 1700); p.mi.push(p.x, p.z); p.zz = 3; p.v = 0; p.ps = p0 + 24; carretas(p); w.ev.push({ t: "trem", i, q }); }
      else if (p.pr <= p0) for (let k = 0; k < p.n; k++) if (pega(p.cx[k], p.cz[k])) { if (p.ef[2] > p0) break; const q = soltar(w, i, p.fa ? Math.max(k, p.n - 2) : k); p.pr = p0 + 60; w.ev.push({ t: "trem", i, q }); break; }
    } } }
  if ((cfg.dura && p0 >= cfg.dura) || (cfg.meta && pontosDe(w).some((v) => v >= cfg.meta))) { w.fim = true; w.ev.push({ t: "fim", i: -1 }); }
}
/** Os pontos de cada lado: da pessoa ou da soma da equipe. */
export const pontosDe = (w) => (w.cfg.equipes ? [0, 1].map((t) => w.p.reduce((s, p, i) => s + (w.cfg.lados[i] === t ? p.pt : 0), 0)) : w.p.map((p) => p.pt));
export { FAZENDAS };
