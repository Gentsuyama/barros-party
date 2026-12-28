// O motor do Buraco Comilão: passos fixos, sem relógio, sem Math.random, sem tela. A sala e cada aparelho rodam ESTE arquivo e chegam ao mesmo jogo:
// o mapa nasce de uma semente, e pela rede só passam as viradas ("no passo 812 a Ana foi para a direção 16"). Só soma, conta de vezes, divisão e raiz:
// seno e cosseno saem de uma tabela arredondada, porque cada navegador erra a última casa do jeito dele.
import { BIOMAS } from "./biomas.js?v=4dcc2e86f7";

export const PASSO = 50, DIRS = 64, PARADO = 64, FINA = 1024; // ms por passo; direções numa volta; "tirei o dedo"; pedacinhos de volta dos bichos que rodam
export const COS = Array.from({ length: FINA }, (_, i) => Math.round(Math.cos((i * 2 * Math.PI) / FINA) * 4096) / 4096), SEN = Array.from({ length: FINA }, (_, i) => Math.round(Math.sin((i * 2 * Math.PI) / FINA) * 4096) / 4096);
/** O tamanho do buraco em cada nível e quanto é preciso comer para chegar lá. */
export const RAIOS = [1.35, 1.75, 2.25, 2.85, 3.55, 4.35, 5.25, 6.25, 7.3, 8.4, 9.6, 10.8], PRECISA = [0, 12, 34, 75, 145, 265, 450, 720, 1100, 1650, 2500, 3900];
export const ESPERA = 60, PROTEGE = 60, BONUS = ["raio", "ima", "fermento"], DURA = [120, 160, 140], MAIOR = 1.15, CABE = 0.94;
export const PRESENTE = 160, GRADE = 64; // quem saiu do mata-mata joga um bônus a cada 8 segundos, numa das 64 x 64 casas do mapa
/** Quanto maior é preciso ser para engolir o outro. No mata-mata, basta um tamanho a mais. */
export const maior = (v) => (v.renasce ? MAIOR : 1.1);
const PEGA = 1.6, FICA = 0.6, CELA = 10; // alcançar um bônus; quanto da comida sobra para quem foi engolido; lado do quadrado do índice

function sorte(v, ate) { // mulberry32, a mesma do Sorteio
  v.rng = (v.rng + 0x6d2b79f5) >>> 0;
  let t = v.rng; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) % ate;
}
// ---------- a borda do buraco ----------
// A coisa é uma caixa quadrada cujas quinas tocam a roda de raio r (o raio que está em biomas.js). O chão segura enquanto o meio dela não passa da borda;
// para os lados, ela se apoia onde é mais larga que o buraco. Daí sai uma medida só: o VÃO, a meia largura do buraco onde essa caixa ainda entra.
export const LADO = 0.7071;
/** Meia largura livre do buraco (raio R) para uma coisa de raio r; 0 = os lados dela se apoiam sempre, nunca tomba. */
export const vao = (R, r) => { const q = R * R - r * r * 0.5; return q > 0 ? Math.sqrt(q) : 0; };
/** Quanto a coisa já escorregou para dentro depois de n passos com o meio dela no vazio. */
export const escorrega = (R, n) => 0.011 * R * n * n;
export const valor = (r) => Math.max(1, Math.round(r * r * 1.7));
export const nivelDe = (massa) => { let n = 0; while (n + 1 < PRECISA.length && massa >= PRECISA[n + 1]) n++; return n; };
export const raioDe = (v, q) => RAIOS[nivelDe(q.massa)] * (v.passo < q.fermento ? 1.3 : 1);

