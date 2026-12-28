// O motor do Bicho Cresce: passos fixos, a mesma conta na sala e em cada aparelho. Pela rede só passa o que cada um apertou.
// Sem relógio, sem Math.random, sem tela. Os bichos do lugar (robôs) entram como os outros: a cabeça deles mora em robos.js, só na sala.
import { HABILIDADES, MUNDOS, TOPO } from "./bichos.js?v=e68027fb61";
import { acaso, cos, DT, DX, DY, FACIL, GRADE, HAB, seg, sen, SOLTA } from "./conta.js?v=e68027fb61";

export const RAIOS = [0.62, 0.72, 0.83, 0.95, 1.09, 1.25, 1.43, 1.64, 1.88, 2.15, 2.6];
/** Até este degrau o bicho cabe na toca. */
export const CABE = 3;
export const PRECISA = [14, 26, 38, 52, 68, 86, 102, 118, 134, 150, 1e9]; // quanto comer para subir cada degrau
export const REINADO = seg(12); // quem chega ao topo passeia por este tempo, e a partida acaba
const NUVENS = 8, R2 = 0.75;
const CAMPOS = ["x", "y", "vx", "vy", "ix", "iy", "fx", "fy", "c", "n", "xp", "vivo", "volta", "prot", "hab", "rec", "pede", "tonto", "lento", "fome", "cai", "facil", "comeu", "bichos", "foi", "maior", "topo", "vista", "saiu"];
/** Mata-mata: pessoa comida não volta. Os bichos do lugar continuam voltando: são a comida e o perigo. */
export const mata = (cfg) => cfg.renasce === false;
/** No Fácil a pessoa aguenta duas mordidas; na terceira, sai. */
export const VIDAS_FACIL = 3, ESPERA = seg(8), CALMA = seg(10), VALE_BONUS = 8;
/** É pessoa e ainda está na partida? */
const joga = (w, k) => w.cfg.gente[k] && !w.j[k]?.saiu;
export const habDe = (w, j) => HABILIDADES[w.M.bichos[j.n].hab];
export const tipoDe = (w, j) => w.M.bichos[j.n].hab;
/** Está usando a habilidade agora? Devolve o tipo, ou "". */
export const usando = (w, j) => (j.vivo && j.hab > w.passo ? tipoDe(w, j) : "");

/** cfg: { mundo, semente, n, gente (é pessoa?), facil, larg, alto }: tudo por bicho, na mesma ordem. */
export const tamanho = (n) => { const a = Math.round(26 + 13.5 * Math.sqrt(n)); return { larg: a, alto: Math.round(a * 0.68) }; };

/** O lugar: pedras (ninguém passa), tocas (só pequenos entram), moitas (escondem) e correntes (empurram). Sai da semente, não vai na foto. */
export function mapa(cfg) {
  const { larg: W, alto: H, semente: s } = cfg, area = W * H, P = { pedras: [], tocas: [], moitas: [], correntes: [] }, todos = [];
  const poe = (lista, quantos, r0, r1, folga, k) => {
    for (let i = 0, t = 0; i < quantos && t < quantos * 12; t++) {
      const r = Math.round((r0 + (r1 - r0) * acaso(s, k, t, 1)) * 100) / 100, x = Math.round((r + 2 + acaso(s, k, t, 2) * (W - 2 * r - 4)) * 100) / 100, y = Math.round((r + 2 + acaso(s, k, t, 3) * (H - 2 * r - 4)) * 100) / 100;
      if (todos.some((o) => (o.x - x) * (o.x - x) + (o.y - y) * (o.y - y) < (o.r + r + folga) * (o.r + r + folga))) continue;
      const o = { x, y, r, v: Math.floor(acaso(s, k, t, 4) * 3) }; todos.push(o); lista.push(o); i++;
    }
  };
  poe(P.tocas, Math.max(3, Math.round(area / 620)), 1.7, 2, 6, 11); poe(P.pedras, Math.round(area / 330), 1.1, 2, 5.6, 12); poe(P.moitas, Math.round(area / 300), 2, 3, 1.5, 13);
  for (let i = 0; i < Math.max(2, Math.round(area / 900)); i++) { // faixas de água ou vento (na mata, trilhas de folha seca)
    const a = acaso(s, 14, i, 1) * 6.2831, r = 4.2 + acaso(s, 14, i, 2) * 1.5; P.correntes.push({ x: r + acaso(s, 14, i, 3) * (W - 2 * r), y: r + acaso(s, 14, i, 4) * (H - 2 * r), r, dx: cos(a) * 2.7, dy: sen(a) * 2.7 });
  }
  return P;
}

