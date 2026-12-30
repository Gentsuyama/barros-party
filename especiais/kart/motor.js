// O motor do Kart de Massinha: passos fixos de 40 ms e contas que dão igual em todo aparelho (seno por tabela, tudo arredondado no fim do passo).
// A sala e cada celular rodam ESTE arquivo: pela rede só passam os comandos ("no passo 812 a Ana virou para a direita"). Os robôs também são contas daqui.
// Sem relógio, sem Math.random, sem tela.
import { maisPerto, pista, rumo } from "./pistas.js?v=33adc944dd";
export { pista };
export const PASSO = 40, DT = 0.04, LARGA = 125, VOLTA = 65536; // ms por passo; a largada sai no passo 125 (5 s: passeio e contagem)
const SEN = Array.from({ length: 4096 }, (_, i) => Math.round(Math.sin((i * Math.PI) / 2048) * 65536) / 65536);
export const sen = (a) => SEN[(a >> 4) & 4095], cos = (a) => SEN[((a >> 4) + 1024) & 4095];
const q = (v) => Math.round(v * 256) / 256, lim = (v, a, b) => (v < a ? a : v > b ? b : v), dif = (a, b) => ((a - b + 98304) & 65535) - 32768; // a menos b, pelo lado curto

// ---------- quem corre: [velocidade, arrancada, curva, peso], cada um de -2 a 2 ----------
export const KARTS = [
  { id: "bolinho", nome: "Bolinho", jeito: "Equilibrado", n: [0, 0, 0, 0] }, { id: "banheira", nome: "Banheira", jeito: "Pesado e veloz", n: [2, -2, -1, 2] },
  { id: "sapato", nome: "Sapatão", jeito: "Arranca rápido", n: [-1, 2, 0, -1] }, { id: "abacaxi", nome: "Abacaxi", jeito: "Bom de curva", n: [-1, 0, 2, -1] },
  { id: "foguetinho", nome: "Foguetinho", jeito: "O mais veloz", n: [2, -1, -2, 0] }, { id: "joaninha", nome: "Joaninha", jeito: "Leve e esperta", n: [-2, 1, 2, -2] },
  { id: "trator", nome: "Tratorzão", jeito: "Empurra todo mundo", n: [0, -1, 0, 2] }, { id: "pantufa", nome: "Pantufa", jeito: "Macio de dirigir", n: [-1, 1, 1, 0] }];
export const PILOTOS = [
  { id: "gato", nome: "Miau", n: [0, 0, 1, -1] }, { id: "urso", nome: "Seu Panqueca", n: [1, -1, 0, 1] }, { id: "robo", nome: "Parafuso", n: [1, 0, -1, 0] }, { id: "dino", nome: "Dentinho", n: [0, 1, 0, 0] },
  { id: "coelha", nome: "Pipa", n: [-1, 1, 1, -1] }, { id: "monstro", nome: "Cócegas", n: [0, 0, 0, 0] }, { id: "polvo", nome: "Tintim", n: [0, 0, 1, 0] }, { id: "vaca", nome: "Mimosa", n: [0, 0, -1, 1] }];
export const jeito = (k, p) => KARTS[k].n.map((v, i) => v + PILOTOS[p].n[i]);

// ---------- os poderes. `peso`: a chance de sair para quem está em primeiro, no meio e em último ----------
export const PODERES = [null,
  { id: "pimenta", nome: "Pimenta", emoji: "🌶️", faz: "Uma arrancada", peso: [6, 24, 14] }, { id: "trio", nome: "Três pimentas", emoji: "🌶️", n: 3, faz: "Três arrancadas", peso: [0, 8, 24] },
  { id: "sabao", nome: "Sabão", emoji: "🧼", faz: "Escorrega quem pisar", peso: [30, 10, 2], tras: true }, { id: "bolota", nome: "Bolota", emoji: "🏐", faz: "Rola e quica na mureta", peso: [14, 14, 4] },
  { id: "abelha", nome: "Abelha", emoji: "🐝", faz: "Vai atrás de quem está na frente", peso: [0, 14, 12] }, { id: "bolha", nome: "Bolha", emoji: "🫧", faz: "Protege de uma batida", peso: [22, 8, 3] },
  { id: "ima", nome: "Ímã", emoji: "🧲", faz: "Puxa você até quem está na frente", peso: [0, 12, 9] }, { id: "geleca", nome: "Geleca", emoji: "🎨", faz: "Suja a tela de quem está na frente", peso: [0, 8, 6] },
  { id: "soneca", nome: "Soneca", emoji: "😴", faz: "Quem está na frente fica com sono", peso: [0, 1, 9] }, { id: "foguete", nome: "Foguete", emoji: "🚀", faz: "Dirige sozinho, bem rápido", peso: [0, 0, 16] },
  { id: "piao", nome: "Pião", emoji: "🌀", faz: "Nada pega você, e você derruba", peso: [0, 4, 12] }, { id: "buzina", nome: "Buzina", emoji: "📢", faz: "Empurra tudo em volta", peso: [16, 8, 3] },
  { id: "pudim", nome: "Pudim", emoji: "🍮", faz: "Um pudinzão no caminho", peso: [18, 8, 2], tras: true }];
export const P = Object.fromEntries(PODERES.map((p, i) => [p?.id, i]).slice(1));
const ARENA = [0, 14, 5, 14, 22, 14, 12, 0, 6, 0, 0, 8, 12, 8];

/** O comando cabe num número: direção (0 a 14, 7 é reto) e botões. */
export const B = { PULA: 16, FREIA: 32, USA: 64, TRAS: 128, SOLTA: 256 }, AUTO = 1024, FACIL = 2048; // AUTO + 0/1 e FACIL + 0/1: só a sala põe na fila
export const SABAO = 1, BOLOTA = 2, ABELHA = 3, PUDIM = 4;
const VMAX = 22, GIRO = 26, RESGATE = 40, NIVEIS = [0.8, 0.87, 0.955];
export const CARGA = [24, 54, 96], TURBO = [16, 30, 46]; // passos de derrapagem para cada cor, e quanto turbo ela dá
const FRAC = ["x", "z", "y", "vy", "v", "ex", "ez", "g", "d", "t"], INT = ["a", "b", "via", "i", "m", "ac", "vo", "ar", "tr", "dr", "ca", "tu", "gi", "so", "pr", "es", "pi", "fg", "im", "it", "n", "ro", "ti", "res", "ui", "va", "fim", "pos", "bal", "pt", "ac2", "cm", "par", "ct", "mv", "tv", "au", "fa", "nv", "ri", "rv", "rd", "rl", "rc", "le"];
/** Um kart. Os campos são copiados um a um: a cópia roda dezenas de vezes por segundo e assim custa quase nada. */
class Kart { constructor(o) { this.x = o.x; this.z = o.z; this.y = o.y; this.vy = o.vy; this.v = o.v; this.ex = o.ex; this.ez = o.ez; this.g = o.g; this.d = o.d; this.t = o.t; this.a = o.a; this.b = o.b; this.via = o.via; this.i = o.i; this.m = o.m; this.ac = o.ac; this.vo = o.vo; this.ar = o.ar; this.tr = o.tr; this.dr = o.dr; this.ca = o.ca; this.tu = o.tu; this.gi = o.gi; this.so = o.so; this.pr = o.pr; this.es = o.es; this.pi = o.pi; this.fg = o.fg; this.im = o.im; this.it = o.it; this.n = o.n; this.ro = o.ro; this.ti = o.ti; this.res = o.res; this.ui = o.ui; this.va = o.va; this.fim = o.fim; this.pos = o.pos; this.bal = o.bal; this.pt = o.pt; this.ac2 = o.ac2; this.cm = o.cm; this.par = o.par; this.ct = o.ct; this.mv = o.mv; this.tv = o.tv; this.au = o.au; this.fa = o.fa; this.nv = o.nv; this.ri = o.ri; this.rv = o.rv; this.rd = o.rd; this.rl = o.rl; this.rc = o.rc; this.le = o.le; } }
const ZERO = Object.fromEntries([...FRAC, ...INT].map((c) => [c, 0]));