// ---------- o mapa ----------
const feitos = new Map();
/** O mapa inteiro a partir de três números. `mv`: as coisas que andam (o lugar delas é uma conta com o passo, não um dado). `pisos`: o que pintar no chão. */
export function gerar(b, semente, meia) {
  const chave = b + "/" + semente + "/" + meia, tem = feitos.get(chave);
  if (tem) { feitos.delete(chave); feitos.set(chave, tem); return tem; }
  const B = BIOMAS[b], s = { rng: semente >>> 0 }, real = () => sorte(s, 65536) / 65536, int = (a, z) => a + sorte(s, z - a + 1);
  const nomes = Object.keys(B.tipos), num = Object.fromEntries(nomes.map((n, i) => [n, i])), R = nomes.map((n) => B.tipos[n]);
  const m = { b, meia, t: [], x: [], y: [], g: [], c: [], mv: [], pisos: [], total: 0, nomes, R, ruasX: [], ruasY: [] }, ocupa = new Map();
  const pesado = (o) => { const l = Object.entries(o); let k = real() * l.reduce((q, e) => q + e[1], 0); for (const [n, p] of l) { k -= p; if (k < 0) return n; } return l[l.length - 1][0]; };
  const cabe = (x, y, r) => { if (Math.abs(x) > meia - r * 0.75 - 0.6 || Math.abs(y) > meia - r * 0.75 - 0.6) return false; const i = Math.floor(x / CELA), j = Math.floor(y / CELA); for (let a = i - 2; a <= i + 2; a++) for (let c = j - 2; c <= j + 2; c++) for (const q of ocupa.get(a * 1000 + c) ?? []) { const d = q[2] + r + 0.12; if ((q[0] - x) * (q[0] - x) + (q[1] - y) * (q[1] - y) < d * d) return false; } return true; };
  const marca = (x, y, r) => { const k = Math.floor(x / CELA) * 1000 + Math.floor(y / CELA); if (!ocupa.has(k)) ocupa.set(k, []); ocupa.get(k).push([x, y, r]); };
  const redondo = (q) => Math.round(q * 64) / 64;
  const novo = (n, x, y, g) => { m.t.push(num[n]); m.x.push(redondo(x)); m.y.push(redondo(y)); m.g.push(g); m.c.push(int(0, 255)); return m.t.length - 1; };
  /** `aperto`: quanto do tamanho conta para não encostar (prédio quadrado em lote pode ficar colado). */
  const poe = (n, x, y, g = int(0, 63), aperto = 1) => { const r = B.tipos[n]; if (r === undefined) throw new Error(`${B.id}: não existe ${n}`); if (!cabe(x, y, r * aperto)) return false; marca(x, y, r * aperto); novo(n, x, y, g); return true; };
  const piso = (...p) => m.pisos.push(p);

  // Quarteirões (ou clareiras): colunas e linhas de larguras sorteadas, que fecham certinho no tamanho do mapa.
  const [qa, qz] = B.quadra, rua = B.rua ?? 0, corta = () => { const n = Math.max(2, Math.round((2 * meia + rua) / ((qa + qz) / 2 + rua))), l = Array.from({ length: n }, () => qa + real() * (qz - qa)), f = (2 * meia - rua * (n - 1)) / l.reduce((a, c) => a + c, 0), r = []; let x = -meia; for (const w of l) { r.push([x, x + w * f]); x += w * f + rua; } return r; };
  const cols = corta(), lins = corta(), meio = (l) => l.slice(1).map((q, i) => (q[0] + l[i][1]) / 2);
  m.ruasX = rua ? meio(cols) : []; m.ruasY = rua ? meio(lins) : [];
  const blocos = []; for (const [i, cx] of cols.entries()) for (const [j, cy] of lins.entries()) blocos.push({ x0: cx[0], x1: cx[1], y0: cy[0], y1: cy[1], i, j });
  for (let i = blocos.length - 1; i > 0; i--) { const j = int(0, i); [blocos[i], blocos[j]] = [blocos[j], blocos[i]]; }
  // Os lugares famosos ficam espalhados: um em cada seis quarteirões, e todos aparecem se couber.
  const marcos = Object.keys(B.marcos), quantos = Math.max(Math.min(marcos.length, blocos.length >> 1), Math.round(blocos.length / 6)), giro = int(0, marcos.length - 1), usados = [];
  for (const q of blocos) {
    if (usados.length >= quantos) break;
    const n = marcos[(giro + usados.length) % marcos.length], r = B.tipos[n], cx = (q.x0 + q.x1) / 2, cy = (q.y0 + q.y1) / 2;
    if (usados.some((u) => Math.abs(u.i - q.i) + Math.abs(u.j - q.j) < 2) && blocos.length > 12) continue;
    if (poe(n, cx, cy, B.marcos[n] ? int(0, 63) : 0, Math.min(1, ((q.x1 - q.x0) / 2 - 0.5) / r))) { q.marco = n; usados.push(q); }
  }
  const fora = B.calcada ? 1.7 : 0;
  for (const q of blocos) {
    const w = q.x1 - q.x0, h = q.y1 - q.y0, cx = (q.x0 + q.x1) / 2, cy = (q.y0 + q.y1) / 2, z = q.marco ? B.praca : B.zonas[pesado(Object.fromEntries(B.zonas.map((y, i) => [i, y.p])))];
    if (rua) { piso("ret", cx, cy, w, h, 1.8, B.cores.calcada ?? B.cores.chao); if (z.piso) piso("ret", cx, cy, w - fora * 2, h - fora * 2, 1.2, z.piso); } else if (z.piso) piso("mancha", cx, cy, w * 0.52, h * 0.52, int(0, 999), z.piso);
    if (z.desenho) piso(z.desenho, cx, cy, w - fora * 2 - 1, h - fora * 2 - 1, z.tinta);
    if (z.agua) { const a = w * z.agua * 0.5, c = h * z.agua * 0.5; piso("mancha", cx, cy, a, c, int(0, 999), B.cores.agua); for (const [n, k] of Object.entries(z.nada ?? {})) for (let u = 0; u < k; u++) for (let t = 0; t < 5; t++) if (poe(n, cx + (real() - 0.5) * a, cy + (real() - 0.5) * c)) break; marca(cx, cy, Math.min(a, c) * 0.92); }
    // Calçada: fileirinhas da mesma coisa, boas de comer em linha.
    if (B.calcada) for (const [ax, ay, dx, dy, comp] of [[q.x0, q.y0 + 0.85, 1, 0, w], [q.x0, q.y1 - 0.85, 1, 0, w], [q.x0 + 0.85, q.y0, 0, 1, h], [q.x1 - 0.85, q.y0, 0, 1, h]]) {
      let n = pesado(B.calcada), resta = int(2, 5);
      for (let d = 1.6 + real(); d < comp - 1.5; d += 1.9 + real() * 0.9) { if (!resta--) { n = pesado(B.calcada); resta = int(2, 5); if (real() < 0.4) { d += 1.5; continue; } } poe(n, ax + dx * d, ay + dy * d, dx ? (ay < cy ? 48 : 16) : ax < cx ? 32 : 0); }
    }
    if (z.lote && !q.marco) {
      const lw = w - fora * 2, lh = h - fora * 2, nx = Math.max(1, Math.round(lw / z.lote)), ny = Math.max(1, Math.round(lh / z.lote));
      for (let a = 0; a < nx; a++) for (let c = 0; c < ny; c++) {
        if (nx > 2 && ny > 2 && a && c && a < nx - 1 && c < ny - 1) continue; // o miolo do quarteirão é pátio
        const x = q.x0 + fora + (lw * (a + 0.5)) / nx, y = q.y0 + fora + (lh * (c + 0.5)) / ny, n = pesado(z.casas); if (n === "nada") continue;
        poe(n, x, y, z.solto ? int(0, 63) : c === ny - 1 ? 0 : c === 0 ? 32 : a === 0 ? 16 : 48, 0.72);
      }
    }
    const area = ((w - fora * 2) * (h - fora * 2)) / 400, coisas = Object.entries(z.tem ?? {}).sort((a, c) => B.tipos[c[0]] - B.tipos[a[0]]); // as grandes primeiro: as miúdas se ajeitam entre elas
    for (const [n, k] of coisas) { const quer = k * area, vai = Math.floor(quer) + (real() < quer - Math.floor(quer) ? 1 : 0), folga = fora + 0.2; for (let u = 0; u < vai; u++) for (let t = 0; t < 7; t++) if (poe(n, q.x0 + folga + real() * (w - folga * 2), q.y0 + folga + real() * (h - folga * 2), z.reto ? 0 : int(0, 63))) break; }
  }
  // Rua: faixas, carros parados no meio-fio e o trânsito.
  if (rua) for (const [eixo, linhas, outras] of [[0, m.ruasY, m.ruasX], [1, m.ruasX, m.ruasY]]) for (const c of linhas) {
    piso("rua", eixo, c, rua, outras);
    if (B.parados) for (let d = -meia + 4; d < meia - 4; d += 6 + real() * 9) { if (outras.some((o) => Math.abs(o - d) < rua * 0.5 + 3)) continue; const lado = real() < 0.5 ? -1 : 1, x = eixo ? c + lado * (rua / 2 - 1.1) : d, y = eixo ? d : c + lado * (rua / 2 - 1.1); poe(pesado(B.parados), x, y, (eixo ? 16 : 0) + (lado > 0 ? 0 : 32), 0.55); }
  }
  // O que anda: cada um é uma reta que dá a volta no mapa, ou uma roda. `f` é onde começa.
  const anda = (n, k, extra) => { const o = novo(n, 0, 0, 0); m.mv.push({ o, k, ...extra }); };
  const M = Math.round(meia + 9), km = (4 * meia * meia) / 10000;
  for (const [n, k] of Object.entries(B.transito ?? {})) for (let u = 0; u < Math.max(1, Math.round(k * km)); u++) {
    const trem = B.trens?.[n], eixo = int(0, 1), linhas = (eixo ? m.ruasX : m.ruasY), dir = real() < 0.5 ? 1 : -1, c = linhas.length ? linhas[int(0, linhas.length - 1)] - (eixo ? -dir : dir) * -1 * (rua > 5 ? rua * 0.2 : 0) : redondo((real() - 0.5) * 1.6 * meia), f = redondo(real() * 2 * M), vel = Math.round((B.pressa ?? 5) * (0.8 + real() * 0.5) * 51.2) / 1024;
    anda(n, 0, { eixo, c: redondo(c), dir, f, vel }); for (let w = 1; w <= (trem?.[1] ?? 0); w++) anda(trem[0], 0, { eixo, c: redondo(c), dir, f: redondo(f - w * trem[2]), vel }); // os vagões vêm atrás
  }
  for (const [n, k] of Object.entries(B.bichos ?? {})) for (let u = 0; u < Math.max(1, Math.round(k * km)); u++) {
    const q = 2.5 + real() * 5, v = Math.max(1, Math.round((B.passeio ?? 1.6) * 8.15 / q)), lim = meia - q - 2; let x = 0, y = 0;
    for (let t = 0; t < 12; t++) { x = redondo((real() - 0.5) * 2 * lim); y = redondo((real() - 0.5) * 2 * lim); if (cabe(x, y, 2.2)) break; }
    anda(n, 1, { x, y, q: redondo(q), f: int(0, FINA - 1), vel: real() < 0.5 ? v : -v });
  }
  for (const [i, t] of m.t.entries()) m.total += valor(R[t]);
  m.n = m.t.length; m.anda = new Int16Array(m.n).fill(-1); for (const [i, q] of m.mv.entries()) m.anda[q.o] = i;
  // Índice: em que quadrado está cada coisa parada.
  m.lado = Math.ceil((2 * meia) / CELA) + 1; m.celas = Array.from({ length: m.lado * m.lado }, () => []);
  for (let i = 0; i < m.n; i++) if (m.anda[i] < 0) m.celas[cela(m, m.y[i]) * m.lado + cela(m, m.x[i])].push(i);
  m.M = M; feitos.set(chave, m); if (feitos.size > 10) feitos.delete(feitos.keys().next().value);
  return m;
}
export const cela = (m, x) => Math.max(0, Math.min(m.lado - 1, Math.floor((x + m.meia) / CELA)));
/** Onde está uma coisa que anda, no passo `p` (pode ter fração, para desenhar). Devolve x, y e para onde olha (em FINA). */
export function lugarDe(m, i, p, r = {}) {
  const q = m.mv[i];
  if (q.k === 0) { const volta = 2 * m.M; let d = (q.f + q.vel * p) % volta; if (d < 0) d += volta; d = (d - m.M) * q.dir; r.x = q.eixo ? q.c : d; r.y = q.eixo ? d : q.c; r.g = q.eixo ? (q.dir > 0 ? 256 : 768) : q.dir > 0 ? 0 : 512; return r; }
  let a = (q.f + q.vel * p) % FINA; if (a < 0) a += FINA;
  const i0 = Math.floor(a), f = a - i0, i1 = (i0 + 1) % FINA;
  r.x = q.x + q.q * (COS[i0] + (COS[i1] - COS[i0]) * f); r.y = q.y + q.q * (SEN[i0] + (SEN[i1] - SEN[i0]) * f); r.g = (a + (q.vel > 0 ? 256 : 768)) % FINA; return r;
}