const bichoNovo = () => Object.fromEntries(CAMPOS.map((c) => [c, 0]));
export function criar(cfg) {
  const k = Math.round((cfg.larg * cfg.alto) / 14), w = { cfg, M: MUNDOS[cfg.mundo], P: mapa(cfg), passo: 0, j: [], g: new Uint16Array(k), v: new Int32Array(k), fx: new Float64Array(k), fy: new Float64Array(k), nu: [], ex: [], rei: -1, fimEm: 0, fim: 0, ev: [] };
  for (let i = 0; i < k; i++) semear(w, i);
  for (let i = 0; i < cfg.n; i++) { const j = bichoNovo(); w.j.push(j); j.facil = cfg.facil[i] ? 1 : 0; }
  for (let i = 0; i < cfg.n; i++) { if (!cfg.gente[i]) w.j[i].n = degrauDeRobo(w, i); w.j[i].maior = w.j[i].n; nascer(w, i, mata(cfg) ? CALMA : seg(3)); }
  w.ev = []; return w;
}
/** Comida: o lugar e o tipo saem do número dela e de quantas vezes já foi comida. */
function semear(w, i) {
  const { larg: W, alto: H, semente: s } = w.cfg; let x = 0, y = 0;
  for (let t = 0; t < 6; t++) { x = 1 + acaso(s, 1000 + i, w.g[i], t) * (W - 2); y = 1 + acaso(s, 5000 + i, w.g[i], t) * (H - 2); if (!dentro(w.P.pedras, x, y, 0.5) && !dentro(w.P.tocas, x, y, 0.3)) break; }
  w.fx[i] = x; w.fy[i] = y;
}
/** Uma em cada oito é das grandes e vale 4. */
export const vale = (i) => (i % 8 === 0 ? 4 : 1);
export function dentro(lista, x, y, folga = 0) { for (const o of lista) { const dx = x - o.x, dy = y - o.y, r = o.r + folga; if (dx * dx + dy * dy < r * r) return o; } return null; }

/** Até onde um robô pode passar de uma pessoa: lá em cima, só um degrau. O topo é só para gente. */
const acimaDe = (n) => n + (n >= 4 ? 1 : 2);
/** No mata-mata o lugar vai ficando mais bravo, de 0 a 4: a cada 40 segundos os bichos do lugar crescem mais e correm mais. É o que faz a partida acabar. */
export const aperto = (w) => (mata(w.cfg) ? Math.min(4, Math.floor(w.passo / seg(40))) : 0);
/** Robô nasce num degrau perto do de alguém que está jogando: sempre há quem comer e de quem fugir. */
function degrauDeRobo(w, i) {
  const { gente, semente: s } = w.cfg, q = []; for (let k = 0; k < gente.length; k++) if (joga(w, k)) q.push(w.j[k]?.n ?? 0);
  const a = q.length ? q[Math.floor(acaso(s, 71, i, w.passo) * q.length)] : 0, d = [-3, -3, -2, -2, -2, -1, -1, -1, 0, 1, 2][Math.floor(acaso(s, 72, i, w.passo) * 11)] + aperto(w);
  return Math.max(0, Math.min(TOPO - 1, acimaDe(a) + aperto(w), a + d, 2 + Math.floor(w.passo / 300)));
}
/** Acha um canto sossegado: longe dos maiores, fora das pedras. */
function nascer(w, i, prot) {
  const { larg: W, alto: H, semente: s } = w.cfg, j = w.j[i]; let melhor = -1, mx = W / 2, my = H / 2;
  for (let t = 0; t < 10; t++) {
    const x = 3 + acaso(s, 31 + i, w.passo, t) * (W - 6), y = 3 + acaso(s, 131 + i, w.passo, t) * (H - 6); if (dentro(w.P.pedras, x, y, 2.6) || dentro(w.P.tocas, x, y, 2.6)) continue;
    let d = 400; for (let k = 0; k < w.j.length; k++) { const o = w.j[k]; if (k === i || !o.vivo) continue; const q = ((o.x - x) * (o.x - x) + (o.y - y) * (o.y - y)) * (o.n > j.n ? 1 : 3); if (q < d) d = q; }
    if (d > melhor) { melhor = d; mx = x; my = y; }
  }
  Object.assign(j, { x: mx, y: my, vx: 0, vy: 0, ix: 0, iy: 0, fx: mx < W / 2 ? 1 : -1, fy: 0, vivo: 1, volta: 0, prot: w.passo + prot, hab: 0, rec: w.passo, pede: 0, tonto: 0, lento: 0 });
}

