// O motor do Bola de Neve: a mesma fita de botões dá o mesmo jogo na sala e em todos os aparelhos (só + - * / e raiz).
// Andar junta neve; soltar o dedo atira. O tamanho da bola (b, de 0 a 1) manda em tudo: a força, a velocidade de quem empurra e o quanto a pessoa consegue virar.
import { acaso, cos, DT, DX, DZ, FATIA, L, perto, sen } from "../ultimo/conta.js?v=f77ef1637f";
import { ARENAS, H, Monta } from "./arenas.js?v=f77ef1637f";

export const ATIRA = 32, DEVAGAR = 128, CORPO = 0.42, AVISO = 75, CHAO = 0.24, LARGADA = 75, LONGA = 3.6, VOLTA = 60, SUBITA = 600; // LONGA: quantas vezes o relógio do gelo estica na partida com vidas. VOLTA: passos de nuvem até voltar. SUBITA: nos últimos passos do gelo ninguém volta mais. LARGADA: passos no começo em que ninguém empurra ninguém. AVISO: passos de aviso antes de o gelo cair. CHAO: folga na beirada
export const raioDe = (b) => 0.24 + 0.95 * b;
/** A força do tiro e a da trombada, pelo tamanho da bola. */
export const forcaTiro = (b) => 1.6 + 11.4 * b, forcaTromba = (b, v) => (1.2 + 10 * b) * (0.35 + 0.65 * Math.min(1.35, Math.max(0, v) / 4));
export const velTiro = (b) => 13.5 - 4.5 * b, velAndar = (b) => 5.5 * (1 - 0.4 * b);
const MINIMA = 0.05, raiz = Math.sqrt;
export const escala = (n) => (n <= 4 ? 0.84 : n <= 8 ? 1 : n <= 12 ? 1.15 : 1.28);

/** A partida longa: com vidas, ou de uma vida só sem ser no Campeonato (mata). */
const longa = (cfg) => cfg.vidas > 1 || !!cfg.mata;
const plantas = new WeakMap(); // a planta não muda durante a rodada: fica fora do estado
export function planta(cfg) {
  let P = plantas.get(cfg); if (P) return P; const A = ARENAS[cfg.arena], sorte = (k) => acaso(cfg.semente, k, 7), ft = (cfg.calmo ? (longa(cfg) ? 1.2 : 1.45) : 1) * (longa(cfg) ? LONGA : 1), m = new Monta(escala(cfg.n), sorte, ft); A.monta(m); const { p, e } = m;
  P = { A, e, ft, sorte, n: p.length, p, raio: 0, nasce: m.nasce * e, postes: [], gira: p.some((q) => q.w), fim: Math.max(...p.map((q) => q.cai)) };
  for (const q of p) { q.c = cos(q.ang); q.s = sen(q.ang); if (q.f === FATIA) { const r = (q.a + q.b) / 2; q.mx = r; } else q.mx = 0; P.raio = Math.max(P.raio, (q.f === FATIA ? q.b : raiz(q.x * q.x + q.z * q.z) + q.a)); } if (m.raio) P.raio = m.raio * e;
  for (const [x, z, r] of m.postes) P.postes.push({ x: x * e, z: z * e, r, k: acha(P, x * e, z * e, 0, 0.1) });
  plantas.set(cfg, P); return P;
}
/** Onde a peça está no instante t da arena: O.x, O.z, giro (O.c, O.s). */
export const O = { x: 0, z: 0, c: 1, s: 0 };
export function pose(q, t) {
  O.x = q.x; O.z = q.z; O.c = q.c; O.s = q.s;
  if (q.w) { const a = q.ang + q.w * t; O.c = cos(a); O.s = sen(a); }
  if (q.solta && t > q.solta) { const d = raiz(q.x * q.x + q.z * q.z) || 1, f = (t - q.solta) * DT, k = (f * f * 0.55) / d; O.x += q.x * k; O.z += q.z * k; }
}
/** A última peça não some de uma vez: vai derretendo até sobrar um tiquinho. De 1 (inteira) a 0,2. */
export const encolhe = (q, t) => (!q.enc || t <= q.enc ? 1 : 1 - 0.8 * Math.min(1, (t - q.enc) / (q.cai - q.enc)));
const dentro = (q, t, x, z) => { pose(q, t); const u = x - O.x, v = z - O.z, f = q.enc ? encolhe(q, t) : 1; return perto(q.f, q.a * f, q.b * f, q.h, u * O.c + v * O.s, v * O.c - u * O.s); };
export const firme = (P, k, t) => t < P.p[k].cai;
/** Quantos passos faltam para a peça ir embora (a ilha solta já conta como indo). */
export const falta = (P, k, t) => (P.p[k].solta || P.p[k].cai) - t;
/** A peça debaixo do ponto, ou -1. */
export function acha(P, x, z, t, folga = CHAO) { let m = folga * folga + 1e-9, r = -1; for (let k = 0; k < P.n; k++) { if (t >= P.p[k].cai) continue; const d = dentro(P.p[k], t, x, z); if (d < m) { m = d; r = k; if (!d) break; } } return r; }
/** O meio da peça, em O. */
export function meio(P, k, t) { const q = P.p[k]; pose(q, t); O.x += q.mx * O.c; O.z += q.mx * O.s; }
export const altura = (P, x, z) => { if (P.A.alt) P.A.alt(x, z, P.e); else H.y = H.gx = H.gz = 0; return H; };
export const vento = (P, t) => (P.A.vento ? P.A.vento(t, P.sorte) : null);

