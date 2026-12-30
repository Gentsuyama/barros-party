// O motor da Mamãe Pata: passos fixos, a mesma conta na sala e em cada aparelho. Pela rede só passam o dedo e o Quá de cada um.
// Ninguém se machuca: o pior que acontece é um susto, e o patinho assustado se solta da fila e espera alguém buscar. Sem relógio, sem Math.random, sem tela.
import { DX, DZ, DT, FACIL, QUA, raiz, seg, sorte } from "./conta.js?v=54c78d4f9d";
import { folga, NINHAO, NINHO, ninhos, planta, rumo, segura } from "./lagos.js?v=54c78d4f9d";

export const VEL = 4.5, FILA = 0.66, ESPERA_QUA = seg(4), NIVEL = [6, 15, 30, 50]; // patinhos no ninho para cada bônus
export const BONUS = ["Os patinhos veem você de mais longe!", "Você nada mais depressa!", "Seu Quá chega mais longe!", "Fila corajosa: só metade se assusta!"];
/** O que um patinho está fazendo. */
export const VAGO = 0, OVO = 1, SOLTO = 2, NA_FILA = 3, SUSTO = 4;
export const JACARE = 0, REDEMOINHO = 1, GAIVOTA = 2;
const E = 512, CM = ["x", "z", "vx", "vz", "fx", "fz", "hx", "hz"], IM = ["c", "fa", "qu", "to", "pr", "par", "ni", "en", "ju", "pe", "mf", "dou", "nt", "nx", "nz", "col"], CP = ["x", "z", "vx", "vz", "ax", "az"], IP = ["e", "d", "t", "o", "ch", "ct"], CH = ["x", "z", "cx", "cz", "fx", "fz"], IH = ["t", "e", "tt", "a"];
const dist = (a, b, c, d) => raiz((a - c) * (a - c) + (b - d) * (b - d));

/** cfg: { lago, clima, semente, n, modo (0 cada um, 1 todos juntos), gente (é pessoa?), facil, manso, meta, dura, lugar } — listas por pata, na mesma ordem. */
export function criar(cfg) {
  const P = planta(cfg.lago, cfg.n), w = { cfg, P, r: cfg.semente >>> 0, passo: 0, m: [], p: [], h: [], tot: 0, fim: 0, ev: [] }, junto = cfg.modo === 1, casas = ninhos(P, junto ? 1 : cfg.n, sorte(w), junto ? 2.2 : 1.5);
  for (let i = 0; i < cfg.n; i++) {
    const [x, z] = casas[junto ? 0 : cfg.lugar[i]], o = { x, z, vx: 0, vz: 0, fx: 0, fz: 1, hx: 0, hz: 0, c: 0, fa: cfg.facil[i] ? 1 : 0, qu: 0, to: 0, pr: seg(3), par: seg(2) + 1, ni: 0, en: 0, ju: 0, pe: 0, mf: 0, dou: 0, nt: 0, nx: Math.round(x * E), nz: Math.round(z * E), col: 0, li: [] };
    const d = raiz(x * x + z * z) || 1, lado = junto ? ((i % 5) - 2) * 1.1 : 0, vai = junto ? 1.5 + Math.floor(i / 5) * 1.2 : 1.2; o.fx = -x / d; o.fz = -z / d; o.x += o.fx * vai - o.fz * lado; o.z += o.fz * vai + o.fx * lado; segura(P, o, 0.6); w.m.push(o);
  }
  w.quer = Math.round(9 + 4 * cfg.n); const lugares = Math.min(96, w.quer + 8 + 5 * cfg.n); for (let k = 0; k < lugares; k++) w.p.push({ x: 0, z: 0, vx: 0, vz: 0, ax: 0, az: 0, e: VAGO, d: -1, t: 0, o: 0, ch: -1, ct: 0 });
  const h = (t, tt) => { const o = { x: 0, z: 0, cx: 0, cz: 0, fx: 0, fz: 1, t, e: 0, tt, a: -1 }; lugar(w, 6, 2.2, 5); o.x = o.cx = L.x; o.z = o.cz = L.z; w.h.push(o); };
  const grande = cfg.n > 6 && !cfg.manso; for (let i = 0; i < (cfg.manso ? 1 : 2) + (grande ? 1 : 0); i++) h(JACARE, seg(4)); for (let i = 0; i < 1 + (cfg.clima === 2 ? 1 : 0) + (grande ? 1 : 0); i++) h(REDEMOINHO, seg(6 + 7 * i)); if (cfg.clima !== 1) h(GAIVOTA, seg(cfg.manso ? 20 : 12));
  for (let k = 0; k < w.quer; k++) nascer(w, true); arredondar(w); return w;
}
export const casa = (w, i) => { const o = w.m[i]; return [o.nx / E, o.nz / E]; };
export const raioNinho = (w) => (w.cfg.modo === 1 ? NINHAO : NINHO);
/** De 0 a 4: o tamanho do ninho. No ninho da turma a conta cresce com o número de patas. */
export function nivel(w, i) { const junto = w.cfg.modo === 1, q = junto ? w.tot / (1 + 0.45 * (w.cfg.n - 1)) : w.m[i].ni; let v = 0; while (v < 4 && q >= NIVEL[v]) v++; return v; }
export const alcance = (w, i) => 1.45 + (nivel(w, i) > 0 ? 0.35 : 0) + (w.m[i].fa ? 0.75 : 0);
export const alcanceQua = (w, i) => 5 + (nivel(w, i) > 2 ? 2 : 0) + (w.m[i].fa ? 1.5 : 0);
/** Perto do próprio ninho ou em cima de uma folha grande ninguém leva susto. */
export function abrigo(w, i, x, z) { const o = w.m[i]; if (dist(x, z, o.nx / E, o.nz / E) < raioNinho(w) + 1) return true; for (const f of w.P.folhas) if (dist(x, z, f[0], f[1]) < f[2]) return true; return false; }