/** Quem é pessoa e está atrás cresce mais depressa. */
export function impulso(w, i) { if (!w.cfg.gente[i]) return 0.8; let m = 0; for (let k = 0; k < w.j.length; k++) if (joga(w, k) && w.j[k].n > m) m = w.j[k].n; const j = w.j[i]; return (1 + Math.min(2, (m - j.n) * 0.5)) * (j.facil ? 1.25 : 1); }
function ganhar(w, i, q) {
  const j = w.j[i]; j.xp += q * impulso(w, i); let teto = TOPO; if (!w.cfg.gente[i]) { teto = 0; for (let k = 0; k < w.j.length; k++) if (joga(w, k)) teto = Math.max(teto, acimaDe(w.j[k].n) + aperto(w)); teto = Math.min(TOPO - 1, teto); }
  while (j.xp >= PRECISA[j.n]) {
    if (j.n >= teto) { j.xp = PRECISA[j.n] - 0.01; break; }
    j.xp -= PRECISA[j.n]; j.n++; j.hab = 0; j.rec = w.passo; j.prot = Math.max(j.prot, w.passo + seg(1.2)); if (j.n > j.maior) j.maior = j.n; w.ev.push({ t: "sobe", i, n: j.n });
    if (j.n === TOPO) { j.xp = 0; if (!j.topo) j.topo = w.passo; if (w.rei < 0) { w.rei = i; w.fimEm = w.passo + REINADO; w.ev.push({ t: "topo", i }); } }
  }
}
function morder(w, i, k) { // i come k
  const a = w.j[i], b = w.j[k], era = b.n; ganhar(w, i, 4 + era * 2); a.bichos++; b.foi++; b.vivo = 0; w.ev.push({ t: "comeu", i, k, x: b.x, y: b.y, n: era });
  if (!w.cfg.gente[k]) { b.volta = w.passo + seg(3); return; }
  if (mata(w.cfg) && b.foi >= (b.facil ? VIDAS_FACIL : 1)) { b.saiu = b.rec = w.passo; w.ev.push({ t: "fora", i: k, por: i }); return; }
  // Desce um degrau só, e no máximo uma vez a cada 25 segundos. No Fácil não desce. Guarda metade do que já tinha juntado.
  const parte = (b.xp / PRECISA[b.n]) * 0.5; if (!b.facil && b.n > 0 && w.rei < 0 && w.passo >= b.cai) { b.n--; b.cai = w.passo + seg(25); } b.xp = b.n === TOPO ? 0 : parte * PRECISA[b.n]; b.volta = w.passo + seg(2.2);
}
const empurrar = (o, dx, dy, f) => { const d = Math.sqrt(dx * dx + dy * dy) || 1; o.ix += (dx / d) * f; o.iy += (dy / d) * f; const v = Math.sqrt(o.ix * o.ix + o.iy * o.iy); if (v > 13) { o.ix *= 13 / v; o.iy *= 13 / v; } };

/** Alguém consegue ver este bicho? (moita, disfarce e buraco escondem; de pertinho dá para ver) */
export function escondido(w, j) { const u = usando(w, j); return u === "some" || u === "cavar" ? 2 : j.vista ? 1 : 0; }
/** O bicho i enxerga o k? */
export function enxerga(w, i, k) { const a = w.j[i], b = w.j[k]; if (!b.vivo) return false; const e = escondido(w, b); if (!e) return true; if (e === 2) return false; const dx = a.x - b.x, dy = a.y - b.y, r = 2.2 + RAIOS[a.n] + RAIOS[b.n]; return dx * dx + dy * dy < r * r; }
/** Ninguém consegue comer este bicho agora? */
export const seguro = (w, j) => j.prot > w.passo || (j.hab > w.passo && !!habDe(w, j).livre);
/** -1: ele pode me comer; 1: posso comer; 0: iguais. */
export const relacao = (eu, ele) => Math.sign(eu.n - ele.n);

