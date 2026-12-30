// O motor dos Tanques de Massinha: passos fixos e só contas iguais em todo aparelho. A sala e cada celular rodam ESTE arquivo, então pela rede só passam os dedos.
// Sem relógio, sem Math.random, sem tela.
import { AJUDA, ALCANCE, BOLA, BOLHA, CACO, CANHOES, filhos, GRUDE, QUICA } from "./canhoes.js?v=54c78d4f9d";
import { ar, CX, ESCOLHE, FACIL, GRADE, JOGA, rumo, SEG, SY } from "./conta.js?v=54c78d4f9d";

export const LIVRE = 0, TIMES = 1, MEIO = 2, CHEFAO = 3, MAX = 20, VOLTA = 2 * SEG, PROTEGE = 2.5 * SEG, RAIO_MEIO = 230, PRESENTE = 8 * SEG;
/** Quanta experiência cada nível pede. */
export const XP = [0, 0]; for (let n = 2; n <= MAX; n++) XP.push(XP[n - 1] + 20 + 12 * (n - 1));
// Blocos: vida, quanto vale, raio.
export const BLOCOS = [{ hp: 14, xp: 7, r: 17 }, { hp: 38, xp: 20, r: 23 }, { hp: 130, xp: 75, r: 38 }];
export const raioDe = (nv) => 24 + nv * 0.5, vidaDe = (j) => (60 + 5 * (j.nv - 1)) * (CANHOES[j.cl]?.hp ?? 1), forca = (nv) => 1 + 0.045 * (nv - 1);
export const opcoes = (j) => (filhos[j.cl] ?? []).filter((k) => CANHOES[k].nivel <= j.nv);
export const ladoDaArena = (n) => Math.round((750 + 720 * Math.sqrt(n)) / 20) * 20;

