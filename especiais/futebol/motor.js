// O motor do Futebol de Carros. A sala e todos os aparelhos rodam esta mesma conta, 60 passos por segundo, com as mesmas entradas:
// por isso só passam pela rede os dedos de cada um, e a bola é a mesma em todo lugar. Nada de Math.sin, Math.pow e parentes: cada navegador
// arredonda de um jeito. Depois de cada passo os números são cortados em frações de potência de 2, e a foto do jogo cabe em inteiros, exata.
import { terreno } from "./campos.js?v=76cacd76d3";
import { pensar } from "./robo.js?v=76cacd76d3";

export const DT = 1 / 60, PASSO = 1000 / 60;
export const PULA = 1, TURBO = 2, FREIO = 4, PODER = 8, RUMO = 16; // RUMO: x e z são a direção do campo para onde ir, e o carro se vira sozinho
/** O que o jogador aperta, num número só: x e y de -7 a 7 e os botões. */
export const codigo = (x, y, b = 0) => (x + 7) + 15 * (y + 7) + 225 * b, NADA = codigo(0, 0), MAX = 225 * 32;
export const lado = (c) => (c % 15) - 7, frente = (c) => (((c / 15) | 0) % 15) - 7, botoes = (c) => (c / 225) | 0;
/** Recados que também entram na fila, porque mudam a conta: ajuda, robô no volante, pular o replay, sinal pronto. */
export const FACIL = 10000, PILOTO = 10010, PULAR = 10020, SINAL = 10030, SINAIS = ["👍 Boa!", "🙌 Passa!", "🛡️ Defende!", "🚀 Vou nela!", "😅 Foi mal!", "🎉 Gol!"];
export const CONTA = 0, JOGA = 1, GOL = 2, REPLAY = 3, FIM = 4;
export const T_CONTA = 165, T_GOL = 100, T_REPLAY = 270, T_OURO = 7200; // passos

/** As brincadeiras. r: raio; quica; peso (para o carro); ar: quanto freia; g: gravidade da bola; k: força do chute. */
export const TIPOS = [
  { id: "bola", nome: "Futebol", emoji: "⚽", r: 1.75, quica: 0.62, peso: 1, ar: 0.05, g: 1, k: 1 },
  { id: "praia", nome: "Bola de praia", emoji: "🏖️", r: 2.2, quica: 0.76, peso: 0.6, ar: 0.12, g: 0.75, k: 1.75 },
  { id: "disco", nome: "Disco no gelo", emoji: "🏒", r: 1.8, quica: 0.78, peso: 1, ar: 0.04, g: 2, k: 1, disco: true, gelo: true },
  { id: "cesta", nome: "Basquete", emoji: "🏀", r: 1.5, quica: 0.7, peso: 0.9, ar: 0.05, g: 0.85, k: 0.9, cesta: true },
  { id: "turbos", nome: "Turbo sem fim", emoji: "🚀", r: 1.75, quica: 0.66, peso: 1, ar: 0.05, g: 0.95, k: 1.1, turbo: true },
  { id: "poderes", nome: "Poderes", emoji: "🎁", r: 1.75, quica: 0.62, peso: 1, ar: 0.05, g: 1, k: 1, poderes: true },
];
export const PODERES = [null, { nome: "Soco de mola", emoji: "🥊" }, { nome: "Ímã", emoji: "🧲" }, { nome: "Congela a bola", emoji: "🧊" }, { nome: "Carro gigante", emoji: "🐘" }, { nome: "Ventania", emoji: "💨" }];
const G = 15, VEL = 16.5, VELT = 24.5, ALT = 0.62, HX = 0.86, HY = 0.5, HZ = 1.38, MASSA = 5, CESTA_Y = 6, ARO = 3.5;