const L = { x: 0, z: 0 };
/** Sorteia um lugar na água, longe dos ninhos e dos perigos. Resposta em L. */
function lugar(w, ninho, margem, perigo) {
  const { P } = w; for (let v = 0; v < 24; v++) { L.x = Math.round((sorte(w) * 2 - 1) * P.x1 * 64) / 64; L.z = Math.round((sorte(w) * 2 - 1) * P.z1 * 64) / 64; if (folga(P, L.x, L.z) < margem) continue; const a = v > 14 ? 0.6 : 1; if (w.m.some((o) => dist(L.x, L.z, o.nx / E, o.nz / E) < ninho * a) || w.h.some((o) => o.t !== GAIVOTA && dist(L.x, L.z, o.cx, o.cz) < perigo * a) || (margem > 2 && P.folhas.some((o) => dist(L.x, L.z, o[0], o[1]) < o[2] + 2 * a))) continue; return true; }
  return folga(P, L.x, L.z) >= margem;
}
function nascer(w, ja = false) {
  const p = w.p.find((q) => q.e === VAGO); if (!p) return; let ok = false;
  if (sorte(w) < 0.5) { const s = w.p.filter((q) => q.e === SOLTO || q.e === OVO); if (s.length) { const q = s[Math.floor(sorte(w) * s.length)]; L.x = q.x + (sorte(w) - 0.5) * 3; L.z = q.z + (sorte(w) - 0.5) * 3; ok = folga(w.P, L.x, L.z) > 0.8 && !w.m.some((o) => dist(L.x, L.z, o.nx / E, o.nz / E) < 5); } } // de ninhada em ninhada
  if (!ok && !lugar(w, 5, 1, 2)) return; Object.assign(p, { x: L.x, z: L.z, vx: 0, vz: 0, ax: L.x, az: L.z, e: ja ? SOLTO : OVO, d: -1, t: ja ? 0 : w.passo + seg(1.2), o: sorte(w) < 0.05 && !w.p.some((q) => q.o && q.e) ? 1 : 0, ch: -1, ct: 0 });
}

