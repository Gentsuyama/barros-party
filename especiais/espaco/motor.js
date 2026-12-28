// O motor do Naves de Papel: passos fixos, a mesma conta na sala e em cada aparelho. Pela rede só passa o que cada um apertou.
// Sem relógio, sem Math.random, sem tela. A cabeça dos robôs mora em robos.js, só na sala.
// Frente da nave: (sen a cos b, sen b, cos a cos b). Quem olha para a frente tem a direita em (-cos a, 0, sen a).
import { acaso, cos, CORRE, DT, FACIL, lerX, lerY, MEIO, seg, sen } from "./conta.js?v=4dcc2e86f7";
import { DOBRAS, TOPO } from "./dobras.js?v=4dcc2e86f7";

const V = 6.283185307179586;
export const ALTO = 15, GIRO = 1.95, SUBIDA = 0.85, VB = 38, ALCANCE = 34, RAIO = 1.55, R_ARCO = 4.6, PERTO = 13, VIDAS = 3, CORACOES = 8, PEGA = 3;
const CONE = 0.968, CONE_FACIL = 0.925, VE = 0.82; // cosseno: dentro disto atira sozinho; dentro de VE a mira ajuda a virar
const CAMPOS = ["x", "y", "z", "a", "b", "g", "s", "v", "c", "n", "hp", "vidas", "vivo", "volta", "prot", "rec", "gas", "corre", "arco", "alvo", "na", "ult", "ultEm", "tonto", "lento", "bate", "facil", "fora", "der", "quedas", "tiros", "acertos", "ha", "chegou"];
// vivo: 1 voando, 0 caiu e já volta, 2 pipa (saiu, mas ainda voa e atrapalha), 3 foi embora (robô que saiu)