export function criar(cfg) {
  const P = planta(cfg), w = { cfg, P, passo: 0, t: 0, j: [], b: [], fimEm: 0, fim: 0, ev: [] };
  for (let i = 0; i < cfg.n; i++) {
    const l = cfg.lugar[i]; let x, z; if (P.A.lugar) { [x, z] = P.A.lugar(l, cfg.n); x *= P.e; z *= P.e; } else { const a = ((l + 0.5) / cfg.n) * 6.283185307179586; x = sen(a) * P.nasce; z = cos(a) * P.nasce; }
    const d = raiz(x * x + z * z) || 1; w.j.push({ x, y: altura(P, x, z).y, z, vx: 0, vy: 0, vz: 0, fx: -x / d, fz: -z / d, b: 0, c: 0, vivo: 1, saiu: 0, to: 0, prot: LARGADA, por: -1, ate: 0, k: acha(P, x, z, 0), ba: 0, em: 0, salvo: 0, nDer: 0, nTiro: 0, nAce: 0, maior: 0, gira: 0, vidas: cfg.vidas ?? 1, volta: 0 });
  }
  return w;
}
const CJ = ["x", "y", "z", "vx", "vy", "vz", "fx", "fz", "b", "c", "vivo", "saiu", "to", "prot", "por", "ate", "k", "ba", "em", "salvo", "nDer", "nTiro", "nAce", "maior", "gira", "vidas", "volta"], CB = ["x", "y", "z", "vx", "vy", "vz", "b", "d", "v", "ar", "t", "n"]; // bola: dono, passos de vida, passos sobre o vazio, tipo (0 rolando, 1 caindo da nuvem, 2 caindo no mar), número
export const tirarFoto = (w) => JSON.stringify([w.passo, w.t, w.fimEm, w.fim, w.j.map((j) => CJ.map((k) => j[k])), w.b.map((b) => CB.map((k) => b[k]))]);
export function daFoto(cfg, foto) { const [passo, t, fimEm, fim, j, b] = JSON.parse(foto), abre = (C, l) => l.map((v) => Object.fromEntries(C.map((k, i) => [k, v[i]]))); return { cfg, P: planta(cfg), passo, t, fimEm, fim, j: abre(CJ, j), b: abre(CB, b), ev: [] }; }
export const clonar = (w) => ({ ...w, j: w.j.map((j) => ({ ...j })), b: w.b.map((b) => ({ ...b })), ev: [] });
export function resumo(w) { let h = w.passo + w.b.length * 7919; for (const o of [...w.j, ...w.b]) h = (Math.imul(h, 31) + Math.round(o.x * 512) + Math.imul(Math.round(o.z * 512), 131) + Math.round(o.b * 4096)) | 0; return h; }