/** cfg: { pista, voltas, modo: "corrida"|"relogio"|"batalha", semente, gente: [{ k, p, fa, nv (nível do robô), hum }], lados, espera (passos que os outros têm depois do primeiro), max, dura, meta } */
export function criar(cfg) {
  const p = pista(cfg.pista), v = { cfg, passo: 0, rng: cfg.semente >>> 0, ev: [], coisas: [], cx: p.caixas.map(() => 0), sono: 0, limite: 0, acabou: 0, k: [] }, v0 = p.vias[0], n = cfg.gente.length;
  for (const [qual, g] of cfg.gente.entries()) {
    const k = new Kart(ZERO), i = cfg.grade ? cfg.grade[qual] : qual; // i: o lugar na largada
    k.le = qual; k.fa = g.fa ? 1 : 0; k.nv = g.nv ?? 1; k.au = g.hum ? 0 : 1; k.cm = 7; k.pos = i; k.bal = 3; k.tv = LARGA; k.rl = Math.round((sorte(v) - 0.5) * 300);
    if (p.arena) { const a = Math.round((i * 65536) / n), r = Math.min(p.w, p.h) * 0.8; k.x = q(sen(a) * r); k.z = q(cos(a) * r); k.a = k.b = (a + 32768) & 65535; }
    else if (cfg.modo === "relogio") { k.i = k.m = p.n - 3; k.ac = -3; por(p, k, 0, k.i, 0); }
    else { const l = i >> 1, at = 4 + l * 2; k.i = k.m = p.n - at; k.ac = -at; por(p, k, 0, k.i, (i & 1 ? 1 : -1) * 2.4 + (l & 1 ? 0.9 : -0.9)); }
    if (cfg.modo === "relogio") { k.it = P.trio; k.n = 3; }
    k.ui = k.i; v.k.push(k);
  }
  return v;
}
/** Põe o kart na via, na amostra i, a `d` metros do meio, olhando para a frente. */
function por(p, k, via, i, d) { const w = p.vias[via]; k.via = via; k.i = i; k.d = q(d); k.t = 0; k.x = q(w.x[i] - w.tz[i] * d); k.z = q(w.z[i] + w.tx[i] * d); k.y = q(w.y[i]); k.a = k.b = w.g[i]; }
function sorte(v) { v.rng = (v.rng + 0x6d2b79f5) >>> 0; let t = v.rng; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }

// ---------- a foto: tudo que muda, em números inteiros ----------
export function tirarFoto(v) { return JSON.stringify([v.passo, v.rng, v.sono, v.limite, v.acabou, v.lider ?? null, v.cx, v.k.map((k) => [...FRAC.map((c) => Math.round(k[c] * 256)), ...INT.map((c) => k[c])]), v.coisas.map((c) => [c.t, Math.round(c.x * 256), Math.round(c.z * 256), Math.round(c.y * 256), c.b, c.via, c.i, c.dono, c.vida, c.alvo, c.id])]); }
export function daFoto(cfg, foto) {
  const [passo, rng, sono, limite, acabou, lider, cx, ks, cs] = JSON.parse(foto), F = FRAC.length;
  return { cfg, passo, rng, sono, limite, acabou, lider: lider ?? undefined, cx, ev: [], k: ks.map((l) => { const k = new Kart(ZERO); FRAC.forEach((c, i) => { k[c] = l[i] / 256; }); INT.forEach((c, i) => { k[c] = l[F + i]; }); return k; }), coisas: cs.map(([t, x, z, y, b, via, i, dono, vida, alvo, id]) => ({ t, x: x / 256, z: z / 256, y: y / 256, b, via, i, dono, vida, alvo, id })) };
}
export const clonar = (v) => ({ cfg: v.cfg, passo: v.passo, rng: v.rng, sono: v.sono, limite: v.limite, acabou: v.acabou, lider: v.lider, ev: [], cx: v.cx.slice(), k: v.k.map((k) => new Kart(k)), coisas: v.coisas.map((c) => ({ ...c })) });
/** Um número que só bate se o jogo inteiro bater. */
export function resumo(v) { let h = 2166136261; const s = tirarFoto(v); for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; }

// ---------- o chão ----------
/** Acha a amostra mais perto, andando a partir da última. Troca de via quando sai de uma e entra na outra. */
function achar(p, k) {
  const w = p.vias[k.via], n = w.n; let i = k.i, m = 1e18;
  for (let s = -5; s <= 5; s++) { let j = k.i + s; if (w.fechada) j = (j + n) % n; else if (j < 0 || j >= n) continue; const dx = k.x - w.x[j], dz = k.z - w.z[j], d = dx * dx + dz * dz; if (d < m) { m = d; i = j; } }
  medir(w, k, i);
}
function medir(w, k, i) { const dx = k.x - w.x[i], dz = k.z - w.z[i]; k.i = i; k.t = q(lim((dx * w.tx[i] + dz * w.tz[i]) / w.passo, -1, 1)); k.d = q(-dx * w.tz[i] + dz * w.tx[i]); }
const lateral = (w, i, x, z) => -(x - w.x[i]) * w.tz[i] + (z - w.z[i]) * w.tx[i];
function trocar(p, k) {
  const v0 = p.vias[0], n = p.n;
  if (!k.via) {
    if (Math.abs(k.d) < v0.l - 0.6 && !v0.vao[k.i]) return;
    for (let b = 1; b < p.vias.length; b++) {
      const w = p.vias[b], s = (k.i - w.i0 + n) % n; if (s > w.vai + 6 && s < n - 6) continue;
      const j = maisPerto(w, k.x, k.z), d = Math.abs(lateral(w, j, k.x, k.z)), far = Math.abs((k.x - w.x[j]) * w.tx[j] + (k.z - w.z[j]) * w.tz[j]);
      if (d < w.l && far < 3 && j > 0 && j < w.n - 1 && Math.abs(w.y[j] - k.y) < 2.5) { k.via = b; medir(w, k, j); return; }
    }
  } else {
    const w = p.vias[k.via], perto = k.i < 26 ? w.i0 : k.i > w.n - 27 ? w.i1 : -1; if (perto < 0) return;
    const j = maisPerto(v0, k.x, k.z, perto - 22, 45), d = Math.abs(lateral(v0, j, k.x, k.z));
    if (d < v0.l - 0.9 && !v0.vao[j] && Math.abs(v0.y[j] + v0.alto[j] - k.y) < 2.5 || k.i <= 0 || k.i >= w.n - 1) { k.via = 0; medir(v0, k, j); }
  }
}
/** Quem não cai pela beirada: o Fácil, o foguete, e o robô que não levou uma batida. */
const seguro = (k) => k.fa || k.fg || (k.au && !k.gi);
/** O chão debaixo do kart: altura, piso, e se ali não há chão. */
const CH = { y: 0, piso: 0, fora: false, nada: false };
function chao(p, k) {
  if (p.arena) { CH.y = 0; CH.piso = 0; CH.fora = CH.nada = false; return CH; }
  const w = p.vias[k.via], n = w.n, i = k.i, s = k.t >= 0 ? 1 : -1, j = w.fechada ? (i + s + n) % n : lim(i + s, 0, n - 1), f = Math.abs(k.t);
  let a = w.alto[i]; const b = w.alto[j]; if (a || b) { if (s > 0 && b < a) a = f < 0.5 ? a : 0; else if (s < 0 && b > a) a = a; else a += (b - a) * f; } // a rampa acaba de repente
  const ad = Math.abs(k.d);
  CH.y = w.y[i] + (w.y[j] - w.y[i]) * f + (ad <= w.l ? a : 0); CH.piso = w.piso[i]; CH.fora = ad > w.l; CH.nada = !!w.vao[i] || (w.borda[i] === 1 && ad > w.l + 0.5 && !seguro(k));
  return CH;
}