/** O tamanho do céu para n naves. Na corrida ele é maior, para caber o percurso. */
export const ceuDe = (n, modo) => (modo === "arcos" ? 92 : Math.round(30 + 8 * Math.sqrt(n)));
export const POR_VOLTA = 28;
/** O que não muda: planetas e arcos. Sai da semente, não vai na foto. */
export function mapa(cfg) {
  const s = cfg.semente, R = cfg.raio, M = { planetas: [], arcos: [], base: [] };
  if (cfg.modo === "arcos") {
    const f1 = acaso(s, 1, 1) * V, f2 = acaso(s, 1, 2) * V, p = (i) => { const t = (i * V) / POR_VOLTA, r = R * (0.62 + 0.22 * sen(3 * t + f1)); return [sen(t) * r, 8.5 * sen(2 * t + f2), cos(t) * r]; };
    for (let i = 0; i < POR_VOLTA; i++) { const [x, y, z] = p(i), q = p(i + 1), o = p(i - 1), dx = q[0] - o[0], dy = q[1] - o[1], dz = q[2] - o[2], l = Math.sqrt(dx * dx + dy * dy + dz * dz); M.arcos.push({ x, y, z, nx: dx / l, ny: dy / l, nz: dz / l }); }
  } else for (let i = 0; i < 6; i++) { const t = ((i + acaso(s, 2, i, 1) * 0.6) * V) / 6, r = R * (0.3 + 0.45 * acaso(s, 2, i, 2)), a = acaso(s, 2, i, 3) * V; M.arcos.push({ x: sen(t) * r, y: (acaso(s, 2, i, 4) - 0.5) * 14, z: cos(t) * r, nx: sen(a), ny: 0, nz: cos(a) }); }
  const quer = cfg.modo === "arcos" ? 9 : 5;
  for (let t = 0; t < 90 && M.planetas.length < quer; t++) {
    const r = Math.round((3.6 + acaso(s, 3, t, 1) * 3.4) * 10) / 10, q = acaso(s, 3, t, 2) * V, d = R * (0.12 + 0.72 * acaso(s, 3, t, 3)), x = sen(q) * d, z = cos(q) * d, y = (acaso(s, 3, t, 4) - 0.5) * 16;
    if (M.planetas.some((o) => (o.x - x) * (o.x - x) + (o.z - z) * (o.z - z) < (o.r + r + 11) * (o.r + r + 11)) || M.arcos.some((o) => (o.x - x) * (o.x - x) + (o.z - z) * (o.z - z) < (r + 9) * (r + 9))) continue;
    M.planetas.push({ x, y, z, r, v: Math.floor(acaso(s, 3, t, 5) * 5) });
  }
  for (let i = 0; i < CORACOES; i++) M.base.push({ t: acaso(s, 4, i, 1), r: acaso(s, 4, i, 2) });
  return M;
}
/** Quanto o céu já encolheu, de 1 a 0.38. Só no "último no ar" e só com tempo. */
export const aperto = (w) => { const d = w.cfg.dura; if (!d || w.cfg.modo === "arcos") return 1; const f = Math.max(0, Math.min(1, (w.passo - d * 0.35) / (d * 0.65))); return 1 - 0.62 * f; };
export const raioDoCeu = (w) => w.cfg.raio * aperto(w);
/** Onde está o coração i agora. Ele muda de lugar cada vez que é pego. */
export function coracao(w, i) {
  const s = w.cfg.semente, k = w.ck[i], t = acaso(s, 40 + i, k, 1) * V, R = raioDoCeu(w), r = R * (0.15 + 0.7 * acaso(s, 40 + i, k, 2)); let x = sen(t) * r, z = cos(t) * r; const y = (acaso(s, 40 + i, k, 3) - 0.5) * 18;
  for (const q of w.M.planetas) { const dx = x - q.x, dz = z - q.z, d = Math.sqrt(dx * dx + dz * dz) || 1, m = q.r + 3; if (d < m) { x = q.x + (dx / d) * m; z = q.z + (dz / d) * m; } }
  return { x, y, z };
}
/** Os arcos do céu que encolhe vêm junto para o meio. */
export const arcoEm = (w, i) => { const a = w.M.arcos[i], k = aperto(w); return k === 1 ? a : { ...a, x: a.x * k, z: a.z * k }; };
export const COMETAS = 3, R_COMETA = 2.3; const CICLO = seg(15), PASSEIO = seg(10);
/** O cometa k agora: { x, y, z, dx, dz } ou null enquanto está longe. O caminho é conta pura: não ocupa a foto. */
export function cometa(w, k) {
  if (w.cfg.modo === "arcos") return null; const p = w.passo - seg(8) + k * seg(5), n = Math.floor(p / CICLO), q = p - n * CICLO; if (n < 0 || q > PASSEIO) return null;
  const s = w.cfg.semente, a = acaso(s, 60 + k, n, 1) * V, b = a + V / 2 + (acaso(s, 60 + k, n, 2) - 0.5) * 1.6, R = raioDoCeu(w) + 16, f = q / PASSEIO, y = (acaso(s, 60 + k, n, 3) - 0.5) * 18, x0 = sen(a) * R, z0 = cos(a) * R, dx = sen(b) * R - x0, dz = cos(b) * R - z0, l = Math.sqrt(dx * dx + dz * dz);
  return { x: x0 + dx * f, y, z: z0 + dz * f, dx: dx / l, dz: dz / l };
}