/** O gelo vai ficando mais liso: no fim da rodada, qualquer empurrão leva mais longe. */
export const liso = (w) => 0.8 + 0.95 * Math.min(1, w.t / (1350 * w.P.ft));
/** Ainda está na partida: de pé, ou com vida para voltar. */
export const noJogo = (j) => j.vivo === 1 || j.vidas > 0;
export const subita = (w) => w.cfg.vidas > 1 && w.t >= w.P.fim - SUBITA;
/** O empurrão: tira o controle por um tempinho e derruba parte da neve que a pessoa levava. */
function empurra(w, i, ux, uz, J, por) {
  const j = w.j[i]; if (j.vivo !== 1 || j.prot > 0 || J < 0.3) return false; J *= liso(w); if (longa(w.cfg)) J *= w.cfg.mata ? 0.5 : 0.75; /* com vidas, menos tranco: a partida dura perto de 3 minutos */ if (w.j.length <= 4) J *= 0.8; /* mesa pequena: a rodada não pode acabar em 10 s */ if (w.cfg.facil[i]) J *= 0.9;
  const v = j.vx * ux + j.vz * uz; j.vx = (j.vx - v * ux) * 0.4 + ux * (J + Math.max(0, v) * 0.3); j.vz = (j.vz - v * uz) * 0.4 + uz * (J + Math.max(0, v) * 0.3); j.to = Math.max(j.to, Math.round(4 + J * 1.15)); j.b *= Math.max(0, 1 - J / 12); if (j.b < MINIMA) j.b = 0;
  if (por >= 0 && por !== i) { j.por = por; j.ate = w.passo + 150; } w.ev.push({ t: "bate", i, por, J, x: j.x, z: j.z }); return true;
}
/** A mira ajuda um pouco quem é gente, e bastante no Fácil. */
function mirar(w, i, v) {
  const j = w.j[i]; if (!w.cfg.gente[i]) return [j.fx, j.fz]; const cone = w.cfg.facil[i] ? 0.93 : 0.975; let m = cone, r = null;
  for (let q = 0; q < w.j.length; q++) { const o = w.j[q]; if (q === i || o.vivo !== 1) continue; let x = o.x - j.x, z = o.z - j.z, d = raiz(x * x + z * z); if (d > 10 || d < 0.5) continue; x += o.vx * (d / v) * 0.8; z += o.vz * (d / v) * 0.8; d = raiz(x * x + z * z) || 1; const c = (x * j.fx + z * j.fz) / d; if (c > m) { m = c; r = [x / d, z / d]; } }
  if (!r) return [j.fx, j.fz]; const f = w.cfg.facil[i] ? 0.85 : 0.6, x = j.fx + (r[0] - j.fx) * f, z = j.fz + (r[1] - j.fz) * f, d = raiz(x * x + z * z) || 1; return [x / d, z / d];
}
function atirar(w, i) {
  const j = w.j[i]; if (j.b < MINIMA) { j.b = 0; return; } const v = velTiro(j.b), [ux, uz] = mirar(w, i, v), r = raioDe(j.b);
  w.b.push({ x: j.x + ux * (CORPO + r), y: j.y, z: j.z + uz * (CORPO + r), vx: ux * v, vy: 0, vz: uz * v, b: j.b, d: i, v: 0, ar: 0, t: 0, n: w.passo * 32 + i }); j.vx -= ux * j.b * 2.2; j.vz -= uz * j.b * 2.2; j.nTiro++; w.ev.push({ t: "tiro", i, b: j.b, x: j.x, z: j.z }); j.b = 0; j.ba = 4;
}
function leva(w, o, k) { // quem está em cima de peça que gira ou vai embora, vai junto
  const q = w.P.p[k]; if (!q.w && !(q.solta && w.t > q.solta)) return; pose(q, w.t - 1); const x = o.x - O.x, z = o.z - O.z, a = x * O.c + z * O.s, b = z * O.c - x * O.s, c = O.c, s = O.s; pose(q, w.t); o.x = O.x + a * O.c - b * O.s; o.z = O.z + a * O.s + b * O.c;
  if (q.w && o.fx !== undefined) { const dc = c * O.c + s * O.s, ds = c * O.s - s * O.c, fx = o.fx * dc - o.fz * ds; o.fz = o.fx * ds + o.fz * dc; o.fx = fx; }
}
/** O melhor lugar para voltar: o meio da peça que vai durar mais. */
function refugio(w) { let m = -1, r = 0; for (let k = 0; k < w.P.n; k++) { const f = falta(w.P, k, w.t); if (f > m) { m = f; r = k; } } meio(w.P, r, w.t); }

