// O mar da Frota de Sucata: uma conta que dá sempre o mesmo resultado. A sala e os aparelhos fazem a mesma, passo a passo (30 por segundo), só com os botões de cada um.
// w.j: quem navega (as pessoas e os robôs da mesa, depois 3 lugares de pirata, depois 3 barcos do comboio). w.x: caixotes. w.s: peças boiando. w.b: tiros. w.ac: o acontecimento.
import { acaso, ANCORA, cos, DX, DZ, ESCOLHE, FACIL, JOGA, pontoDaCasa, SEG, sen } from "./conta.js?v=76cacd76d3";

export const CANHAO = 0, ARIETE = 1, VELA = 2, CASCO = 3, PESCADOR = 4, IMA = 5, NADA = -1;
/** vida: quanto cada peça aguenta; onde: os lugares preferidos dela no navio. */
export const PECAS = [
  { nome: "Canhão", emoji: "💣", faz: "Atira sozinho em quem chega perto", vida: 3, onde: [2, 3, 4, 5, 7, 8, 0, 6, 1] },
  { nome: "Aríete", emoji: "🔱", faz: "Bata de frente e arranque peças", vida: 6, onde: [0, 2, 3, 7, 8, 4, 5, 6, 1] },
  { nome: "Vela", emoji: "⛵", faz: "O navio anda mais depressa", vida: 2.5, onde: [1, 6, 4, 5, 2, 3, 7, 8, 0] },
  { nome: "Casco", emoji: "🛡️", faz: "Aguenta muito e protege as vizinhas", vida: 7, onde: [7, 8, 4, 5, 2, 3, 6, 0, 1] },
  { nome: "Pescador", emoji: "🎣", faz: "Pesca e conserta o navio sozinho", vida: 3, onde: [6, 4, 5, 2, 3, 7, 8, 1, 0] },
  { nome: "Ímã", emoji: "🧲", faz: "Puxa caixotes e peças de longe", vida: 3, onde: [6, 5, 4, 3, 2, 8, 7, 1, 0] },
];
/** Os nove lugares do navio: [para a frente, para a direita]. 0 é a proa, 1 o meio, 6 a popa, 7 e 8 as abas. */
export const LUGARES = [[1.75, 0], [0, 0], [0.8, -0.8], [0.8, 0.8], [-0.8, -0.8], [-0.8, 0.8], [-1.75, 0], [0, -1.55], [0, 1.55]];
export const PIRATAS = 3, BARCOS = 3, MESA = 0, PIRATA = 1, BARCO = 2, BASE = 18; // BASE: a vida da jangada
export const vidaDe = (t, n) => PECAS[t].vida * (1.3 + 0.3 * n), escala = (j) => 1 + 0.03 * Math.min(22, j.tam);
const q3 = (v) => Math.round(v * 1000) / 1000, q5 = (v) => Math.round(v * 1e5) / 1e5, raiz = Math.sqrt;
const BOLAS = [-1.15, 0, 1.15], RAIO = 0.95; // o navio bate como três bolas em fila