/** Susto na fila de `i`, do patinho `k` em diante. No Fácil só os dois últimos se soltam; com o ninho cheio, só metade. */
function assustar(w, i, k, x, z, por) {
  const o = w.m[i]; if (w.passo < o.pr || !o.li.length) return false; const n = o.li.length, min = o.fa ? n - 2 : nivel(w, i) > 3 ? Math.ceil(n / 2) : 0; k = Math.max(k, min, 0); o.pr = w.passo + seg(o.fa ? 5 : 2.5);
  const vai = o.li.splice(k); for (const q of vai) { const p = w.p[q], dx = p.x - x, dz = p.z - z, d = raiz(dx * dx + dz * dz) || 1, g = (sorte(w) - 0.5) * 1.6, v = 4 + sorte(w) * 3; p.e = SUSTO; p.d = -1; p.t = w.passo + seg(0.9); p.vx = (dx / d - (dz / d) * g) * v; p.vz = (dz / d + (dx / d) * g) * v; p.ch = -1; }
  o.pe += vai.length; w.ev.push({ t: "susto", i, n: vai.length, por, x, z }); return true;
}

const U = { x: 0, z: 0 };
/** Quanto a água empurra neste lugar: o rio, os redemoinhos e a onda do chafariz. */
function agua(w, x, z) {
  const { P } = w; U.x = U.z = 0; if (P.corrente) { const d = raiz(x * x + z * z) || 1; U.x = (-z / d) * P.corrente; U.z = (x / d) * P.corrente; }
  for (const h of w.h) if (h.t === REDEMOINHO && h.e === 2) { const dx = h.x - x, dz = h.z - z, d = raiz(dx * dx + dz * dz); if (d < 3.7 && d > 0.05) { const f = 1 - d / 3.7; U.x += (dx / d) * (0.5 + 1.8 * f) - (dz / d) * (0.6 + 2 * f); U.z += (dz / d) * (0.5 + 1.8 * f) + (dx / d) * (0.6 + 2 * f); } }
  const r = onda(w); if (r > 0) { const d = raiz(x * x + z * z) || 1, q = d - r; if (q > -1.4 && q < 1.4) { U.x += (x / d) * 3.4; U.z += (z / d) * 3.4; } }
}
/** O raio da onda do chafariz agora, ou -1. */
export function onda(w) { if (!w.P.onda) return -1; const t = w.passo % seg(w.P.onda) - seg(w.P.onda - 3.5); return t < 0 ? -1 : 2 + t * 0.13; }

