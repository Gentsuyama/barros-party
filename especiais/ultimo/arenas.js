// As 24 arenas: três por tema, cada uma com a regra dela. Só contas que dão igual em todo aparelho (conta.js).
// monta(M, porte, cfg): põe as peças. passo(w): o que muda a cada passo. pisou(w, i, k, novo): alguém está em cima. w.x: os números que a arena guarda.
import { acaso, CAIXA, cos, FATIA, HEXA, mistura, PRATO, R3, seg, sen, suave } from "./conta.js?v=4dcc2e86f7";
import { bate, chaoEm, derruba } from "./motor.js?v=4dcc2e86f7";

export const TEMAS = ["doces", "gelo", "praia", "circo", "brinquedos", "nuvens", "noite", "oficina"];
export const NOMES_TEMAS = ["Confeitaria", "Terra do Sorvete", "Praia", "Circo", "Caixa de Brinquedos", "Nas Nuvens", "Noite Estrelada", "Oficina"];

/** O desenho parado da arena: o lugar e a forma de cada peça. Sai igual para a mesma semente. */
export function planta(cfg) {
  const A = ARENAS[cfg.arena], porte = cfg.n <= 4 ? 0 : cfg.n <= 8 ? 1 : cfg.n <= 12 ? 2 : 3, P = { f: [], a: [], b: [], h: [], x: [], y: [], z: [], c: [], s: [], e: [], nv: [], g: [], t: [], n: 0, porte };
  const M = { S: cfg.semente, P,
    poe(f, x, y, z, a, b = 0, o = {}) { const g = o.ang ?? 0; P.f.push(f); P.x.push(x); P.y.push(y); P.z.push(z); P.a.push(a); P.b.push(b); P.h.push(o.h ?? 0); P.c.push(g ? cos(g) : 1); P.s.push(g ? sen(g) : 0); P.e.push(o.e ?? 0.6); P.nv.push(o.nv ?? 0); P.g.push(o.g ?? 0); P.t.push(o.t ?? 0); return P.n++; },
    hexas(aneis, a, f, o) { for (let r = -aneis; r <= aneis; r++) for (let q = Math.max(-aneis, -r - aneis); q <= Math.min(aneis, -r + aneis); q++) { const x = 2 * a * (q + r / 2), z = 2 * a * r * R3, anel = Math.max(Math.abs(q), Math.abs(r), Math.abs(q + r)), y = typeof f === "function" ? f(x, z, anel) : f; if (y !== null) M.poe(HEXA, x, y, z, a, 0, { t: (((q - r) % 3) + 3) % 3, g: anel, ...o }); } },
    grade(nx, nz, lado, vao, f, o) { for (let b = 0; b < nz; b++) for (let c = 0; c < nx; c++) { const x = (c - (nx - 1) / 2) * (lado + vao), z = (b - (nz - 1) / 2) * (lado + vao), y = typeof f === "function" ? f(x, z, c, b) : f; if (y !== null) M.poe(CAIXA, x, y, z, lado / 2, lado / 2, { t: (c + b) % 2, g: b * 100 + c, ...o }); } } };
  A.monta(M, porte, cfg);
  let raio = 0, alto = 0, baixo = 0; for (let k = 0; k < P.n; k++) { const d = Math.sqrt(P.x[k] * P.x[k] + P.z[k] * P.z[k]) + (P.f[k] === FATIA ? P.b[k] : P.f[k] === CAIXA ? Math.max(P.a[k], P.b[k]) : P.a[k]); raio = Math.max(raio, d); alto = Math.max(alto, P.y[k]); baixo = Math.min(baixo, P.y[k]); }
  P.raio = raio; P.alto = alto; P.baixo = baixo; P.fundo = baixo - (A.queda ?? 6); P.r0 = raio * (A.roda ?? 0.6); P.paredes = P.y.some((y) => y > baixo + 0.1) || !!A.anda; P.ymax = A.ymax ?? 1e9;
  // A ordem do aperto: andar de cima primeiro; em cada andar, de fora para dentro, com um pouco de acaso.
  const [ox, oz] = P.centro ?? [0, 0], nota = P.x.map((x, k) => { const m = P.f[k] === FATIA ? (P.a[k] + P.b[k]) / 2 : 0, px = x + m * P.c[k] - ox, pz = P.z[k] + m * P.s[k] - oz; return P.nv[k] * 1e4 - Math.sqrt(px * px + pz * pz) + acaso(cfg.semente, 77, k) * 2.4; });
  P.ordem = P.x.map((_, k) => k).sort((p, q) => nota[p] - nota[q] || p - q); P.todas = P.x.map((_, k) => k); P.casas = null;
  if (!A.anda) { P.casas = new Map(); for (let k = 0; k < P.n; k++) { const r = (P.f[k] === CAIXA ? Math.max(P.a[k], P.b[k]) * 1.42 : P.a[k] * 1.16) + 1; for (let a = Math.floor((P.x[k] - r) / 2.4); a <= Math.floor((P.x[k] + r) / 2.4); a++) for (let b = Math.floor((P.z[k] - r) / 2.4); b <= Math.floor((P.z[k] + r) / 2.4); b++) { const c = a * 4096 + b; if (!P.casas.has(c)) P.casas.set(c, []); P.casas.get(c).push(k); } } }
  return P;
}