function navio(t) { return { t, v: 0, x: 0, z: 0, fx: 0, fz: -1, vx: 0, vz: 0, c: 0, rx: 0, rz: -1, an: 0, im: 0, vi: BASE, pt: Array(9).fill(NADA), pn: Array(9).fill(0), pv: Array(9).fill(0), pc: Array(9).fill(0), tam: 0, es: 0, pe: [], op: [], oa: 0, nas: 0, ba: 0, fac: 0, arr: 0, per: 0, pico: 0, afu: 0, cai: 0, cx: 0, ju: 0, ul: -1, le: 0, saiu: 0 }; }
/** O que não muda durante a partida: o tamanho do mar e as pedras. */
function mapa(cfg) {
  const R = Math.round(17 + 4.6 * raiz(cfg.n)), pedras = [], quantas = 3 + Math.floor(cfg.n / 3);
  for (let k = 0; pedras.length < quantas && k < 200; k++) { const a = acaso(cfg.semente, 1, k) * 6.2831853, d = (0.2 + 0.6 * raiz(acaso(cfg.semente, 2, k))) * R, r = 1.3 + acaso(cfg.semente, 3, k) * 1.2, x = q3(sen(a) * d), z = q3(cos(a) * d); if (pedras.every((p) => (p[0] - x) * (p[0] - x) + (p[1] - z) * (p[1] - z) > (p[2] + r + 6) * (p[2] + r + 6))) pedras.push([x, z, q3(r)]); }
  return { R, R0: R, pedras };
}
/** Mata-mata: depois do primeiro minuto o mar vai encolhendo, para os últimos navios se encontrarem. */
export const ENCOLHE = [60 * SEG, 135 * SEG, 0.36]; const raioEm = (R, passo) => { const f = Math.max(0, Math.min(1, (passo - ENCOLHE[0]) / (ENCOLHE[1] - ENCOLHE[0]))); return q3(R * (1 - (1 - ENCOLHE[2]) * f)); };
/** E o golpe vai ficando mais forte: 1 no começo, 4 aos dois minutos e meio. Senão o último duelo não acaba nunca. */
const furia = (w) => (mata(w) ? 1 + Math.max(0, Math.min(3, (w.passo - ENCOLHE[0]) / (30 * SEG))) : 1);
function encolher(w) { if (w.passo <= ENCOLHE[0] || w.passo > ENCOLHE[1] || w.passo % 3) return; if (w.passo === ENCOLHE[0] + 3) w.ev.push({ t: "encolhe" }); w.P = { ...w.P, R: raioEm(w.P.R0, w.passo) }; const { R } = w.P; for (const c of w.x) if (c.x * c.x + c.z * c.z > R * R) { const f = (R * 0.95) / raiz(c.x * c.x + c.z * c.z); c.x = q3(c.x * f); c.z = q3(c.z * f); } }
/** cfg: { semente, n, lados, facil, dura (passos; 0 = sem tempo), meta (o tamanho que acaba o jogo sem tempo), manso } */
export function criar(cfg) {
  const w = { cfg, P: mapa(cfg), passo: 0, so: cfg.semente >>> 0, j: [], x: [], s: [], b: [], ac: null, na: 0, ev: [], fim: 0 }, { n } = cfg, { R } = w.P;
  for (let i = 0; i < n + PIRATAS + BARCOS; i++) {
    const j = navio(i < n ? MESA : i < n + PIRATAS ? PIRATA : BARCO); w.j.push(j); if (i >= n) { j.nas = i < n + PIRATAS ? [mata(w) ? 85 : 40, 110, 190][i - n] * SEG : 0; continue; }
    const a = (cfg.lugar[i] / n) * 6.2831853; j.x = q3(sen(a) * R * 0.72); j.z = q3(cos(a) * R * 0.72); j.fx = j.rx = q5(-sen(a)); j.fz = j.rz = q5(-cos(a)); j.v = 1; j.fac = cfg.facil[i] ? 1 : 0; livrar(w, j); j.es = 4 * SEG; j.pe.push(0); abrir(w, j);
  }
  for (let k = 0; k < Math.round(4 + 0.9 * n); k++) { const c = { x: 0, z: 0, q: 0, em: 0, ate: 0 }; w.x.push(c); lugarDeCaixote(w, c); }
  return w;
}
/** Sorteio com memória, dentro do mundo. */
function sorte(w) { w.so = (w.so + 0x6d2b79f5) >>> 0; let t = w.so; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
function livrar(w, o) { for (const [x, z, r] of w.P.pedras) { const dx = o.x - x, dz = o.z - z, d = raiz(dx * dx + dz * dz) || 1, m = r + 2.6; if (d < m) { o.x = q3(x + (dx / d) * m); o.z = q3(z + (dz / d) * m); } } }
/** Um ponto do mar longe dos navios: o melhor de alguns sorteados. */
function vazio(w, tentativas, dentro = 0.92) { let mx = 0, mz = 0, md = -1; for (let k = 0; k < tentativas; k++) { const a = sorte(w) * 6.2831853, r = raiz(sorte(w)) * w.P.R * dentro, x = sen(a) * r, z = cos(a) * r; let d = 1e9; for (const j of w.j) if (j.v) d = Math.min(d, (j.x - x) * (j.x - x) + (j.z - z) * (j.z - z)); for (const p of w.P.pedras) if ((p[0] - x) * (p[0] - x) + (p[1] - z) * (p[1] - z) < (p[2] + 1.2) * (p[2] + 1.2)) d = 0; if (d > md) { md = d; mx = x; mz = z; } } return [q3(mx), q3(mz)]; }
function lugarDeCaixote(w, c) { const [x, z] = vazio(w, 3); c.x = x; c.z = z; }
const aberto = (j, t) => { for (let k = 0; k < 9; k++) if (j.pt[k] === NADA || (j.pt[k] === t && j.pn[k] < 3)) return true; return false; };
const PESO = [3, 2, 2, 2.6, 1.6, 1.6];
/** Quantos caixotes o navio junta para montar uma peça: quanto maior, mais. É o primeiro freio de quem está na frente. */
export const custo = (j) => 1 + Math.floor(j.tam / 5);
/** Abre o próximo caixote que a pessoa pegou: três peças diferentes. Quem não tem canhão sempre recebe a chance de um. */
function abrir(w, j) {
  j.op = []; if (!j.pe.length) return; const pode = [0, 1, 2, 3, 4, 5].filter((t) => aberto(j, t)); if (!pode.length) { j.pe = []; consertar(j); return; }
  if (!j.pt.includes(CANHAO) && pode.includes(CANHAO)) { j.op.push(CANHAO); pode.splice(0, 1); }
  while (j.op.length < 3 && pode.length) { let s = 0; for (const t of pode) s += PESO[t]; s *= sorte(w); let k = 0; while (k < pode.length - 1 && (s -= PESO[pode[k]]) > 0) k++; j.op.push(pode.splice(k, 1)[0]); }
  j.oa = w.passo + (j.fac ? 7 : 10) * SEG;
}
function consertar(j) { for (let k = 0; k < 9; k++) if (j.pt[k] !== NADA) j.pv[k] = vidaDe(j.pt[k], j.pn[k]); j.vi = BASE; }
const medir = (j) => { let t = 0; for (const n of j.pn) t += n; j.tam = t; if (t > j.pico) j.pico = t; };
/** Põe uma peça: se já tem uma igual que cabe melhorar, ela sobe de nível; senão, vai para um lugar vazio. Devolve o lugar, ou -1 se só consertou. */
export function colocar(j, t, n) {
  let k = -1; for (let i = 0; i < 9; i++) if (j.pt[i] === t && j.pn[i] < 3 && (k < 0 || j.pn[i] < j.pn[k])) k = i;
  if (k < 0) for (const i of PECAS[t].onde) if (j.pt[i] === NADA) { k = i; break; }
  if (k < 0) { consertar(j); return -1; }
  if (j.pt[k] === NADA) { j.pt[k] = t; j.pn[k] = Math.min(3, n); j.pc[k] = 15; } else j.pn[k] = Math.min(3, j.pn[k] + n);
  j.pv[k] = vidaDe(t, j.pn[k]); medir(j); return k;
}
function escolher(w, i, t) { const j = w.j[i]; if (!j.v || !j.op.includes(t)) return; const q = j.pe.shift(), k = colocar(j, t, q ? 2 : 1); w.ev.push({ t: "monta", i, k, p: t, n: k < 0 ? 0 : j.pn[k] }); abrir(w, j); }
export const soma = (j, t) => { let s = 0; for (let k = 0; k < 9; k++) if (j.pt[k] === t) s += j.pn[k]; return s; };

const boia = (w, t, n, x, z, vx, vz, de) => { if (w.s.length >= 40) w.s.shift(); w.s.push({ t, n, x: q3(x), z: q3(z), vx: q5(vx), vz: q5(vz), ate: w.passo + 15 * SEG, de, li: w.passo + 40 }); };
const doLugar = (j, k) => { const e = escala(j), [f, l] = LUGARES[k]; return [j.x + (j.fx * f - j.fz * l) * e, j.z + (j.fz * f + j.fx * l) * e]; };
/** Caixote a mais (dos acontecimentos): some sozinho. */
function presente(w, x, z, q, segundos = 30) { const r = w.P.R * 0.95, d = raiz(x * x + z * z); if (d > r) { x *= r / d; z *= r / d; } const c = { x: q3(x), z: q3(z), q, em: 0, ate: w.passo + segundos * SEG }; livrar(w, c); w.x.push(c); }
/** Arranca a peça do lugar k. Ela perde um nível na queda e boia: qualquer um pega, até o dono. */
function arrancar(w, i, k, por) {
  const j = w.j[i], [x, z] = doLugar(j, k), dx = x - j.x || 0.1, dz = z - j.z, d = raiz(dx * dx + dz * dz) || 1, t = j.pt[k], n = Math.max(1, j.pn[k] - 1), f = 0.11 + sorte(w) * 0.05;
  boia(w, t, n, x, z, (dx / d) * f + j.vx * 0.4, (dz / d) * f + j.vz * 0.4, i); w.ev.push({ t: "arranca", i, k, p: t, n: j.pn[k], por, x: q3(x), z: q3(z) });
  j.pt[k] = NADA; j.pn[k] = 0; j.pv[k] = 0; j.per++; medir(j); j.es = w.passo + Math.round((j.t ? 18 : j.fac ? 90 : j.tam >= 9 ? 28 : 48) / furia(w)); if (por >= 0 && por !== i) w.j[por].arr++;
}
/** Um golpe no ponto (x, z): acerta a peça mais perto dali. Onde não há peça, é a jangada que sofre. */
export function ferir(w, i, x, z, d, por) {
  const j = w.j[i]; if (!j.v || j.es > w.passo || w.fim) return false; if (por >= 0 && poupa(w, w.j[por], j)) return false; if (por >= 0 && w.cfg.lados[por] !== undefined && w.cfg.lados[por] === w.cfg.lados[i]) return false;
  if (j.fac || j.t === PIRATA) d *= 0.5; if (j.t === MESA && j.tam <= 3) d *= 0.6; d *= furia(w) * (1 - 0.12 * Math.min(5, soma(j, CASCO))); const e = escala(j), dx = (x - j.x) / e, dz = (z - j.z) / e, f = dx * j.fx + dz * j.fz, l = -dx * j.fz + dz * j.fx; let k = -1, m = 1.7;
  for (let q = 0; q < 9; q++) if (j.pt[q] !== NADA) { const a = LUGARES[q][0] - f, b = LUGARES[q][1] - l, r = a * a + b * b * (j.pt[q] === CASCO ? 0.5 : 1); if (r < m) { m = r; k = q; } }
  j.ul = por; j.le = w.passo; w.ev.push({ t: "bate", i, k, x: q3(x), z: q3(z), por });
  if (k >= 0) { j.pv[k] = q3(j.pv[k] - d); if (j.pv[k] <= 0) arrancar(w, i, k, por); } else { if (mata(w) && w.passo < ENCOLHE[0]) d *= 0.6; j.vi = q3(j.vi - d); if (j.vi <= 0) afundar(w, i, por); } return true;
}
function afundar(w, i, por) {
  const j = w.j[i]; let soltas = 0; for (let k = 0; k < 9 && soltas < 3; k++) if (j.pt[k] !== NADA) { arrancar(w, i, k, -1); soltas++; }
  w.ev.push({ t: "afunda", i, por, x: j.x, z: j.z }); if (por >= 0) w.j[por].afu++; j.cai++; j.v = 0; j.pt.fill(NADA); j.pn.fill(0); j.pv.fill(0); j.tam = 0; j.pe = []; j.op = []; j.ju = 0; j.an = j.im = 0; j.vx = j.vz = 0;
  if (j.t === MESA) { j.nas = w.passo + 3 * SEG; if (mata(w)) { j.saiu = w.passo; j.nas = w.passo + 2 * SEG; } } else if (j.t === PIRATA) { j.nas = w.passo + 26 * SEG; presente(w, j.x, j.z, 1); } else for (let k = 0; k < 3; k++) presente(w, j.x + (sorte(w) - 0.5) * 4, j.z + (sorte(w) - 0.5) * 4, k ? 0 : 1);
}
/** Mata-mata: quem afunda sai, e `nas` passa a ser quando ele pode jogar o próximo caixote. */
export const mata = (w) => w.cfg.renasce === false, PRESENTE = 8 * SEG;
function jogarCaixote(w, i, k) { const j = w.j[i]; if (!j.saiu || w.passo < j.nas || w.x.filter((c) => c.ate).length >= 14) return; const [x, z] = pontoDaCasa(k, w.P.R); if (x * x + z * z >= w.P.R * w.P.R) return; j.nas = w.passo + PRESENTE; presente(w, x, z, 0); w.ev.push({ t: "presente", i, x: q3(x), z: q3(z) }); }
/** Volta como jangada, num canto vazio, com dois caixotes para abrir. */
function renascer(w, j) { [j.x, j.z] = vazio(w, 8, 0.8); livrar(w, j); const d = raiz(j.x * j.x + j.z * j.z) || 1; j.fx = j.rx = q5(-j.x / d); j.fz = j.rz = q5(-j.z / d); if (!(j.fx || j.fz)) j.fz = j.rz = -1; j.v = 1; j.vi = BASE; j.es = w.passo + 4 * SEG; j.pe = [0, 0]; j.ul = -1; abrir(w, j); w.ev.push({ t: "volta", i: w.j.indexOf(j) }); }

/** Quem está na frente entre as pessoas e os robôs da mesa (-1 se ninguém tem peça). */
export function maior(w, min = 1) { let m = -1; for (let i = 0; i < w.cfg.n; i++) if (w.j[i].v && w.j[i].tam >= min && (m < 0 || w.j[i].tam > w.j[m].tam)) m = i; return m; }
const ARMA = [CANHAO, CASCO, ARIETE, CANHAO, VELA, CASCO];
/** O pirata nasce longe, do tamanho certo para incomodar o maior navio, e vai atrás dele. */
function pirata(w, j) {
  const m = maior(w, 5); if (m < 0) { j.nas = w.passo + 4 * SEG; return; } const L = w.j[m], g = Math.max(3, Math.min(18, Math.round(L.tam * (w.cfg.manso ? 0.5 : 0.9)))), d = raiz(L.x * L.x + L.z * L.z) || 1;
  j.x = q3((-L.x / d) * w.P.R * 0.95); j.z = q3((-L.z / d) * w.P.R * 0.95); if (d < 2) j.x = w.P.R * 0.9; livrar(w, j); j.fx = j.rx = q5(L.x / d); j.fz = j.rz = q5(L.z / d); if (!(j.fx || j.fz)) j.fx = j.rx = -1; j.v = 1; j.vi = BASE; j.es = 0; for (let k = 0; k < g; k++) colocar(j, ARMA[k % 6], 1); j.ba = m; w.ev.push({ t: "pirata", i: w.j.indexOf(j), a: m });
}
function rumoDoPirata(w, j) {
  if (w.passo % 45 === 0 || !w.j[j.ba]?.v) { const m = maior(w, 3); if (m >= 0) j.ba = m; } const L = w.j[j.ba]; let dx = L.v ? L.x - j.x : -j.x, dz = L.v ? L.z - j.z : -j.z; const d = raiz(dx * dx + dz * dz) || 1; dx /= d; dz /= d;
  if (L.v && d < 6.5) { const s = dx * j.fz - dz * j.fx > 0 ? 1 : -1, k = d < 4.5 ? -0.5 : 0.25; const a = -dz * s * -1 + dx * k, b = dx * s * -1 + dz * k; dx = a; dz = b; } // perto: roda em volta
  const f = desvia(w, j, dx, dz); j.rx = f[0]; j.rz = f[1];
}
/** Desvia o rumo das pedras e da beirada. */
export function desvia(w, j, dx, dz) {
  const d0 = raiz(dx * dx + dz * dz) || 1; dx /= d0; dz /= d0;
  for (const [x, z, r] of w.P.pedras) { const px = x - j.x, pz = z - j.z, f = px * dx + pz * dz; if (f < 0 || f > r + 7) continue; const l = px * -dz + pz * dx, m = r + 1.5 * escala(j); if (l < m && l > -m) { const s = l > 0 ? -1 : 1; dx += -dz * s * 1.1; dz += dx * s * 1.1; } }
  const rr = raiz(j.x * j.x + j.z * j.z), fora = rr - (w.P.R - 4); if (fora > 0 && (dx * j.x + dz * j.z) > 0) { dx -= (j.x / rr) * fora * 0.35; dz -= (j.z / rr) * fora * 0.35; }
  const d = raiz(dx * dx + dz * dz) || 1; return [q5(dx / d), q5(dz / d)];
}

// ---------- os acontecimentos: baleia, comboio e polvo, um a cada 70 segundos mais ou menos ----------
export const BALEIA = 0, COMBOIO = 1, POLVO = 2, CADA = 70 * SEG;
export const ordem = (w, k) => (Math.floor(acaso(w.cfg.semente, 77) * 3) + k) % 3;
function acontecer(w) {
  const { P } = w, comeca = 45 * SEG + w.na * CADA; if (!w.ac && w.passo >= comeca && (!w.cfg.dura || w.passo < w.cfg.dura - 25 * SEG)) {
    const t = ordem(w, w.na++), a = sorte(w) * 6.2831853, sx = q5(sen(a)), sz = q5(cos(a)), lado = (sorte(w) - 0.5) * P.R * 0.7; w.ac = { t, em: w.passo, x: q3(sx * P.R - sz * lado), z: q3(sz * P.R + sx * lado), dx: -sx, dz: -sz, vi: 0, te: [], n: 0 };
    if (t === POLVO) { const v = vazio(w, 4, 0.5); w.ac.x = v[0]; w.ac.z = v[1]; w.ac.vi = 12 + 2 * w.cfg.n; livrar(w, w.ac); }
    if (t === COMBOIO) for (let k = 0; k < BARCOS; k++) { const j = w.j[w.cfg.n + PIRATAS + k]; Object.assign(j, navio(BARCO)); j.v = 1; j.vi = 5; j.x = q3(w.ac.x + sx * k * 5.5); j.z = q3(w.ac.z + sz * k * 5.5); j.fx = j.rx = -sx; j.fz = j.rz = -sz; }
    w.ev.push({ t: "acontece", q: t, x: w.ac.x, z: w.ac.z });
  }
  const A = w.ac; if (!A) return; const k = w.passo - A.em;
  if (A.t === BALEIA) {
    if (k > 60) { A.x = q3(A.x + A.dx * 0.1); A.z = q3(A.z + A.dz * 0.1); } if (k > 90 && k % 40 === 0) { const s = sorte(w) * 6.2831853, d = 3 + sorte(w) * 3; presente(w, A.x + sen(s) * d, A.z + cos(s) * d, k % 200 === 0 ? 1 : 0, 25); w.ev.push({ t: "esguicho", x: A.x, z: A.z }); }
    if (k > 60) for (const j of w.j) if (j.v) { const dx = j.x - A.x, dz = j.z - A.z, d2 = dx * dx + dz * dz; if (d2 < 14) { const d = raiz(d2) || 1, f = (3.75 - d) * 0.03; j.vx += (dx / d) * f; j.vz += (dz / d) * f; } }
    if (k > 60 && A.x * A.dx + A.z * A.dz > P.R) w.ac = null;
  } else if (A.t === COMBOIO) {
    let vivos = 0; for (let q = 0; q < BARCOS; q++) { const j = w.j[w.cfg.n + PIRATAS + q]; if (!j.v) continue; if (j.x * A.dx + j.z * A.dz > P.R) { j.v = 0; continue; } vivos++; const f = desvia(w, j, A.dx, A.dz); j.rx = f[0]; j.rz = f[1]; } if (!vivos) w.ac = null;
  } else {
    if (k > 75 && k % (w.cfg.manso ? 60 : 42) === 0 && k < 27 * SEG) { let m = -1, md = 121; for (let i = 0; i < w.j.length; i++) { const j = w.j[i]; if (!j.v || j.t === BARCO) continue; const d = (j.x - A.x) * (j.x - A.x) + (j.z - A.z) * (j.z - A.z) + sorte(w) * 30; if (d < md) { md = d; m = i; } } if (m >= 0) A.te.push([q3(w.j[m].x + w.j[m].vx * 14), q3(w.j[m].z + w.j[m].vz * 14), w.passo + 34]); }
    for (const t of A.te) if (t[2] === w.passo) { w.ev.push({ t: "tapa", x: t[0], z: t[1] }); for (let i = 0; i < w.j.length; i++) { const j = w.j[i], dx = j.x - t[0], dz = j.z - t[1], d = raiz(dx * dx + dz * dz) || 1; if (j.v && d < 1.7 + escala(j)) { ferir(w, i, t[0], t[1], 2.6, -1); j.vx += (dx / d) * 0.12; j.vz += (dz / d) * 0.12; } } } A.te = A.te.filter((t) => t[2] > w.passo - 14);
    if (A.vi <= 0) { for (let q = 0; q < 4; q++) presente(w, A.x + [2, -2, 0, 0][q], A.z + [0, 0, 2, -2][q], 1); w.ev.push({ t: "polvofoi", x: A.x, z: A.z, g: 1 }); w.ac = null; } else if (k >= 30 * SEG) { w.ev.push({ t: "polvofoi", x: A.x, z: A.z, g: 0 }); w.ac = null; }
  }
}

function andarNavio(w, j) {
  const soVela = Math.min(6, soma(j, VELA)), pesado = 1 - 0.011 * Math.min(27, j.tam); let vm = (j.t === BARCO ? 0.085 : j.t === PIRATA ? 0.14 : 0.155) * (1 + 0.13 * soVela) * pesado, k = 0.06, gira = 0.06 * pesado;
  if (j.t === MESA) { const d = j.c & 31, ancora = !!(j.c & ANCORA); if (d) { j.rx = DX[d]; j.rz = DZ[d]; } if (ancora) { j.an++; vm = 0; k = 0.09; gira = 0.17; j.im = 0; } else { if (j.an >= 9) j.im = 24; j.an = 0; } if (j.im > 0) { j.im--; vm *= 1.75; k = 0.13; } }
  // gira a proa na direção pedida, sem passar dela
  const cr = j.fx * j.rz - j.fz * j.rx, pt = j.fx * j.rx + j.fz * j.rz, S = sen(gira), C = cos(gira); if (pt > C) { j.fx = j.rx; j.fz = j.rz; } else { const s = cr >= 0 ? S : -S, x = j.fx * C - j.fz * s, z = j.fx * s + j.fz * C, d = raiz(x * x + z * z); j.fx = x / d; j.fz = z / d; }
  j.vx += (j.fx * vm - j.vx) * k; j.vz += (j.fz * vm - j.vz) * k; j.x += j.vx; j.z += j.vz;
}
function paredes(w, j) {
  const e = escala(j), { R, pedras } = w.P;
  for (const [x, z, r] of pedras) for (const o of BOLAS) { const dx = j.x + j.fx * o * e - x, dz = j.z + j.fz * o * e - z, m = r + RAIO * e, d2 = dx * dx + dz * dz; if (d2 >= m * m) continue; const d = raiz(d2) || 1, nx = dx / d, nz = dz / d, f = j.vx * nx + j.vz * nz; j.x += nx * (m - d); j.z += nz * (m - d); if (f < 0) { j.vx -= nx * f * 1.4; j.vz -= nz * f * 1.4; } }
  const A = w.ac; if (A?.t === POLVO && w.passo - A.em > 45) for (const o of BOLAS) { const dx = j.x + j.fx * o * e - A.x, dz = j.z + j.fz * o * e - A.z, m = 1.5 + RAIO * e, d2 = dx * dx + dz * dz; if (d2 >= m * m) continue; const d = raiz(d2) || 1, nx = dx / d, nz = dz / d, f = j.vx * nx + j.vz * nz, q = Math.min(0.25, m - d); j.x += nx * q; j.z += nz * q; if (f < 0) { j.vx -= nx * f * 1.4; j.vz -= nz * f * 1.4; } } // o polvo é firme, mas empurra devagar quem estava onde ele subiu
  if (j.t !== BARCO) { const d = raiz(j.x * j.x + j.z * j.z); if (d > R) { const x = j.x / d, z = j.z / d, f = j.vx * x + j.vz * z; j.x = x * R; j.z = z * R; if (f > 0) { j.vx -= x * f; j.vz -= z * f; } } }
}
function trombadas(w) {
  const { j } = w; for (let a = 0; a < j.length; a++) if (j[a].v) for (let b = a + 1; b < j.length; b++) if (j[b].v) {
    const A = j[a], B = j[b], ea = escala(A), eb = escala(B), X = B.x - A.x, Z = B.z - A.z, lim = 2.15 * (ea + eb); if (X * X + Z * Z > lim * lim) continue; let pior = 0, nx = 0, nz = 0, oa = 0, ob = 0;
    for (const p of BOLAS) for (const q of BOLAS) { const dx = X + B.fx * q * eb - A.fx * p * ea, dz = Z + B.fz * q * eb - A.fz * p * ea, m = RAIO * (ea + eb), d2 = dx * dx + dz * dz; if (d2 >= m * m) continue; const d = raiz(d2) || 0.01; if (m - d > pior) { pior = m - d; nx = dx / d; nz = dz / d; oa = p; ob = q; } } if (!pior) continue;
    const ma = 4 + A.tam, mb = 4 + B.tam, s = ma + mb, va = A.vx * A.fx + A.vz * A.fz, vb = B.vx * B.fx + B.vz * B.fz, fa = A.fx * nx + A.fz * nz, fb = -(B.fx * nx + B.fz * nz); A.x -= nx * pior * (mb / s); A.z -= nz * pior * (mb / s); B.x += nx * pior * (ma / s); B.z += nz * pior * (ma / s);
    const px = A.x + A.fx * oa * ea + nx * RAIO * ea, pz = A.z + A.fz * oa * ea + nz * RAIO * ea, f = (A.vx - B.vx) * nx + (A.vz - B.vz) * nz; if (f > 0) { const g = f * 1.3; A.vx -= nx * g * (mb / s); A.vz -= nz * g * (mb / s); B.vx += nx * g * (ma / s); B.vz += nz * g * (ma / s); }
    if (oa > 0 && fa > 0.6 && va > 0.075) chifrar(w, a, b, px, pz); if (ob > 0 && fb > 0.6 && vb > 0.075) chifrar(w, b, a, px, pz);
  }
}
/** Bater com a proa. Sem aríete quase não machuca. */
function chifrar(w, i, a, x, z) { const j = w.j[i]; if (j.v === 0 || (j.t !== PIRATA && j.ba > w.passo) || w.passo < 60) return; const n = soma(j, ARIETE); if (j.t === PIRATA && w.passo % 30) return; if (j.t !== PIRATA) j.ba = w.passo + 24; w.ev.push({ t: "tromba", i, a, n, x: q3(x), z: q3(z) }); ferir(w, a, x, z, n ? (1.7 + 0.8 * Math.min(4, n)) * (j.im > 0 ? 1.35 : 1) : 0.6, i); }

/** Navio grande não arranca nada de quem mal começou: a jangada pequena está a salvo dos tiros e trombadas dele. */
const poupa = (w, de, o) => !(mata(w) && w.passo > ENCOLHE[0]) && o.t === MESA && o.tam <= 3 && de.tam >= 7 && de.t !== BARCO;
const ALCANCE = 8.6, VEL = 0.36;
function atirar(w, i) {
  const j = w.j[i]; for (let k = 0; k < 9; k++) if (j.pt[k] === CANHAO) {
    if (j.pc[k] > 0) { j.pc[k]--; continue; } if ((w.passo + k + i) % 4) continue; const n = j.pn[k], al = ALCANCE + 0.5 * n, [ox, oz] = doLugar(j, k); let m = -1, md = al * al;
    for (let a = 0; a < w.j.length; a++) { const o = w.j[a]; if (a === i || !o.v || o.es > w.passo) continue; if (w.cfg.lados[a] !== undefined && w.cfg.lados[a] === w.cfg.lados[i]) continue; if (poupa(w, j, o) || (j.t === PIRATA && a !== j.ba) || (o.t === PIRATA && o.ba !== i)) continue; const d = (o.x - ox) * (o.x - ox) + (o.z - oz) * (o.z - oz); if (d < md) { md = d; m = a; } }
    let ax, az, vx = 0, vz = 0; if (m >= 0) { const o = w.j[m], q = (sorte(w) * 2.6 - 1.3) * escala(o); ax = o.x + o.fx * q; az = o.z + o.fz * q; vx = o.vx; vz = o.vz; } else if (w.ac?.t === POLVO && j.t === MESA && w.passo - w.ac.em > 60 && (w.ac.x - ox) * (w.ac.x - ox) + (w.ac.z - oz) * (w.ac.z - oz) < md) { ax = w.ac.x; az = w.ac.z; } else continue;
    const d0 = raiz((ax - ox) * (ax - ox) + (az - oz) * (az - oz)), T = d0 / VEL; ax += vx * T * 0.8 + (sorte(w) - 0.5) * d0 * 0.12; az += vz * T * 0.8 + (sorte(w) - 0.5) * d0 * 0.12; const dx = ax - ox, dz = az - oz, d = raiz(dx * dx + dz * dz) || 1; w.b.push({ x: q3(ox), z: q3(oz), vx: q5((dx / d) * VEL), vz: q5((dz / d) * VEL), i, d: 0.75 + 0.25 * n, f: w.passo + Math.ceil((al + 1.5) / VEL), n: w.passo });
    j.pc[k] = [0, 50, 40, 32][n]; w.ev.push({ t: "tiro", i, k, x: q3(ox), z: q3(oz) });
  }
}
function tiros(w) {
  const { b } = w; let q = 0; for (let k = 0; k < b.length; k++) {
    const t = b[k]; t.x = q3(t.x + t.vx); t.z = q3(t.z + t.vz); let vivo = t.f > w.passo;
    if (vivo) for (const [x, z, r] of w.P.pedras) if ((x - t.x) * (x - t.x) + (z - t.z) * (z - t.z) < r * r) { vivo = false; w.ev.push({ t: "splash", x: t.x, z: t.z }); break; }
    if (vivo && w.ac?.t === POLVO && t.i < w.cfg.n && (w.ac.x - t.x) * (w.ac.x - t.x) + (w.ac.z - t.z) * (w.ac.z - t.z) < 3.4) { w.ac.vi -= t.d; w.ev.push({ t: "noPolvo", x: t.x, z: t.z }); vivo = false; }
    if (vivo) busca: for (let a = 0; a < w.j.length; a++) { const o = w.j[a]; if (a === t.i || !o.v) continue; const e = escala(o), dx = t.x - o.x, dz = t.z - o.z; if (dx * dx + dz * dz > 5.4 * e * e) continue; if (w.cfg.lados[a] !== undefined && w.cfg.lados[a] === w.cfg.lados[t.i]) continue; for (const p of BOLAS) { const x = dx - o.fx * p * e, z = dz - o.fz * p * e; if (x * x + z * z < e * e * 0.95) { ferir(w, a, t.x, t.z, t.d, t.i); vivo = false; break busca; } } }
    else if (t.f <= w.passo) w.ev.push({ t: "splash", x: t.x, z: t.z }); if (vivo) b[q++] = t;
  } b.length = q;
}
/** Mais um caixote (o dourado vale dois), ou uma peça que o navio já tem. Juntou o bastante: abre uma escolha. */
function juntar(w, j, q) { j.ju += q ? 2 : 1; if (j.ju < custo(j)) return; j.ju = 0; j.pe.push(q); if (j.pe.length === 1) abrir(w, j); }
function recolher(w) {
  const { cfg } = w; for (let i = 0; i < cfg.n; i++) {
    const j = w.j[i]; if (!j.v) continue; const e = escala(j), im = soma(j, IMA), puxa = im ? 4.5 + 2 * Math.min(5, im) + e : 0, pega = 1.75 * e + (j.fac ? 0.7 : 0.35);
    for (const c of w.x) { if (c.em > w.passo) continue; const dx = j.x - c.x, dz = j.z - c.z, d2 = dx * dx + dz * dz; if (d2 < pega * pega) { if (j.pe.length >= 3) continue; if (c.ate) c.ate = 1; else { c.em = w.passo + Math.round((12 + 8 * sorte(w)) * SEG); lugarDeCaixote(w, c); } j.cx++; w.ev.push({ t: "caixote", i, q: c.q }); juntar(w, j, c.q); } else if (puxa && d2 < puxa * puxa && j.pe.length < 3) { const d = raiz(d2); c.x = q3(c.x + (dx / d) * 0.13); c.z = q3(c.z + (dz / d) * 0.13); } }
    for (const s of w.s) { if (s.ate <= w.passo || (s.de === i && s.li > w.passo)) continue; const dx = j.x - s.x, dz = j.z - s.z, d2 = dx * dx + dz * dz; if (d2 < pega * pega) { const nova = !j.pt.includes(s.t) && j.pt.includes(NADA); if (!nova && j.pe.length >= 3) continue; s.ate = 0; if (!nova) { juntar(w, j, 0); w.ev.push({ t: "pesca", i, k: -1, p: s.t, n: 0, meu: s.de === i ? 1 : 0 }); continue; } const k = colocar(j, s.t, s.n); w.ev.push({ t: "pesca", i, k, p: s.t, n: k < 0 ? 0 : j.pn[k], meu: s.de === i ? 1 : 0 }); } else if (puxa && d2 < puxa * puxa) { const d = raiz(d2); s.x = q3(s.x + (dx / d) * 0.13); s.z = q3(s.z + (dz / d) * 0.13); } }
  }
  w.x = w.x.filter((c) => !c.ate || c.ate > w.passo); w.s = w.s.filter((s) => s.ate > w.passo); for (const s of w.s) if (s.vx || s.vz) { s.x = q3(s.x + s.vx); s.z = q3(s.z + s.vz); s.vx = q5(s.vx * 0.94); s.vz = q5(s.vz * 0.94); if (Math.abs(s.vx) + Math.abs(s.vz) < 0.004) s.vx = s.vz = 0; const d = raiz(s.x * s.x + s.z * s.z), R = w.P.R; if (d > R) { s.x = q3((s.x * R) / d); s.z = q3((s.z * R) / d); } }
}
function cuidar(w, i) {
  const j = w.j[i], n = soma(j, PESCADOR); if (n && (w.passo + i * 7) % Math.max(45, 140 - 20 * n) === 0) { let k = -1, m = 0.999; for (let q = 0; q < 9; q++) if (j.pt[q] !== NADA) { const f = j.pv[q] / vidaDe(j.pt[q], j.pn[q]); if (f < m) { m = f; k = q; } } if (j.vi < BASE && j.vi / BASE < m) { j.vi = q3(Math.min(BASE, j.vi + 3)); w.ev.push({ t: "peixe", i }); } else if (k >= 0) { j.pv[k] = q3(Math.min(vidaDe(j.pt[k], j.pn[k]), j.pv[k] + 3)); w.ev.push({ t: "peixe", i }); } }
  if (j.vi < BASE && w.passo - j.le > 5 * SEG && w.passo % 30 === 0) j.vi = q3(Math.min(BASE, j.vi + 0.5));
  if (j.op.length && w.passo >= j.oa) escolher(w, i, j.op[0]);
}

/** Um passo. entradas: [[quem, código], ...] */
export function andar(w, entradas) {
  w.ev = []; if (w.fim) return; w.passo++;
  if (entradas) for (const [i, c] of entradas) { const j = w.j[i]; if (!j || i >= w.cfg.n) continue; if (c >= JOGA) jogarCaixote(w, i, c - JOGA); else if (c < 64) j.c = c; else if (c >= FACIL) j.fac = c - FACIL; else escolher(w, i, c - ESCOLHE); }
  for (const j of w.j) { if (!j.v) { if (j.t !== BARCO && !j.saiu && w.passo >= j.nas) j.t === MESA ? renascer(w, j) : pirata(w, j); continue; } if (j.t === PIRATA) rumoDoPirata(w, j); andarNavio(w, j); }
  if (mata(w)) encolher(w); acontecer(w); trombadas(w); for (const j of w.j) if (j.v) { paredes(w, j); j.x = q3(j.x); j.z = q3(j.z); j.vx = q5(j.vx); j.vz = q5(j.vz); j.fx = q5(j.fx); j.fz = q5(j.fz); }
  for (let i = 0; i < w.cfg.n + PIRATAS; i++) if (w.j[i].v) atirar(w, i); tiros(w); recolher(w); for (let i = 0; i < w.cfg.n; i++) if (w.j[i].v) cuidar(w, i);
  if (w.cfg.dura ? w.passo >= w.cfg.dura : chegou(w) || w.passo >= 25 * 60 * SEG) { w.fim = w.passo; w.ev.push({ t: "fim" }); }
}
function chegou(w) { const { n, lados, meta, times } = w.cfg; if (mata(w)) return false; if (times) return [0, 1].some((t) => { let s = 0; for (let i = 0; i < n; i++) if (lados[i] === t) s += w.j[i].tam; return s >= meta; }); for (let i = 0; i < n; i++) if (w.j[i].tam >= meta) return true; return false; }

// ---------- a foto: tudo que muda, em texto. Refaz o mar igualzinho. ----------
export const tirarFoto = (w) => { const { cfg, P, ev, ...r } = w; void cfg; void P; void ev; r.j = w.j.map((j) => Object.values(j)); r.x = w.x.map((c) => Object.values(c)); r.s = w.s.map((c) => Object.values(c)); r.b = w.b.map((c) => Object.values(c)); return JSON.stringify(r); };
const CJ = Object.keys(navio(0)), CX = ["x", "z", "q", "em", "ate"], CS = ["t", "n", "x", "z", "vx", "vz", "ate", "de", "li"], CB = ["x", "z", "vx", "vz", "i", "d", "f", "n"], monta = (c) => (v) => { const o = {}; for (let i = 0; i < c.length; i++) o[c[i]] = v[i] ?? 0; return o; };
export function daFoto(cfg, foto) { const r = JSON.parse(foto); const P = mapa(cfg); if (cfg.renasce === false) P.R = raioEm(P.R0, r.passo - (r.passo % 3)); return { cfg, P, passo: r.passo, so: r.so, j: r.j.map(monta(CJ)), x: r.x.map(monta(CX)), s: r.s.map(monta(CS)), b: r.b.map(monta(CB)), ac: r.ac, na: r.na, ev: [], fim: r.fim }; }
export function clonar(w) { return { ...w, j: w.j.map((j) => ({ ...j, pt: j.pt.slice(), pn: j.pn.slice(), pv: j.pv.slice(), pc: j.pc.slice(), pe: j.pe.slice(), op: j.op.slice() })), x: w.x.map((c) => ({ ...c })), s: w.s.map((c) => ({ ...c })), b: w.b.map((c) => ({ ...c })), ac: w.ac && { ...w.ac, te: w.ac.te.map((t) => t.slice()) }, ev: [] }; }
/** Um número que muda se qualquer coisa do mar mudar. */
export function resumo(w) { const t = tirarFoto(w); let h = 2166136261; for (let i = 0; i < t.length; i++) h = Math.imul(h ^ t.charCodeAt(i), 16777619); return h >>> 0; }