// ---------- os perigos do lugar: só dependem do passo, então nem entram na foto ----------
export function perigo(p, o, passo, r = {}) {
  const u = (((passo + o.fase) % o.per) + o.per) % o.per / (o.per || 1), w = p.vias[0]; r.r = o.r; r.ativo = true; r.y = o.y; r.x = o.x; r.z = o.z; r.i = o.i; r.d = o.d; r.g = o.g; r.vai = 1; r.u = u;
  if (o.t === "cruza") { const L = o.reto ? w.l + w.beira + 13 : w.l + (w.borda[o.i] ? -1 : 1), s = o.reto ? u * 2 - 1 : u < 0.5 ? 4 * u - 1 : 3 - 4 * u, c = o.reto ? s : s * (1.5 - 0.5 * s * s); r.d = c * L; r.vai = o.reto || u < 0.5 ? 1 : -1; r.x = w.x[o.i] - w.tz[o.i] * r.d; r.z = w.z[o.i] + w.tx[o.i] * r.d; r.y = w.y[o.i]; }
  else if (o.t === "rola") { const span = (o.i1 - o.i0 + p.n) % p.n, s = (1 - u) * span, a = Math.floor(s), f = s - a, i = (o.i0 + a) % p.n, j = (i + 1) % p.n, d = (o.lat ?? 0) * w.l; r.i = i; r.d = d; r.x = w.x[i] + (w.x[j] - w.x[i]) * f - w.tz[i] * d; r.z = w.z[i] + (w.z[j] - w.z[i]) * f + w.tx[i] * d; r.y = w.y[i] + (w.y[j] - w.y[i]) * f; r.g = w.g[i]; r.ativo = u > 0.02 && u < 0.98; }
  else if (o.t === "jato") { const e = u * o.per; r.ativo = e < o.dur; r.quase = e > o.per - 24; r.forca = r.ativo ? Math.min(1, e / 6, (o.dur - e) / 6) : 0; }
  else if (o.t === "roda") { const a = Math.round(u * 65536); r.x = o.x + sen(a) * o.raio; r.z = o.z + cos(a) * o.raio; r.d = lateral(w, o.i, r.x, r.z); r.g = a; }
  return r;
}

// ---------- acontecimentos ----------
const mesmo = (v, a, b) => a === b || (v.cfg.lados && v.cfg.lados[a] === v.cfg.lados[b]);
const firme = (k) => k.pr > 0 || k.pi > 0 || k.fg > 0 || k.res > 0;
/** Alguém levou uma batida. `por`: quem mandou, ou -1. */
function bater(v, k, por, que) {
  if (firme(k)) return false;
  if (k.es > 0) { k.es = 0; k.pr = 18; v.ev.push({ t: "salvo", i: k.le }); return false; }
  k.gi = k.fa ? 14 : 22; k.dr = k.ca = k.tu = k.im = 0; k.pr = k.gi + 40; k.v = q(k.v * 0.5);
  v.ev.push({ t: "bate", i: k.le, por, que });
  if (v.cfg.modo === "batalha") {
    k.bal--; if (por >= 0 && por !== k.le) v.k[por].pt++;
    if (k.bal <= 0) { k.pt >>= 1; k.bal = 3; k.res = RESGATE; k.pr = 110; k.gi = 0; v.ev.push({ t: "zerou", i: k.le }); }
  } else if (por >= 0 && por !== k.le) v.k[por].pt++;
  return true;
}
function turbo(k, passos) { k.tu = Math.max(k.tu, passos); }
function resgatar(v, k) { if (k.res) return; k.res = RESGATE; k.gi = k.dr = k.ca = k.tu = k.im = k.fg = k.par = 0; k.v = k.ex = k.ez = k.vy = 0; v.ev.push({ t: "cai", i: k.le }); }
function voltar(v, p, k) { // depois do mergulho: de volta ao meio da pista, já embalado
  k.pr = Math.max(k.pr, 45); k.ar = 0; k.vy = 0;
  if (p.arena) { const a = Math.floor(sorte(v) * 65536), r = Math.min(p.w, p.h) * 0.75; k.x = q(sen(a) * r); k.z = q(cos(a) * r); k.a = k.b = (a + 32768) & 65535; k.y = 0; return; }
  let i = k.ui; for (const g of p.vaos) if ((g.de - i + p.n) % p.n < 14 || (i - g.de + p.n) % p.n < 8) i = (g.ate + 2) % p.n; // caiu no vão: já passa para o outro lado
  const era = k.m; por(p, k, 0, i, 0); k.m = i; k.ac += somar(p, i, era);
}
const somar = (p, a, b) => { const d = (a - b + p.n) % p.n; return d > p.n / 2 ? d - p.n : d; };

function usar(v, p, k, tras) {
  if (k.ro || !k.it || k.gi || k.res || k.fg) return;
  const it = k.it, dir = tras ? 32768 : 0, a = k.a + dir, sx = sen(a), cz = cos(a), solta = (t, longe, mais) => { if (v.coisas.length < 40) v.coisas.push({ t, x: q(k.x + sx * longe), z: q(k.z + cz * longe), y: q(k.y), b: a & 65535, via: k.via, i: k.i, dono: k.le, vida: 0, alvo: -1, id: (v.passo * 16 + k.le) & 0xfffff, ...mais }); };
  k.n--; if (k.n <= 0) k.it = k.n = 0;
  v.ev.push({ t: "usa", i: k.le, it });
  if (it === P.pimenta || it === P.trio) turbo(k, 36);
  else if (it === P.sabao) solta(SABAO, tras ? 2.6 : 11, { vida: 1500 }), tras || v.coisas[v.coisas.length - 1] && acertarCoisa(p, v.coisas[v.coisas.length - 1]);
  else if (it === P.pudim) solta(PUDIM, 3.6, { vida: 420 });
  else if (it === P.bolota) solta(BOLOTA, 2.4, { vida: 170 });
  else if (it === P.abelha) solta(ABELHA, 2.4, { vida: 210, alvo: alvoDe(v, p, k) });
  else if (it === P.bolha) k.es = 375;
  else if (it === P.ima) k.im = 75;
  else if (it === P.foguete) { k.fg = 105; k.dr = k.ca = k.so = 0; }
  else if (it === P.piao) { k.pi = 130; k.so = 0; }
  else if (it === P.buzina) {
    for (const o of v.k) { const dx = o.x - k.x, dz = o.z - k.z, d = dx * dx + dz * dz; if (o === k || mesmo(v, k.le, o.le) || d > 100) continue; const l = Math.sqrt(d) || 1; if (!firme(o)) { o.ex = q((dx / l) * 9); o.ez = q((dz / l) * 9); } if (d < 49) bater(v, o, k.le, "buzina"); }
    v.coisas = v.coisas.filter((c) => (c.x - k.x) ** 2 + (c.z - k.z) ** 2 > 121);
  } else for (const o of v.k) if (o !== k && !mesmo(v, k.le, o.le) && !firme(o) && (v.cfg.modo === "batalha" || o.pos < k.pos) && !o.fim) { if (o.es > 0) { o.es = 0; v.ev.push({ t: "salvo", i: o.le }); } else if (it === P.geleca) { o.ti = 125; v.ev.push({ t: "suja", i: o.le }); } else { o.so = o.fa ? 40 : 62; o.dr = o.ca = 0; v.ev.push({ t: "dorme", i: o.le }); } }
}
function alvoDe(v, p, k) {
  let r = -1, m = 1e9;
  for (const o of v.k) { if (o === k || mesmo(v, k.le, o.le) || o.res || o.fim) continue; const d = p.arena ? (o.x - k.x) ** 2 + (o.z - k.z) ** 2 : o.ac - k.ac; if (d < 0 || (!p.arena && d > 90)) continue; if (d < m) { m = d; r = o.le; } }
  return r;
}
function sortear(v, k) {
  const n = v.k.length, arena = v.cfg.modo === "batalha", f = n > 1 ? k.pos / (n - 1) : 0.5, lider = v.k.reduce((m, o) => Math.max(m, o.fim ? -1e9 : o.ac), -1e9); let soma = 0;
  const w = PODERES.map((it, i) => {
    if (!i) return 0; if (arena) return ARENA[i];
    const [a, b, c] = it.peso; let x = f < 0.5 ? a + (b - a) * f * 2 : b + (c - b) * (f - 0.5) * 2;
    if (i === P.foguete && lider - k.ac < 45) x = 0; if (i === P.soneca && v.passo < v.sono) x = 0; if (k.pos === 0 && (i === P.abelha || i === P.ima)) x = 0;
    return x;
  });
  for (const x of w) soma += x; let s = sorte(v) * soma, r = P.pimenta; for (let i = 1; i < w.length; i++) { s -= w[i]; if (s < 0) { r = i; break; } }
  if (r === P.soneca) v.sono = v.passo + 700;
  k.it = r; k.n = PODERES[r].n ?? 1; k.ro = 25; k.ri = 25 + Math.floor(20 + sorte(v) * 90);
}