// ---------- a partida ----------
/** `mapas`: [bioma, semente, passo em que entra] em trincas. O segundo em diante troca o cenário no meio da rodada; `cedo` (em %) troca antes se o mapa esvaziar. */
export function criar(cfg) {
  const { lados, lugares } = cfg;
  const v = { ...base(cfg), passo: 0, rng: cfg.semente >>> 0, prox: 160, itens: [], ev: [], qual: 0, desde: 0, comido: 0, p: lugares.map(([x, y]) => ({ x, y, vx: 0, vy: 0, dir: 16, quer: PARADO, vivo: true, volta: 0, prot: PROTEGE, raio: 0, ima: 0, fermento: 0, massa: 0, pontos: 0, comeu: 0, engoliu: 0, caiu: 0, saiu: 0 })) };
  v.lados = lados; abrir(v); return v;
}
const base = (cfg) => ({ meia: cfg.meia, lados: cfg.lados, manso: !!cfg.manso, facil: !!cfg.facil, bonus: cfg.bonus !== false, renasce: cfg.renasce !== false, cedo: cfg.cedo ?? 0, mapas: cfg.mapas, semente: cfg.semente, pend: new Map() }); // pend: o que está tombando na borda: coisa -> [de quem, há quantos passos]
function abrir(v) { const [b, s] = v.mapas.slice(v.qual * 3); v.mapa = gerar(b, s, v.meia); v.foi = new Uint8Array(v.mapa.n); v.comido = 0; v.pend = new Map(); } // foi: 0 = está lá; senão, quem comeu, mais 1
export const limpo = (v) => (v.comido * 100) / v.mapa.total;
export const haTroca = (v) => v.qual * 3 + 3 < v.mapas.length;