function comecarHab(w, i, tipo, H) {
  const j = w.j[i], r = RAIOS[j.n]; j.hab = w.passo + seg(H.dura); j.rec = j.hab + seg(H.volta); j.pede = 0; w.ev.push({ t: "hab", i, h: tipo });
  if (tipo !== "some" && tipo !== "cavar" && !H.livre && !(mata(w.cfg) && w.passo < CALMA)) j.prot = Math.min(j.prot, w.passo); // atacou: acabou a proteção
  if (tipo === "tinta") { w.nu.push([Math.round(j.x * 100) / 100, Math.round(j.y * 100) / 100, w.passo + seg(4.5), i, Math.round((r * 1.5 + 1.8) * 100) / 100]); if (w.nu.length > NUVENS) w.nu.shift(); }
  else if (tipo === "choque" || tipo === "rugido") {
    const R = alcance(tipo, j.n); for (let k = 0; k < w.j.length; k++) { const o = w.j[k]; if (k === i || !o.vivo || seguro(w, o)) continue; const dx = o.x - j.x, dy = o.y - j.y, q = R + RAIOS[o.n]; if (dx * dx + dy * dy > q * q) continue; if (tipo === "choque") { o.tonto = w.passo + seg(1.3); o.hab = Math.min(o.hab, w.passo); } else { empurrar(o, dx, dy, 13); o.lento = w.passo + seg(1.2); } w.ev.push({ t: tipo === "choque" ? "tonto" : "voou", i: k, por: i }); }
  } else if (tipo === "lingua") {
    const R = alcance(tipo, j.n); for (let k = 0; k < w.g.length; k++) if (w.v[k] <= w.passo && naFrente(j, w.fx[k], w.fy[k], R, 0.72)) comer(w, i, k);
    for (let k = 0; k < w.j.length; k++) { const o = w.j[k]; if (o.vivo && o.n < j.n && !seguro(w, o) && naFrente(j, o.x, o.y, R + RAIOS[o.n], 0.72)) { empurrar(o, j.x - o.x, j.y - o.y, 12); o.tonto = Math.max(o.tonto, w.passo + seg(0.4)); } }
  }
}
export const alcance = (tipo, n) => { const r = RAIOS[n]; return tipo === "lingua" ? 2.6 + r * 2.4 : tipo === "suga" ? 3 + r * 1.9 : tipo === "choque" ? 1.8 + r * 1.9 : 2.4 + r * 2; };
function naFrente(j, x, y, R, abre) { const dx = x - j.x, dy = y - j.y, q = dx * dx + dy * dy; if (q > R * R) return false; const d = Math.sqrt(q) || 1; return (dx * j.fx + dy * j.fy) / d > abre; }
function comer(w, i, k) { const j = w.j[i], q = vale(k); ganhar(w, i, q * (j.fome > w.passo ? 2 : 1)); j.comeu++; w.ev.push({ t: "nham", i, x: w.fx[k], y: w.fy[k], q }); w.g[k]++; w.v[k] = w.passo + seg(5); semear(w, k); }