// ---------- o kart ----------
const RP = {};
function mover(v, p, k) {
  const c = v.cfg, J = c.gente[k.le], [nv, na, nc] = JEITOS[J.k * 8 + J.p], cm = k.cm;
  for (const t of ["tu", "so", "pr", "es", "ti", "ro", "im", "pi", "fg"]) if (k[t] > 0) k[t]--;
  if (k.res > 0) { k.res--; if (k.res === RESGATE - 14) { voltar(v, p, k); } if (k.res < RESGATE - 14) k.y = q((p.arena ? 0 : p.vias[0].y[k.i]) + 2.4 * lim(k.res / 20, 0, 1)); if (k.res === 0) { k.v = 13; turbo(k, 14); } return; }
  const pula = !!(cm & B.PULA), novo = pula && !(k.par & 1024); k.par = (k.par & ~1024) | (pula ? 1024 : 0); // par guarda também se o botão já estava apertado
  if (v.passo < LARGA) { if (novo) k.ca = v.passo; if (!pula) k.ca = 0; return; }
  if (v.passo === LARGA) { if (k.ca > LARGA - 34 && k.ca < LARGA - 2) { turbo(k, 34); v.ev.push({ t: "largou", i: k.le }); } k.ca = 0; }
  const gira = k.gi > 0; if (gira) k.gi--;
  let quer = gira ? 0 : lim(((cm & 15) - 7) / 7, -1, 1), freia = !gira && !!(cm & B.FREIA) && !k.fg;
  if (k.fg || (k.fa && !k.au && !p.arena && !gira)) quer = ajudar(v, p, k, quer);
  k.g = q(k.g + lim(quer - k.g, -0.34, 0.34));
  const ch = chao(p, k), noAr = k.ar > 0, piso = ch.piso;
  // velocidade
  let max = VMAX * (1 + nv * 0.0105) * (k.fa && !k.au ? 0.97 : 1), acel = 0.036 * (1 + na * 0.17);
  if (k.au && !k.fim) max *= NIVEIS[k.nv] * elastico(v, k); else if (k.fim) max *= 0.8;
  if (ch.fora && !noAr && !k.tu && !k.pi && !k.fg) max *= k.fa ? 0.72 : 0.56; else if (piso === 1 && !k.tu) max *= 0.97;
  if (k.par & 512 && !k.tu && !k.pi && !k.fg) max *= 0.6; // lama ou calda
  if (k.so) max *= 0.62; if (k.pi) max *= 1.14; if (k.im) { const o = alvoDe(v, p, k); if (o >= 0) { max *= 1.24; acel *= 2; const w = v.k[o]; if (!firme(w)) w.v = q(w.v * 0.996); if ((w.x - k.x) ** 2 + (w.z - k.z) ** 2 < 30) { k.im = 0; turbo(k, 14); } } else k.im = 0; }
  if (k.tu) { max *= 1.3; acel = 0.15; } if (k.fg) { max = VMAX * 1.62; acel = 0.14; }
  if (gira) k.v = q(k.v * 0.94);
  else if (freia) k.v = q(k.v > 0.4 ? Math.max(0, k.v - 0.85) : Math.max(-6, k.v - 0.3));
  else if (cm & B.SOLTA && !k.tu && !k.fg) k.v = q(k.v * 0.985);
  else if (k.v < max) k.v = q(k.v + Math.min((max - k.v) * acel + 0.12, 1.4)); else k.v = q(k.v + (max - k.v) * 0.07);
  // derrapagem: o pulinho, a carga e o turbo ao soltar
  if (novo && !gira && !k.fg) { if (!noAr) { k.vy = 4; k.ar = 1; k.y = q(k.y + 0.05); v.ev.push({ t: "pula", i: k.le }); } else if (k.ar > 1 && !k.tr && k.vy > -3 && k.par & 2048) { k.tr = 1; v.ev.push({ t: "manobra", i: k.le }); } }
  if (pula && !k.dr && !noAr && Math.abs(k.g) > 0.25 && k.v > 9 && !gira && !k.fg) { k.dr = k.g > 0 ? 1 : -1; k.ca = 0; }
  if (k.dr) {
    if (!pula || k.v < 7 || gira) { const nivel = k.ca >= CARGA[2] ? 3 : k.ca >= CARGA[1] ? 2 : k.ca >= CARGA[0] ? 1 : 0; if (nivel && !gira && k.v >= 7) { turbo(k, TURBO[nivel - 1]); v.ev.push({ t: "solta", i: k.le, n: nivel }); } k.dr = 0; k.ca = 0; }
    else if (!noAr) k.ca += k.g * k.dr > 0.3 ? 2 : 1, k.ca = Math.min(k.ca, 200) - (v.passo & 1 && k.g * k.dr > 0.3 ? 1 : 0);
  }
  // direção
  const va = Math.abs(k.v), ag = (1 + nc * 0.05) * (noAr ? 0.35 : 1) * lim(va / 8, 0, 1) * (k.v < 0 ? -1 : 1), wz = k.dr ? k.dr * (1.0 + 0.72 * k.g * k.dr) : k.g * (1.72 - 0.28 * lim(va / VMAX, 0, 1.3));
  if (!gira) k.a = (k.a - Math.round(wz * ag * DT * 10430.4)) & 65535;
  const pega = noAr ? 0.05 : piso === 2 && !k.pi ? 0.16 : k.dr ? 0.24 : 0.5; k.b = (k.b + Math.round(dif(k.a, k.b) * pega)) & 65535;
  k.ex = q(k.ex * 0.86); k.ez = q(k.ez * 0.86);
  k.x = q(k.x + (sen(k.b) * k.v + k.ex) * DT); k.z = q(k.z + (cos(k.b) * k.v + k.ez) * DT);
  if (p.arena) naArena(v, p, k); else { achar(p, k); trocar(p, k); beirada(v, p, k); }
  // altura
  const g = chao(p, k), alt = g.y;
  if (k.ar > 0 || g.nada) {
    if (!k.ar) k.ar = 1; if (k.ar < 4000) k.ar++;
    k.vy = q(k.vy - p.grav * DT); k.y = q(k.y + k.vy * DT);
    if (!g.nada && k.y <= alt) { if (alt - k.y > 1.6 && k.vy < -3) { if (k.y < alt - 5) resgatar(v, k); } else { k.y = q(alt); if (k.ar > 12) v.ev.push({ t: "pousa", i: k.le, f: k.ar }); if (k.tr) turbo(k, 24); k.ar = k.tr = 0; k.vy = 0; k.par &= ~2048; } }
    else if (k.y < (p.arena ? 0 : p.vias[k.via].y[k.i]) - 6) resgatar(v, k);
  } else {
    const vy = (alt - k.y) / DT; // o chão fugiu debaixo do kart: voa
    if (k.y - alt > 0.14 && vy < k.vy - p.grav * DT * 2.2) { k.vy = q(lim(k.vy, 0, 9.5)); k.ar = 2; if (k.vy > 2.5) k.par |= 2048; k.vy = q(k.vy - p.grav * DT); k.y = q(k.y + k.vy * DT); }
    else { k.vy = q(lim(vy, -12, 12)); k.y = q(alt); }
  }
  if (!p.arena) volta(v, p, k);
  // parado contra alguma coisa por muito tempo: o guincho leva de volta
  const preso = va < 2.5 && !freia && !gira && !(cm & B.SOLTA); k.par = (k.par & ~511) | (preso ? Math.min(511, (k.par & 511) + 1) : 0); if ((k.par & 511) > 45) { k.par &= ~511; resgatar(v, k); }
}
const JEITOS = []; for (let a = 0; a < 8; a++) for (let b = 0; b < 8; b++) JEITOS.push(jeito(a, b));