function sorte(w) { w.rng = (w.rng + 0x6d2b79f5) >>> 0; let t = w.rng; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
const entre = (w, a, b) => Math.floor(a + sorte(w) * (b - a));

/** cfg: { semente, n, modo, lados[], gente (quantas pessoas), facil[], dura, manso, giga, renasce }. `renasce: false` é o mata-mata: derreteu, saiu. */
export function criar(cfg) {
  const L = ladoDaArena(cfg.n), w = { cfg, L, passo: 0, rng: cfg.semente >>> 0, j: [], b: [], t: [], m: [], ev: [], dono: -1, cora: cfg.modo === CHEFAO ? 4 + Math.round(cfg.n * 0.7) : 0, raiva: 0, golpe: 60, fim: false, pontos: [0, 0] };
  // Os montes redondos: a mesma arena para a mesma semente, igual dos dois lados.
  const quer = Math.round((L * L) / 700000) * 2; for (let v = 0; w.m.length < quer && v < 200; v++) { const r = entre(w, 46, 88), x = entre(w, 200, L / 2 - 60), y = entre(w, 200, L - 200), dx = x - L / 2, dy = y - L / 2; if (dx * dx + dy * dy < 390 * 390 || w.m.some((o) => (o.x - x) ** 2 + (o.y - y) ** 2 < (o.r + r + 130) ** 2)) continue; w.m.push({ x, y, r }, { x: L - x, y: L - y, r }); }
  for (let i = 0; i < cfg.n; i++) { const g = i === cfg.giga; w.j.push({ x: 0, y: 0, vx: 0, vy: 0, mov: 0, mira: 0, at: 0, hp: 60, xp: 0, nv: 1, cl: g ? -1 : 0, pts: 0, vivo: 1, volta: 0, prot: PROTEGE, rec: 0, salva: 0, dano: -999, por: -1, abates: 0, caiu: 0, facil: cfg.facil[i] ? 1 : 0, meio: 0, quebrou: 0, topo: 1, saiu: 0 }); nascer(w, i); }
  if (cfg.giga >= 0) { const g = w.j[cfg.giga]; Object.assign(g, { x: L / 2, y: L / 2, nv: 12, hp: vidaDoChefe(cfg), prot: 0 }); }
  const k = quantos(w); while (w.t.length < k) bloco(w); w.ev = []; return w;
}
export const vidaDoChefe = (cfg) => Math.round((cfg.manso ? 2100 : 4300) * (cfg.n - 1) * (0.75 + 0.06 * (cfg.n - 1)));
const quantos = (w) => Math.min(230, Math.round((w.L * w.L) / 42000));
export const amigo = (w, a, b) => w.cfg.lados[a] === w.cfg.lados[b];
export const raio = (w, i) => (i === w.cfg.giga ? 105 : raioDe(w.j[i].nv));
const cheioDe = (w, i) => (i === w.cfg.giga ? vidaDoChefe(w.cfg) : vidaDe(w.j[i]));
export const vidaCheia = cheioDe;

function bloco(w) {
  const q = sorte(w), { L } = w; let k = q < 0.68 ? 0 : q < 0.94 ? 1 : 2, x = 0, y = 0; const r = BLOCOS[k].r;
  for (let v = 0; v < 12; v++) {
    if (k === 2 || sorte(w) < 0.25) { const a = entre(w, 0, 256), d = sorte(w) * L * 0.24; x = L / 2 + CX[a] * d; y = L / 2 + SY[a] * d; } else { x = 60 + sorte(w) * (L - 120); y = 60 + sorte(w) * (L - 120); } // os que valem mais ficam perto do meio
    if (w.m.every((m) => (m.x - x) ** 2 + (m.y - y) ** 2 > (m.r + r + 12) ** 2) && w.j.every((j) => !j.vivo || (j.x - x) ** 2 + (j.y - y) ** 2 > 90 * 90) && w.t.every((t) => (t.x - x) ** 2 + (t.y - y) ** 2 > (r + BLOCOS[t.k].r + 8) ** 2)) { w.t.push({ x: Math.round(x), y: Math.round(y), k, hp: BLOCOS[k].hp }); return; }
  }
}
/** Um lugar livre, o mais longe possível dos rivais. Nos times, do lado da equipe. */
function nascer(w, i) {
  const { L, cfg } = w, j = w.j[i]; let melhor = -1;
  for (let v = 0; v < 14; v++) {
    let x = 110 + sorte(w) * (L - 220); const y = 110 + sorte(w) * (L - 220); if (cfg.modo === TIMES) x = cfg.lados[i] ? L - 110 - sorte(w) * L * 0.25 : 110 + sorte(w) * L * 0.25;
    if (w.m.some((m) => (m.x - x) ** 2 + (m.y - y) ** 2 < (m.r + 45) ** 2)) continue;
    let d = 1e9; for (const [k, o] of w.j.entries()) if (k !== i && o.vivo && !amigo(w, i, k)) d = Math.min(d, (o.x - x) ** 2 + (o.y - y) ** 2);
    if (d > melhor) { melhor = d; j.x = ar(x); j.y = ar(y); }
  }
  j.vx = j.vy = 0; j.vivo = 1; j.hp = vidaDe(j); j.prot = w.passo + PROTEGE; j.dano = -999; j.por = -1; j.rec = w.passo + 6;
}
function ganhar(w, i, v) {
  if (i < 0 || i === w.cfg.giga) return; const j = w.j[i]; j.pts += v; if (w.cfg.modo === TIMES) w.pontos[w.cfg.lados[i]] += v;
  let topo = 1; for (const [k, o] of w.j.entries()) if (k !== w.cfg.giga && o.nv > topo) topo = o.nv;
  j.xp += Math.round(v * (1 + Math.min(0.9, 0.09 * (topo - j.nv)))); // quem está atrás cresce mais depressa
  while (j.nv < MAX && j.xp >= XP[j.nv + 1]) { const f = j.hp / vidaDe(j); j.nv++; j.hp = Math.min(vidaDe(j), f * vidaDe(j) + 14); if (j.nv > j.topo) j.topo = j.nv; w.ev.push({ t: "nivel", i, n: j.nv }); }
}
/** No mata-mata, sobrou um lado só: a partida está ganha, e tiro perdido não derruba mais ninguém. */
export const sobrou = (w) => w.cfg.renasce === false && new Set(w.cfg.lados.filter((_, i) => w.j[i].vivo)).size < 2;
/** O bloco grande que quem saiu joga: `c` é a casa da grade. Longe dos montes e de quem está andando. */
export function lugarDoBloco(w, c) { const k = w.L / GRADE, x = Math.round(((c % GRADE) + 0.5) * k), y = Math.round((Math.floor(c / GRADE) + 0.5) * k), r = BLOCOS[2].r; return x > r && y > r && x < w.L - r && y < w.L - r && w.m.every((m) => (m.x - x) ** 2 + (m.y - y) ** 2 > (m.r + r) ** 2) && w.j.every((j) => !j.vivo || (j.x - x) ** 2 + (j.y - y) ** 2 > 85 * 85) ? { x, y } : null; }
function jogarBloco(w, i, c) { const j = w.j[i], o = j.saiu && w.passo >= j.volta ? lugarDoBloco(w, c) : null; if (!o) return; j.volta = w.passo + PRESENTE; w.t.push({ ...o, k: 2, hp: BLOCOS[2].hp }); w.ev.push({ t: "joga", i, ...o }); }
function largarAjudas(w, i) { for (const b of w.b) if (b.o === i && (b.t === AJUDA || b.t === GRUDE)) b.fim = Math.min(b.fim, w.passo + 1); }
function ferir(w, i, d, por) {
  const j = w.j[i]; if (!j.vivo || j.prot > w.passo || w.fim || sobrou(w)) return; const giga = i === w.cfg.giga;
  if (j.facil) d *= 0.55; if (w.cfg.manso && por >= w.cfg.gente && i < w.cfg.gente) d *= 0.65; else if (por >= w.cfg.gente && i < w.cfg.gente && por !== w.cfg.giga) d *= 0.8; // robô machuca gente um pouco menos; no Fácil de todos, bem menos
  j.hp -= d; j.dano = w.passo; if (por >= 0) j.por = por; if (giga && por >= 0) ganhar(w, por, Math.max(1, Math.round(d * 0.16)));
  if (j.hp > 0) return;
  j.hp = 0; j.vivo = 0; const q = j.por; w.ev.push({ t: "caiu", i, por: q, x: j.x, y: j.y });
  if (giga) { w.fim = true; return; }
  j.caiu++; j.volta = w.passo + VOLTA; largarAjudas(w, i); if (w.cfg.modo === CHEFAO) { w.cora--; if (w.cora <= 0) w.fim = true; }
  if (q >= 0 && q !== i) { w.j[q].abates++; ganhar(w, q, 30 + 9 * j.nv); }
  if (w.cfg.renasce === false) { j.saiu = w.passo; j.volta = w.passo + 2 * SEG; return; } // não volta; `volta` passa a ser quando ele pode jogar o próximo bloco
  j.nv = Math.max(1, Math.floor(j.nv * 0.7)); j.xp = XP[j.nv]; while (CANHOES[j.cl].nivel > j.nv) j.cl = CANHOES[j.cl].pai; // volta com parte do nível; se o canhão pedia mais, volta um passo na árvore
}

// ---------- quem está perto (refeito a cada passo) ----------
const CASA = 96; let lados = 0, cabeca = new Int16Array(0), segue = new Int16Array(256);
function arrumarGrade(w) { lados = Math.ceil(w.L / CASA) + 1; if (cabeca.length < lados * lados) cabeca = new Int16Array(lados * lados); cabeca.fill(-1); for (let k = 0; k < w.t.length; k++) { const t = w.t[k], c = Math.floor(t.y / CASA) * lados + Math.floor(t.x / CASA); segue[k] = cabeca[c]; cabeca[c] = k; } }
/** O primeiro bloco encostado num círculo, ou -1. */
function blocoEm(w, x, y, r) {
  const a = Math.max(0, Math.floor((x - r - 38) / CASA)), b = Math.min(lados - 1, Math.floor((x + r + 38) / CASA)), c = Math.max(0, Math.floor((y - r - 38) / CASA)), d = Math.min(lados - 1, Math.floor((y + r + 38) / CASA));
  for (let v = c; v <= d; v++) for (let u = a; u <= b; u++) for (let k = cabeca[v * lados + u]; k >= 0; k = segue[k]) { const t = w.t[k]; if (t.hp <= 0) continue; const q = r + BLOCOS[t.k].r, dx = t.x - x, dy = t.y - y; if (dx * dx + dy * dy < q * q) return k; }
  return -1;
}
function baterNoBloco(w, k, d, por) { const t = w.t[k]; t.hp -= d; if (t.hp <= 0) { w.ev.push({ t: "bloco", k: t.k, x: t.x, y: t.y, i: por }); if (por >= 0 && por !== w.cfg.giga) w.j[por].quebrou++; ganhar(w, por, BLOCOS[t.k].xp); } }

/** O alvo de quem não mira: o rival mais perto que o tiro alcança; senão, o bloco mais perto. */
export function alvoPerto(w, i, alc, blocos = true) {
  const j = w.j[i]; let m = null, d = alc * alc;
  for (const [k, o] of w.j.entries()) if (k !== i && o.vivo && o.prot <= w.passo && !amigo(w, i, k)) { const R = raio(w, k), q = Math.max(0, Math.sqrt((o.x - j.x) ** 2 + (o.y - j.y) ** 2) - R) ** 2; if (q < d) { d = q; m = o; } }
  if (m || !blocos) return m; for (const t of w.t) { const q = (t.x - j.x) ** 2 + (t.y - j.y) ** 2; if (q < d) { d = q; m = t; } } return m;
}
function mirarSozinho(w, i) {
  const j = w.j[i], C = CANHOES[j.cl], a = alvoPerto(w, i, ALCANCE[j.cl] * 0.95); j.at = a ? 1 : 0;
  if (a) { const T = C.tiro, d = Math.sqrt((a.x - j.x) ** 2 + (a.y - j.y) ** 2), f = a.vx === undefined || T.t === AJUDA ? 0 : Math.min(18, d / T.v) * 0.8; j.mira = rumo(a.x + a.vx * f - j.x || a.x - j.x, a.y + a.vy * f - j.y || a.y - j.y); } else if (j.mov) j.mira = ((j.mov - 1) * 8) & 255;
}

function atirar(w, i) {
  const j = w.j[i], C = CANHOES[j.cl], T = C.tiro, f = forca(j.nv), vez = j.salva % C.vezes; j.salva++; j.rec = w.passo + C.rec; let saiu = 0, tem = 0;
  if (C.n) for (const b of w.b) if (b.o === i && b.t === T.t && b.fim > w.passo + 1) tem++;
  for (const [g, lado, comp, , v] of C.canos) {
    if (v !== vez) continue; if (C.n && tem >= C.n) { if (T.t === AJUDA) break; const velha = w.b.find((b) => b.o === i && b.t === T.t && b.fim > w.passo + 1); if (velha) velha.fim = w.passo + 1; }
    const a = (j.mira + g + (T.esp ? entre(w, -T.esp, T.esp + 1) : 0)) & 255, base = (j.mira + g) & 255, x = j.x + CX[base] * comp - SY[base] * lado, y = j.y + SY[base] * comp + CX[base] * lado;
    w.b.push({ x: ar(x), y: ar(y), vx: CX[a] * T.v + j.vx * 0.25, vy: SY[a] * T.v + j.vy * 0.25, t: T.t, d: Math.round(T.d * f * 10) / 10, h: T.h, r: T.r, fim: w.passo + T.dura, o: i, q: T.q, u: -1, up: 0, c: j.cl }); tem++; saiu++;
    j.vx -= CX[base] * C.recuo; j.vy -= SY[base] * C.recuo;
  }
  if (saiu) w.ev.push({ t: "tiro", i });
}

function tanques(w) {
  const { L, cfg, passo: p } = w, sara = cfg.renasce === false ? Math.max(0, Math.min(1, (120 * SEG - p) / (60 * SEG))) : 1; // no mata-mata, depois do primeiro minuto a massa vai parando de se refazer: a briga sempre se decide
  for (let i = 0; i < w.j.length; i++) {
    const j = w.j[i]; if (i === cfg.giga) { chefe(w, i); continue; }
    if (!j.vivo) { if (!j.saiu && p >= j.volta) { nascer(w, i); w.ev.push({ t: "volta", i }); } continue; }
    const C = CANHOES[j.cl], R = raioDe(j.nv); if (j.facil && (p + i) % 3 === 0) mirarSozinho(w, i);
    const v = (12.6 - j.nv * 0.09) * C.vel, m = j.mov ? (j.mov - 1) * 8 : 0; j.vx += ((j.mov ? CX[m] * v : 0) - j.vx) * 0.3; j.vy += ((j.mov ? SY[m] * v : 0) - j.vy) * 0.3; j.x += j.vx; j.y += j.vy;
    for (const o of w.m) { const dx = j.x - o.x, dy = j.y - o.y, q = R + o.r, d2 = dx * dx + dy * dy; if (d2 < q * q) { const d = Math.sqrt(d2) || 1; j.x = o.x + (dx * q) / d; j.y = o.y + (dy * q) / d; } }
    const k = blocoEm(w, j.x, j.y, R); if (k >= 0) { const t = w.t[k], q = R + BLOCOS[t.k].r, dx = j.x - t.x, dy = j.y - t.y, d = Math.sqrt(dx * dx + dy * dy) || 1; baterNoBloco(w, k, 1.6 * C.corpo * forca(j.nv), i); if (C.corpo < 2) ferir(w, i, 0.45, -1); const e = t.hp > 0 ? (C.corpo < 2 ? 0.7 : 0.35) : 0; j.x += ((dx * (q - d)) / d) * e; j.y += ((dy * (q - d)) / d) * e; }
    j.x = ar(Math.max(R, Math.min(L - R, j.x))); j.y = ar(Math.max(R, Math.min(L - R, j.y))); j.vx = ar(j.vx); j.vy = ar(j.vy);
    if (j.at && p >= j.rec && C.canos.length) { atirar(w, i); if (!j.facil && j.prot > p + 10) j.prot = p + 10; } // quem volta atirando perde a proteção logo
    const cheio = vidaDe(j); if (j.hp > 0 && j.hp < cheio) j.hp = Math.min(cheio, j.hp + cheio * sara * (p - j.dano > 4 * SEG ? 0.012 : 0.0012)); j.hp = ar(j.hp);
  }
  for (let a = 0; a < w.j.length; a++) for (let b = a + 1; b < w.j.length; b++) {
    const A = w.j[a], B = w.j[b]; if (!A.vivo || !B.vivo) continue; const dx = B.x - A.x, dy = B.y - A.y, q = raio(w, a) + raio(w, b), d2 = dx * dx + dy * dy; if (d2 >= q * q) continue;
    const d = Math.sqrt(d2) || 1, s = (q - d) / d / 2, ga = a === cfg.giga, gb = b === cfg.giga; if (!ga) { A.x = ar(A.x - dx * s * (gb ? 2 : 1)); A.y = ar(A.y - dy * s * (gb ? 2 : 1)); } if (!gb) { B.x = ar(B.x + dx * s * (ga ? 2 : 1)); B.y = ar(B.y + dy * s * (ga ? 2 : 1)); }
    for (const [t, i] of [[A, a], [B, b]]) { const r = raio(w, i); t.x = Math.max(r, Math.min(w.L - r, t.x)); t.y = Math.max(r, Math.min(w.L - r, t.y)); }
    if (!amigo(w, a, b)) { const ca = ga ? 2.4 : CANHOES[A.cl].corpo, cb = gb ? 2.4 : CANHOES[B.cl].corpo; if (A.prot <= p) ferir(w, b, 1.15 * ca * forca(A.nv), a); if (B.prot <= p) ferir(w, a, 1.15 * cb * forca(B.nv), b); if ((p & 3) === 0) w.ev.push({ t: "tromba", i: a, k: b }); }
  }
}

/** O Bolotão: anda devagar atrás de quem está perto, incha antes da roda de tiros, atira mirando e solta filhotes. */
function chefe(w, i) {
  const g = w.j[i], { L, cfg } = w, p = w.passo, calmo = cfg.manso ? 1.5 : 1, bravo = g.hp < vidaDoChefe(cfg) / 2 ? 0.72 : 1; if (!g.vivo) return; const a = alvoPerto(w, i, 2000, false);
  if (a) { const m = rumo(a.x - g.x, a.y - g.y); g.mira = m; const v = w.golpe - p < 14 ? 0 : 3.4 / bravo / calmo; g.vx += (CX[m] * v - g.vx) * 0.12; g.vy += (SY[m] * v - g.vy) * 0.12; } else { g.vx *= 0.9; g.vy *= 0.9; }
  g.x = ar(Math.max(130, Math.min(L - 130, g.x + g.vx))); g.y = ar(Math.max(130, Math.min(L - 130, g.y + g.vy))); g.vx = ar(g.vx); g.vy = ar(g.vy);
  if (bravo < 1 && !w.raiva) { w.raiva = 1; w.ev.push({ t: "bravo", i }); } if (p < w.golpe) return;
  const tiro = (m, v, d, r, t = BOLA, h = 1, dura = 60) => w.b.push({ x: ar(g.x + CX[m & 255] * 105), y: ar(g.y + SY[m & 255] * 105), vx: CX[m & 255] * v, vy: SY[m & 255] * v, t, d, h, r, fim: p + dura, o: i, q: 0, u: -1, up: 0, c: -1 }), d = cfg.manso ? 11 : 27, q = g.salva % 3;
  if (q === 0) { const n = 10 + Math.min(8, cfg.n), giro = entre(w, 0, 256); for (let k = 0; k < n; k++) tiro(giro + Math.round((k * 256) / n), 9, d, 14); } else if (q === 1) for (const e of [-22, -11, 0, 11, 22]) tiro(g.mira + e, 13, d, 12); else for (let k = 0; k < Math.min(6, 2 + (cfg.n >> 1)); k++) if (w.b.filter((b) => b.t === AJUDA && b.o === i).length < 8) tiro(k * 43, 7, d, 17, AJUDA, 2, 260);
  g.salva++; w.golpe = p + Math.round(34 * calmo * bravo); w.ev.push({ t: "golpe", i, q });
}

function partir(w, b) { const T = CANHOES[b.c]?.tiro; if (!T?.div || b.t === CACO) return; const g = entre(w, 0, 256); for (let k = 0; k < T.div; k++) { const a = (g + Math.round((k * 256) / T.div)) & 255; w.b.push({ x: b.x, y: b.y, vx: CX[a] * 15, vy: SY[a] * 15, t: CACO, d: Math.round(b.d * 4) / 10, h: 1, r: 7, fim: w.passo + 10, o: b.o, q: 0, u: -1, up: 0, c: b.c }); } }
function tiros(w) {
  const { L, passo: p } = w, n = w.b.length;
  for (let k = 0; k < n; k++) {
    const b = w.b[k]; if (b.h <= 0) continue; if (p >= b.fim) { b.h = 0; w.ev.push({ t: "poc", x: b.x, y: b.y, o: b.o, r: b.r, fim: 1 }); partir(w, b); continue; }
    if (b.t === GRUDE) { b.vx *= 0.86; b.vy *= 0.86; } else if (b.t === BOLHA) { b.vx *= 0.95; b.vy *= 0.95; } else if (b.t === AJUDA) ajudante(w, b, k);
    b.x = ar(b.x + b.vx); b.y = ar(b.y + b.vy); b.vx = ar(b.vx); b.vy = ar(b.vy);
    let some = false;
    if (b.x < b.r || b.x > L - b.r || b.y < b.r || b.y > L - b.r) { if (b.t === BOLA || b.t === CACO || (b.t === QUICA && b.q <= 0)) some = true; else { if (b.x < b.r || b.x > L - b.r) b.vx = -b.vx; if (b.y < b.r || b.y > L - b.r) b.vy = -b.vy; b.x = Math.max(b.r, Math.min(L - b.r, b.x)); b.y = Math.max(b.r, Math.min(L - b.r, b.y)); if (b.t === QUICA) { b.q--; b.u = -1; w.ev.push({ t: "quica", x: b.x, y: b.y }); } } }
    for (const m of w.m) { const dx = b.x - m.x, dy = b.y - m.y, q = b.r * 0.6 + m.r, d2 = dx * dx + dy * dy; if (d2 >= q * q) continue; if (b.t === BOLA || b.t === CACO || (b.t === QUICA && b.q <= 0)) { some = true; break; } const d = Math.sqrt(d2) || 1, nx = dx / d, ny = dy / d; b.x = ar(m.x + nx * q); b.y = ar(m.y + ny * q); const e = b.vx * nx + b.vy * ny; if (e < 0) { b.vx = ar(b.vx - 2 * e * nx); b.vy = ar(b.vy - 2 * e * ny); } if (b.t === QUICA) { b.q--; b.u = -1; w.ev.push({ t: "quica", x: b.x, y: b.y }); } }
    if (some) { b.h = 0; w.ev.push({ t: "poc", x: b.x, y: b.y, o: b.o, r: b.r }); partir(w, b); continue; }
    if (b.t !== AJUDA || b.o !== w.cfg.giga) { const t = blocoEm(w, b.x, b.y, b.r); if (t >= 0 && !(b.u === 1000 + t && p - b.up < 6)) { b.u = 1000 + t; b.up = p; baterNoBloco(w, t, b.t === AJUDA ? b.d * 2.2 : b.d, b.o); gastar(w, b, 1); if (b.h <= 0) continue; if (b.t === QUICA) { b.vx = -b.vx; b.vy = -b.vy; } } }
    for (let i = 0; i < w.j.length; i++) { const j = w.j[i]; if (!j.vivo || i === b.o || amigo(w, i, b.o)) continue; const q = b.r + raio(w, i), dx = j.x - b.x, dy = j.y - b.y; if (dx * dx + dy * dy >= q * q || (b.u === i && p - b.up < 8)) continue; b.u = i; b.up = p; if (j.prot > p) { gastar(w, b, 1); break; } const emp = CANHOES[b.c]?.tiro.emp ?? 0, d = Math.sqrt(dx * dx + dy * dy) || 1; if (i !== w.cfg.giga) { const e = emp || b.d * 0.05; j.vx = ar(j.vx + (dx / d) * e); j.vy = ar(j.vy + (dy / d) * e); } w.ev.push({ t: "dano", i, por: b.o, x: b.x, y: b.y }); ferir(w, i, b.d, b.o); gastar(w, b, 1); break; }
  }
  // Bolha, bolota e ajudante seguram tiro de rival.
  for (let k = 0; k < n; k++) { const b = w.b[k]; if (b.h <= 0 || (b.t !== GRUDE && b.t !== BOLHA && b.t !== AJUDA)) continue; for (let m = 0; m < n; m++) { const o = w.b[m]; if (o.h <= 0 || m === k || (m < k && o.t !== BOLA && o.t !== QUICA && o.t !== CACO)) continue; const q = b.r + o.r, dx = b.x - o.x, dy = b.y - o.y; if (dx * dx + dy * dy >= q * q || amigo(w, b.o, o.o)) continue; gastar(w, b, 1); gastar(w, o, 1); if (b.h <= 0) break; } }
  if (w.b.some((b) => b.h <= 0)) w.b = w.b.filter((b) => b.h > 0); if (w.t.some((t) => t.hp <= 0)) w.t = w.t.filter((t) => t.hp > 0);
}
function gastar(w, b, q) { b.h -= q; if (b.h <= 0) { w.ev.push({ t: "poc", x: b.x, y: b.y, o: b.o, r: b.r }); partir(w, b); } }
function ajudante(w, b, k) {
  const j = w.j[b.o], C = CANHOES[b.c], v = C?.tiro.v ?? 7; let x, y, perto = 1e9, a = null;
  const cx = j.at ? j.x + CX[j.mira] * 270 : j.x, cy = j.at ? j.y + SY[j.mira] * 270 : j.y, alc = b.o === w.cfg.giga ? 1500 : j.at ? 190 : 250;
  for (let i = 0; i < w.j.length; i++) { const o = w.j[i]; if (!o.vivo || o.prot > w.passo || amigo(w, i, b.o)) continue; const d = (o.x - cx) ** 2 + (o.y - cy) ** 2; if (d < alc * alc && d < perto) { perto = d; a = o; } }
  if (a) { x = a.x; y = a.y; } else if (j.at) { x = cx; y = cy; if ((b.x - cx) ** 2 + (b.y - cy) ** 2 < 100 * 100) { let d = 150 * 150; for (const t of w.t) { const q = (t.x - b.x) ** 2 + (t.y - b.y) ** 2; if (q < d) { d = q; x = t.x; y = t.y; } } } } else { const g = (w.passo * 3 + k * 37) & 255; x = j.x + CX[g] * 75; y = j.y + SY[g] * 75; if (b.o !== w.cfg.giga) { let d = 170 * 170; for (const t of w.t) if ((t.x - j.x) ** 2 + (t.y - j.y) ** 2 < 250 * 250) { const q = (t.x - b.x) ** 2 + (t.y - b.y) ** 2; if (q < d) { d = q; x = t.x; y = t.y; } } } } // sem ordem, quebram os blocos de perto
  const dx = x - b.x, dy = y - b.y, d = Math.sqrt(dx * dx + dy * dy) || 1, s = Math.min(v, d * 0.4); b.vx += ((dx / d) * s - b.vx) * 0.22; b.vy += ((dy / d) * s - b.vy) * 0.22;
}

function meio(w) { // quem chegou primeiro ao meio é o dono, até sair ou virar massinha
  const c = w.L / 2, dentro = (j) => j.vivo && (j.x - c) ** 2 + (j.y - c) ** 2 < RAIO_MEIO * RAIO_MEIO; if (w.dono >= 0 && !dentro(w.j[w.dono])) w.dono = -1;
  if (w.dono < 0) { let d = 1e9; for (const [i, j] of w.j.entries()) if (dentro(j)) { const q = (j.x - c) ** 2 + (j.y - c) ** 2; if (q < d) { d = q; w.dono = i; } } if (w.dono >= 0) w.ev.push({ t: "dono", i: w.dono }); }
  if (w.dono >= 0) { const j = w.j[w.dono]; j.meio++; if (j.meio % 20 === 0) ganhar(w, w.dono, 4); }
}

/** Um passo. vs: [[quem, código], ...] do passo. */
export function andar(w, vs) {
  w.ev = []; w.passo++; if (w.fim) return;
  if (vs) for (const [i, c] of vs) { const j = w.j[i]; if (c >= JOGA) jogarBloco(w, i, c - JOGA); else if (c < ESCOLHE) { j.mov = c & 63; if (!j.facil) { j.mira = (c >> 6) & 255; j.at = c >> 14; } } else if (c >= FACIL) { j.facil = c - FACIL; if (!j.facil) j.at = 0; } else { const o = opcoes(j)[c - ESCOLHE]; if (o !== undefined && j.vivo) { largarAjudas(w, i); const f = j.hp / vidaDe(j); j.cl = o; j.hp = f * vidaDe(j); j.rec = w.passo + 4; w.ev.push({ t: "canhao", i, c: o }); } } }
  arrumarGrade(w); tanques(w); if (!w.fim) tiros(w); if (w.passo % 3 === 0 && w.t.length < quantos(w)) bloco(w); if (w.cfg.modo === MEIO) meio(w);
}

// ---------- foto, cópia e conferência ----------
const SOLTOS = ["passo", "rng", "dono", "cora", "raiva", "golpe", "fim", "pontos"], CJ = Object.keys({ x: 0, y: 0, vx: 0, vy: 0, mov: 0, mira: 0, at: 0, hp: 0, xp: 0, nv: 0, cl: 0, pts: 0, vivo: 0, volta: 0, prot: 0, rec: 0, salva: 0, dano: 0, por: 0, abates: 0, caiu: 0, facil: 0, meio: 0, quebrou: 0, topo: 0, saiu: 0 }), CB = ["x", "y", "vx", "vy", "t", "d", "h", "r", "fim", "o", "q", "u", "up", "c"], CT = ["x", "y", "k", "hp"];
const chato = (l, c) => l.flatMap((o) => c.map((k) => o[k])), alto = (l, c) => { const r = []; for (let i = 0; i < l.length; i += c.length) { const o = {}; for (let k = 0; k < c.length; k++) o[c[k]] = l[i + k]; r.push(o); } return r; };
export const tirarFoto = (w) => JSON.stringify([SOLTOS.map((k) => w[k]), chato(w.j, CJ), chato(w.b, CB), chato(w.t, CT)]);
export function daFoto(cfg, foto) { const w = criar(cfg), [s, j, b, t] = JSON.parse(foto); SOLTOS.forEach((k, i) => { w[k] = s[i]; }); w.j = alto(j, CJ.slice(0, j.length / cfg.n)); for (const o of w.j) o.saiu ??= 0; // foto de antes do mata-mata não tinha o `saiu`
  w.b = alto(b, CB); w.t = alto(t, CT); return w; }
export const clonar = (w) => ({ ...w, pontos: [...w.pontos], ev: [], j: w.j.map((o) => ({ ...o })), b: w.b.map((o) => ({ ...o })), t: w.t.map((o) => ({ ...o })) });
export function resumo(w) { let h = w.passo; const mais = (x) => { h = Math.imul(h ^ (x | 0), 0x01000193); h ^= h >>> 13; }; mais(w.rng); mais(w.b.length); mais(w.t.length); for (const j of w.j) { mais(j.x * 64); mais(j.y * 64); mais(j.hp * 64); mais(j.pts); mais(j.cl); mais(j.nv); } for (const b of w.b) { mais(b.x * 64); mais(b.y * 64); } return h >>> 0; }