/** Quem saiu solta uma comida das grandes, uma vez a cada 8 segundos. Se cair em cima de pedra, escorrega para o lado. */
function soltar(w, i, casa) {
  const j = w.j[i], { larg: W, alto: H } = w.cfg; if (!j.saiu || j.rec > w.passo) return; let x = ((casa % GRADE) + 0.5) * (W / GRADE), y = (Math.floor(casa / GRADE) + 0.5) * (H / GRADE);
  const o = dentro(w.P.pedras, x, y, 0.9); if (o) { const dx = x - o.x, dy = y - o.y, d = Math.sqrt(dx * dx + dy * dy); x = o.x + (d ? dx / d : 1) * (o.r + 0.9); y = o.y + (d ? dy / d : 0) * (o.r + 0.9); }
  j.rec = w.passo + ESPERA; w.ex.push([Math.round(x * 100) / 100, Math.round(y * 100) / 100, w.passo + seg(25)]); if (w.ex.length > 16) w.ex.shift(); w.ev.push({ t: "solta", i, x, y });
}
/** Um passo. vs: [[quem, o que apertou], ...] ou nada. */
export function andar(w, vs) {
  const p = ++w.passo, { larg: W, alto: H, gente } = w.cfg, { pedras, tocas, moitas, correntes } = w.P, brabo = aperto(w); w.ev = [];
  if (vs) for (const [i, c] of vs) { const j = w.j[i]; if (c >= SOLTA) { soltar(w, i, c - SOLTA); continue; } if (c >= FACIL) { j.facil = c - FACIL; continue; } if (c & HAB && !(j.c & HAB)) j.pede = p + 8; j.c = c; }
  if (w.nu.length && w.nu.some((n) => n[2] <= p)) w.nu = w.nu.filter((n) => n[2] > p);
  if (w.ex.length && w.ex.some((n) => n[2] <= p)) w.ex = w.ex.filter((n) => n[2] > p);
  for (let i = 0; i < w.j.length; i++) {
    const j = w.j[i]; if (j.saiu) continue; if (!j.vivo) { if (j.volta <= p) { if (!gente[i]) { j.n = degrauDeRobo(w, i); j.xp = 0; } nascer(w, i, seg(gente[i] ? (j.facil ? 4.5 : 3) : 1.5)); if (gente[i]) j.fome = p + seg(14); w.ev.push({ t: "volta", i }); } continue; }
    const B = w.M.bichos[j.n], A = HABILIDADES[B.hab], r = RAIOS[j.n], tonto = j.tonto > p;
    if (j.pede >= p && j.rec <= p && !tonto) comecarHab(w, i, B.hab, A);
    const u = j.hab > p ? B.hab : "", d = j.c & 31; let vel = B.vel, giro = B.giro;
    if (j.facil && gente[i]) vel *= 1.06; if (!gente[i]) vel *= 0.85 + brabo * 0.025; // o bicho do lugar é mais lento: dá para alcançar e dá para fugir
    if (u === "corre") vel *= 1.6; else if (u === "bote") vel *= 2.7; else if (u === "salto") vel *= 2; else if (u === "plana") { vel *= 1.65; giro *= 0.6; } else if (u === "casco") vel = 0; else if (u === "infla") vel *= 0.55; else if (u === "tinta") vel *= 1.35; else if (u === "suga") vel *= 0.7;
    if (j.lento > p) vel *= 0.6; if (w.nu.length && !(u && A.livre)) for (const n of w.nu) if (n[3] !== i && (n[0] - j.x) * (n[0] - j.x) + (n[1] - j.y) * (n[1] - j.y) < n[4] * n[4]) { vel *= 0.45; break; }
    let ax = tonto ? 0 : DX[d] * vel, ay = tonto ? 0 : DY[d] * vel; if (u === "bote" || u === "salto") { ax = j.fx * vel; ay = j.fy * vel; giro = 0.6; } if (u === "casco") giro = 0.3; else if (!d && !tonto) giro *= 0.55;
    j.vx += (ax - j.vx) * giro; j.vy += (ay - j.vy) * giro; if (d && !tonto && u !== "bote" && u !== "salto") { j.fx += (DX[d] - j.fx) * 0.35; j.fy += (DY[d] - j.fy) * 0.35; const q = Math.sqrt(j.fx * j.fx + j.fy * j.fy); if (q > 0.05) { j.fx /= q; j.fy /= q; } else { j.fx = DX[d]; j.fy = DY[d]; } }
    const voa = u === "salto" || u === "plana" || u === "cavar"; let ex = j.ix, ey = j.iy; j.ix *= 0.86; j.iy *= 0.86; if (!voa) { const o = dentro(correntes, j.x, j.y); if (o) { ex += o.dx; ey += o.dy; } }
    j.x += (j.vx + ex) * DT; j.y += (j.vy + ey) * DT;
    if (!voa) { bater(pedras, j, r * R2); if (j.n > CABE) bater(tocas, j, r * R2); }
    j.x = j.x < r ? r : j.x > W - r ? W - r : j.x; j.y = j.y < r ? r : j.y > H - r ? H - r : j.y;
    j.vista = dentro(moitas, j.x, j.y, -r * 0.35) ? 1 : 0;
    if (u !== "casco" && u !== "cavar") {
      const q = r * 0.95 + 0.35, R = u === "suga" ? alcance("suga", j.n) * (1 - (j.hab - p) / seg(A.dura)) : 0;
      for (let k = 0; k < w.g.length; k++) { if (w.v[k] > p) continue; const dx = w.fx[k] - j.x, dy = w.fy[k] - j.y; if (dx > 9 || dx < -9 || dy > 9 || dy < -9) continue; const m = dx * dx + dy * dy; if (m < q * q || m < R * R) comer(w, i, k); }
      for (let k = 0; k < w.ex.length; k++) { const [x, y] = w.ex[k], dx = x - j.x, dy = y - j.y, m = dx * dx + dy * dy; if (m >= q * q && m >= R * R) continue; w.ex.splice(k--, 1); ganhar(w, i, VALE_BONUS); j.comeu++; w.ev.push({ t: "nham", i, x, y, q: VALE_BONUS }); }
      if (R) { const T = alcance("suga", j.n); for (const o of w.j) { if (o === j || !o.vivo || o.n >= j.n || seguro(w, o)) continue; const dx = j.x - o.x, dy = j.y - o.y; if (dx * dx + dy * dy < T * T) empurrar(o, dx, dy, 1.25); } }
    }
  }
  encontros(w);
  for (const j of w.j) for (const c of NUMEROS) j[c] = Math.round(j[c] * 1e4) / 1e4;
  if (w.fimEm && p >= w.fimEm) w.fim = 1;
}
const NUMEROS = ["x", "y", "vx", "vy", "ix", "iy", "fx", "fy", "xp"];
function bater(lista, j, r) { for (const o of lista) { const dx = j.x - o.x, dy = j.y - o.y, q = o.r + r, m = dx * dx + dy * dy; if (m >= q * q) continue; const d = Math.sqrt(m) || 0.01; j.x = o.x + (dx / d) * q; j.y = o.y + (dy / d) * q; } }
function encontros(w) {
  const p = w.passo, l = w.j;
  for (let a = 0; a < l.length; a++) for (let b = a + 1; b < l.length; b++) {
    const A = l[a], B = l[b]; if (!A.vivo || !B.vivo) continue; const dx = B.x - A.x, dy = B.y - A.y, ra = RAIOS[A.n], rb = RAIOS[B.n], m = dx * dx + dy * dy, perto = ra + rb + 1; if (m > perto * perto) continue;
    const ua = usando(w, A), ub = usando(w, B); if (ua === "cavar" || ua === "salto" || ub === "cavar" || ub === "salto") continue; // um passa por cima ou por baixo do outro
    if (ua === "infla") { const q = ra * 1.5 + rb * 0.8; if (m < q * q) { empurrar(B, dx, dy, 5); continue; } } if (ub === "infla") { const q = rb * 1.5 + ra * 0.8; if (m < q * q) { empurrar(A, -dx, -dy, 5); continue; } }
    if (A.n === B.n) { const q = (ra + rb) * 0.8; if (m < q * q && !(ua && habDe(w, A).livre) && !(ub && habDe(w, B).livre)) { empurrar(A, -dx, -dy, 1.6); empurrar(B, dx, dy, 1.6); } continue; }
    const [G, P, g, k, rg, rp] = A.n > B.n ? [A, B, a, b, ra, rb] : [B, A, b, a, rb, ra], q = rg * 0.8 + rp * 0.35; if (m > q * q || G.tonto > p || seguro(w, P)) continue; const ug = usando(w, G); if (ug === "casco") continue;
    morder(w, g, k);
  }
}
/** A ordem das pessoas: quem chegou ao topo primeiro, depois o maior degrau, depois o quanto já juntou. */
export const nota = (j) => (j.topo ? 1e6 - j.topo : 0) + j.n * 1000 + Math.round((j.xp / PRECISA[j.n]) * 999);