/** A mureta (ou a beirada do nada, no Fácil): o kart desliza por ela em vez de grudar. */
function beirada(v, p, k) {
  const w = p.vias[k.via], i = k.i, tipo = w.borda[i], ad = Math.abs(k.d), L = tipo === 1 ? (seguro(k) ? w.l - 0.5 : 1e9) : w.l + w.beira - 0.9;
  if (ad <= L || (w.vao[i] && tipo === 1 && !seguro(k))) return;
  for (let b = 0; b < p.vias.length; b++) if (b !== k.via) { const o = p.vias[b]; if (b && ((i - o.i0 + p.n) % p.n) > o.vai + 6 && ((i - o.i0 + p.n) % p.n) < p.n - 6) continue; const j = b ? maisPerto(o, k.x, k.z) : maisPerto(o, k.x, k.z, (k.i < w.n / 2 ? w.i0 : w.i1) - 22, 45), d = Math.abs(lateral(o, j, k.x, k.z)), far = Math.abs((k.x - o.x[j]) * o.tx[j] + (k.z - o.z[j]) * o.tz[j]); if (d < o.l + o.beira - 0.9 && far < 3 && (!b || (j > 0 && j < o.n - 1)) && Math.abs(o.y[j] - k.y) < 3) return; } // aqui a mureta está aberta: é a boca de um atalho
  const s = k.d > 0 ? 1 : -1, sobra = tipo === 1 ? Math.min(ad - L, 0.7) : ad - L; k.x = q(k.x + w.tz[i] * s * sobra); k.z = q(k.z - w.tx[i] * s * sobra); k.d = q(k.d - s * sobra);
  const frente = cos(k.b - w.g[i]) >= 0 ? 0 : 32768, para = (w.g[i] + frente) & 65535, bate = Math.abs(sen(k.b - w.g[i])); // de quanto foi a batida
  if (bate > 0.3 && k.v > 9) v.ev.push({ t: "mureta", i: k.le });
  k.v = q(k.v * (1 - 0.3 * bate)); k.b = para; const vira = dif(para, k.a); if (Math.abs(vira) < 16384) k.a = (k.a + Math.round(vira * (frente ? 0.04 : 0.24))) & 65535; // de costas, deixa virar
  if (bate > 0.55) { k.ex = q(k.ex + w.tz[i] * s * 3); k.ez = q(k.ez - w.tx[i] * s * 3); k.dr = k.ca = 0; }
}
function naArena(v, p, k) {
  const W = p.w - 1, H = p.h - 1; let nx = 0, nz = 0;
  if (Math.abs(k.x) > W) { nx = k.x > 0 ? -1 : 1; k.x = q(-nx * W); } if (Math.abs(k.z) > H) { nz = k.z > 0 ? -1 : 1; k.z = q(-nz * H); }
  for (const o of p.obst) { const dx = k.x - o.x, dz = k.z - o.z, r = o.r + 0.9, d = dx * dx + dz * dz; if (d < r * r) { const l = Math.sqrt(d) || 1; nx = dx / l; nz = dz / l; k.x = q(o.x + nx * r); k.z = q(o.z + nz * r); } }
  if (nx || nz) { const fx = sen(k.b), fz = cos(k.b), em = -(fx * nx + fz * nz); if (em > 0) { const l = Math.sqrt(nx * nx + nz * nz), tx = -nz / l, tz = nx / l, s = fx * tx + fz * tz >= 0 ? 1 : -1, g = rumo(tx * s, tz * s); k.v = q(k.v * (1 - 0.4 * em)); k.b = g; const vira = dif(g, k.a); if (Math.abs(vira) <= 17000) k.a = (k.a + Math.round(vira * 0.25)) & 65535; if (em > 0.6) { k.ex = q((nx / l) * 3); k.ez = q((nz / l) * 3); } } }
}
/** Conta as voltas, guarda o último lugar bom e percebe a contramão. */
function volta(v, p, k) {
  const w = p.vias[k.via], m = k.via ? (w.i0 + Math.round((k.i / (w.n - 1)) * w.vai)) % p.n : k.i, d = somar(p, m, k.m); k.m = m; k.ac += d;
  if (!k.ar && !k.via && Math.abs(k.d) < w.l && !w.vao[k.i]) k.ui = k.i; else if (k.via) k.ui = k.m;
  const contra = cos(k.b - w.g[k.i]) < -0.35 && k.v > 3; k.ct = contra ? Math.min(99, k.ct + 1) : 0; if (k.ct > 75 && !k.fim) { k.ct = 0; resgatar(v, k); } // 3 s na contramão: o guincho vira o kart
  if (k.ac >= (k.vo + 1) * p.n) { const t = v.passo - k.tv; k.vo++; k.tv = v.passo; if (!k.mv || t < k.mv) k.mv = t; if (!k.fim) { if (k.vo >= v.cfg.voltas) { k.fim = v.passo; k.im = 0; v.ev.push({ t: "chega", i: k.le, pos: v.k.filter((o) => o.fim && o !== k).length }); } else v.ev.push({ t: "volta", i: k.le, n: k.vo, tempo: t }); } }
}
/** Robô de nível calmo ou médio espera um pouco quem está atrás, e corre um pouco mais quando ficou longe. Quem é gente nunca é freado. */
function elastico(v, k) {
  if (v.cfg.modo !== "corrida" || v.lider === undefined) return 1; const d = k.ac - v.lider;
  return d > 0 ? 1 - Math.min(1, d / 60) * [0.1, 0.07, 0.025][k.nv] : 1 + Math.min(1, -d / 90) * [0.05, 0.05, 0.04][k.nv];
}