/** A nuvem devolve a pessoa: onde ela parou, se ali tem gelo que dura; senão, no lugar mais firme. */
function voltar(w, i) {
  const j = w.j[i], P = w.P; let k = acha(P, j.x, j.z, w.t, 0); if (k < 0 || falta(P, k, w.t) < 150) { refugio(w); const x = O.x, z = O.z, a = 1 + ((i * 7) % 24); j.x = x + DX[a] * 0.7; j.z = z + DZ[a] * 0.7; k = acha(P, j.x, j.z, w.t, 0); if (k < 0) { j.x = x; j.z = z; k = acha(P, x, z, w.t); } }
  const d = raiz(j.x * j.x + j.z * j.z); if (d > 1) { j.fx = -j.x / d; j.fz = -j.z / d; } j.vivo = 1; j.k = k; j.y = altura(P, j.x, j.z).y; j.vx = j.vy = j.vz = 0; j.to = 0; j.b = 0; j.por = -1; j.prot = 75; w.ev.push({ t: "voltou", i, x: j.x, y: j.y, z: j.z });
}

/** Um passo de 33 ms. `botoes`: [[quem, botões]] que mudaram agora. */
export function andar(w, botoes) {
  const { P, cfg, j: J } = w, n = J.length; w.ev = []; w.passo++; if (w.fim) return;
  const antes = w.t; w.t += !w.fimEm && !J.some((j, i) => (j.vivo || j.vidas > 0) && cfg.gente[i]) ? 2 : 1; // só restam robôs: o gelo quebra no dobro da pressa
  for (let k = 0; k < P.n; k++) if (P.p[k].cai <= w.t && P.p[k].cai > antes) w.ev.push({ t: "foi", k });
  if (cfg.vidas > 1 && w.t >= P.fim - SUBITA && antes < P.fim - SUBITA) { for (const j of J) if (j.vidas > 0) j.vidas = 1; w.ev.push({ t: "subita" }); }
  if (botoes) for (const [i, c] of botoes) { const j = J[i]; if (!j) continue; const era = j.c; j.c = c; if (j.vivo === 1 && !w.fimEm && !j.to && (c & ATIRA && !(era & ATIRA) || !(c & 31) && era & 31)) atirar(w, i); else if (j.vivo === 0 && (c & ATIRA && !(era & ATIRA) || !(c & 31) && era & 31) && w.passo >= j.em && !j.vidas && !w.fimEm) { j.em = w.passo + 110; w.b.push({ x: j.x, y: 5, z: j.z, vx: 0, vy: 0, vz: 0, b: 0.32, d: i, v: 0, ar: 0, t: 1, n: w.passo * 32 + i }); w.ev.push({ t: "nuvem", i }); } }
  const V = vento(P, w.t), sopra = V && !V.aviso;
  for (let i = 0; i < n; i++) {
    const j = J[i], d = j.c & 31; if (j.prot > 0) j.prot--; if (j.ba > 0) j.ba--;
    if (j.vivo === 0) { j.x += DX[d] * 7 * DT; j.z += DZ[d] * 7 * DT; const q = raiz(j.x * j.x + j.z * j.z), R = P.raio + 1; if (q > R) { j.x *= R / q; j.z *= R / q; } if (j.vidas > 0 && (w.passo >= j.volta || w.fimEm)) voltar(w, i); continue; }
    if (j.vivo === 2) { j.vy -= 20 * DT; j.x += j.vx * DT; j.y += j.vy * DT; j.z += j.vz * DT; if (j.y < -7) { j.vivo = 0; j.y = 0; j.vx = j.vz = j.vy = 0; j.em = w.passo + 45; j.volta = w.passo + VOLTA; } continue; }
    const g = altura(P, j.x, j.z), solto = j.to > 0, F = solto ? 9 : 4.2; let v = 0;
    if (solto) { j.to--; const a = 1 - 1.5 * DT; j.vx *= a; j.vz *= a; if (d) { j.vx += DX[d] * 3.5 * DT; j.vz += DZ[d] * 3.5 * DT; } }
    else {
      let tx = 0, tz = 0; if (d && !w.fimEm) {
        const k = Math.min(1, 13 * (1 - 0.72 * j.b) * DT), c = j.fx * DX[d] + j.fz * DZ[d]; let x = j.fx + (DX[d] - j.fx) * k, z = j.fz + (DZ[d] - j.fz) * k; if (c < -0.9) { const s = j.fx * DZ[d] - j.fz * DX[d] >= 0 ? 1 : -1; x -= j.fz * k * s; z += j.fx * k * s; } const q = raiz(x * x + z * z) || 1; j.fx = x / q; j.fz = z / q; // bola grande vira devagar
        v = velAndar(j.b) * (j.c & DEVAGAR ? 0.6 : 1) * (0.55 + 0.45 * Math.max(0, c)); tx = j.fx * v; tz = j.fz * v;
      }
      const ax = tx - j.vx, az = tz - j.vz, q = raiz(ax * ax + az * az), a = (d ? 24 * (1 - 0.4 * j.b) : 9) * DT; if (q > a) { j.vx += (ax / q) * a; j.vz += (az / q) * a; } else { j.vx = tx; j.vz = tz; }
    }
    j.vx -= g.gx * F * 2 * DT; j.vz -= g.gz * F * 2 * DT; if (sopra) { const f = V.forca * (solto ? 1 : 0.75) * DT * 1.6; j.vx += V.x * f; j.vz += V.z * f; }
    j.x += j.vx * DT; j.z += j.vz * DT; if (j.k >= 0) leva(w, j, j.k);
    if (d && !solto && !w.fimEm && !j.ba) { const q = raiz(j.vx * j.vx + j.vz * j.vz) * DT; j.b = Math.min(1, j.b + q * 0.062 * (cfg.facil[i] ? 1.15 : 1) * (1 - 0.45 * j.b)); j.gira += q / raioDe(j.b); if (j.b > j.maior) j.maior = j.b; }
  }
  bolas(w, V, sopra); trombadas(w); postes(w);
  // ---------- o chão ----------
  for (let i = 0; i < n; i++) {
    const j = J[i]; if (j.vivo !== 1) continue; j.k = acha(P, j.x, j.z, w.t); if (j.k >= 0) { j.y = altura(P, j.x, j.z).y; continue; }
    if (w.fimEm) { continue; }
    if (cfg.facil[i] && !j.salvo) { j.salvo = 1; refugio(w); j.x = O.x; j.z = O.z; j.vx = j.vz = 0; j.to = 0; j.b = 0; j.prot = 45; j.k = acha(P, j.x, j.z, w.t); j.y = altura(P, j.x, j.z).y; w.ev.push({ t: "salvo", i }); continue; }
    j.vivo = 2; j.saiu = w.passo; j.vidas = subita(w) ? 0 : j.vidas - 1; j.vy = 1; j.b = 0; const por = j.por >= 0 && w.passo <= j.ate ? j.por : -1; let vida = 0; if (por >= 0) { J[por].nDer++; if (cfg.vidas > 1 && !subita(w) && J[por].vidas > 0 && J[por].vidas < cfg.vidas) { J[por].vidas++; vida = 1; } } w.ev.push({ t: "caiu", i, por, vida, x: j.x, y: j.y, z: j.z });
  }
  const vivos = J.filter(noJogo).length; if (!w.fimEm && vivos <= (n > 1 ? 1 : 0)) { w.fimEm = w.passo + 50; w.ev.push({ t: "venceu", i: -1 }); } if (w.fimEm && w.passo >= w.fimEm) w.fim = 1;
}
function bolas(w, V, sopra) {
  const { P, j: J } = w;
  for (const b of w.b) {
    b.v++;
    if (b.t === 1) { b.vy -= 9 * DT; b.y += b.vy * DT; const y = altura(P, b.x, b.z).y; if (b.y <= y + 0.3) { b.t = 9; if (acha(P, b.x, b.z, w.t) >= 0) { w.ev.push({ t: "ploft", x: b.x, z: b.z, i: b.d }); for (let i = 0; i < J.length; i++) { const x = J[i].x - b.x, z = J[i].z - b.z, d = raiz(x * x + z * z); if (J[i].vivo === 1 && d < 1.5) empurra(w, i, d > 0.05 ? x / d : 1, d > 0.05 ? z / d : 0, 4.4, b.d); } } } continue; }
    if (b.t === 2) { b.vy -= 20 * DT; b.x += b.vx * DT; b.y += b.vy * DT; b.z += b.vz * DT; if (b.y < -7) b.t = 9; continue; }
    const g = altura(P, b.x, b.z); b.vx -= g.gx * 16 * DT; b.vz -= g.gz * 16 * DT; if (sopra) { b.vx += V.x * 6 * DT; b.vz += V.z * 6 * DT; } b.vx *= 0.993; b.vz *= 0.993; b.x += b.vx * DT; b.z += b.vz * DT; b.y = g.y; if (b.v > 90) { b.t = 9; w.ev.push({ t: "puf", x: b.x, z: b.z, b: b.b }); continue; }
    if (acha(P, b.x, b.z, w.t, raioDe(b.b) * 0.35) >= 0) b.ar = 0; else if (++b.ar > 14) { b.t = 2; b.vy = 0; continue; } // atravessa um vão curto no embalo
    const r = raioDe(b.b), vv = raiz(b.vx * b.vx + b.vz * b.vz) || 1;
    for (const s of P.postes) { if (!firme(P, s.k, w.t)) continue; const x = b.x - s.x, z = b.z - s.z, d = raiz(x * x + z * z) || 1, vai = (b.vx * x + b.vz * z) / d; if (d < r + s.r && vai < 0) { b.vx -= 1.85 * vai * (x / d); b.vz -= 1.85 * vai * (z / d); b.d = -1 - Math.abs(b.d < 0 ? -b.d - 1 : b.d); w.ev.push({ t: "tabela", x: s.x, z: s.z }); } } // na volta, a bola pega até quem atirou
    const dono = b.d < 0 ? -b.d - 1 : b.d;
    for (let i = 0; i < J.length && b.t === 0; i++) {
      const j = J[i]; if (j.vivo !== 1 || i === b.d || i === dono && b.v < 8) continue;
      if (j.b > 0.08) { const q = raioDe(j.b), x = j.x + j.fx * (CORPO + q) - b.x, z = j.z + j.fz * (CORPO + q) - b.z; if (x * x + z * z < (q + r) * (q + r)) { // a bola que a pessoa empurra serve de escudo
        const era = b.b; if (j.b >= b.b * 0.92) { j.b -= b.b * 0.65; if (j.b < MINIMA) j.b = 0; b.t = 9; empurra(w, i, b.vx / vv, b.vz / vv, 1 + era * 2.6, dono); w.ev.push({ t: "escudo", i, por: dono, x: b.x, z: b.z, b: era }); break; } b.b -= j.b * 0.8; j.b = 0; w.ev.push({ t: "escudo", i, por: dono, x: b.x, z: b.z, b: era }); continue; } }
      const x = j.x - b.x, z = j.z - b.z, d = raiz(x * x + z * z) || 1; if (d > r + CORPO) continue; let ux = b.vx / vv + (x / d) * 0.45, uz = b.vz / vv + (z / d) * 0.45; const q = raiz(ux * ux + uz * uz) || 1; ux /= q; uz /= q;
      if (empurra(w, i, ux, uz, forcaTiro(b.b), dono)) { J[dono].nAce++; j.x += ux * 0.1; j.z += uz * 0.1; if (b.b > 0.55) b.b -= 0.42; else b.t = 9; } // a bola cheia derruba um e segue, como no boliche
    }
  }
  for (let a = 0; a < w.b.length; a++) for (let c = a + 1; c < w.b.length; c++) { const p = w.b[a], q = w.b[c]; if (p.t || q.t || p.d === q.d) continue; const x = p.x - q.x, z = p.z - q.z, r = raioDe(p.b) + raioDe(q.b); if (x * x + z * z < r * r) { const m = Math.min(p.b, q.b); p.b -= m; q.b -= m; if (p.b < 0.1) p.t = 9; if (q.b < 0.1) q.t = 9; w.ev.push({ t: "puf", x: q.x + x / 2, z: q.z + z / 2, b: m }); } }
  if (w.b.some((b) => b.t === 9)) w.b = w.b.filter((b) => b.t !== 9);
}
function trombadas(w) {
  const J = w.j, n = J.length;
  for (let i = 0; i < n; i++) for (let k = i + 1; k < n; k++) {
    const a = J[i], b = J[k]; if (a.vivo !== 1 || b.vivo !== 1) continue; const dx = b.x - a.x, dz = b.z - a.z, d2 = dx * dx + dz * dz; if (d2 > 30) continue;
    const ra = a.b > 0.08 ? raioDe(a.b) : 0, rb = b.b > 0.08 ? raioDe(b.b) : 0, ax = a.x + a.fx * (CORPO + ra), az = a.z + a.fz * (CORPO + ra), bx = b.x + b.fx * (CORPO + rb), bz = b.z + b.fz * (CORPO + rb);
    if (ra && rb && !a.ba && !b.ba) { const x = bx - ax, z = bz - az, d = raiz(x * x + z * z) || 1; if (d < ra + rb) { // bola contra bola: a maior passa
      const ux = x / d, uz = z / d, v = Math.max(0, (a.vx - b.vx) * ux + (a.vz - b.vz) * uz), A = a.b, B = b.b, m = Math.min(A, B) * 0.6; a.ba = b.ba = 9; empurra(w, k, ux, uz, forcaTromba(A, v) * (A >= B ? 0.85 : 0.4), i); empurra(w, i, -ux, -uz, forcaTromba(B, v) * (B >= A ? 0.85 : 0.4), k); a.b = Math.max(0, Math.min(a.b, A - m)); b.b = Math.max(0, Math.min(b.b, B - m)); w.ev.push({ t: "bolas", x: ax + ux * ra, z: az + uz * ra, b: m }); continue; } }
    tromba(w, i, k, ra, ax, az); tromba(w, k, i, rb, bx, bz);
    const d = raiz(d2) || 1; if (d < CORPO * 2) { const ux = dx / d, uz = dz / d, f = (CORPO * 2 - d) / 2, v = (a.vx - b.vx) * ux + (a.vz - b.vz) * uz; a.x -= ux * f; a.z -= uz * f; b.x += ux * f; b.z += uz * f; if (v > 0) { const q = v * 0.8; a.vx -= ux * q; a.vz -= uz * q; b.vx += ux * q; b.vz += uz * q; if (v > 3) w.ev.push({ t: "ombro", x: a.x + dx / 2, z: a.z + dz / 2 }); } }
  }
}
/** A bola que i empurra encosta no corpo de k. */
function tromba(w, i, k, r, x, z) {
  const a = w.j[i], b = w.j[k]; if (!r || a.ba || a.to) return; const dx = b.x - x, dz = b.z - z, d = raiz(dx * dx + dz * dz) || 1; if (d > r + CORPO) return; const ux = dx / d, uz = dz / d, v = (a.vx - b.vx) * ux + (a.vz - b.vz) * uz; if (v < 0.4) return;
  if (empurra(w, k, ux, uz, forcaTromba(a.b, v), i)) { a.ba = 9; a.b *= 0.55; a.vx *= 0.6; a.vz *= 0.6; a.nAce++; }
}
function postes(w) { for (const s of w.P.postes) { if (!firme(w.P, s.k, w.t)) continue; for (const j of w.j) { if (j.vivo !== 1) continue; const x = j.x - s.x, z = j.z - s.z, d = raiz(x * x + z * z) || 1, r = s.r + CORPO; if (d < r) { const ux = x / d, uz = z / d, v = j.vx * ux + j.vz * uz; j.x = s.x + ux * r; j.z = s.z + uz * r; if (v < 0) { const q = j.to ? 1.6 : 1; j.vx -= v * ux * q; j.vz -= v * uz * q; } } } } }

/** O lugar de cada um: quem ainda está no jogo, 0; depois, quem caiu por último. Quem caiu junto empata. */
export function lugares(w) { const nota = w.j.map((j) => (noJogo(j) ? 1e9 : j.saiu)); return nota.map((v) => nota.filter((x) => x > v).length); }