const cruza = (a, b, o) => { const x = a[1] * b[2] - a[2] * b[1], y = a[2] * b[0] - a[0] * b[2], z = a[0] * b[1] - a[1] * b[0]; o[0] = x; o[1] = y; o[2] = z; return o; };
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], norma = (a) => Math.sqrt(a[0] * a[0] + a[1] * a[1] + a[2] * a[2]);
const unit = (a) => { const l = norma(a) || 1; a[0] /= l; a[1] /= l; a[2] /= l; return a; }, soma = (a, b, k) => { a[0] += b[0] * k; a[1] += b[1] * k; a[2] += b[2] * k; };
const corta = (v, a, b) => (v < a ? a : v > b ? b : v);
/** Sorteio dentro do jogo, com a semente guardada nele: igual para todos. */
export const sorte = (v) => { v.s = (v.s + 0x6d2b79f5) | 0; let t = v.s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

/** O que não muda durante a partida. cfg: { campo, esc, tipo, lados, tempo (passos, 0 = sem), gols (0 = sem) } */
export function mundo(cfg) {
  const P = TIPOS[cfg.tipo], M = terreno(cfg.campo, cfg.esc, !!P.cesta); M.cfg = cfg; M.P = P; M.g = G * (M.C.gravidade ?? 1); M.gb = M.g * P.g; M.n = cfg.lados.length; M.zc = M.L - ARO - 1.6; M.yc = CESTA_Y; M.aro = ARO; return M;
}

// ---------- a foto: o jogo inteiro em números inteiros ----------
const CARRO = [["p", 1024, 3], ["v", 1024, 3], ["f", 16384, 3], ["u", 16384, 3], ["w", 1024, 3], ["tu", 64, 0]].map(([k, e, n]) => ({ k, e, n }));
const INTEIROS = ["ch", "pl", "tp", "gi", "ton", "ent", "rb", "fa", "pod", "pt", "gig", "ima", "tj", "pre", "ax", "az", "mo", "go", "as", "de", "ct", "to"];
const GERAIS = ["p", "s", "fase", "ft", "rel", "g0", "g1", "ult", "pen", "gelo", "ouro", "larg", "fez", "c0", "c1"];
export function foto(v) {
  const r = GERAIS.map((k) => v[k]); r.push(...v.b.p.map((x) => Math.round(x * 1024)), ...v.b.v.map((x) => Math.round(x * 1024)), ...v.b.w.map((x) => Math.round(x * 1024)), ...v.past);
  for (const c of v.c) { for (const { k, e, n } of CARRO) if (n) for (let i = 0; i < 3; i++) r.push(Math.round(c[k][i] * e)); else r.push(Math.round(c[k] * e)); for (const k of INTEIROS) r.push(c[k]); }
  return r;
}
export function daFoto(M, r) {
  let i = 0; const v = {}, tres = (e) => [r[i++] / e, r[i++] / e, r[i++] / e]; for (const k of GERAIS) v[k] = r[i++];
  v.b = { p: tres(1024), v: tres(1024), w: tres(1024) }; v.past = r.slice(i, i += M.pastilhas.length);
  v.c = M.cfg.lados.map(() => { const c = {}; for (const { k, e, n } of CARRO) c[k] = n ? tres(e) : r[i++] / e; for (const k of INTEIROS) c[k] = r[i++]; return c; }); return v;
}
/** Copia por cima, sem criar nada: a previsão faz isto muitas vezes por segundo. */
export function copiar(o, v) {
  for (const k of GERAIS) o[k] = v[k]; for (let i = 0; i < 3; i++) { o.b.p[i] = v.b.p[i]; o.b.v[i] = v.b.v[i]; o.b.w[i] = v.b.w[i]; } for (let i = 0; i < v.past.length; i++) o.past[i] = v.past[i];
  for (let j = 0; j < v.c.length; j++) { const a = o.c[j], b = v.c[j]; for (const { k, n } of CARRO) if (n) { const p = a[k], q = b[k]; p[0] = q[0]; p[1] = q[1]; p[2] = q[2]; } else a[k] = b[k]; for (const k of INTEIROS) a[k] = b[k]; } return o;
}
export const clonar = (M, v) => daFoto(M, foto(v));
export function resumo(v) { let h = 0x811c9dc5 | 0; for (const x of foto(v)) h = Math.imul(h ^ x, 0x01000193) ^ (h >>> 13); return h >>> 0; }
const Q = (a, e) => { a[0] = Math.round(a[0] * e) / e + 0; a[1] = Math.round(a[1] * e) / e + 0; a[2] = Math.round(a[2] * e) / e + 0; };
function arredondar(v) { const b = v.b; Q(b.p, 1024); Q(b.v, 1024); Q(b.w, 1024); for (const c of v.c) { Q(c.p, 1024); Q(c.v, 1024); Q(c.f, 16384); Q(c.u, 16384); Q(c.w, 1024); c.tu = Math.round(c.tu * 64) / 64; } }

// ---------- começo e saída de bola ----------
export function criar(M, semente, robos, faceis) {
  const v = { p: 0, s: semente | 0, fase: CONTA, ft: 0, rel: M.cfg.tempo, g0: 0, g1: 0, ult: -1, pen: -1, gelo: 0, ouro: 0, larg: 0, fez: -1, c0: 0, c1: 0, b: { p: [0, 0, 0], v: [0, 0, 0], w: [0, 0, 0] }, past: M.pastilhas.map(() => 0),
    c: M.cfg.lados.map((_, i) => ({ p: [0, 0, 0], v: [0, 0, 0], f: [0, 0, 1], u: [0, 1, 0], w: [0, 0, 0], tu: 34, ch: 1, pl: 0, tp: 99, gi: 0, ton: 0, ent: NADA, rb: robos[i], fa: faceis[i] ? 1 : 0, pod: 0, pt: 240 + i * 25, gig: 0, ima: 0, tj: 0, pre: 0, ax: 0, az: 0, mo: 0, go: 0, as: 0, de: 0, ct: 0, to: 0 })) };
  saida(M, v); arredondar(v); return v;
}
const LUGARES = [[0, 0.5], [0.42, 0.62], [-0.42, 0.62], [0, 0.86]]; // o primeiro sai de frente; a ordem gira a cada saída, para todo mundo ter a sua vez
function saida(M, v) {
  const conta = [0, 0], quantos = [0, 1].map((t) => M.cfg.lados.filter((l) => l === t).length); v.larg++; v.fase = CONTA; v.ft = 0; v.fez = -1; v.ult = v.pen = -1; v.gelo = 0;
  v.b.p = [0, M.morro(0, 0) + (M.P.cesta ? 4 : M.P.r), 0]; v.b.v = [0, 0, 0]; v.b.w = [0, 0, 0]; for (let i = 0; i < v.past.length; i++) v.past[i] = 0;
  for (const [i, c] of v.c.entries()) {
    const t = M.cfg.lados[i], s = t ? 1 : -1, [a, b] = LUGARES[(conta[t]++ + v.larg) % quantos[t]]; let x = a * M.W * -s; const z = b * M.L * s; while (Math.abs(x) > 2 && M.contorno(x, z) < 5) x *= 0.9;
    c.p = [x, M.morro(x, z) + ALT, z]; c.v = [0, 0, 0]; c.w = [0, 0, 0]; c.u = [0, 1, 0]; c.f = unit([-x, 0, -z]); c.ch = 1; c.pl = 0; c.tp = 99; c.gi = 0; c.ton = 0; c.gig = 0; c.ima = 0; c.tj = 0; c.pre = 0; c.mo = 0; c.tu = Math.max(c.tu, 34);
  }
}

// ---------- a bola ----------
const n = [0, 0, 0], tmp = [0, 0, 0], tmp2 = [0, 0, 0];
/** Um pedaço de tempo da bola sozinha. Devolve a força da batida (0 = não bateu). Os robôs usam a mesma conta para adivinhar o caminho. */
export function rolar(M, b, dt) {
  const { P } = M, p = b.p, v = b.v, w = b.w, ar = 1 - P.ar * dt; let bateu = 0;
  v[1] -= M.gb * dt; v[0] *= ar; v[1] *= ar; v[2] *= ar; const vel = norma(v); if (vel > 42) { const k = 42 / vel; v[0] *= k; v[1] *= k; v[2] *= k; }
  soma(p, v, dt);
  const d = M.longe(p[0], p[1], p[2]); if (d < P.r) {
    M.normal(p[0], p[1], p[2], d, n); soma(p, n, P.r - d); const vn = dot(v, n), chao = n[1] > 0.7;
    if (vn < 0) {
      const e = -vn < 1.4 || (P.disco && chao) ? 0 : P.quica, jn = (1 + e) * -vn + 0.02; soma(v, n, (1 + e) * -vn); if (vn < -2) bateu = -vn;
      if (!P.disco) { // atrito: a bola que raspa começa a girar, e a que gira puxa
        cruza(w, n, tmp); const sx = v[0] - dot(v, n) * n[0] - P.r * tmp[0], sy = v[1] - dot(v, n) * n[1] - P.r * tmp[1], sz = v[2] - dot(v, n) * n[2] - P.r * tmp[2], s = Math.sqrt(sx * sx + sy * sy + sz * sz);
        if (s > 1e-6) { const k = Math.min(2 / 7, (0.45 * jn) / s); tmp[0] = sx; tmp[1] = sy; tmp[2] = sz; soma(v, tmp, -k); cruza(n, tmp, tmp2); soma(w, tmp2, k / (0.4 * P.r)); }
        if (chao) { const k = 1 - 0.22 * dt; v[0] *= k; v[2] *= k; }
      }
    }
  }
  if (P.cesta) for (const s of [-1, 1]) { // o aro
    const cz = s * M.zc, dx = p[0], dz = p[2] - cz, h = Math.sqrt(dx * dx + dz * dz); if (h > ARO + 3 || h < 0.01) continue; const qx = p[0] - (dx / h) * ARO, qy = p[1] - CESTA_Y, qz = p[2] - cz - (dz / h) * ARO, q = Math.sqrt(qx * qx + qy * qy + qz * qz);
    if (q < P.r + 0.2 && q > 0.01) { n[0] = qx / q; n[1] = qy / q; n[2] = qz / q; soma(p, n, P.r + 0.2 - q); const vn = dot(v, n); if (vn < 0) { soma(v, n, -vn * 1.45); if (vn < -2) bateu = -vn; } }
  }
  return bateu;
}
/** Se nada mexer nela, esta bola entra no gol do lado `s` (-1 ou 1)? */
export function vaiEntrar(M, b, s) {
  if (M.P.cesta) { const t = tempoDaCesta(M, b.p, b.v); if (t < 0) return false; const x = b.p[0] + b.v[0] * t, z = b.p[2] + b.v[2] * t - s * M.zc; return x * x + z * z < ARO * ARO; }
  const vz = b.v[2] * s; if (vz < 4) return false; const t = (M.L - b.p[2] * s) / vz; if (t < 0 || t > 3) return false; const x = b.p[0] + b.v[0] * t, y = b.p[1] + b.v[1] * t - 0.5 * M.gb * t * t; return Math.abs(x) < M.gx && y < M.gy;
}
const tempoDaCesta = (M, p, v) => { const q = v[1] * v[1] + 2 * M.gb * (p[1] - CESTA_Y); return q < 0 ? -1 : (v[1] + Math.sqrt(q)) / M.gb; };

// ---------- o carro ----------
const fr = [0, 0, 0], ld = [0, 0, 0], dd = [0, 0, 0];
const girar = (c, dt) => { const { f, u, w } = c; cruza(w, f, tmp); cruza(w, u, tmp2); soma(f, tmp, dt); soma(u, tmp2, dt); unit(f); soma(u, f, -dot(u, f)); unit(u); };
/** A direção (x, z) do campo, vista de quem está nesta superfície: ir contra a parede vira subir por ela. */
function rumoNoChao(x, z, nn, o) { const k = x * nn[0] + z * nn[2]; o[0] = x - k * nn[0] + k * nn[1] * nn[0]; o[1] = -k * nn[1] - k * (1 - nn[1] * nn[1]); o[2] = z - k * nn[2] + k * nn[1] * nn[2]; return norma(o) > 0.05 ? unit(o) : o; }

function carro(M, v, i, ev) {
  const c = v.c[i], { P } = M, solto = v.fase === JOGA || v.fase === GOL, e = c.ton > 0 || !solto ? NADA : c.ent, b = botoes(e); let x = lado(e) / 7, y = frente(e) / 7; const rumo = !!(b & RUMO), mag = Math.sqrt(x * x + y * y);
  const { p, v: vel, f, u, w } = c, facil = c.fa && !c.rb, novoPulo = (b & PULA) && !(c.mo & 1); c.mo = (c.mo & ~1) | (b & PULA ? 1 : 0);
  if (c.ton > 0) c.ton--; if (c.tp < 999) c.tp++; if (c.gig > 0) c.gig--; if (c.ima > 0) c.ima--;
  const alt = ALT * (c.gig ? 1.5 : 1), d = M.longe(p[0], p[1], p[2]); M.normal(p[0], p[1], p[2], d, n); const nx = n[0], ny = n[1], nz = n[2], up = dot(u, n), vn = dot(vel, n);
  const chao = d < alt + 0.28 && up > 0.55 && c.tp > 9 && c.gi === 0 && vn < 4; if (chao && !c.ch && vn < -5 && ev) ev.push({ t: "cai", i, f: -vn }); c.ch = chao ? 1 : 0;
  const turbo = (b & TURBO) && c.tu > 0 && solto; c.tj = turbo ? Math.min(60, c.tj + 1) : 0;
  if (turbo && !P.turbo) c.tu = Math.max(0, c.tu - (facil ? 0.4 : 0.55)); if (P.turbo) c.tu = 100; else if (chao && !turbo) c.tu = Math.min(100, c.tu + (facil ? 0.22 : 0.11)); // rodando no chão, o turbo enche devagar
  vel[1] -= M.g * DT;
  if (chao) {
    c.pl = 0;
    // As rodas grudam: o carro acompanha a superfície, sobe a parede e só cai do teto se perder o embalo.
    const nn = [nx, ny, nz]; for (let k = 0; k < 3; k++) u[k] += (nn[k] - u[k]) * 0.3; unit(u); soma(f, u, -dot(f, u)); unit(f); fr[0] = f[0]; fr[1] = f[1]; fr[2] = f[2]; soma(fr, nn, -dot(fr, nn)); unit(fr); cruza(fr, nn, ld); // ld: a direita do motorista
    const vf = dot(vel, fr), vl = dot(vel, ld), av = Math.abs(vf); let gas = y, vira = x, freia = !!(b & FREIO);
    if (rumo) { if (mag > 0.15) { rumoNoChao(x / mag, y / mag, nn, dd); const s = dot(dd, ld), q = dot(dd, fr); vira = q > 0 ? corta(s * 2.4, -1, 1) : s < 0 ? -1 : 1; gas = q < -0.2 && av > 9 ? 0.35 : Math.max(0.55, mag); if (q < -0.1 && av > 6) freia = true; } else { vira = 0; gas = 0; } }
    if (facil && solto && (gas > 0 || rumo) && v.gelo === 0) vira = mirar(M, v, c, i, vira, vf);
    let alvo = gas * VEL, forca = 20; if (gas === 0 && !turbo) forca = 6; else if (vf * alvo < 0) forca = 40; if (turbo) { alvo = VELT; forca = 26; }
    if (c.gig) alvo *= 0.92; const falta = alvo - vf, dv = corta(falta, -forca * DT, forca * DT) * (alvo > 0 && falta < 0 && av > VEL ? 0.45 : 1); soma(vel, fr, dv);
    const gruda = P.gelo ? (freia ? 0.02 : 0.075) : freia ? 0.05 : 0.24; soma(vel, ld, -vl * gruda);
    const giro = -vira * Math.min(3.3, av * 0.46) * (1 - 0.32 * corta((av - 10) / 14, 0, 1)) * (freia ? 1.5 : 1) * (vf < -0.5 ? -1 : 1), wn = dot(w, nn); for (let k = 0; k < 3; k++) w[k] = nn[k] * (wn + (giro - wn) * 0.35);
    // Mola das rodas: puxa para a altura certa sem quicar. De cabeça para baixo e devagar, solta.
    const segura = ny > 0.4 || av > 4 || Math.abs(gas) > 0.3; const v2 = dot(vel, nn), quer = corta((alt - d) * 14, -6, 6); if (segura) soma(vel, nn, (quer - v2) * 0.5);
    if (ny < 0.35 && av < 5) soma(vel, nn, 2.5 * DT * 10);
    if (novoPulo) { soma(vel, nn, 7.4 - Math.max(0, dot(vel, nn))); c.tp = 0; c.pl = 1; c.ch = 0; if (ev) ev.push({ t: "pula", i }); }
  } else {
    if (turbo) { const k = 21 * DT; if (dot(vel, f) < VELT) soma(vel, f, k); }
    if (novoPulo && c.pl < 2 && (c.pl === 0 || c.tp < 80) && c.gi === 0 && c.ton === 0) {
      c.pl = 2; if (mag > 0.4) { // pulo com giro: arranca para o lado do dedo, dando uma cambalhota
        if (rumo) { dd[0] = x / mag; dd[1] = 0; dd[2] = y / mag; } else { fr[0] = f[0]; fr[1] = 0; fr[2] = f[2]; if (norma(fr) < 0.05) { fr[0] = u[0]; fr[2] = u[2]; } unit(fr); dd[0] = (fr[0] * y - fr[2] * x) / mag; dd[1] = 0; dd[2] = (fr[2] * y + fr[0] * x) / mag; }
        vel[1] = Math.max(vel[1] * 0.4, 1.4); soma(vel, dd, 8.2); const q = Math.sqrt(vel[0] * vel[0] + vel[2] * vel[2]); if (q > VELT) { vel[0] *= VELT / q; vel[2] *= VELT / q; } c.gi = 34; w[0] = dd[2] * 11; w[1] = 0; w[2] = -dd[0] * 11; if (ev) ev.push({ t: "gira", i });
      } else { vel[1] = Math.max(vel[1], 0) + 6.4; if (ev) ev.push({ t: "pula", i }); }
    }
    if (c.gi > 0) { c.gi--; vel[1] += M.g * DT * 0.35; if (c.gi === 0) { w[0] *= 0.12; w[1] *= 0.12; w[2] *= 0.12; } }
    else { // no ar: o dedo inclina e vira; sem dedo, o carro se ajeita sozinho para cair de rodas
      cruza(f, u, ld); let ax = 0, ay = 0, az = 0; if (!rumo && mag > 0.15 && c.ton === 0) { if (b & FREIO) { soma(tmp2.fill(0), f, x * 14); } else soma(tmp2.fill(0), u, -x * 9); soma(tmp2, ld, -y * 11); ax = tmp2[0]; ay = tmp2[1]; az = tmp2[2]; }
      else if (rumo && mag > 0.15) { const s = (x * ld[0] + y * ld[2]) / mag, q = (x * f[0] + y * f[2]) / mag; soma(tmp2.fill(0), u, (q > 0 ? -s : s < 0 ? 1 : -1) * 9); ax = tmp2[0]; ay = tmp2[1]; az = tmp2[2]; }
      if (rumo || mag <= 0.15 || c.rb || facil) { if (d < 4) { dd[0] = nx; dd[1] = ny; dd[2] = nz; } else { dd[0] = 0; dd[1] = 1; dd[2] = 0; } cruza(u, dd, tmp); if (dot(u, dd) < -0.9) { tmp[0] += f[0]; tmp[1] += f[1]; tmp[2] += f[2]; } ax += tmp[0] * 26; ay += tmp[1] * 26; az += tmp[2] * 26; }
      w[0] = (w[0] + ax * DT) * 0.945; w[1] = (w[1] + ay * DT) * 0.945; w[2] = (w[2] + az * DT) * 0.945;
    }
  }
  const q = norma(vel); if (q > 34) { const k = 34 / q; vel[0] *= k; vel[1] *= k; vel[2] *= k; }
  soma(p, vel, DT); girar(c, DT); soma(p, f, 0);
  // A carroceria contra o campo: meio, bico e traseira.
  const g = c.gig ? 1.5 : 1; for (const [k, r] of BATE) {
    const X = p[0] + f[0] * k * g, Y = p[1] + f[1] * k * g, Z = p[2] + f[2] * k * g, q2 = M.longe(X, Y, Z); if (q2 >= r * g) continue; M.normal(X, Y, Z, q2, n); soma(p, n, (r * g - q2) * (k ? 0.6 : 1)); const a = dot(vel, n);
    if (a < 0) { soma(vel, n, -a * (a < -6 ? 1.18 : 1)); if (a < -7 && ev) ev.push({ t: "bate", i, f: -a }); if (!c.ch) { vel[0] *= 0.99; vel[2] *= 0.99; } }
    if (k) { cruza(f, n, tmp); soma(w, tmp, k > 0 ? 0.5 : -0.5); } // o bico que encosta levanta: sobe a rampa em vez de travar
  }
  if (p[1] < -2 || Math.abs(p[0]) > M.W + 3 || Math.abs(p[2]) > M.L + 9) { p[0] = 0; p[1] = 3; p[2] = (M.cfg.lados[i] ? 1 : -1) * M.L * 0.5; vel[0] = vel[1] = vel[2] = 0; } // nunca devia acontecer: volta para o campo
}
const BATE = [[0, 0.5], [0.95, 0.42], [-0.95, 0.42]];

/** Modo Fácil: perto da bola, o volante é puxado de leve para ela, no ponto que a manda para o gol. Quem vira para o outro lado continua mandando. */
function mirar(M, v, c, i, vira, vf) {
  const b = v.b, dx = b.p[0] - c.p[0], dz = b.p[2] - c.p[2], dist = Math.sqrt(dx * dx + dz * dz); if (dist > 17 || dist < 1 || c.u[1] < 0.7 || vf < 2) return vira;
  const s = M.cfg.lados[i] ? -1 : 1, t = Math.min(0.9, dist / Math.max(9, vf)); let gx = -b.p[0], gz = s * (M.P.cesta ? M.zc : M.L + 2) - b.p[2]; const l = Math.sqrt(gx * gx + gz * gz) || 1; gx /= l; gz /= l; const folga = Math.min(1.5, dist * 0.16);
  const ax = b.p[0] + b.v[0] * t - gx * folga - c.p[0], az = b.p[2] + b.v[2] * t - gz * folga - c.p[2], al = Math.sqrt(ax * ax + az * az) || 1, q = (ax * fr[0] + az * fr[2]) / al, sd = (ax * ld[0] + az * ld[2]) / al; if (q < 0.45) return vira;
  const quer = corta(sd * 2.6, -1, 1); return vira * quer < -0.35 ? vira : vira * 0.35 + quer * 0.65;
}

// ---------- os encontros ----------
/** Carro e bola: o ponto da lataria mais perto da bola empurra. Além da batida de verdade, um empurrão a mais, para o chute ter graça. */
function chutar(M, v, i, ev) {
  const c = v.c[i], b = v.b, { P } = M, g = c.gig ? 1.5 : 1, dx = b.p[0] - c.p[0], dy = b.p[1] - c.p[1], dz = b.p[2] - c.p[2]; if (dx * dx + dy * dy + dz * dz > (P.r + 1.9 * g) * (P.r + 1.9 * g)) return false;
  cruza(c.f, c.u, ld); const a = dx * ld[0] + dy * ld[1] + dz * ld[2], h = dx * c.u[0] + dy * c.u[1] + dz * c.u[2], k = dx * c.f[0] + dy * c.f[1] + dz * c.f[2], qa = a - corta(a, -HX * g, HX * g), qh = h - corta(h, -HY * g, HY * g), qk = k - corta(k, -HZ * g, HZ * g), d = Math.sqrt(qa * qa + qh * qh + qk * qk); if (d >= P.r) return false;
  if (d > 1e-4) for (let q = 0; q < 3; q++) n[q] = (ld[q] * qa + c.u[q] * qh + c.f[q] * qk) / d; else { n[0] = 0; n[1] = 1; n[2] = 0; }
  if (P.disco) { n[1] = 0; if (norma(n) < 0.05) { n[0] = c.f[0]; n[2] = c.f[2]; } unit(n); } const nx = n[0], ny = n[1], nz = n[2]; soma(b.p, n, P.r - d);
  const rx = c.v[0] - b.v[0], ry = c.v[1] - b.v[1], rz = c.v[2] - b.v[2], ap = rx * nx + ry * ny + rz * nz; if (ap <= 0) return false;
  const mb = P.peso, mc = MASSA * (c.gig ? 3 : 1), s = M.cfg.lados[i] ? -1 : 1, defende = vaiEntrar(M, b, -s), jj = (ap * 1.35) / (1 / mb + 1 / mc); soma(b.v, n, jj / mb); soma(c.v, n, -jj / mc);
  const rel = Math.sqrt(rx * rx + ry * ry + rz * rz); tmp[0] = nx * 0.7 + c.f[0] * 0.3; tmp[1] = ny * 0.35 + (P.disco ? 0 : 0.14); tmp[2] = nz * 0.7 + c.f[2] * 0.3; unit(tmp); soma(b.v, tmp, Math.min(rel, 34) * 0.42 * P.k * (c.gig ? 1.35 : 1)); if (P.disco) b.v[1] = 0;
  // Quem está no Fácil, e um pouco os robôs, chuta mais para o lado do gol.
  const ajuda = c.fa && !c.rb ? 0.5 : c.rb ? [0, 0.05, 0.15, 0.25, 0.32][c.rb] : 0; const z = s * (P.cesta ? M.zc : M.L + 1.5);
  if (rel > 5 && ajuda) { const hx = -b.p[0], hz = z - b.p[2], l = Math.sqrt(hx * hx + hz * hz) || 1, vh = Math.sqrt(b.v[0] * b.v[0] + b.v[2] * b.v[2]); if ((b.v[0] * hx + b.v[2] * hz) / l > vh * 0.2) { const ax = b.v[0] * (1 - ajuda) + (hx / l) * vh * ajuda, az = b.v[2] * (1 - ajuda) + (hz / l) * vh * ajuda, m = vh / (Math.sqrt(ax * ax + az * az) || 1); b.v[0] = ax * m; b.v[2] = az * m; } }
  if (P.cesta && rel > 4) { // no basquete a bola sobe em arco; na direção certa, o arco é puxado para a cesta
    const hx = -b.p[0], hz = z - b.p[2], l = Math.sqrt(hx * hx + hz * hz) || 1, vh = Math.sqrt(b.v[0] * b.v[0] + b.v[2] * b.v[2]) || 1, certo = (b.v[0] * hx + b.v[2] * hz) / l / vh; b.v[1] = Math.max(b.v[1], 3 + rel * 0.32);
    if (certo > 0.8 && l < 34 && l > 3) { const t = corta(l / vh, 0.95, 1.7), a2 = c.fa && !c.rb ? 0.8 : c.rb ? 0.4 + c.rb * 0.1 : 0.6, vy = (CESTA_Y + 0.4 - b.p[1]) / t + (M.gb * t) / 2; b.v[0] += (hx / t - b.v[0]) * a2; b.v[2] += (hz / t - b.v[2]) * a2; b.v[1] += (vy - b.v[1]) * a2; }
  }
  cruza(n, c.v, tmp); soma(b.w, tmp, 0.12);
  if (v.ult !== i) { v.pen = v.ult; v.ult = i; } if (v.fase === JOGA) { c.to++; if (c.ct < 1e6 && rel > 4 && vaiEntrar(M, b, s)) { c.ct++; if (M.cfg.lados[i]) v.c1++; else v.c0++; } if (defende && !vaiEntrar(M, b, -s)) { c.de++; if (ev) ev.push({ t: "defesa", i }); } }
  if (ev) ev.push({ t: "toque", i, f: rel }); return true;
}
/** Carro com carro: empurra. De turbo aceso, quem leva sai voando e fica tonto um instante. Ninguém quebra. */
function trombar(M, v, i, j, ev) {
  const a = v.c[i], b = v.c[j], ga = a.gig ? 1.5 : 1, gb = b.gig ? 1.5 : 1, dx = b.p[0] - a.p[0], dy = b.p[1] - a.p[1], dz = b.p[2] - a.p[2], D = dx * dx + dy * dy + dz * dz; if (D > 25) return; let bem = 1e9, X = 0, Y = 0, Z = 0;
  for (const q of [-0.62, 0.62]) for (const r of [-0.62, 0.62]) { const x = dx + b.f[0] * r * gb - a.f[0] * q * ga, y = dy + b.f[1] * r * gb - a.f[1] * q * ga, z = dz + b.f[2] * r * gb - a.f[2] * q * ga, d = x * x + y * y + z * z; if (d < bem) { bem = d; X = x; Y = y; Z = z; } }
  const R = 0.84 * (ga + gb), d = Math.sqrt(bem); if (d >= R || d < 1e-4) return; n[0] = X / d; n[1] = (Y / d) * 0.4; n[2] = Z / d; unit(n); const ma = a.gig ? 4 : 1, mb = b.gig ? 4 : 1, fa = mb / (ma + mb), fb = ma / (ma + mb); soma(a.p, n, -(R - d) * fa); soma(b.p, n, (R - d) * fb);
  const va = dot(a.v, n), vb = -dot(b.v, n), ap = va + vb; if (ap <= 0) return; soma(a.v, n, -ap * 1.25 * fa); soma(b.v, n, ap * 1.25 * fb); if (ap > 5 && ev) ev.push({ t: "tromba", i, j, f: ap }); if (M.cfg.lados[i] === M.cfg.lados[j]) return;
  for (const [x, y, k, vx, s] of [[a, b, j, va, 1], [b, a, i, vb, -1]]) if (vx > 17 && x.tj > 8 && y.ton === 0 && !y.gig) { soma(y.v, n, s * vx * 0.35); y.v[1] += 6; y.ton = y.fa && !y.rb ? 12 : 45; y.tp = 0; y.ch = 0; y.w[0] += n[2] * 5 * s; y.w[2] -= n[0] * 5 * s; if (ev) ev.push({ t: "empurra", i: k, por: k === j ? i : j }); }
}
function usar(M, v, i, ev) {
  const c = v.c[i], b = v.b, q = c.pod, dx = b.p[0] - c.p[0], dy = b.p[1] - c.p[1], dz = b.p[2] - c.p[2], d = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1;
  if (q === 1) { if (d > 15) return; const k = 24; b.v[0] = (dx / d) * k; b.v[1] = Math.max(3, (dy / d) * k * 0.6 + 4); b.v[2] = (dz / d) * k; v.gelo = 0; if (v.ult !== i) { v.pen = v.ult; v.ult = i; } }
  else if (q === 2) c.ima = 170; else if (q === 3) v.gelo = 100; else if (q === 4) c.gig = 400;
  else if (q === 5) for (const [j, o] of v.c.entries()) if (M.cfg.lados[j] !== M.cfg.lados[i]) { const x = o.p[0] - c.p[0], z = o.p[2] - c.p[2], l = Math.sqrt(x * x + z * z) || 1; if (l < 14) { o.v[0] += (x / l) * 15; o.v[2] += (z / l) * 15; o.v[1] += 5; o.tp = 0; o.ch = 0; } }
  c.pod = 0; c.pt = 480; if (ev) ev.push({ t: "poder", i, q });
}

function gol(M, v, t, ev) {
  if (t) v.g1++; else v.g0++; v.fase = GOL; v.ft = 0; const dono = [v.ult, v.pen].find((i) => i >= 0 && M.cfg.lados[i] === t) ?? -1; v.fez = dono; let passe = -1;
  if (dono >= 0) { v.c[dono].go++; if (dono === v.ult && v.pen >= 0 && v.pen !== dono && M.cfg.lados[v.pen] === t) { passe = v.pen; v.c[passe].as++; } }
  if (ev) ev.push({ t: "gol", time: t, i: dono, passe, p: [...v.b.p], vel: norma(v.b.v) });
  for (const c of v.c) { const x = c.p[0] - v.b.p[0], y = c.p[1] - v.b.p[1], z = c.p[2] - v.b.p[2], l = Math.sqrt(x * x + y * y + z * z) || 1; if (l < 14) { const k = (14 - l) * 1.3; c.v[0] += (x / l) * k; c.v[1] += k * 0.5; c.v[2] += (z / l) * k; c.tp = 0; c.ch = 0; } }
}
const acabou = (M, v) => (M.cfg.gols && Math.max(v.g0, v.g1) >= M.cfg.gols) || v.ouro === 1 && v.g0 !== v.g1;

/** Um passo do jogo. entradas: [quem, código] deste passo. ev: lista onde anotar o que aconteceu, para som e enfeite (não muda a conta). */
export function andar(M, v, entradas, ev = null) {
  v.p++; v.ft++;
  if (entradas) for (const [i, k] of entradas) { const c = v.c[i]; if (!c) continue; if (k < MAX) c.ent = k; else if (k < PILOTO) c.fa = k - FACIL; else if (k < PULAR) { c.rb = k - PILOTO; c.ent = NADA; c.mo = 0; } else if (k === PULAR) { if (v.fase === REPLAY) v.ft = 99999; } else if (ev) ev.push({ t: "sinal", i, q: k - SINAL }); }
  if (v.fase === FIM) return;
  if (v.fase === REPLAY) { if (v.ft >= T_REPLAY) { if (acabou(M, v)) v.fase = FIM; else saida(M, v); arredondar(v); } return; }
  if (v.fase === GOL && v.ft >= T_GOL) { v.fase = REPLAY; v.ft = 0; return; }
  if (v.fase === CONTA && v.ft >= T_CONTA) { v.fase = JOGA; v.ft = 0; if (ev) ev.push({ t: "apito" }); }
  if (v.fase === JOGA || v.fase === CONTA) pensar(M, v);
  const { P } = M; for (let i = 0; i < M.n; i++) carro(M, v, i, ev);
  for (let i = 0; i < M.n; i++) for (let j = i + 1; j < M.n; j++) trombar(M, v, i, j, ev);
  if (v.fase === JOGA) {
    if (P.poderes) for (let i = 0; i < M.n; i++) { const c = v.c[i]; if (c.pod) { if ((botoes(c.ent) & PODER) && !(c.mo & 2) && c.ton === 0) usar(M, v, i, ev); } else if (--c.pt <= 0) { c.pod = 1 + Math.floor(sorte(v) * 5); if (ev) ev.push({ t: "ganha", i, q: c.pod }); } c.mo = (c.mo & ~2) | (botoes(c.ent) & PODER ? 2 : 0);
      if (c.ima > 0) { const x = c.p[0] + c.f[0] * 3.4 - v.b.p[0], z = c.p[2] + c.f[2] * 3.4 - v.b.p[2], l = Math.sqrt(x * x + z * z) || 1; if (l < 18) { const k = 34 * DT * Math.min(1, l / 2); v.b.v[0] += (x / l) * k + (c.v[0] - v.b.v[0]) * 0.03; v.b.v[2] += (z / l) * k + (c.v[2] - v.b.v[2]) * 0.03; } } }
    if (v.gelo > 0) { v.gelo--; v.b.v[0] = v.b.v[1] = v.b.v[2] = 0; } else {
      const antes = v.b.p[1], bateu = rolar(M, v.b, DT); if (bateu > 2.5 && ev) ev.push({ t: "quica", f: bateu, p: [...v.b.p] }); const vez = Math.imul(v.p ^ v.s, 0x9e3779b1) >>> 16; for (let q = 0; q < M.n; q++) chutar(M, v, (q + vez) % M.n, ev); // numa bola dividida, quem bate primeiro muda ao acaso, para não favorecer ninguém
      let t = -1; if (P.cesta) { if (antes >= CESTA_Y && v.b.p[1] < CESTA_Y && Math.abs(v.b.p[2]) > 4) { const s = v.b.p[2] > 0 ? 1 : -1, x = v.b.p[0], z = v.b.p[2] - s * M.zc; if (x * x + z * z < ARO * ARO) t = s > 0 ? 0 : 1; } } else if (Math.abs(v.b.p[2]) > M.L + P.r * 0.9) t = v.b.p[2] > 0 ? 0 : 1; if (t >= 0) { gol(M, v, t, ev); arredondar(v); return; }
    }
    for (const [k, q] of M.pastilhas.entries()) { if (v.past[k] > 0) { v.past[k]--; continue; } const r = q[2] ? 2.4 : 1.7; for (let i = 0; i < M.n; i++) { const c = v.c[i], x = c.p[0] - q[0], z = c.p[2] - q[1]; if (x * x + z * z < r * r && c.p[1] < 3 && c.tu < 100) { c.tu = Math.min(100, c.tu + (q[2] ? 100 : 22)); v.past[k] = q[2] ? 540 : 240; if (ev) ev.push({ t: "turbo", i, g: q[2] }); break; } } }
    // O relógio só anda com a bola rolando. No zero, a jogada termina quando a bola toca o chão.
    if (v.ouro) { v.rel++; if (v.rel >= T_OURO) v.fase = FIM; }
    else if (M.cfg.tempo) { if (v.rel > 0) { if (--v.rel === 0) v.ft = 0; } else if (v.ft > 240 || M.longe(v.b.p[0], v.b.p[1], v.b.p[2]) < P.r + 0.1 && M.morro(v.b.p[0], v.b.p[2]) + P.r + 0.2 > v.b.p[1]) { if (v.g0 !== v.g1) v.fase = FIM; else { v.ouro = 1; v.rel = 0; saida(M, v); if (ev) ev.push({ t: "ouro" }); } } }
  }
  arredondar(v);
}
/** Quem venceu: 0, 1 ou -1 (empate). Empatou até na prorrogação? Vale quem chutou mais no gol. */
export const vencedor = (v) => (v.g0 !== v.g1 ? (v.g0 > v.g1 ? 0 : 1) : v.ouro && v.c0 !== v.c1 ? (v.c0 > v.c1 ? 0 : 1) : -1);