/** Um lugar longe dos maiores, para quem volta. */
function voltar(v, i) {
  const q = v.p[i]; let bom = -1e9, bx = 0, by = 0;
  for (let k = 0; k < 10; k++) {
    const x = ((sorte(v, 2001) - 1000) / 1000) * (v.meia - 6), y = ((sorte(v, 2001) - 1000) / 1000) * (v.meia - 6); let perto = 1e9;
    for (const [j, o] of v.p.entries()) if (o.vivo && v.lados[j] !== v.lados[i]) { const dx = o.x - x, dy = o.y - y, d = Math.sqrt(dx * dx + dy * dy) - raioDe(v, o) * 2; if (d < perto) perto = d; }
    if (perto > bom) { bom = perto; bx = x; by = y; }
  }
  q.x = arr(bx); q.y = arr(by); q.vx = q.vy = 0; q.vivo = true; q.prot = v.passo + PROTEGE; v.ev.push({ t: "volta", i });
}
/** Quem já saiu do mata-mata escolhe uma casa do mapa e joga ali um bônus ao acaso. */
export const lugarDaCasa = (meia, c) => [(((c % GRADE) + 0.5) / (GRADE / 2) - 1) * (meia - 4), ((Math.floor(c / GRADE) + 0.5) / (GRADE / 2) - 1) * (meia - 4)];
function presente(v, i, c) {
  const q = v.p[i]; if (!q.saiu || !v.bonus || v.passo < q.volta || v.itens.length >= 12 || c >= GRADE * GRADE) return;
  const [x, y] = lugarDaCasa(v.meia, c); q.volta = v.passo + PRESENTE; v.itens.push({ t: sorte(v, 3), x, y }); v.ev.push({ t: "presente", i, x, y });
}
const arr = (x) => Math.round(x * 1024) / 1024;
/** Quem está para trás cresce mais depressa (os pontos não mudam): a partida não se decide no primeiro minuto, e criança não fica pequena até o fim. */
function engordar(v, i, k) { const q = v.p[i], era = nivelDe(q.massa); let topo = era; for (const o of v.p) topo = Math.max(topo, nivelDe(o.massa)); q.massa += Math.round(k * (1 + Math.min(5, topo - era) * (v.renasce ? 0.5 : 0.2))); const n = nivelDe(q.massa); if (n > era) v.ev.push({ t: "cresce", i, n }); }