export function andar(w, vs) {
  if (w.fim) return w; w.passo++; w.ev = []; const { cfg, P, passo: n } = w, junto = cfg.modo === 1;
  for (const [i, c] of vs ?? []) { const o = w.m[i]; if (c >= FACIL) { o.fa = c - FACIL; continue; } if (c & QUA && !(o.c & QUA) && n >= o.qu && n >= o.to) qua(w, i); o.c = c; }
  if (P.onda && n % seg(P.onda) === seg(P.onda - 3.5)) w.ev.push({ t: "onda", x: 0, z: 0 });
  for (const h of w.h) (h.t === JACARE ? jacare : h.t === REDEMOINHO ? redemoinho : gaivota)(w, h);

  // ---------- as patas ----------
  const pega = cfg.clima === 2 ? 0.1 : 0.22;
  for (const [i, o] of w.m.entries()) {
    const d = o.c & 31; let ax = DX[d], az = DZ[d], v = VEL * (nivel(w, i) > 1 ? 1.08 : 1);
    if (d) o.par = 0; else { o.par++; if (o.fa && cfg.gente[i] && o.par > seg(4)) { ajudar(w, i); const dx = o.hx - o.x, dz = o.hz - o.z, q = raiz(dx * dx + dz * dz); if (q > 0.35) { ax = dx / q; az = dz / q; v *= 0.36; } } }
    if (n < o.to) { ax = az = 0; }
    o.vx += (ax * v - o.vx) * pega; o.vz += (az * v - o.vz) * pega; agua(w, o.x, o.z); const solto = o.par > seg(2) && (P.corrente || dist(o.x, o.z, o.nx / E, o.nz / E) < raioNinho(w)) ? 0 : 1; /* parada, ela rema e fica no lugar */ o.x += (o.vx + U.x * solto) * DT; o.z += (o.vz + U.z * solto) * DT; for (const h of w.h) if (h.t === JACARE && h.e !== 2) { const d = dist(o.x, o.z, h.x, h.z); if (d < 1.15 && d > 0.01) { o.x = h.x + ((o.x - h.x) * 1.15) / d; o.z = h.z + ((o.z - h.z) * 1.15) / d; } } /* em volta do jacaré, não por cima */
    const q = raiz(o.vx * o.vx + o.vz * o.vz); if (q > 0.4) { o.fx = o.vx / q; o.fz = o.vz / q; }
  }
  for (let i = 0; i < w.m.length; i++) for (let j = i + 1; j < w.m.length; j++) { const a = w.m[i], b = w.m[j], dx = b.x - a.x, dz = b.z - a.z, q = dx * dx + dz * dz; if (q < 1 && q > 1e-6) { const d = raiz(q), f = (1 - d) * 0.25; a.x -= (dx / d) * f; a.z -= (dz / d) * f; b.x += (dx / d) * f; b.z += (dz / d) * f; } }
  for (const o of w.m) segura(P, o, 0.55);

  // ---------- os patinhos ----------
  for (const [i, o] of w.m.entries()) {
    let ax = o.x - o.fx * 0.35, az = o.z - o.fz * 0.35;
    for (const k of o.li) { const p = w.p[k], dx = ax - p.x, dz = az - p.z, d = raiz(dx * dx + dz * dz), v = d > FILA ? Math.min(7.5, (d - FILA) * 9) : 0; p.vx += ((d ? dx / d : 0) * v - p.vx) * 0.45; p.vz += ((d ? dz / d : 0) * v - p.vz) * 0.45; agua(w, p.x, p.z); p.x += (p.vx + U.x * 0.6) * DT; p.z += (p.vz + U.z * 0.6) * DT; segura(P, p, 0.3); ax = p.x; az = p.z; }
    if (o.li.length > o.mf) o.mf = o.li.length;
  }
  let soltos = 0;
  for (const [k, p] of w.p.entries()) {
    if (p.e === VAGO || p.e === NA_FILA) continue; soltos++;
    if (p.e === OVO) { if (n >= p.t) { p.e = SOLTO; p.t = 0; w.ev.push({ t: "nasceu", k, x: p.x, z: p.z }); } continue; }
    if (p.e === SUSTO) { p.vx *= 0.93; p.vz *= 0.93; if (n >= p.t) { p.e = SOLTO; p.t = n + seg(0.5); p.ax = p.x; p.az = p.z; } }
    else {
      let q = -1, m = 1e9; for (const [i, o] of w.m.entries()) { const dx = o.x - p.x, dz = o.z - p.z, d = dx * dx + dz * dz; if (d < m) { m = d; q = i; } } m = raiz(m); const o = w.m[q], r = alcance(w, q);
      if (m < r && n >= p.t && n >= o.to) { p.e = NA_FILA; p.d = q; p.ch = -1; o.li.push(k); o.ju++; w.ev.push({ t: "junta", i: q, k, n: o.li.length, x: p.x, z: p.z }); continue; }
      let vx = 0, vz = 0; const ch = p.ch >= 0 && n < p.ct ? w.m[p.ch] : null, vem = ch ?? (m < (o.fa ? 4.5 : 7) && o.par > seg(1.5) ? o : m < r + (o.fa ? 1.6 : 0.5) ? o : null); // chamado pelo Quá, curioso com a pata parada, ou bem pertinho
      if (vem) { const dx = vem.x - p.x, dz = vem.z - p.z, d = raiz(dx * dx + dz * dz) || 1, v = ch ? 3.4 : 1.3; vx = (dx / d) * v; vz = (dz / d) * v; p.ax = p.x; p.az = p.z; }
      else { if ((n + k * 17) % 120 === 0) { p.ax = p.x + (sorte(w) - 0.5) * 4; p.az = p.z + (sorte(w) - 0.5) * 4; if (folga(P, p.ax, p.az) < 0.9) { p.ax = p.x; p.az = p.z; } } const dx = p.ax - p.x, dz = p.az - p.z, d = raiz(dx * dx + dz * dz); if (d > 0.3) { vx = (dx / d) * 0.6; vz = (dz / d) * 0.6; } }
      p.vx += (vx - p.vx) * 0.15; p.vz += (vz - p.vz) * 0.15;
    }
    agua(w, p.x, p.z); p.x += (p.vx + U.x) * DT; p.z += (p.vz + U.z) * DT; segura(P, p, 0.35);
  }
  if (soltos < w.quer && n % (cfg.n > 6 ? 12 : 18) === 0) nascer(w);

  // ---------- o ninho ----------
  for (const [i, o] of w.m.entries()) {
    if (!o.li.length || n < o.nt || dist(o.x, o.z, o.nx / E, o.nz / E) > raioNinho(w)) { if (!o.li.length || n > o.nt + 20) o.col = 0; continue; }
    const antes = nivel(w, i), p = w.p[o.li.shift()], vale = p.o ? 3 : 1; o.nt = n + 4; o.col++; o.ni += vale; o.en++; o.dou += p.o; w.tot += vale; w.ev.push({ t: "ninho", i, vale, n: o.col, x: p.x, z: p.z }); p.e = VAGO; p.d = -1; p.o = 0; if (nivel(w, i) > antes) w.ev.push({ t: "cresce", i, v: nivel(w, i) });
  }
  if ((cfg.dura && n >= cfg.dura) || (cfg.meta && (junto ? w.tot : Math.max(...w.m.map((o) => o.ni))) >= cfg.meta)) { w.fim = 1; w.ev.push({ t: "fim" }); }
  arredondar(w); return w;
}