// ---------- quem dirige sozinho ----------
const AL = { x: 0, z: 0, l: 0, c: 0, d: 0 };
/** O ponto da pista `s` amostras adiante, seguindo pelo atalho se for o plano. */
function adiante(p, k, s, plano) {
  let via = k.via, i = k.i + s; const v0 = p.vias[0];
  if (!via && plano) { const w = p.vias[plano], j = (k.i - w.i0 + p.n) % p.n, e = (j > p.n / 2 ? j - p.n : j) + s; if (e > 0 && e < w.vai) { via = plano; i = e; } }
  if (via) { const w = p.vias[via]; if (i >= w.n - 1) { i = w.i1 + (i - w.n + 1); via = 0; } }
  const w = p.vias[via]; if (!via) i = (i + v0.n * 2) % v0.n; else i = lim(i, 0, w.n - 1);
  AL.w = w; AL.i = i; AL.via = via; return AL;
}
function mirar(k, x, z) { const dx = x - k.x, dz = z - k.z, l = Math.sqrt(dx * dx + dz * dz) || 1, s = sen(k.a), c = cos(k.a), lado = (-dx * c + dz * s) / l, frente = (dx * s + dz * c) / l; return frente < 0 ? (lado >= 0 ? 1 : -1) : lado; }
/** Fácil (e foguete): mistura o que a pessoa quer com o caminho certo, e só quando ela está saindo dele. */
function ajudar(v, p, k, quer) {
  const s = Math.round((6 + Math.abs(k.v) * 0.45) / 2), plano = k.via, a = adiante(p, k, s, plano), w = a.w, i = a.i;
  const fx = k.x + sen(k.b) * k.v * 0.55, fz = k.z + cos(k.b) * k.v * 0.55, d = lateral(w, i, fx, fz), alvo = lim(d, -w.l * 0.45, w.l * 0.45), auto = lim(mirar(k, w.x[i] - w.tz[i] * alvo, w.z[i] + w.tx[i] * alvo) * 2.8, -1, 1);
  if (k.fg) return auto; const r = Math.max(lim((Math.abs(d) - w.l * 0.42) / (w.l * 0.4), 0, 1), lim((Math.abs(k.d) - w.l * 0.55) / (w.l * 0.4), 0, 1), k.ct > 6 ? 1 : 0);
  return quer * (1 - r * 0.88) + auto * r * 0.88;
}
function guiar(v, p, k) {
  if (p.arena) return guiarArena(v, p, k);
  const nivel = k.fim ? 1 : k.nv, v0 = p.vias[0];
  // atalho: decide uma vez, um pouco antes da entrada
  if (!k.via) { let perto = 0; for (let b = 1; b < p.vias.length; b++) { const f = (p.vias[b].i0 - k.i + p.n) % p.n, dentro = (k.i - p.vias[b].i0 + p.n) % p.n; if (f < 16 || dentro < 6) { perto = b; if (!k.rd) { k.rd = b; k.rv = sorte(v) < [0.12, 0.35, 0.6][nivel] ? b : 0; } } } if (!perto) k.rd = k.rv = 0; }
  const s = Math.round((6.5 + k.v * 0.42) / 2), a = adiante(p, k, s, k.rv), w = a.w, i = a.i, via = a.via, larg = w.l - 1.1;
  const curva = (de, ate) => { let c = 0; for (let j = de; j <= ate; j += 3) { const o = adiante(p, k, j, k.rv); c += o.w.c[o.i]; } return c / (Math.floor((ate - de) / 3) + 1); }, c1 = curva(3, 15);
  let lat = (k.rl / 256) * larg * 0.55 + lim(c1 * 60, -0.45, 0.45) * w.l, melhor = 99;
  const longe = (via2, i2) => { if (via2 !== k.via) return -1; const n = p.vias[via2].n, d = via2 ? i2 - k.i : (i2 - k.i + n) % n; return d; };
  if (nivel) for (const t of p.turbos) { const d = longe(t.via, t.i); if (d > 2 && d < 13 && d < melhor && Math.abs(t.d - k.d) < d * 0.8) { melhor = d; lat = t.d; } }
  if (!k.it && !k.ro && melhor > 20) { let m = 99; for (const [j, b] of p.caixas.entries()) { if (v.cx[j]) continue; const d = longe(b.via, b.i); if (d > 2 && d < 16) { const e = Math.abs(b.d - k.d); if (e < m) { m = e; lat = b.d; } } } }
  const foge = (d, o, r) => { if (d < 0 || d > 11 || Math.abs(o - lat) > r + 1.3) return; const esq = o - r - 1.7, dir = o + r + 1.7; lat = Math.abs(esq - k.d) < Math.abs(dir - k.d) ? (esq > -w.l + 0.9 ? esq : dir) : dir < w.l - 0.9 ? dir : esq; };
  if (nivel || v.passo & 32) { for (const o of v.coisas) if (o.t === SABAO || o.t === PUDIM) foge(longe(o.via, o.i), p.vias[o.via] ? lateral(p.vias[o.via], o.i, o.x, o.z) : 0, o.t === PUDIM ? 2.2 : 0.9); if (!k.via) for (const o of p.perigos) { if (o.t === "vento" || o.t === "esteira" || o.t === "mola") continue; const d0 = longe(0, o.t === "rola" ? k.i + 6 : o.i); if (o.t !== "rola" && (d0 < 0 || d0 > 12)) continue; const e = perigo(p, o, v.passo + Math.max(4, d0 * 2), RP), d = longe(0, e.i % p.n); if (o.t !== "jato" || e.ativo || e.quase) foge(d, e.d, o.t === "poca" ? 1.8 : e.r); } }
  lat = lim(lat, -larg, larg);
  const e = mirar(k, w.x[i] - w.tz[i] * lat, w.z[i] + w.tx[i] * lat); let g = lim(e * 2.7, -1, 1); void via;
  if (k.ti && nivel < 2) g = lim(g + sen(v.passo * 1800) * 0.4, -1, 1);
  let cm = Math.round(g * 7) + 7;
  if (Math.abs(e) > 0.8 && k.v > 13) cm |= B.FREIA;
  // derrapa nas curvas fortes, para sair com turbo
  if (nivel === 2 || (nivel === 1 && k.rl > 0)) { const c2 = curva(1, 10); if (k.dr ? c2 * k.dr > 0.012 && k.ca < CARGA[2] + 10 : Math.abs(c1) > 0.031 && c1 * g > 0 && k.v > 14 && !k.via && Math.abs(k.d) < w.l) cm |= B.PULA; }
  if (k.par & 2048 && k.ar && !k.tr && nivel) cm |= k.par & 1024 ? 0 : B.PULA; // manobra no ar
  if (v.passo < LARGA) return v.passo === LARGA - 20 + (k.rl & 7) && nivel && sorte(v) < 0.3 * nivel ? 7 | B.PULA : v.passo > LARGA - 20 && k.cm & B.PULA ? k.cm : 7;
  if (k.it && !k.ro && !k.fim) cm |= decidir(v, p, k, c1);
  return cm;
}
/** Quando gastar o poder. */
function decidir(v, p, k, curva) {
  if (k.ri > 0) { k.ri -= 2; return 0; }
  const reto = Math.abs(curva) < 0.022, it = k.it, id = PODERES[it].id; let perto = 1e9, atras = 1e9; for (const o of v.k) if (o !== k) { const d = o.ac - k.ac; if (d >= 0) perto = Math.min(perto, d); else atras = Math.min(atras, -d); }
  const vai = { pimenta: reto, trio: reto && !k.tu, sabao: atras < 14, pudim: atras < 14, bolota: reto && perto < 22, abelha: perto < 80, bolha: true, ima: reto && perto < 40, geleca: k.pos > 0, soneca: k.pos > 0, foguete: true, piao: true, buzina: Math.min(perto, atras) < 4 }[id];
  if (vai) { k.ri = 12 + Math.floor(sorte(v) * 30); return PODERES[it].tras ? B.TRAS : B.USA; }
  if (k.ri > -320) k.ri -= 2; else return PODERES[it].tras ? B.TRAS : B.USA; // cansou de esperar
  return 0;
}
function guiarArena(v, p, k) {
  if (v.passo < LARGA) return 7;
  let x = 0, z = 0, m = 1e18, cm = 0; const fx = sen(k.a), fz = cos(k.a), arma = k.it && !k.ro;
  if (!arma) { for (const [j, b] of p.caixas.entries()) if (!v.cx[j]) { const d = (b.x - k.x) ** 2 + (b.z - k.z) ** 2; if (d < m) { m = d; x = b.x; z = b.z; } } }
  else { let o = null; for (const w of v.k) if (w !== k && !mesmo(v, k.le, w.le) && !w.res) { const d = (w.x - k.x) ** 2 + (w.z - k.z) ** 2; if (d < m) { m = d; o = w; } }
    if (o) { const l = Math.sqrt(m) || 1; x = o.x + sen(o.b) * o.v * l * 0.025; z = o.z + cos(o.b) * o.v * l * 0.025; const na = ((x - k.x) * fx + (z - k.z) * fz) / l, id = PODERES[k.it].id; if (k.ri > 0) k.ri -= 2; else { const vai = id === "bolota" ? na > 0.96 && l < 34 : id === "abelha" ? l < 45 : id === "sabao" || id === "pudim" ? na < -0.6 && l < 14 : id === "buzina" ? l < 7 : id === "piao" || id === "pimenta" || id === "trio" ? na > 0.8 && l < 26 : true; if (vai || sorte(v) < 0.006) { cm |= PODERES[k.it].tras ? B.TRAS : B.USA; k.ri = 25 + Math.floor(sorte(v) * (90 - k.nv * 30)); } } } }
  let g = lim(mirar(k, x, z) * 2.4, -1, 1);
  for (const o of p.obst) { const dx = o.x - k.x, dz = o.z - k.z, f = dx * fx + dz * fz, l = -dx * fz + dz * fx; if (f > 0 && f < 13 + o.r && Math.abs(l) < o.r + 1.8) g = l > 0 ? -1 : 1; } // l > 0: a pedra está à direita
  if (Math.abs(k.x + fx * 7) > p.w || Math.abs(k.z + fz * 7) > p.h) { const e = mirar(k, 0, 0); g = e >= 0 ? 1 : -1; }
  if (Math.abs(g) > 0.95 && k.v > 15) cm |= B.FREIA;
  return cm | (Math.round(g * 7) + 7);
}