// ---------- a foto (para quem chega depois) e o resumo (para conferir) ----------
export const tirarFoto = (w) => JSON.stringify([w.passo, w.rei, w.fimEm, w.fim, w.j.map((j) => CAMPOS.map((c) => j[c])), [...w.g], [...w.v].map((v) => Math.max(0, v - w.passo)), w.nu, w.ex]);
export function daFoto(cfg, t) {
  const [passo, rei, fimEm, fim, js, g, v, nu, ex = []] = JSON.parse(t), w = { cfg, M: MUNDOS[cfg.mundo], P: mapa(cfg), passo, j: js.map((l) => Object.fromEntries(CAMPOS.map((c, i) => [c, l[i] ?? 0]))), g: Uint16Array.from(g), v: Int32Array.from(v, (x) => x + passo), fx: new Float64Array(g.length), fy: new Float64Array(g.length), nu, ex, rei, fimEm, fim, ev: [] };
  for (let i = 0; i < g.length; i++) semear(w, i); return w;
}
export const clonar = (w) => ({ ...w, j: w.j.map((j) => ({ ...j })), g: w.g.slice(), v: w.v.slice(), fx: w.fx.slice(), fy: w.fy.slice(), nu: w.nu.map((n) => [...n]), ex: w.ex.map((n) => [...n]), ev: [] });
export function resumo(w) { let h = w.passo; const m = (x) => { h = Math.imul(h ^ Math.round(x), 0x01000193) ^ (h >>> 13); }; for (const j of w.j) for (const c of ["x", "y", "xp", "n", "vivo", "hab", "tonto", "facil"]) m(j[c] * 100); for (let i = 0; i < w.g.length; i++) m(w.g[i]); for (const n of w.ex) m(n[2]); return h >>> 0; }