/** O Quá: chama os patinhos soltos que estão perto e espanta a gaivota. */
function qua(w, i) {
  const o = w.m[i], r = alcanceQua(w, i); o.qu = w.passo + (nivel(w, i) > 2 ? seg(3) : ESPERA_QUA); let q = 0;
  for (const p of w.p) if (p.e === SOLTO && dist(p.x, p.z, o.x, o.z) < r) { p.ch = i; p.ct = w.passo + seg(2.5); q++; }
  w.ev.push({ t: "qua", i, n: q }); for (const h of w.h) if (h.t === GAIVOTA && h.e === 1 && dist(h.x, h.z, o.x, o.z) < r + 2) { h.e = 0; h.tt = w.passo + seg(w.cfg.manso ? 16 : 10); w.ev.push({ t: "espantou", i, x: h.x, z: h.z }); }
}
/** Fácil, com o dedo parado: a pata passeia sozinha, junta alguns e volta para o ninho. Quem é bem pequeno também vê a fila andar. */
function ajudar(w, i) {
  const o = w.m[i]; if (w.passo % 8 && o.par !== seg(4) + 1) return; let a = o.nx / E, b = o.nz / E;
  if (o.li.length < 3 && w.passo > o.nt + seg(5) && !(o.li.length && dist(o.x, o.z, a, b) < raioNinho(w) + 1)) { let m = o.li.length ? 7 : 1e9; for (const p of w.p) if (p.e === SOLTO) { const d = dist(p.x, p.z, o.x, o.z); if (d < m && !w.h.some((h) => h.t !== GAIVOTA && dist(h.x, h.z, p.x, p.z) < 3.4)) { m = d; a = p.x; b = p.z; } } }
  const r = rumo(w.P, o.x, o.z, a, b); o.hx = r.x; o.hz = r.z;
}