const LUGAR = {};
/** Um passo. `prever`: o aparelho adianta o próprio boneco; engolir rival, pegar bônus e trocar de cenário só valem quando a sala confirma. */
export function andar(v, viradas = [], prever = false) {
  const p = v.p, s = ++v.passo, m = v.mapa; v.ev = [];
  for (const [i, d] of viradas) if (d > DIRS) { if (p[i] && !prever) presente(v, i, d - DIRS - 1); } else if (p[i]) { p[i].quer = d; if (d < DIRS) p[i].dir = d; }
  if (!prever) for (const [i, q] of p.entries()) if (!q.vivo && !q.saiu && s >= q.volta) voltar(v, i);
  for (const q of p) {
    if (!q.vivo) continue;
    const R = raioDe(v, q), vel = (0.33 + R * 0.034) * (s < q.raio ? 1.45 : 1) * (v.facil ? 0.88 : 1), para = q.quer >= DIRS, a = (q.quer * FINA) / DIRS;
    q.vx += ((para ? 0 : COS[a] * vel) - q.vx) * 0.45; q.vy += ((para ? 0 : SEN[a] * vel) - q.vy) * 0.45; if (para && Math.abs(q.vx) + Math.abs(q.vy) < 0.01) q.vx = q.vy = 0;
    q.vx = arr(q.vx); q.vy = arr(q.vy); q.x = Math.max(-v.meia, Math.min(v.meia, arr(q.x + q.vx))); q.y = Math.max(-v.meia, Math.min(v.meia, arr(q.y + q.vy)));
  }
  // Comer: tem de caber no buraco. Quando o meio da coisa passa da borda ela tomba e escorrega; só cai quando está inteira para dentro das laterais.
  // Se o buraco foge antes, ela fica. Dois na mesma coisa: fica com quem já a segurava; no mesmo passo, a vez de escolher roda.
  const era = v.pend, pend = v.pend = new Map(), disputa = [], bocas = [];
  for (let k = 0; k < p.length; k++) {
    const i = (k + s) % p.length, q = p[i]; if (!q.vivo) continue;
    const R = raioDe(v, q), cresce = s < q.ima ? 1.8 : 0, x0 = cela(m, q.x - R - cresce), x1 = cela(m, q.x + R + cresce), y0 = cela(m, q.y - R - cresce), y1 = cela(m, q.y + R + cresce);
    const come = (o, x, y, tira = false) => { const r = m.R[m.t[o]]; if (r > R * CABE) return; const livre = vao(R, r) + cresce, dx = x - q.x, dy = y - q.y, dd = dx * dx + dy * dy; if (dd >= livre * livre) return;
      const a = era.get(o); if (pend.has(o)) return; if (a && a[0] !== i && !tira) { disputa.push([i, o, x, y]); return; }
      const n = a && a[0] === i ? a[1] + 1 : 1, dentro = livre - r * LADO + escorrega(R, n); if (dentro < 0 || dd > dentro * dentro) { pend.set(o, [i, n]); return; } const g = valor(r); v.foi[o] = i + 1; v.comido += g; q.pontos += g; q.comeu++; v.ev.push({ t: "come", i, o, g }); engordar(v, i, v.facil ? Math.ceil(g * 1.25) : g); };
    for (let b = y0; b <= y1; b++) for (let a = x0; a <= x1; a++) for (const o of m.celas[b * m.lado + a]) if (!v.foi[o]) come(o, m.x[o], m.y[o]);
    for (let a = 0; a < m.mv.length; a++) { const o = m.mv[a].o; if (v.foi[o]) continue; const l = lugarDe(m, a, s, LUGAR); if (Math.abs(l.x) <= v.meia + 2 && Math.abs(l.y) <= v.meia + 2) come(o, l.x, l.y); }
    bocas[i] = come;
  }
  for (const [i, o, x, y] of disputa) if (!v.foi[o] && !pend.has(o)) bocas[i](o, x, y, true); // quem segurava largou
  if (prever) return v;
  if (!v.manso) for (let i = 0; i < p.length; i++) for (let j = 0; j < p.length; j++) {
    const a = p[i], b = p[j]; if (!a.vivo || !b.vivo || v.lados[i] === v.lados[j] || s < b.prot || s < a.prot) continue;
    const Ra = raioDe(v, a), Rb = raioDe(v, b); if (Ra < Rb * maior(v)) continue;
    const dx = a.x - b.x, dy = a.y - b.y, d = Ra - Rb * 0.35; if (dx * dx + dy * dy >= d * d) continue;
    const g = 15 + Math.floor(b.massa * 0.3); a.pontos += g; a.engoliu++; b.caiu++; b.vivo = false; b.volta = s + ESPERA; b.massa = Math.floor(b.massa * FICA); b.raio = b.ima = b.fermento = 0; b.quer = PARADO; if (!v.renasce) { b.saiu = s; b.volta = s + 40; } // `volta` passa a ser quando ele pode jogar o próximo bônus
    v.ev.push({ t: "engole", i, j, g }); engordar(v, i, g);
  }
  if (v.bonus) {
    if (s >= v.prox) { v.prox = s + 100 + sorte(v, 80); if (v.itens.length < 2 + (p.length >> 2)) v.itens.push({ t: sorte(v, 3), x: ((sorte(v, 2001) - 1000) / 1000) * (v.meia - 4), y: ((sorte(v, 2001) - 1000) / 1000) * (v.meia - 4) }); }
    for (let k = v.itens.length - 1; k >= 0; k--) { const it = v.itens[k], i = p.findIndex((q) => { const d = raioDe(v, q) + PEGA - 0.6, dx = q.x - it.x, dy = q.y - it.y; return q.vivo && dx * dx + dy * dy < d * d; }); if (i < 0) continue; p[i][BONUS[it.t]] = s + DURA[it.t]; v.itens.splice(k, 1); v.ev.push({ t: "bonus", i, b: it.t }); }
  }
  if (haTroca(v) && (s >= v.mapas[v.qual * 3 + 5] || (v.cedo && limpo(v) >= v.cedo))) { v.qual++; v.desde = s; v.itens = []; abrir(v); for (const q of p) q.prot = Math.max(q.prot, s + 40); v.ev.push({ t: "troca", b: v.mapas[v.qual * 3] }); }
  return v;
}
export const clonar = (v) => ({ ...v, pend: new Map(v.pend), foi: v.foi.slice(), itens: v.itens.slice(), ev: [], p: v.p.map((q) => ({ ...q })) });