export function criar(cfg) {
  const w = { cfg, M: mapa(cfg), passo: 0, j: [], t: [], ck: Array(CORACOES).fill(0), cv: Array(CORACOES).fill(0), q: [], fimEm: 0, fim: 0, ev: [] };
  for (let i = 0; i < cfg.n; i++) { const j = Object.fromEntries(CAMPOS.map((c) => [c, 0])); Object.assign(j, { c: MEIO, vivo: 1, vidas: cfg.vidas ?? VIDAS, gas: 1, alvo: -1, ult: -1, hp: DOBRAS[0].hp, v: DOBRAS[0].vel, prot: seg(4), facil: cfg.facil[i] ? 1 : 0 }); w.j.push(j); }
  if (cfg.modo === "arcos") for (const [i, j] of w.j.entries()) { const l = cfg.lugar[i], o = w.M.arcos[POR_VOLTA - 1], a = w.M.arcos[0]; const dx = a.x - o.x, dz = a.z - o.z, d = Math.sqrt(dx * dx + dz * dz), ux = dx / d, uz = dz / d, lado = ((l % 4) - 1.5) * 3, tras = 6 + Math.floor(l / 4) * 4; Object.assign(j, { x: a.x - ux * tras - uz * lado, y: a.y, z: a.z - uz * tras + ux * lado, prot: seg(6) }); j.a = virado(ux, uz); }
  else for (const [i, j] of w.j.entries()) { const t = (cfg.lugar[i] * V) / cfg.n, R = cfg.raio * 0.72; Object.assign(j, { x: sen(t) * R, y: ((cfg.lugar[i] % 3) - 1) * 4, z: cos(t) * R, a: t + V / 2 }); }
  return w;
}
/** O ângulo de quem olha para (x, z), por tentativas: Math.atan2 pode mudar de um navegador para outro. */
export function virado(x, z) { let a = 0, m = -9; for (let k = 0; k < 16; k++) { const q = sen((k * V) / 16) * x + cos((k * V) / 16) * z; if (q > m) { m = q; a = (k * V) / 16; } } for (let p = V / 32; p > 0.0005; p /= 2) for (const q of [a - p, a + p]) { const v = sen(q) * x + cos(q) * z; if (v > m) { m = v; a = q; } } return a; }
const REDONDO = (x) => Math.round(x * 1e4) / 1e4;
export const amigos = (w, i, k) => i === k || w.cfg.lados[i] === w.cfg.lados[k];
const aberto = (w, j, o) => { for (const q of w.M.planetas) { const dx = o.x - j.x, dy = o.y - j.y, dz = o.z - j.z, l2 = dx * dx + dy * dy + dz * dz, f = Math.max(0, Math.min(1, ((q.x - j.x) * dx + (q.y - j.y) * dy + (q.z - j.z) * dz) / (l2 || 1))), a = j.x + dx * f - q.x, b = j.y + dy * f - q.y, c = j.z + dz * f - q.z; if (a * a + b * b + c * c < q.r * q.r) return false; } return true; };