// ---------- os perigos do lago ----------
/** Dorme. Se alguém passa perto, abre um olho (aviso); se continuam ali, vai atrás devagar, boceja e volta para a cama. */
function jacare(w, h) {
  const n = w.passo, manso = w.cfg.manso; let q = -1, m = 1e9; for (const [i, o] of w.m.entries()) { const d = dist(o.x, o.z, h.x, h.z); if (d < m && !abrigo(w, i, o.x, o.z)) { m = d; q = i; } }
  const nadar = (x, z, v) => { const dx = x - h.x, dz = z - h.z, d = raiz(dx * dx + dz * dz); if (d < 0.1) return d; h.fx += (dx / d - h.fx) * 0.15; h.fz += (dz / d - h.fz) * 0.15; const f = raiz(h.fx * h.fx + h.fz * h.fz) || 1; h.fx /= f; h.fz /= f; h.x += h.fx * v * DT; h.z += h.fz * v * DT; segura(w.P, h, 0.9); for (const o of w.m) { const a = o.nx / E, b = o.nz / E, r = raioNinho(w) + 1.6, e = dist(h.x, h.z, a, b); if (e < r && e > 0.01) { h.x = a + ((h.x - a) * r) / e; h.z = b + ((h.z - b) * r) / e; } } return d; };
  if (h.e === 0) { if (n >= h.tt && q >= 0 && m < 3 && n >= w.m[q].pr) { h.e = 1; h.tt = n + seg(manso || w.m[q].fa ? 2 : 1.2); h.a = q; w.ev.push({ t: "olho", i: q, x: h.x, z: h.z }); } }
  else if (h.e === 1) { if (n >= h.tt) { if (q >= 0 && m < 4.6) { h.e = 2; h.a = q; h.tt = n + seg(manso ? 1.8 : 2.8); w.ev.push({ t: "bocejo", i: q, x: h.x, z: h.z }); } else { h.e = 0; h.tt = n + seg(2); } } }
  else if (h.e === 2) {
    const o = w.m[h.a]; nadar(o.x, o.z, manso || o.fa ? 2.4 : 3.5); const bx = h.x + h.fx * 0.9, bz = h.z + h.fz * 0.9; let pegou = false;
    for (const [i, a] of w.m.entries()) { if (n < a.pr || !a.li.length || abrigo(w, i, a.x, a.z)) continue; let k = dist(a.x, a.z, bx, bz) < 1.1 ? Math.floor(a.li.length / 2) : a.li.findIndex((c) => dist(w.p[c].x, w.p[c].z, bx, bz) < 1.05); if (k >= 0 && assustar(w, i, k, bx, bz, JACARE)) pegou = true; }
    if (pegou || n >= h.tt || abrigo(w, h.a, o.x, o.z)) { h.e = 3; h.tt = n + seg(9); }
  } else if (nadar(h.cx, h.cz, 1.5) < 0.3 || n >= h.tt) { h.e = 0; h.a = -1; h.tt = n + seg(manso ? 7 : 4); }
}
/** Nasce pequeno (aviso), gira, some e muda de lugar. Puxa de leve: dá para sair nadando. No meio, a pata roda e a fila se solta. */
function redemoinho(w, h) {
  const n = w.passo; if (n >= h.tt) { h.e = (h.e + 1) % 3; if (h.e === 1) { lugar(w, 6.5, 2.2, 6); h.x = h.cx = L.x; h.z = h.cz = L.z; } h.tt = n + seg(h.e === 1 ? 2 : h.e === 2 ? 11 : w.cfg.manso ? 9 : 5); if (h.e === 1) w.ev.push({ t: "gira", x: h.x, z: h.z }); }
  if (h.e !== 2) return; for (const [i, o] of w.m.entries()) { if (n < o.pr || abrigo(w, i, o.x, o.z)) continue; if (dist(o.x, o.z, h.x, h.z) < 0.95) { o.to = n + seg(0.8); w.ev.push({ t: "rodou", i, x: h.x, z: h.z }); if (!assustar(w, i, 0, h.x, h.z, REDEMOINHO)) o.pr = n + seg(2.5); const dx = o.x - h.x, dz = o.z - h.z, d = raiz(dx * dx + dz * dz) || 1; o.vx = (dx / d || 1) * 7; o.vz = (dz / d) * 7; continue; } const k = o.li.findIndex((c) => dist(w.p[c].x, w.p[c].z, h.x, h.z) < 0.7); if (k >= 0) assustar(w, i, k, h.x, h.z, REDEMOINHO); }
}
/** A sombra segue o meio da fila e desce. Um Quá por perto espanta; sair do lugar também resolve. */
function gaivota(w, h) {
  const n = w.passo, manso = w.cfg.manso; if (h.e === 0) {
    if (n < h.tt) return; let q = -1, m = 2; for (const [i, o] of w.m.entries()) if (o.li.length > m && n >= o.pr && !abrigo(w, i, o.x, o.z)) { m = o.li.length; q = i; } if (q < 0) { h.tt = n + seg(1); return; }
    const p = w.p[w.m[q].li[m >> 1]]; h.a = q; h.e = 1; h.x = p.x; h.z = p.z; h.cx = n; h.tt = n + seg(manso || w.m[q].fa ? 3.2 : 2.1); w.ev.push({ t: "sombra", i: q, x: h.x, z: h.z }); return;
  }
  const o = w.m[h.a]; if (abrigo(w, h.a, o.x, o.z) || !o.li.length) { h.e = 0; h.tt = n + seg(4); return; }
  if (h.tt - n > seg(0.7)) { const p = w.p[o.li[o.li.length >> 1]]; h.x += (p.x - h.x) * 0.16; h.z += (p.z - h.z) * 0.16; }
  if (n < h.tt) return; w.ev.push({ t: "desceu", x: h.x, z: h.z }); for (const [i, a] of w.m.entries()) { if (abrigo(w, i, a.x, a.z)) continue; const k = a.li.findIndex((c) => dist(w.p[c].x, w.p[c].z, h.x, h.z) < 1.35); if (k >= 0) assustar(w, i, k, h.x, h.z, GAIVOTA); } h.e = 0; h.a = -1; h.tt = n + seg((manso ? 16 : 8) + sorte(w) * 5);
}