// ---------- as coisas soltas na pista ----------
function acertarCoisa(p, c) { // a coisa que caiu longe acha o próprio lugar no chão
  if (p.arena) { c.x = q(lim(c.x, -p.w + 1, p.w - 1)); c.z = q(lim(c.z, -p.h + 1, p.h - 1)); return; }
  const w = p.vias[c.via], i = w.fechada ? maisPerto(w, c.x, c.z, c.i - 2, 14) : maisPerto(w, c.x, c.z), d = lateral(w, i, c.x, c.z), L = w.l - 0.6, e = d - lim(d, -L, L); c.i = i; c.x = q(c.x + w.tz[i] * e); c.z = q(c.z - w.tx[i] * e); c.y = q(w.y[i] + w.alto[i]);
}
const KC = { via: 0, i: 0, d: 0, t: 0, x: 0, z: 0, y: 0 };
function rolar(v, p) {
  for (const c of v.coisas) {
    c.vida--; if (c.t === SABAO || c.t === PUDIM) continue;
    const vel = c.t === BOLOTA ? 38 : 34, alvo = c.t === ABELHA && c.alvo >= 0 ? v.k[c.alvo] : null;
    if (p.arena) {
      if (alvo) c.b = virar(c.b, rumo(alvo.x - c.x, alvo.z - c.z), 1500);
      c.x = q(c.x + sen(c.b) * vel * DT * 0.86); c.z = q(c.z + cos(c.b) * vel * DT * 0.86);
      if (Math.abs(c.x) > p.w) { c.x = q(lim(c.x, -p.w, p.w)); c.b = (65536 - c.b) & 65535; c.vida -= 34; } if (Math.abs(c.z) > p.h) { c.z = q(lim(c.z, -p.h, p.h)); c.b = (32768 - c.b) & 65535; c.vida -= 34; }
      for (const o of p.obst) { const dx = c.x - o.x, dz = c.z - o.z, d = dx * dx + dz * dz, r = o.r + 0.5; if (d < r * r) { if (c.t === ABELHA) { c.vida = 0; break; } const n = rumo(dx, dz), l = Math.sqrt(d) || 1; c.b = (2 * n + 32768 - c.b) & 65535; c.x = q(o.x + (dx / l) * r); c.z = q(o.z + (dz / l) * r); c.vida -= 34; } }
      continue;
    }
    KC.via = c.via; KC.i = c.i; KC.x = c.x; KC.z = c.z; KC.y = c.y;
    if (c.t === ABELHA) { // voa pelo meio da pista até chegar perto; aí vai direto
      let g; if (alvo && (alvo.x - c.x) ** 2 + (alvo.z - c.z) ** 2 < 260 && !alvo.res) g = rumo(alvo.x - c.x, alvo.z - c.z); else { const a = adiante(p, KC, 4, alvo?.via ?? 0); g = rumo(a.w.x[a.i] - c.x, a.w.z[a.i] - c.z); }
      c.b = virar(c.b, g, 3200);
    }
    KC.x = c.x = q(c.x + sen(c.b) * vel * DT); KC.z = c.z = q(c.z + cos(c.b) * vel * DT); achar(p, KC); trocar(p, KC);
    const w = p.vias[KC.via], L = w.l + (w.borda[KC.i] === 1 ? 0.6 : w.beira) - 0.5;
    if (c.t === BOLOTA && Math.abs(KC.d) > L) { if (w.borda[KC.i] === 1) c.vida = 0; else { const s = KC.d > 0 ? 1 : -1, e = Math.abs(KC.d) - L; c.x = q(c.x + w.tz[KC.i] * s * e); c.z = q(c.z - w.tx[KC.i] * s * e); c.b = (2 * w.g[KC.i] - c.b) & 65535; c.vida -= 26; v.ev.push({ t: "quica", x: c.x, z: c.z }); } }
    c.via = KC.via; c.i = KC.i; const y = w.y[c.i] + (Math.abs(KC.d) < w.l ? w.alto[c.i] : 0); c.y = q(c.t === ABELHA || w.vao[c.i] ? Math.max(y, c.y - 0.2) : y);
  }
}
const virar = (a, para, max) => (a + lim(dif(para, a), -max, max)) & 65535;

/** O que um robô faria no lugar desta pessoa, sem mexer em nada (para os testes jogarem). */
export function palpite(v, i) { const c = clonar(v); return guiar(c, pista(c.cfg.pista), c.k[i]); }