/** Um passo. vs: [[quem, código], ...] do que mudou neste passo. */
export function andar(w, vs) {
  w.ev = []; if (w.fim) return; const p = ++w.passo, { cfg } = w, corrida = cfg.modo === "arcos";
  if (vs) for (const [i, c] of vs) { const j = w.j[i]; if (!j) continue; if (c >= FACIL) j.facil = c - FACIL || (cfg.facil[i] ? 1 : 0); else j.c = c; }
  const R = raioDoCeu(w);
  for (let i = 0; i < w.j.length; i++) {
    const j = w.j[i]; if (j.vivo === 3) continue;
    if (j.vivo === 0) { if (p >= j.volta) voltar(w, i, R); else { j.y -= 5 * DT; j.x += sen(j.a) * 5 * DT; j.z += cos(j.a) * 5 * DT; } continue; }
    if ((p + i) % 3 === 0) mirar(w, i);
    voar(w, i, R); if (j.vivo === 1 || j.vivo === 2) atirar(w, i);
  }
  separar(w); tiros(w); coisas(w, corrida);
  if (p % 150 === 0) { for (const j of w.j) for (const c of ["x", "y", "z", "a", "b", "g", "s", "v", "gas"]) j[c] = REDONDO(j[c]); for (const t of w.t) for (let k = 0; k < 6; k++) t[k] = REDONDO(t[k]); for (const q of w.q) for (let k = 0; k < 3; k++) q[k] = REDONDO(q[k]); } // a foto sai daqui: números curtos e iguais em todos
  acabou(w, corrida);
}
/** Quem está na frente: serve para atirar sozinho, para a mira ajudar e para o anel na tela. */
function mirar(w, i) {
  const j = w.j[i], fx = sen(j.a) * cos(j.b), fy = sen(j.b), fz = cos(j.a) * cos(j.b); let melhor = -1, nota = 0;
  for (let k = 0; k < w.j.length; k++) {
    const o = w.j[k]; if (o.vivo !== 1 || amigos(w, i, k) || o.prot > w.passo) continue; const dx = o.x - j.x, dy = o.y - j.y, dz = o.z - j.z, d2 = dx * dx + dy * dy + dz * dz; if (d2 > ALCANCE * ALCANCE) continue;
    const d = Math.sqrt(d2) || 1, dot = (dx * fx + dy * fy + dz * fz) / d; if (dot < VE) continue; const n = dot + (1 - d / ALCANCE) * 0.12 + (k === j.alvo ? 0.02 : 0); if (n > nota && aberto(w, j, o)) { nota = n; melhor = k; }
  }
  j.alvo = melhor;
}
function voar(w, i, R) {
  const j = w.j[i], p = w.passo, D = DOBRAS[j.n], solto = j.tonto > p, robo = !w.cfg.gente[i]; let x = solto ? 0 : lerX(j.c), y = solto ? 0 : lerY(j.c);
  const puxou = x * x + y * y; x *= 0.45 + 0.55 * (x < 0 ? -x : x); // perto do meio é fininho; na ponta, vira tudo
  const sa = sen(j.a), ca = cos(j.a); let g = -x * GIRO, b = y * SUBIDA;
  // A mira ajuda: puxa de leve para o alvo, se a pessoa não estiver fazendo força para outro lado.
  if (!solto && j.alvo >= 0 && j.vivo === 1) { const o = w.j[j.alvo], dx = o.x - j.x, dy = o.y - j.y, dz = o.z - j.z, dh = Math.sqrt(dx * dx + dz * dz) || 1, lado = (-ca * dx + sa * dz) / dh, forca = robo ? 0.4 * (1 - w.cfg.erro[i]) : j.facil ? 1 : 0.6; if (x * lado >= -0.02 || j.facil && x * lado > -0.3) { g -= Math.max(-0.5, Math.min(0.5, lado * 3)) * forca * (1 - Math.min(0.7, puxou * 0.5)); b += (Math.max(-SUBIDA, Math.min(SUBIDA, dy / dh)) - b) * forca * (y * dy >= -0.01 ? 0.75 : 0.15); } }
  else if (!solto && w.cfg.modo === "arcos" && !robo) { const forca = j.facil ? 1 : 0.55 * (1 - Math.min(0.6, puxou * 0.4)); const o = w.M.arcos[j.na % POR_VOLTA], dx = o.x - j.x, dy = o.y - j.y, dz = o.z - j.z, dh = Math.sqrt(dx * dx + dz * dz) || 1; g -= Math.max(-0.7, Math.min(0.7, ((-ca * dx + sa * dz) / dh) * 2.5)) * forca; b += (Math.max(-0.7, Math.min(0.7, dy / dh)) - b) * 0.7 * forca; }
  // A borda do céu devolve com suavidade: o vento vira a nave para o meio.
  const r = Math.sqrt(j.x * j.x + j.z * j.z), k = Math.max(0, Math.min(1, (r - R + 11) / 11)); j.s = 0;
  if (k > 0) { const dx = -j.x / r, dz = -j.z / r, frente = dx * sa + dz * ca, lado = -ca * dx + sa * dz; if (frente < 0.55 || r > R) { const vira = frente < 0 ? (lado >= 0 ? 1 : -1) : lado; g = g * (1 - k) - vira * GIRO * 1.25 * k; j.s = k; } }
  b = Math.min(b, ((ALTO - j.y) / 6) * SUBIDA); b = Math.max(b, ((-ALTO - j.y) / 6) * SUBIDA);
  // Planeta na frente: desvia sozinho para o lado mais livre.
  for (const q of w.M.planetas) { const dx = q.x - j.x, dy = q.y - j.y, dz = q.z - j.z, d = Math.sqrt(dx * dx + dy * dy + dz * dz), m = q.r + 7; if (d > m) continue; const dh = Math.sqrt(dx * dx + dz * dz) || 1, frente = (dx * sa + dz * ca) / dh, lado = (-ca * dx + sa * dz) / dh, f = Math.min(1, (m - d) / 5.5); if (frente > 0.25) g = g * (1 - f) + (lado > 0 ? 1 : -1) * GIRO * f; }
  j.g += (g - j.g) * 0.24; j.a += j.g * DT; if (j.a > V) j.a -= V; else if (j.a < 0) j.a += V; j.b += Math.max(-1.7, Math.min(1.7, (b - j.b) * 5)) * DT;
  const quer = !solto && (j.c & CORRE) !== 0; j.corre = quer && j.gas > (j.corre ? 0 : 0.18) ? 1 : 0; j.gas = Math.max(0, Math.min(1, j.gas + (j.corre ? -DT / 2.4 : DT / 5)));
  let v = D.vel * (robo ? (w.cfg.modo === "arcos" ? 1.01 - w.cfg.erro[i] * 0.08 : 1 - w.cfg.erro[i] * 0.1) : 1) * (j.corre ? 1.6 : 1) * (j.arco > p ? 1.45 : 1) * (j.lento > p ? 0.65 : 1) * (solto ? 0.5 : 1) * (1 - 0.18 * (x < 0 ? -x : x)); /* curva fechada freia um pouco: não fica rodando em volta */ if (j.vivo === 2) v = 12.5; j.v += (v - j.v) * 0.1;
  const h = cos(j.b) * j.v * DT; j.x += sen(j.a) * h; j.z += cos(j.a) * h; j.y += sen(j.b) * j.v * DT;
  for (const q of w.M.planetas) { const dx = j.x - q.x, dy = j.y - q.y, dz = j.z - q.z, m = q.r + 0.9, d2 = dx * dx + dy * dy + dz * dz; if (d2 < m * m) { const d = Math.sqrt(d2) || 1; j.x = q.x + (dx / d) * m; j.y = q.y + (dy / d) * m; j.z = q.z + (dz / d) * m; } }
  const r2 = Math.sqrt(j.x * j.x + j.z * j.z), max = R + 9; if (r2 > max) { j.x *= max / r2; j.z *= max / r2; }
}
/** Duas naves no mesmo lugar escorregam uma para cada lado, sem machucar. */
function separar(w) { for (let i = 0; i < w.j.length; i++) { const a = w.j[i]; if (a.vivo !== 1) continue; for (let k = i + 1; k < w.j.length; k++) { const b = w.j[k]; if (b.vivo !== 1) continue; const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z, d2 = dx * dx + dy * dy + dz * dz; if (d2 > 4.4 || d2 < 1e-6) continue; const d = Math.sqrt(d2), f = ((2.1 - d) * 0.3) / d; a.x -= dx * f; a.y -= dy * f; a.z -= dz * f; b.x += dx * f; b.y += dy * f; b.z += dz * f; } } }
function atirar(w, i) {
  const j = w.j[i], p = w.passo; if (j.alvo < 0 || j.rec > p || j.tonto > p || (j.vivo === 1 && j.prot > p + seg(0.5))) return; const o = w.j[j.alvo]; if (o.vivo !== 1) return;
  const dx = o.x - j.x, dy = o.y - j.y, dz = o.z - j.z, d = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1, cb = cos(j.b); if ((dx * sen(j.a) * cb + dy * sen(j.b) + dz * cos(j.a) * cb) / d < (j.facil ? CONE_FACIL : CONE)) return;
  const D = DOBRAS[j.n], t = d / VB, oh = cos(o.b) * o.v, erro = w.cfg.erro[i], pipa = j.vivo === 2, n = pipa ? 1 : D.bolas; let ax = dx + sen(o.a) * oh * t, ay = dy + sen(o.b) * o.v * t, az = dz + cos(o.a) * oh * t; const l = Math.sqrt(ax * ax + ay * ay + az * az) || 1;
  const torto = (k) => (acaso(w.cfg.semente, 90 + i, j.tiros, k) - 0.5) * (0.02 + erro * 0.2); ax = ax / l + torto(1); ay = ay / l + torto(2); az = az / l + torto(3);
  const rx = -cos(j.a), rz = sen(j.a); for (let k = 0; k < n; k++) { const q = (k - (n - 1) / 2) * 0.8; w.t.push([j.x + rx * q + ax * 1.4, j.y + ay * 1.4, j.z + rz * q + az * 1.4, ax * VB, ay * VB, az * VB, i, j.alvo, p + seg(1.05), pipa ? 1 : 0]); }
  j.tiros += pipa ? 0 : n; j.rec = p + (pipa ? 18 : D.rec); w.ev.push({ t: "tiro", i });
}
function tiros(w) {
  const p = w.passo, resta = [];
  for (const t of w.t) {
    if (t[8] <= p) continue; const dono = w.j[t[6]], alvo = w.j[t[7]];
    if (alvo.vivo === 1) { const dx = alvo.x - t[0], dy = alvo.y - t[1], dz = alvo.z - t[2], d = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1; if ((dx * t[3] + dy * t[4] + dz * t[5]) > 0) { const f = dono.facil ? 0.11 : w.cfg.gente[t[6]] ? 0.08 : 0.05; t[3] += ((dx / d) * VB - t[3]) * f; t[4] += ((dy / d) * VB - t[4]) * f; t[5] += ((dz / d) * VB - t[5]) * f; } }
    t[0] += t[3] * DT; t[1] += t[4] * DT; t[2] += t[5] * DT; let foi = false;
    for (const q of w.M.planetas) { const dx = t[0] - q.x, dy = t[1] - q.y, dz = t[2] - q.z; if (dx * dx + dy * dy + dz * dz < q.r * q.r) { foi = true; break; } }
    for (let k = 0; !foi && k < w.j.length; k++) {
      const o = w.j[k]; if (o.vivo !== 1 || amigos(w, t[6], k)) continue; const dx = t[0] - o.x, dy = t[1] - o.y, dz = t[2] - o.z; if (dx * dx + dy * dy + dz * dz > RAIO * RAIO) continue; foi = true; if (o.prot > p) break;
      if (t[9]) { o.lento = p + seg(1); w.ev.push({ t: "confete", i: t[6], k, x: t[0], y: t[1], z: t[2] }); break; }
      dono.acertos++; w.ev.push({ t: "acerta", i: t[6], k, x: t[0], y: t[1], z: t[2] }); ferir(w, k, t[6], o.facil ? 1 : w.cfg.vidas === 1 ? 1.5 : 2);
    }
    if (!foi) resta.push(t);
  }
  w.t = resta;
}
function ferir(w, k, por, quanto) {
  const o = w.j[k], p = w.passo; if (o.vivo !== 1) return; if (por >= 0) { o.ult = por; o.ultEm = p; } else if (o.ultEm + seg(5) > p) por = o.ult; o.hp -= quanto; if (o.hp > 0) return;
  o.hp = 0; o.vivo = 0; o.quedas++; o.volta = p + seg(2.2); o.alvo = -1; o.corre = 0; const corrida = w.cfg.modo === "arcos", fica = Math.max(0, o.n - 1); if (!corrida) { o.vidas--; if (w.cfg.dura && p >= w.cfg.dura) o.vidas = 0; if (o.vidas <= 0) { o.vidas = 0; o.fora = p; } }
  w.ev.push({ t: "caiu", k, i: por, x: o.x, y: o.y, z: o.z, fora: o.fora ? 1 : 0 }); if (w.q.length < 8) w.q.push([o.x, o.y, o.z, p + seg(12)]);
  if (por >= 0 && por !== k) { const j = w.j[por]; j.der++; if (j.vivo === 1) { if (j.n < TOPO) { j.n++; w.ev.push({ t: "sobe", i: por, n: j.n }); } j.hp = Math.min(DOBRAS[j.n].hp, j.hp + 10); } }
  o.n = fica;
}
function voltar(w, i, R) {
  const j = w.j[i], p = w.passo;
  if (j.fora) { if (!w.cfg.gente[i]) { j.vivo = 3; return; } j.vivo = 2; j.y = Math.max(-8, j.y); j.b = 0; j.tonto = 0; w.ev.push({ t: "pipa", i }); return; } // gente vira pipa e continua voando
  Object.assign(j, { vivo: 1, hp: DOBRAS[j.n].hp, b: 0, g: 0, gas: 1, tonto: 0, lento: 0, arco: 0, prot: p + seg(3), ult: -1, alvo: -1, v: DOBRAS[j.n].vel });
  if (w.cfg.modo === "arcos") { const o = w.M.arcos[(j.na + POR_VOLTA - 1) % POR_VOLTA], q = w.M.arcos[j.na % POR_VOLTA], dx = q.x - o.x, dz = q.z - o.z; Object.assign(j, { x: o.x, y: o.y, z: o.z, a: virado(dx, dz) }); }
  else { let m = -1; for (let k = 0; k < 8; k++) { const t = (k * V) / 8 + acaso(w.cfg.semente, 7, i, j.quedas) * 0.7, x = sen(t) * R * 0.7, z = cos(t) * R * 0.7; let d = 1e9; for (const [q, o] of w.j.entries()) if (o.vivo === 1 && q !== i && !amigos(w, i, q)) d = Math.min(d, (o.x - x) * (o.x - x) + (o.z - z) * (o.z - z)); if (d > m) { m = d; Object.assign(j, { x, y: 0, z, a: t + V / 2 > V ? t - V / 2 : t + V / 2 }); } } } // longe dos rivais, olhando para o meio
  w.ev.push({ t: "volta", i });
}
/** Corações, arcos e cometas. */
function coisas(w, corrida) {
  const p = w.passo, cs = corrida ? [] : [0, 1, 2].map((k) => cometa(w, k)), secou = !!w.cfg.dura && p >= w.cfg.dura, hs = [];
  for (let k = 0; k < CORACOES; k++) hs.push(w.cv[k] <= p && !secou ? coracao(w, k) : null);
  w.q = w.q.filter((q) => q[3] > p);
  for (let i = 0; i < w.j.length; i++) {
    const j = w.j[i]; if (j.vivo !== 1) continue; const max = DOBRAS[j.n].hp, cura = () => { j.hp = Math.min(max, j.hp + 9); w.ev.push({ t: "cura", i }); };
    if (j.hp < max) {
      for (let k = 0; k < CORACOES; k++) { const h = hs[k]; if (!h) continue; const dx = h.x - j.x, dy = h.y - j.y, dz = h.z - j.z; if (dx * dx + dy * dy + dz * dz < PEGA * PEGA) { w.cv[k] = p + seg(9); w.ck[k]++; hs[k] = null; cura(); break; } }
      for (let k = 0; k < w.q.length; k++) { const q = w.q[k], dx = q[0] - j.x, dy = q[1] - j.y, dz = q[2] - j.z; if (dx * dx + dy * dy + dz * dz < PEGA * PEGA) { w.q.splice(k, 1); cura(); break; } }
    }
    for (const c of cs) if (c && j.bate <= p && j.prot <= p) { const dx = j.x - c.x, dy = j.y - c.y, dz = j.z - c.z; if (dx * dx + dy * dy + dz * dz < (R_COMETA + 1) * (R_COMETA + 1)) { j.bate = p + seg(2); j.tonto = p + seg(0.7); w.ev.push({ t: "cometa", i, x: j.x, y: j.y, z: j.z }); ferir(w, i, -1, j.facil ? 4 : 8); break; } }
    if (j.vivo !== 1) continue; const cb = cos(j.b), v = j.v * DT, mx = sen(j.a) * cb * v, my = sen(j.b) * v, mz = cos(j.a) * cb * v, passou = (a, r) => { const dx = j.x - a.x, dy = j.y - a.y, dz = j.z - a.z, s1 = dx * a.nx + dy * a.ny + dz * a.nz, s0 = s1 - (mx * a.nx + my * a.ny + mz * a.nz); if (s0 * s1 > 0 && (s1 > 0.6 || s1 < -0.6)) return false; return dx * dx + dy * dy + dz * dz - s1 * s1 < r * r; };
    if (corrida) {
      if (j.chegou) continue; const a = w.M.arcos[j.na % POR_VOLTA], dentro = passou(a, R_ARCO + (j.facil ? 1.6 : 0.6)); if (!dentro && !passou(a, PERTO)) continue; j.na++; j.ha = p; const frente = w.j.reduce((q, o) => Math.max(q, o.na), 0) - j.na; if (dentro) j.arco = Math.max(j.arco, p + seg(0.55 + Math.min(1.1, frente * 0.12))); j.gas = Math.min(1, j.gas + 0.06); w.ev.push({ t: dentro ? "arco" : "raspou", i, na: j.na }); // por fora também conta, mas sem a velocidade: ninguém precisa dar meia-volta. Quem está atrás ganha um empurrão maior
      if (j.na >= w.cfg.arcos) { j.chegou = p; w.ev.push({ t: "chegou", i, l: w.j.filter((o) => o.chegou && o.chegou <= p).length }); }
    } else if (j.arco < p + seg(1)) for (let k = 0; k < w.M.arcos.length; k++) if (passou(arcoEm(w, k), R_ARCO)) { j.arco = p + seg(2.2); w.ev.push({ t: "arco", i, na: k }); break; }
  }
}
function acabou(w, corrida) {
  const p = w.passo, { cfg } = w; if (w.fimEm) { if (p >= w.fimEm) w.fim = 1; else if (corrida && w.fimEm > p + seg(3) && w.j.every((j, i) => j.chegou || !cfg.gente[i])) w.fimEm = p + seg(3); return; }
  if (corrida) { if (w.j.some((j) => j.chegou)) { w.fimEm = p + seg(20); w.ev.push({ t: "vai acabar" }); } return; }
  const dentro = new Set(w.j.flatMap((j, i) => (j.fora ? [] : [cfg.lados[i]]))), gente = w.j.some((j, i) => cfg.gente[i] && !j.fora);
  if (dentro.size <= 1 || (!gente && !cfg.equipes) || (cfg.dura && p >= cfg.dura + seg(45))) { w.fimEm = p + seg(3.5); w.ev.push({ t: "vai acabar" }); }
}
/** O lugar de cada um: 0 é o primeiro. Empate divide o lugar. */
export function lugares(w) {
  const nota = w.cfg.modo === "arcos" ? (j) => [j.chegou ? 1e7 - j.chegou : 0, j.na, -j.ha] : (j) => [j.fora || 1e9, j.vidas, j.der, j.fora ? 0 : j.hp], ns = w.j.map(nota), cmp = (a, b) => { for (let k = 0; k < a.length; k++) if (a[k] !== b[k]) return b[k] - a[k]; return 0; };
  return ns.map((a) => ns.filter((b) => cmp(a, b) > 0).length);
}
export const tirarFoto = (w) => JSON.stringify([w.passo, w.fimEm, w.fim, w.j.map((j) => CAMPOS.map((c) => j[c])), w.t, w.ck, w.cv, w.q]);
export function daFoto(cfg, t) { const [passo, fimEm, fim, js, tr, ck, cv, q] = JSON.parse(t); return { cfg, M: mapa(cfg), passo, fimEm, fim, j: js.map((l) => Object.fromEntries(CAMPOS.map((c, i) => [c, l[i]]))), t: tr, ck, cv, q, ev: [] }; }
export const clonar = (w) => ({ ...w, j: w.j.map((j) => ({ ...j })), t: w.t.map((t) => t.slice()), ck: w.ck.slice(), cv: w.cv.slice(), q: w.q.map((q) => q.slice()), ev: [] });
export function resumo(w) { let h = w.passo; const m = (x) => { h = Math.imul(h ^ Math.round(x), 0x01000193) ^ (h >>> 13); }; for (const j of w.j) for (const c of ["x", "y", "z", "a", "hp", "n", "vivo", "vidas", "na", "facil"]) m(j[c] * 100); m(w.t.length); for (const c of w.ck) m(c); return h >>> 0; }