// ---------- guardar e trazer de volta ----------
const red = (o, l) => { for (const c of l) o[c] = Math.round(o[c] * E) / E; };
function arredondar(w) { for (const o of w.m) red(o, CM); for (const o of w.p) if (o.e) red(o, CP); for (const o of w.h) red(o, CH); }
const vai = (o, c, i) => [...c.map((q) => Math.round(o[q] * E)), ...i.map((q) => o[q])], vem = (l, c, i) => { const o = {}; c.forEach((q, k) => { o[q] = l[k] / E; }); i.forEach((q, k) => { o[q] = l[c.length + k]; }); return o; };
export const tirarFoto = (w) => JSON.stringify([w.passo, w.r, w.tot, w.fim, w.quer, w.m.map((o) => [vai(o, CM, IM), o.li]), w.p.map((o) => (o.e ? vai(o, CP, IP) : 0)), w.h.map((o) => vai(o, CH, IH))]);
export function daFoto(cfg, foto) { const [passo, r, tot, fim, quer, m, p, h] = JSON.parse(foto); return { cfg, P: planta(cfg.lago, cfg.n), passo, r, tot, fim, quer, ev: [], m: m.map(([o, li]) => ({ ...vem(o, CM, IM), li })), p: p.map((o) => (o ? vem(o, CP, IP) : { x: 0, z: 0, vx: 0, vz: 0, ax: 0, az: 0, e: VAGO, d: -1, t: 0, o: 0, ch: -1, ct: 0 })), h: h.map((o) => vem(o, CH, IH)) }; }
export const clonar = (w) => ({ ...w, ev: [], m: w.m.map((o) => ({ ...o, li: o.li.slice() })), p: w.p.map((o) => ({ ...o })), h: w.h.map((o) => ({ ...o })) });
/** Um número que muda se qualquer coisa for diferente. */
export function resumo(w) { const t = tirarFoto(w); let h = 7; for (let i = 0; i < t.length; i++) h = (Math.imul(h, 31) + t.charCodeAt(i)) | 0; return h; }