// ---------- um passo ----------
/** cmds: [[quem, comando], ...] que passam a valer neste passo. */
export function andar(v, cmds = []) {
  v.passo++; v.ev = []; const p = pista(v.cfg.pista), passo = v.passo, ks = v.k, corre = passo >= LARGA, sos = v.cfg.modo === "relogio";
  const usos = [];
  for (const [i, c] of cmds) { const k = ks[i]; if (!k) continue; if (c >= FACIL) k.fa = c & 1; else if (c >= AUTO) { k.au = c & 1; if (!k.au) k.cm = 7; } else if (!k.au) { k.cm = c & ~(B.USA | B.TRAS); if (c & (B.USA | B.TRAS)) usos.push([k, !!(c & B.TRAS)]); } }
  for (const k of ks) if ((k.au || k.fim) && (passo + k.le) % 2 === 0) { const c = guiar(v, p, k); k.cm = c & ~(B.USA | B.TRAS); if (corre && c & (B.USA | B.TRAS)) usos.push([k, !!(c & B.TRAS)]); }
  if (corre) for (const [k, tras] of usos) if (!k.fim) usar(v, p, k, tras);
  for (const k of ks) mover(v, p, k);
  if (corre) {
    if (!sos) { encostar(v, ks); rolar(v, p); pegar(v, p, ks); }
    lugares(v, p, ks, sos);
    if (v.coisas.some((c) => c.vida <= 0)) v.coisas = v.coisas.filter((c) => c.vida > 0);
  }
  for (let i = 0; i < v.cx.length; i++) if (v.cx[i] > 0) v.cx[i]--;
  if (passo % 5 === 0) ordenar(v);
  acabar(v);
}
function encostar(v, ks) {
  const n = ks.length;
  for (let a = 0; a < n; a++) for (let b = a + 1; b < n; b++) {
    const A = ks[a], C = ks[b], dx = C.x - A.x, dz = C.z - A.z, d = dx * dx + dz * dz; if (d > 170 || A.res || C.res) continue;
    // vácuo: colado atrás de alguém por um segundo, sai com turbo
    if (d > 6) { for (const [de, em, s] of [[A, C, 1], [C, A, -1]]) { const fx = sen(de.b), fz = cos(de.b), f = (dx * fx + dz * fz) * s, l = (-dx * fz + dz * fx) * s; if (f > 2.5 && Math.abs(l) < 1.5 && de.v > 15 && em.v > 12 && !de.tu) de.va += 2; } continue; }
    if (d > 3.6 || Math.abs(A.y - C.y) > 1.6) continue;
    const l = Math.sqrt(d) || 0.01, nx = d ? dx / l : 1, nz = dz / l, e = (1.9 - l) / 2, pa = 1 + JEITOS[v.cfg.gente[a].k * 8 + v.cfg.gente[a].p][3] * 0.16, pc = 1 + JEITOS[v.cfg.gente[b].k * 8 + v.cfg.gente[b].p][3] * 0.16, fa = pc / (pa + pc), fc = pa / (pa + pc);
    if (!mesmo(v, a, b)) { if (A.pi && !C.pi) bater(v, C, a, "piao"); if (C.pi && !A.pi) bater(v, A, b, "piao"); if (A.fg && !C.fg) bater(v, C, a, "foguete"); if (C.fg && !A.fg) bater(v, A, b, "foguete"); }
    A.x = q(A.x - nx * e * 2 * fa); A.z = q(A.z - nz * e * 2 * fa); C.x = q(C.x + nx * e * 2 * fc); C.z = q(C.z + nz * e * 2 * fc);
    const f = 3.4; if (!A.fa || A.au) { A.ex = q(lim(A.ex - nx * f * fa, -9, 9)); A.ez = q(lim(A.ez - nz * f * fa, -9, 9)); } if (!C.fa || C.au) { C.ex = q(lim(C.ex + nx * f * fc, -9, 9)); C.ez = q(lim(C.ez + nz * f * fc, -9, 9)); }
    if (v.passo % 6 === 0) v.ev.push({ t: "encosta", i: a, j: b });
  }
  for (const k of ks) { if (k.va > 0) k.va--; if (k.va >= 30) { k.va = 0; turbo(k, 26); v.ev.push({ t: "vacuo", i: k.le }); } }
}
function pegar(v, p, ks) {
  for (const k of ks) {
    if (k.res) continue;
    if (!k.it && !k.fim && !k.fg) for (let j = 0; j < p.caixas.length; j++) { const b = p.caixas[j]; if (v.cx[j] || (k.x - b.x) ** 2 + (k.z - b.z) ** 2 > 3.6 || Math.abs(k.y - b.y) > 2.6) continue; v.cx[j] = 60; sortear(v, k); v.ev.push({ t: "caixa", i: k.le, c: j }); break; }
    else if (!k.fim) for (let j = 0; j < p.caixas.length; j++) { const b = p.caixas[j]; if (!v.cx[j] && (k.x - b.x) ** 2 + (k.z - b.z) ** 2 < 3 && Math.abs(k.y - b.y) < 2.6) { v.cx[j] = 60; v.ev.push({ t: "caixa", i: k.le, c: j, cheio: 1 }); } }
    for (const c of v.coisas) {
      if (c.vida <= 0) continue; const r = c.t === PUDIM ? 2.7 : c.t === SABAO ? 1.7 : 1.7; if ((k.x - c.x) ** 2 + (k.z - c.z) ** 2 > r * r || Math.abs(k.y - c.y) > 1.7) continue;
      const meu = mesmo(v, c.dono, k.le); if (meu && (c.dono !== k.le || (c.t === BOLOTA ? c.vida > 140 : c.t === ABELHA || c.vida > (c.t === PUDIM ? 395 : 1475)))) continue;
      if (c.t === PUDIM) { if (!firme(k) && k.v > 6) { if (k.es) { k.es = 0; c.vida = 0; v.ev.push({ t: "salvo", i: k.le }); } else { k.v = q(k.v * 0.72); k.so = Math.max(k.so, 12); if (v.passo % 5 === 0) v.ev.push({ t: "boing", i: k.le }); if (v.cfg.modo === "batalha") { bater(v, k, c.dono, "pudim"); c.vida = 0; } } } else if (firme(k)) c.vida = 0; continue; }
      c.vida = 0; bater(v, k, c.dono, ["", "sabao", "bolota", "abelha"][c.t]);
    }
  }
  // bolota e abelha também somem no sabão e no pudim
  for (const c of v.coisas) if (c.t === BOLOTA || c.t === ABELHA) for (const o of v.coisas) if (o.vida > 0 && c.vida > 0 && (o.t === SABAO || o.t === PUDIM) && (o.x - c.x) ** 2 + (o.z - c.z) ** 2 < 3) { c.vida = 0; o.vida = 0; }
}
/** Turbos, molas, perigos: o que é da pista. */
function lugares(v, p, ks, sos) {
  const vivos = p.perigos.map((o) => perigo(p, o, v.passo, {}));
  for (const k of ks) {
    if (k.res) continue; k.par &= ~512; const noChao = !k.ar;
    if (noChao) for (const t of p.turbos) { if (!p.arena && t.via !== k.via) continue; const dx = k.x - t.x, dz = k.z - t.z; if (dx * dx + dz * dz > 14) continue; const f = dx * t.tx + dz * t.tz, l = -dx * t.tz + dz * t.tx; if (Math.abs(f) < 2.6 && Math.abs(l) < 1.9) { if (k.tu < 20) v.ev.push({ t: "turbo", i: k.le }); turbo(k, t.rampa ? 22 : 28); } }
    for (const m of p.molas) if (noChao && (k.x - m.x) ** 2 + (k.z - m.z) ** 2 < m.r * m.r && Math.abs(k.y - m.y) < 1) { k.vy = p.leve ? 7 : 9; k.ar = 2; k.par |= 2048; turbo(k, 16); v.ev.push({ t: "mola", i: k.le }); }
    if (p.arena || k.via) continue;
    for (const [j, o] of p.perigos.entries()) {
      const e = vivos[j];
      if (o.t === "vento" || o.t === "esteira") { const s = (o.i1 - o.i0 + p.n) % p.n; if ((k.i - o.i0 + p.n) % p.n > s) continue; const w = p.vias[0], f = o.t === "vento" ? o.fx * (k.fa ? 0.5 : 1) : 0; if (f && !k.pi) { k.x = q(k.x - w.tz[k.i] * f * DT); k.z = q(k.z + w.tx[k.i] * f * DT); } if (o.v && noChao && k.v < 34) k.v = q(k.v + o.v * DT); continue; }
      if (o.t === "mola" || !e.ativo) continue;
      const dx = k.x - e.x, dz = k.z - e.z, d = dx * dx + dz * dz, r = e.r + 0.75;
      if (o.t === "poca") { const w = p.vias[0], f = dx * o.tx + dz * o.tz, l = -dx * o.tz + dz * o.tx; void w; if (noChao && Math.abs(f) < o.c && Math.abs(l) < o.w) { if (o.tipo === "oleo") { if (!firme(k) && !k.gi) { k.gi = k.fa ? 7 : 12; k.pr = 50; k.dr = k.ca = 0; v.ev.push({ t: "escorrega", i: k.le }); } } else k.par |= 512; } continue; }
      if (d > r * r || k.y - e.y > (o.t === "jato" ? 3 : 1.8)) continue;
      if (o.t === "fixo") { const l = Math.sqrt(d) || 1, nx = dx / l, nz = dz / l, em = -(sen(k.b) * nx + cos(k.b) * nz); k.x = q(e.x + nx * r); k.z = q(e.z + nz * r); if (em > 0) { k.v = q(k.v * (1 - 0.5 * em)); k.ex = q(nx * 5); k.ez = q(nz * 5); const lado = -dx * cos(k.b) + dz * sen(k.b) >= 0 ? -1 : 1; k.a = (k.a + lado * 1400) & 65535; if (em > 0.4) v.ev.push({ t: "mureta", i: k.le }); } }
      else if (o.leve) { if (noChao) { k.vy = 7.5; k.ar = 2; k.par |= 2048; v.ev.push({ t: "mola", i: k.le }); } }
      else if (k.pi || k.fg) continue;
      else if (sos ? !firme(k) : true) bater(v, k, -1, o.forma ?? o.t);
    }
  }
}
function ordenar(v) {
  const bat = v.cfg.modo === "batalha", o = [...v.k].sort((a, b) => (bat ? b.pt - a.pt || b.bal - a.bal : (a.fim || 1e9) - (b.fim || 1e9) || b.ac + b.t - a.ac - a.t) || a.le - b.le);
  o.forEach((k, i) => { k.pos = i; }); let l; for (const k of v.k) if (v.cfg.gente[k.le].hum && !k.fim) l = l === undefined ? k.ac : Math.max(l, k.ac); v.lider = l;
}
function acabar(v) {
  if (v.acabou) return; const c = v.cfg, gente = v.k.filter((k) => c.gente[k.le].hum), P0 = v.passo;
  if (c.modo === "batalha") { if ((c.dura && P0 >= LARGA + c.dura) || (c.meta && v.k.some((k) => k.pt >= c.meta))) { ordenar(v); v.acabou = P0; } return; }
  if (!v.limite && c.espera && gente.some((k) => k.fim)) v.limite = P0 + c.espera;
  if ((gente.length ? gente : v.k).every((k) => k.fim && P0 > k.fim + 60) || (v.limite && P0 >= v.limite) || P0 >= c.max) { ordenar(v); v.acabou = P0; }
}