// ---------- ajudantes ----------
const S = (w, a, b = 0, c = 0) => acaso(w.cfg.semente, a, b, c), dado = (w, n, a, b = 0, c = 0) => Math.floor(S(w, a, b, c) * n);
const vivos = (w) => { let n = 0; for (const j of w.j) if (j.vivo === 1) n++; return n; };
/** Conta uma volta da arena: x[0] = qual, x[1] = quando começou, x[2] = quanto dura. Devolve true no passo em que uma volta começa. */
function volta(w, dura) { const x = w.x; if (w.passo !== 1 && w.passo < x[1] + x[2]) return false; if (w.passo !== 1) x[0]++; x[1] = w.passo; x[2] = dura(x[0]); return true; }
const caiAoAcaso = (w, sal, quantos, aviso, some) => { for (let q = 0, t = 0; q < quantos && t < quantos * 8; t++) { const k = dado(w, w.P.n, sal, w.passo, t); if (w.q[k] || w.m[k]) continue; derruba(w, k, aviso, some); q++; } };
const DIR4 = [[1, 0], [0, 1], [-1, 0], [0, -1]];
/** O que a TV e o celular escrevem no alto: { v: texto, s: símbolo (0 a 4), seta: ângulo, alerta } */

const doces = [
  { nome: "Bolo de Três Andares", regra: "Onde você pisa, some. Quem cai vai para o andar de baixo.", dica: "Não pare: ande devagar e gaste pouco piso.", ap: [46, 24], roda: 0.62, some: true,
    monta(M, p) { const a = 0.92; [3, 4, 5].forEach((r, i) => M.hexas(r + Math.min(2, p) + (p > 0) + (p > 2) * 2, a, -4.2 * i, { nv: i, e: 0.7 })); },
    pisou(w, i, k) { derruba(w, k, 27, true); } },
  { nome: "Biscoito Mole", regra: "O biscoito quebra logo que alguém pisa. Depois ele volta.", dica: "O biscoito demora cada vez mais para voltar.", vidas: 6, ap: [38, 28], some: true,
    monta(M, p) { const n = 8 + p; M.grade(n, n, 1.6, 0.06, 0, { e: 0.5 }); },
    volta: (w) => seg(2.6) + Math.floor((w.passo / w.lento) * 0.075), pisou(w, i, k) { derruba(w, k, 26); } },
  { nome: "Gelatina Subindo", regra: "A gelatina sobe! Encostar nela joga você para cima. Na terceira vez, afunda.", dica: "Suba os degraus antes dos outros.", ap: [56, 16], roda: 0.8, queda: 4,
    monta(M, p) { const r = p > 1 ? 6 : 5; M.hexas(r, 0.95, (x, z, g) => (r - g) * 0.78, { e: 3 }); },
    gel: (w, p) => mistura(-1.4, w.P.alto + 0.5, suave(0) + Math.max(0, Math.min(1, (p - seg(5)) / (seg(52) * w.lento)))) + sen(p * 0.05) * 0.08,
    toca(w, i) { const j = w.j[i], g = this.gel(w, w.passo); if (j.y > g - 0.05 || j.vy > 0) return false; if (j.prot) { j.vy = 9; j.k = -1; return false; } j.mo++; if (j.mo >= 3) { j.mo = 0; return true; } j.vy = 10.5; j.k = -1; j.ag = -1; j.cy = 0; w.ev.push({ t: "gelatina", i, n: 3 - j.mo }); return false; },
    ruim: (w, k) => w.P.y[k] < ARENAS[2].gel(w, w.passo) + 0.7, bom: (w, k) => w.P.y[k] * 0.9 - (w.P.y[k] < ARENAS[2].gel(w, w.passo + 60) + 0.3 ? 9 : 0), agua: (w, p) => ARENAS[2].gel(w, p) },
];
const gelo = [
  { nome: "Gelo que Racha", regra: "O gelo escorrega e aguenta quatro pisadas. Na quarta, quebra.", dica: "Conte as rachas antes de pisar.", ap: [44, 26], pega: 10, racha: 4,
    monta(M, p) { const n = 8 + p + (p > 1) + (p > 2); M.grade(n, n, 1.75, 0.05, (x, z) => (Math.abs(x) + Math.abs(z) > n * 1.62 ? null : 0), { e: 0.5 }); },
    pisou(w, i, k, novo) { if (!novo && (w.passo + i) % 95) return; if (w.q[k]) return; w.v[k]++; if (w.v[k] >= 4) derruba(w, k, 25, true); else w.ev.push({ t: "racha", i, k }); } },
  { nome: "Nevasca", regra: "O vento empurra para o lado da seta, e o chão escorrega.", dica: "A seta aparece antes do vento. Ande contra ela.", ap: [36, 30], pega: 13, roda: 0.45,
    monta(M, p) { M.hexas(4 + (p > 0) + (p > 2), 0.98, 0, { e: 0.6 }); },
    // x[3], x[4]: para onde sopra. Primeiro só o aviso, depois o vento.
    passo(w) { if (volta(w, (c) => seg(4.6 - Math.min(1.2, c * 0.15)))) { const a = S(w, 31, w.x[0]) * 6.283; w.x[3] = sen(a); w.x[4] = cos(a); } if (w.passo % seg(3) === 0) caiAoAcaso(w, 32, 1, seg(1.4), true); },
    vento(w) { const t = w.passo - w.x[1]; if (t < seg(1.4) || t > w.x[2] - seg(0.4)) return PARADO; const f = Math.min(12.4, 7.5 + w.x[0] * 0.55); VENTO[0] = w.x[3] * f; VENTO[1] = w.x[4] * f; return VENTO; },
    placa(w) { return { seta: [w.x[3], w.x[4]], v: w.passo - w.x[1] < seg(1.4) ? "Lá vem vento" : "Vento!", alerta: w.passo - w.x[1] >= seg(1.4) }; } },
  { nome: "Picolés à Deriva", regra: "Os picolés boiam e derretem um por um. Pule para outro.", dica: "Olhe o próximo antes que o seu derreta.", ap: [38, 26], anda: true, queda: 2.2, roda: 0.62,
    monta(M, p) { const r = 2, h = [[0, 0]]; void h; for (let b = -r; b <= r; b++) for (let q = Math.max(-r, -b - r); q <= Math.min(r, -b + r); q++) { const k = M.P.n; M.poe(CAIXA, 3.35 * (q + b / 2), 0, 3.35 * b * R3, 1.32, 1.12, { e: 0.45, t: k % 4, ang: acaso(M.S, 41, k) * 3 }); } if (p > 1) for (let q = 0; q < 6; q++) { const a = (q * 6.2832) / 6 + 0.52; M.poe(CAIXA, sen(a) * 8.6, 0, cos(a) * 8.6, 1.35, 1.15, { e: 0.45, t: q % 4, ang: a }); } },
    lugar(w, k, p, o) { const f = k * 1.7; o.x += sen(p * 0.022 + f) * 0.42; o.z += sen(p * 0.017 + f * 1.3) * 0.42; o.y += sen(p * 0.05 + f) * 0.04; },
    volta: () => seg(6.5), passo(w) { if (volta(w, (c) => seg(Math.max(1.1, 2.5 - c * 0.09)))) { const cheia = w.j.filter((j) => j.vivo === 1 && j.k >= 0 && j.k < w.P.n && !w.q[j.k]); if (cheia.length && S(w, 42, w.x[0]) < 0.6) derruba(w, cheia[dado(w, cheia.length, 43, w.x[0])].k, seg(1.9)); else caiAoAcaso(w, 44, 1, seg(1.9)); } } },
];
const praia = [
  { nome: "Ilha da Maré", regra: "A maré sobe e desce. Na água você fica lento e o mar leva você.", dica: "A cada maré um morrinho se desfaz. Mude de morro!", ap: [38, 26], roda: 0.35, queda: 4, dunas: [0, 1, 2],
    monta(M, p) { const a = 0.82, R = 6 + (p > 1), gira = acaso(M.S, 51) * 6.28, rd = 3.9 + (p > 1) * 0.7; M.P.d = [0, 1, 2].map((i) => [sen(gira + i * 2.0944) * rd, cos(gira + i * 2.0944) * rd]); M.P.centro = M.P.d[2];
      M.hexas(R, a, (x, z) => { let y = 0; for (const [dx, dz] of M.P.d) { const e = Math.sqrt((x - dx) * (x - dx) + (z - dz) * (z - dz)); y = Math.max(y, 2.4 - Math.floor(e / 1.45 + 0.35) * 0.4); } return y; }, { e: 2.2 }); },
    // Uma maré a cada 10 s: enche em 3, fica 3, desce em 2. Cada uma chega mais alto.
    agua(w, p) { const c = Math.floor(p / seg(10)), t = (p - c * seg(10)) / seg(1), alto = Math.min(2.15, 0.55 + (c * 0.38) / w.lento), f = t < 2 ? 0 : t < 5 ? suave((t - 2) / 3) : t < 8 ? 1 : 1 - suave((t - 8) / 2); return mistura(-0.5, alto, f) + sen(p * 0.06) * 0.04; },
    passo(w) { const c = Math.floor(w.passo / seg(10)); if (w.passo % seg(10) === seg(8.4) && c < 2) { const [dx, dz] = w.P.d[c]; for (let k = 0; k < w.P.n; k++) { const e = (w.P.x[k] - dx) * (w.P.x[k] - dx) + (w.P.z[k] - dz) * (w.P.z[k] - dz); if (e < 7.5) derruba(w, k, seg(2) + S(w, 52, k) * 60, true); } } },
    freio(w, i) { return w.j[i].y < this.agua(w, w.passo) - 0.12 ? 0.6 : 1; },
    toca(w, i) { const j = w.j[i], f = this.agua(w, w.passo) - j.y; if (f > 0.22 && !j.prot) { j.mo += f > 0.9 ? 3 : 1; if (j.mo > seg(w.cfg.facil[i] ? 2.6 : 1.8)) { j.mo = 0; return true; } } else if (j.mo) j.mo--; return false; },
    ruim(w, k) { return w.P.y[k] < this.agua(w, w.passo) + 0.3; }, bom(w, k) { const c = Math.floor(w.passo / seg(10)); let n = w.P.y[k] * 2.4; if (c < 2) { const [dx, dz] = w.P.d[c], e = (w.P.x[k] - dx) * (w.P.x[k] - dx) + (w.P.z[k] - dz) * (w.P.z[k] - dz); if (e < 8 && w.passo % seg(10) > seg(7.6)) n -= 9; } return n; },
    placa(w) { const t = (w.passo % seg(10)) / seg(1); return t < 2 ? { v: "A maré vai subir" } : t < 5 ? { v: "Maré subindo!", alerta: true } : t < 8 ? { v: "Maré alta", alerta: true } : { v: "Maré baixando" }; } },
  { nome: "Ondas no Convés", regra: "Pule por cima de cada onda. Ela arrasta quem fica no chão.", dica: "Quem não alcança o ritmo agarra na beirada.", ap: [40, 26], roda: 0.4, pulos: true,
    monta(M, p) { const n = 7 + p; M.grade(n, n, 1.65, 0.04, 0, { e: 0.5 }); },
    // x[3]: de que lado vem. x[4]: velocidade. x[5]: quantas ondas seguidas.
    passo(w) { if (volta(w, (c) => { const v = Math.min(8, 4 + c * 0.28); w.x[4] = v; w.x[5] = c > 5 && S(w, 62, c) < 0.5 ? 2 : 1; return seg(1.1) + Math.floor(((w.P.raio * 1.42 + 2 + (w.x[5] - 1) * 5.5) / v) * 30); })) w.x[3] = dado(w, 4, 61, w.x[0]); if (w.passo % seg(5) === 0) caiAoAcaso(w, 63, 1, seg(1.5), true); },
    coisas(w, p) { const [dx, dz] = DIR4[w.x[3]], r = []; for (let q = 0; q < w.x[5]; q++) { const s = -w.P.raio * 0.71 - 1 + ((p - w.x[1] - seg(0.9)) / 30) * w.x[4] - q * 5.5; r.push({ t: "onda", dx, dz, s, e: 0.35, h: 0.62, v: w.x[4], forca: 0.2, sobe: 1.8, apaga: s > w.P.raio * 0.71 + 1 }); } return r.filter((o) => !o.apaga); },
    placa(w) { const [dx, dz] = DIR4[w.x[3]]; return { seta: [dx, dz], v: w.x[5] > 1 ? "Duas ondas!" : "Onda!", alerta: true }; } },
  { nome: "Areia Movediça", regra: "Quem fica parado afunda. Continue andando!", dica: "Cuidado com os castelos: não dá para passar por eles.", ap: [40, 26], ymax: 0.5, nada: true,
    monta(M, p) { const R = 4 + (p > 0) + (p > 2); M.hexas(R, 0.95, (x, z, g) => (g > 1 && g < R && acaso(M.S, 71, Math.round(x * 9), Math.round(z * 9)) < 0.13 ? 1.5 : 0), { e: 0.6 }); for (let k = 0; k < M.P.n; k++) if (M.P.y[k] > 1) M.P.e[k] = 2.1; },
    volta: () => seg(6), pisou(w, i, k) { const j = w.j[i], anda = j.vx * j.vx + j.vz * j.vz > 5; w.v[k] = anda ? Math.max(0, w.v[k] - 1) : w.v[k] + 2; if (w.P.y[k] > 1) w.v[k] += 1; if (w.v[k] > Math.max(26, 60 - w.passo / 45)) derruba(w, k, 16); },
    passo(w) { if (w.passo % seg(2.4) === 0) caiAoAcaso(w, 72, 1 + Math.floor(w.passo / (seg(16) * w.lento)), seg(1.5)); } },
];
const circo = [
  { nome: "Gangorra Gigante", regra: "O piso inclina para o lado que tem mais peso. Não escorregue!", dica: "Quando cair um saco pesado, corra para o outro lado.", ap: [34, 30], inclina: true, pega: 15, roda: 0.5, queda: 10,
    monta(M, p) { const n = 7 + Math.min(2, p); M.grade(n, n, 1.55, 0.04, (x, z) => (x * x + z * z > n * n * 0.62 ? null : 0), { e: 0.5 }); },
    // x[0], x[1]: quanto inclina. x[2], x[3]: velocidade. Os sacos ficam em w.b: [x, z, quando chega].
    passo(w) { const x = w.x; if (w.passo % seg(5) === seg(2)) { const a = S(w, 81, w.passo) * 6.283, r = w.P.raio * (0.45 + 0.3 * S(w, 82, w.passo)); w.b.push([sen(a) * r, cos(a) * r, w.passo + seg(1.5)]); } w.b = w.b.filter((b) => w.passo < b[2] + seg(4.5));
      let sx = 0, sz = 0, m = 3; for (const j of w.j) if (j.vivo === 1 && j.k >= 0) { sx += j.x; sz += j.z; m++; } const peso = m * 0.35 + w.passo / seg(14); for (const b of w.b) if (w.passo >= b[2]) { sx += b[0] * peso; sz += b[1] * peso; m += peso; }
      const lim = Math.min(0.62, 0.3 + w.passo / seg(110)), f = 1.15 / (m * w.P.raio * 0.5), alvo = (v) => Math.max(-lim, Math.min(lim, -v * f)); for (const e of [0, 1]) { x[2 + e] += (alvo(e ? sz : sx) - x[e]) * 0.006 - x[2 + e] * 0.085; x[e] += x[2 + e]; } },
    bom: (w, k) => (w.x[0] * w.P.x[k] + w.x[1] * w.P.z[k]) * 1.6, placa: (w) => (w.b.some((b) => w.passo < b[2]) ? { v: "Lá vem peso!", alerta: true } : null) },
  { nome: "Carrossel Maluco", regra: "Cada anel gira para um lado. Pedaços do carrossel caem e voltam.", dica: "O meio gira menos, mas todo mundo quer ficar lá.", ap: [36, 28], anda: true, roda: 0.62,
    monta(M, p) { M.poe(PRATO, 0, 0, 0, 1.55, 0, { g: 0, e: 0.6 }); [[1.65, 3.55, 6], [3.65, 5.55, 9], [5.65, 7.55, 13], ...(p > 1 ? [[7.65, 9.4, 16]] : [])].forEach(([a, b, n], g) => { for (let q = 0; q < n; q++) { const meia = 3.14159265 / n; M.poe(FATIA, 0, 0, 0, a, b, { ang: (q / n) * 6.283185307, h: sen(meia) / cos(meia), g: g + 1, t: (q + g) % 2, e: 0.6 }); } }); },
    gira: (w, g) => (g ? (g % 2 ? 1 : -1) * (0.0075 + 0.000006 * Math.min(w.passo, 1500)) * (g === 1 ? 1.5 : g === 2 ? 1.1 : 0.85) : 0),
    passo(w) { for (let g = 1; g < 5; g++) { w.x[2 + g] = giroCerto(w.x[2 + g] + this.gira(w, g)); } w.rot = null; if (w.passo % seg(2.4) === 0) caiAoAcaso(w, 91, 1 + Math.floor(w.passo / (seg(13) * w.lento)), seg(1.5)); },
    volta: () => seg(4), lugar(w, k, p, o) { const g = w.P.g[k]; if (!g) return; const r = (w.rot ??= [[], []]), l = p === w.passo ? 0 : 1, t = (r[l][g] ??= angulo(w.x[2 + g] - l * this.gira(w, g))); const c = o.c; o.c = c * t[0] - o.s * t[1]; o.s = c * t[1] + o.s * t[0]; } },
  { nome: "Vassourão", regra: "A vassoura gira sem parar. Pule a baixa; na alta, fique no chão.", dica: "Perto do meio ela passa mais devagar.", ap: [44, 24], roda: 0.55, pulos: true,
    monta(M, p) { M.hexas(4 + (p > 0) + (p > 2), 0.95, 0, { e: 0.6 }); },
    // x[0]: ângulo, x[1]: velocidade (rad por passo), x[2]: velocidade que ela procura, x[3], x[4]: a segunda.
    comeca(w) { w.x[1] = 0; w.x[2] = 0.032; w.x[3] = 2; },
    passo(w) { const x = w.x, c = Math.floor(w.passo / seg(9)); if (w.passo % seg(9) === 0) x[2] = Math.min(0.066, 0.036 + c * 0.006) * (S(w, 101, c) < 0.45 ? -1 : 1); x[1] += Math.max(-0.0016, Math.min(0.0016, x[2] - x[1])); x[0] = giroCerto(x[0] + x[1]); x[3] = giroCerto(x[3] - 0.03 - 0.00001 * Math.min(1500, w.passo)); if (w.passo % seg(4) === 0) caiAoAcaso(w, 102, 1, seg(1.5), true); },
    coisas(w) { const l = w.P.raio + 0.4, a = angulo(w.x[0]), r = [{ t: "barra", c: a[0], s: a[1], om: w.x[1] * 30, l, y: 0.34, r: 0.24, dois: w.passo > seg(24) }]; if (w.passo > seg(18)) { const b = angulo(w.x[3]); r.push({ t: "barra", c: b[0], s: b[1], om: -1, l, y: 1.72, r: 0.24, alta: true }); } return r; },
    placa(w) { const t = w.passo % seg(9); return w.passo > seg(9) && t < seg(1) ? { v: w.x[2] * w.x[1] < 0 ? "Virou de lado!" : "Mais rápido!", alerta: true } : null; } },
];
export const SIMBOLOS = ["Estrela", "Lua", "Coração", "Gota", "Folha"];
const corDaPeca = (w, k) => { const c = Math.floor(acaso(w.cfg.semente, 111, w.x[0], k) * 5); return k === w.x[4] ? w.x[3] : c === w.x[3] && acaso(w.cfg.semente, 112, w.x[0], k) < Math.min(0.72, w.x[0] * 0.09) ? (c + 1) % 5 : c; };
const pecaSa = (w, sal) => { for (let t = 0; t < 60; t++) { const k = dado(w, w.P.n, sal, w.x[0], t); if (!w.m[k]) return k; } return w.P.ordem[w.P.n - 1]; };
const brinquedos = [
  { nome: "Símbolo Chamado", regra: "Corra para o símbolo que apareceu no alto. O resto do piso cai.", dica: "Cada vez há menos símbolos certos e menos tempo.", ap: [44, 26],
    monta(M, p) { const n = 7 + (p > 0) + (p > 2); M.grade(n, n, 1.55, 0.05, 0, { e: 0.5 }); }, volta: () => seg(1.7),
    passo(w) { if (!volta(w, (c) => seg(Math.max(1.9, 4.6 - c * 0.35)) + seg(2.6))) return; w.x[3] = dado(w, 5, 113, w.x[0]); w.x[4] = pecaSa(w, 114); for (let k = 0; k < w.P.n; k++) if (corDaPeca(w, k) !== w.x[3]) derruba(w, k, w.x[2] - seg(2.6)); },
    aviso: 34, marca: (w, k) => corDaPeca(w, k), bom: (w, k) => (corDaPeca(w, k) === w.x[3] ? 14 : 0), ruim: (w, k) => corDaPeca(w, k) !== w.x[3],
    placa(w) { return { s: w.x[3], v: SIMBOLOS[w.x[3]], tempo: Math.max(0, Math.ceil((w.x[1] + w.x[2] - seg(2.6) - w.passo) / 30)) }; } },
  { nome: "Bolas Malucas", regra: "Bolas enormes atravessam o piso. Saia da frente!", dica: "A faixa listrada mostra por onde a bola vem.", ap: [36, 28], roda: 0.5,
    monta(M, p) { const n = 6 + p; M.grade(n, n, 1.65, 0.04, 0, { e: 0.5 }); },
    // w.b: [x, z, vx, vz, quando parte, raio]
    passo(w) { const x = w.x; if (w.passo >= x[1]) { x[0]++; x[1] = w.passo + seg(Math.max(0.55, 2.6 - x[0] * (0.05 + 0.015 * w.P.porte))); const a = S(w, 121, x[0]) * 6.283, R = w.P.raio * 0.86 + 2, vivo = w.j.filter((j) => j.vivo === 1), alvo = vivo.length && S(w, 122, x[0]) < 0.25 + 0.1 * w.P.porte ? vivo[dado(w, vivo.length, 123, x[0])] : { x: (S(w, 124, x[0]) - 0.5) * R * 1.2, z: (S(w, 125, x[0]) - 0.5) * R * 1.2 }, px = sen(a) * R, pz = cos(a) * R, dx = alvo.x - px, dz = alvo.z - pz, d = Math.sqrt(dx * dx + dz * dz) || 1, v = Math.min(10, 5.5 + x[0] * 0.18); w.b.push([ar(px), ar(pz), ar((dx / d) * v), ar((dz / d) * v), w.passo + seg(1.15), x[0] % 4 === 0 ? 1.25 : 0.85]); }
      const R = w.P.raio + 5; w.b = w.b.filter((b) => { const t = (w.passo - b[4]) / 30; if (t < 0) return true; const px = b[0] + b[2] * t, pz = b[1] + b[3] * t; return px * px + pz * pz < R * R; }); if (w.passo % seg(4) === 0) caiAoAcaso(w, 126, 1, seg(1.5), true); },
    coisas: (w, p) => w.b.map((b) => { const t = Math.max(0, (p - b[4]) / 30); return { t: "bola", x: b[0] + b[2] * t, z: b[1] + b[3] * t, vx: b[2], vz: b[3], r: b[5], espera: p < b[4] ? (b[4] - p) / 35 : 0, x0: b[0], z0: b[1] }; }) },
  { nome: "Piso da Memória", regra: "Decore as peças com estrela. Elas somem, e o resto do piso cai.", dica: "Todo mundo correndo junto? Pode ser que saibam.", ap: [44, 26],
    monta(M, p) { const n = 5 + p; M.grade(n, n, 2, 0.06, 0, { e: 0.5 }); }, volta: () => seg(1.7),
    // x[3]: até quando mostra.
    boa: (w, k) => k === w.x[4] || acaso(w.cfg.semente, 131, w.x[0], k) < Math.max(0.09, 0.42 - w.x[0] * 0.055),
    passo(w) { if (!volta(w, (c) => seg(Math.max(1.3, 2.4 - c * 0.12)) + seg(2.3) + seg(2.4))) return; w.x[3] = w.passo + w.x[2] - seg(4.7); w.x[4] = pecaSa(w, 132); for (let k = 0; k < w.P.n; k++) if (!this.boa(w, k)) derruba(w, k, w.x[2] - seg(2.4)); },
    aviso: 9, marca(w, k) { return w.passo < w.x[3] && this.boa(w, k) ? 0 : w.passo < w.x[3] ? -1 : 9; }, bom(w, k) { return this.boa(w, k) ? 9 : 0; }, ruim(w, k) { return !this.boa(w, k); },
    placa(w) { const f = w.x[1] + w.x[2] - seg(2.4); return w.passo < w.x[3] ? { v: "Decore as estrelas!", s: 0 } : w.passo < f ? { v: "Onde estavam?", tempo: Math.ceil((f - w.passo) / 30), alerta: true } : { v: "Quem lembrou?" }; } },
];
const nuvens = [
  { nome: "Balões Cansados", regra: "O balão desce com gente em cima e sobe quando fica vazio.", dica: "Pule antes de descer demais, senão não dá para voltar.", vidas: 5, ap: [40, 26], sobe: true, anda: true, roda: 0.6, queda: 7, espalha: true,
    monta(M, p) { const R = 2 + (p > 1); for (let b = -R; b <= R; b++) for (let q = Math.max(-R, -b - R); q <= Math.min(R, -b + R); q++) M.poe(PRATO, 3.3 * (q + b / 2), acaso(M.S, 141, M.P.n) * 0.3, 3.3 * b * R3, 1.42, 0, { e: 0.45, t: M.P.n % 5 }); },
    lugar() {}, volta: () => seg(5), passo(w) { for (let k = 0; k < w.P.n; k++) if (w.yy[k] < 0 && !w.q[k]) w.yy[k] = Math.min(0, w.yy[k] + 0.025); },
    pisou(w, i, k) { w.yy[k] -= 0.026 + Math.min(0.03, w.passo / 45000); if (w.yy[k] < -2.9) derruba(w, k, 18); }, bom: (w, k) => w.yy[k] * 3.5 },
  { nome: "Pula-Nuvem", regra: "Aqui ninguém para de pular! Cada nuvem aguenta quatro pulos.", dica: "Escolha onde vai cair enquanto está no ar.", vidas: 6, ap: [42, 24], quica: 9.6, ar: 24, roda: 0.6, queda: 5, racha: 4, espalha: true,
    monta(M, p) { const R = 2 + (p > 1); for (let b = -R; b <= R; b++) for (let q = Math.max(-R, -b - R); q <= Math.min(R, -b + R); q++) M.poe(PRATO, 3 * (q + b / 2), 0, 3 * b * R3, 1.4, 0, { e: 0.6, t: M.P.n % 3 }); },
    volta: () => seg(5.5), pisou(w, i, k) { if (w.q[k]) return; w.v[k]++; if (w.v[k] >= 4) derruba(w, k, 6); }, bom: (w, k) => -w.v[k] * 1.6 },
  { nome: "Sobe e Desce", regra: "As colunas mudam de altura. As que tremem afundam na neblina.", dica: "Fique numa do meio: dá para subir ou descer dela.", ap: [40, 26], anda: true, espera: 1, queda: 3, roda: 0.55,
    monta(M, p) { const n = 5 + Math.min(2, p); M.grade(n, n, 1.95, 0.04, 0, { e: 4 }); },
    altura: (w, k, c) => (c < 0 ? 0 : Math.floor(acaso(w.cfg.semente, 151, k, c) * 3) * 0.8), lugar(w, k, p, o) { const f = suave((p - w.x[1]) / seg(1.4)); o.y += mistura(this.altura(w, k, w.x[0] - 1), this.altura(w, k, w.x[0]), f); },
    volta: () => seg(3.2), passo(w) { if (!volta(w, (c) => seg(Math.max(2.6, 4.6 - c * 0.2)))) return; const c = w.x[0]; for (let k = 0; k < w.P.n; k++) if (!w.q[k] && S(w, 152, k, c) < Math.min(0.5, 0.2 + c * 0.03)) derruba(w, k, seg(1.7)); } },
];
const noite = [
  { nome: "Apagou a Luz", regra: "As peças com X vão cair. Mas antes a luz apaga!", dica: "Escolha uma peça sem X e fique nela até a luz voltar.", ap: [44, 26],
    monta(M, p) { const n = 6 + p; M.grade(n, n, 1.75, 0.05, 0, { e: 0.5 }); }, volta: () => seg(2.2),
    ma: (w, k) => k !== w.x[4] && acaso(w.cfg.semente, 161, w.x[0], k) < Math.min(0.86, 0.42 + w.x[0] * 0.06),
    passo(w) { if (!volta(w, (c) => seg(Math.max(1.5, 2.7 - c * 0.12)) + seg(2.6) + seg(2.4))) return; w.x[3] = w.passo + w.x[2] - seg(5); w.x[4] = pecaSa(w, 162); for (let k = 0; k < w.P.n; k++) if (this.ma(w, k)) derruba(w, k, w.x[2] - seg(2.4)); },
    escuro(w) { const a = w.x[3], f = w.x[1] + w.x[2] - seg(1.9); return w.passo < a - 6 ? 0 : w.passo < a + 9 ? (w.passo - a + 6) / 15 : w.passo < f ? 1 : Math.max(0, 1 - (w.passo - f) / 12); },
    aviso: 5, marca(w, k) { return w.passo < w.x[3] && this.ma(w, k) ? 5 : -1; }, bom(w, k) { return this.ma(w, k) ? 0 : 9; }, ruim(w, k) { return this.ma(w, k); },
    placa(w) { return w.passo < w.x[3] ? { v: "Fuja do X!", s: 5, tempo: Math.ceil((w.x[3] - w.passo) / 30) } : this.escuro(w) > 0.5 ? { v: "Fique na peça boa", alerta: true } : null; } },
  { nome: "Chuva de Marshmallow", regra: "Na lua o pulo é alto. Marshmallows gigantes furam o piso.", dica: "A bolinha listrada no chão mostra onde vai cair.", ap: [40, 26], grav: 0.42, salto: 0.86, roda: 0.5,
    monta(M, p) { M.hexas(4 + (p > 0) + (p > 2), 0.98, 0, { e: 0.6 }); }, volta: () => seg(9),
    // w.b: [x, z, quando bate]
    passo(w) { const x = w.x; if (w.passo >= x[1]) { x[0]++; x[1] = w.passo + seg(Math.max(0.4, 2 - x[0] * (0.035 + 0.01 * w.P.porte))); const vivo = w.j.filter((j) => j.vivo === 1), r = Math.sqrt(S(w, 171, x[0])) * w.P.raio * 0.9, a = S(w, 172, x[0]) * 6.283, al = vivo.length && S(w, 173, x[0]) < 0.2 + 0.08 * w.P.porte ? vivo[dado(w, vivo.length, 174, x[0])] : { x: sen(a) * r, z: cos(a) * r }; w.b.push([al.x, al.z, w.passo + seg(1.6)]); }
      for (const b of w.b) if (w.passo === b[2]) { w.ev.push({ t: "tchum", i: -1, x: b[0], z: b[1] }); for (let k = 0; k < w.P.n; k++) { const dx = w.P.x[k] - b[0], dz = w.P.z[k] - b[1]; if (dx * dx + dz * dz < 1.7) derruba(w, k, 4); } for (let i = 0; i < w.j.length; i++) { const j = w.j[i], dx = j.x - b[0], dz = j.z - b[1], d = Math.sqrt(dx * dx + dz * dz); if (j.vivo === 1 && d < 1.9 && j.y < 1.4) bate(w, i, dx / (d || 1), dz / (d || 1), 5, 4); } } w.b = w.b.filter((b) => w.passo < b[2] + 8); },
    coisas: (w, p) => w.b.map((b) => ({ t: "marsh", x: b[0], z: b[1], y: Math.max(0, (b[2] - p) * 0.45), f: Math.min(1, 1 - (b[2] - p) / seg(1.6)) })) },
  { nome: "Fila Acesa", regra: "Filas inteiras do piso acendem listras e caem. Troque de fila!", dica: "Fuja de lado, não para a frente.", ap: [42, 26],
    monta(M, p) { const n = 7 + p; M.grade(n, n, 1.6, 0.05, 0, { e: 0.5 }); }, volta: () => seg(1.9),
    passo(w) { if (!volta(w, (c) => seg(Math.max(1.15, 2.3 - c * 0.07)))) return; const n = 7 + w.P.porte, c = w.x[0], q = Math.min(n - 3, 1 + Math.floor(c / 4)); for (let f = 0; f < q; f++) { const l = dado(w, n, 181, c, f), pe = S(w, 182, c, f) < 0.5; for (let t = 0; t < n; t++) derruba(w, pe ? t * n + l : l * n + t, seg(1.5)); } } },
];
const CARGA = [0, 0];
const oficina = [
  { nome: "Esteiras Rolantes", regra: "As esteiras levam você para fora. Ande contra as setas!", dica: "As esteiras viram de lado: a placa avisa.", ap: [38, 28], roda: 0.45,
    monta(M, p) { const nx = 6 + p, nz = 5 + p; for (let b = 0; b < nz; b++) for (let c = 0; c < nx; c++) M.poe(CAIXA, (c - (nx - 1) / 2) * 1.72, 0, (b - (nz - 1) / 2) * 1.78, 0.86, 0.83, { g: b, t: b % 2, e: 0.5 }); },
    lado: (w, g, c) => (acaso(w.cfg.semente, 191, g, c) < 0.5 ? -1 : 1), forca: (w) => Math.min(4.1, 2 + w.passo / seg(24)),
    esteira(w, k) { const t = w.passo - w.x[1], f = Math.min(1, t / 20) * (w.x[0] || t > 30 ? 1 : 0); CARGA[0] = this.lado(w, w.P.g[k], w.x[0]) * this.forca(w) * f; return CARGA; },
    passo(w) { volta(w, () => seg(5.5)); if (w.passo % seg(2) === 0) caiAoAcaso(w, 192, 1, seg(1.5), true); },
    marca(w, k) { return this.lado(w, w.P.g[k], w.x[0]) > 0 ? 6 : 7; }, placa: (w) => (w.x[1] + w.x[2] - w.passo < seg(1.5) ? { v: "As setas vão virar", tempo: Math.ceil((w.x[1] + w.x[2] - w.passo) / 30), alerta: true } : null) },
  { nome: "Parede com Porta", regra: "A parede atravessa o piso. Passe pela porta!", dica: "A porta fica cada vez mais estreita.", ap: [44, 24], roda: 0.35, portas: true,
    monta(M, p) { const nx = 7 + p, nz = 5 + Math.min(2, p); M.grade(nx, nz, 1.6, 0.04, 0, { e: 0.5 }); M.P.lx = (nx * 1.64) / 2; M.P.lz = (nz * 1.64) / 2; },
    // x[3]: sentido. x[4]: velocidade. x[5], x[6]: o meio das portas.
    passo(w) { if (volta(w, (c) => { w.x[4] = Math.min(6.4, 2.7 + c * 0.3); return seg(0.9) + Math.floor(((w.P.lz * 2 + 3) / w.x[4]) * 30); })) { const c = w.x[0], L2 = w.P.lx - 1.4; w.x[3] = S(w, 201, c) < 0.5 ? 1 : -1; w.x[5] = (S(w, 202, c) * 2 - 1) * L2; w.x[6] = (S(w, 203, c) * 2 - 1) * L2; } if (w.passo % seg(4) === 0) caiAoAcaso(w, 204, 1, seg(1.5), true); },
    coisas(w, p) { const m = Math.max(0.8, 1.45 - w.x[0] * 0.05), vaos = [[w.x[5], m]], g = w.x[3]; if (w.x[0] < 3 || w.cfg.n > 8) vaos.push([w.x[6], m]); return [{ t: "onda", parede: true, dx: 0, dz: g, s: -w.P.lz - 1.5 + ((p - w.x[1] - seg(0.6)) / 30) * w.x[4], e: 0.25, h: 2.3, v: w.x[4], forca: 0.8, sobe: 1.2, vaos: vaos.map(([a, b]) => [-a * g, b]), larg: w.P.lx }]; },
    placa: (w) => ({ v: "Ache a porta", seta: [0, w.x[3]] }) },
  { nome: "Cabe Quantos?", regra: "O número diz quantos cabem. No apito, piso lotado demais cai.", dica: "Conte as pessoas e saia de fininho.", vidas: 6, ap: [46, 20], roda: 0.5, conta: true,
    monta(M, p) { const nx = p > 0 ? 3 : 3, nz = p > 1 ? 4 : p > 0 ? 3 : 2; for (let b = 0; b < nz; b++) for (let c = 0; c < nx; c++) M.poe(CAIXA, (c - (nx - 1) / 2) * 4.3, 0, (b - (nz - 1) / 2) * 4.3, 1.6, 1.6, { e: 0.6, t: (b + c) % 2 }); },
    // w.v[k]: quantos cabem.
    passo(w) { const x = w.x; if (volta(w, (c) => seg(Math.max(4.6, 7 - c * 0.3)) + seg(2.6))) { const c = x[0], n = w.P.n; let cabe = Math.max(1, vivos(w) + (c ? c > 2 ? c > 5 ? -2 : -1 : 0 : 1)); w.v.fill(0); x[3] = w.passo + x[2] - seg(2.6); for (let t = 0; cabe > 0 && t < 90; t++) { const k = dado(w, n, 211, c, t); if (w.m[k] || w.v[k] >= 4) continue; const q = Math.min(cabe, 4 - w.v[k], 1 + dado(w, 2, 212, c, t)); w.v[k] += q; cabe -= q; } }
      if (w.passo === x[3]) { const soma = Array(w.P.n).fill(0); for (const j of w.j) if (j.vivo === 1) { const k = j.ag >= 0 ? j.ag : chaoEm(w, j.x, j.z, j.y + 0.5, 0.4); if (k >= 0 && k < w.P.n) soma[k]++; } w.ev.push({ t: "apito", i: -1 }); for (let k = 0; k < w.P.n; k++) if (soma[k] > w.v[k] || !w.v[k]) derruba(w, k, 12); } },
    volta: () => seg(1.8), marca: (w, k) => (w.v[k] ? 10 + w.v[k] : 5), ruim: (w, k) => !w.v[k],
    bom(w, k, i) { let n = 0; for (let q = 0; q < w.j.length; q++) { const j = w.j[q]; if (q !== i && j.vivo === 1 && (j.k === k || (j.k < 0 && j.uk === k))) n++; } return n < w.v[k] ? 8 - n : -4 * (n - w.v[k] + 1); },
    placa: (w) => (w.passo < w.x[3] ? { v: "Cabe quantos?", tempo: Math.ceil((w.x[3] - w.passo) / 30) } : { v: "Apito!", alerta: true }) },
];
const PARADO = [0, 0], VENTO = [0, 0], ar = (v) => Math.round(v * 4096) / 4096;
const giroCerto = (a) => (a > 6.283185307179586 ? a - 6.283185307179586 : a < 0 ? a + 6.283185307179586 : a), angulo = (a) => [cos(a), sen(a)];
export const ARENAS = [doces, gelo, praia, circo, brinquedos, nuvens, noite, oficina].flatMap((l, t) => l.map((a) => Object.assign(a, { tema: t })));