// ---------- a foto: o jogo num texto curto (para guardar, e para quem chega ou recarrega) ----------
const CAMPOS = ["x", "y", "vx", "vy", "dir", "quer", "vivo", "volta", "prot", "raio", "ima", "fermento", "massa", "pontos", "comeu", "engoliu", "caiu", "saiu"], LETRAS = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";
/** Só importa se caiu ou não: seis coisas por letra. */
function apertar(foi) { let r = ""; for (let i = 0; i < foi.length; i += 6) { let k = 0; for (let j = 0; j < 6; j++) if (foi[i + j]) k |= 1 << j; r += LETRAS[k]; } return r; }
export const tirarFoto = (v) => JSON.stringify([v.passo, v.rng, v.prox, v.itens.flatMap((q) => [q.t, q.x, q.y]), v.qual, v.desde, apertar(v.foi), v.p.map((q) => CAMPOS.map((k) => +q[k])), [...v.pend].flatMap(([o, [i, n]]) => [o, i, n])]);
export function daFoto(cfg, foto) {
  const [passo, rng, prox, itens, qual, desde, foi, ps, pend = []] = JSON.parse(foto), v = { ...base(cfg), passo, rng, prox, itens: [], ev: [], qual, desde, comido: 0, p: ps.map((a) => { const q = Object.fromEntries(CAMPOS.map((k, i) => [k, +a[i] || 0])); q.vivo = !!q.vivo; return q; }) };
  for (let i = 0; i < itens.length; i += 3) v.itens.push({ t: itens[i], x: itens[i + 1], y: itens[i + 2] });
  abrir(v); for (let i = 0; i < pend.length; i += 3) v.pend.set(pend[i], [pend[i + 1], pend[i + 2]]);
  for (let i = 0; i < v.foi.length; i++) if (LETRAS.indexOf(foi[Math.floor(i / 6)]) & (1 << i % 6)) { v.foi[i] = 255; v.comido += valor(v.mapa.R[v.mapa.t[i]]); }
  return v;
}
/** Um número que resume tudo: se o do aparelho difere do da sala, ele pede a foto de novo. */
export function resumo(v) {
  let h = v.passo ^ v.rng ^ (v.qual << 20); const mais = (x) => { h = Math.imul(h ^ x, 0x01000193); };
  for (let i = 0; i < v.foi.length; i++) if (v.foi[i]) mais(i); mais(v.comido); { let k = 0; for (const [o, [i, n]] of v.pend) k += Math.imul(o + 1, 40503) ^ (i * 64 + n); mais(k); } for (const q of v.p) { mais(Math.round(q.x * 1024)); mais(Math.round(q.y * 1024)); mais(q.massa); mais(q.pontos); mais(+q.vivo); mais(q.volta); mais(q.quer); }
  return h >>> 0;
}
