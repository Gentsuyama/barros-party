// Os robôs: andam pela malha, veem só o que dá para ver, demoram para reagir, erram a mira como gente, compram, plantam e desarmam.
import { ARMAS, ATIRA, BOMBA, FACA, GRANADA, MIRA, naMao, PISTOLA, PRINCIPAL, PULA, QUIETO, RECARREGA, USA, AGACHA, espalha } from "./armas.js?v=4dcc2e86f7";
import { olhoDe } from "./fisica.js?v=4dcc2e86f7";
import { caminho, pertoDe } from "./malha.js?v=4dcc2e86f7";
import { comprar, donoDe, ladoDe, rivais, revelou, segs, tapa, tregua, mata } from "./mundo.js?v=4dcc2e86f7";

/** reage: passos até atirar; erro: rad no começo; fixa: quanto do erro sobra; gira: rad por passo; vista: meio ângulo; recua: quanto do coice segura. */
export const NIVEIS = [
  { nome: "Fácil", reage: 34, erro: 0.16, fixa: 0.05, gira: 0.07, vista: 0.85, recua: 0.2, rajada: 4, pausa: 34 },
  { nome: "Médio", reage: 20, erro: 0.1, fixa: 0.026, gira: 0.11, vista: 1.0, recua: 0.5, rajada: 6, pausa: 18 },
  { nome: "Difícil", reage: 13, erro: 0.07, fixa: 0.015, gira: 0.17, vista: 1.15, recua: 0.75, rajada: 9, pausa: 11 },
  { nome: "Craque", reage: 8, erro: 0.045, fixa: 0.008, gira: 0.26, vista: 1.3, recua: 0.92, rajada: 12, pausa: 7 },
];
export const novaMente = (sem = 1) => ({ cam: null, p: 0, alvo: -1, desde: 0, visto: null, ex: 0, ey: 0, tx: 0, ty: 0, susto: null, preso: 0, px: 0, pz: 0, dir: 0, tiros: 0, solta: 0, destino: -1, chega: 0, papel: null, sem, comprou: false, lado: 1, joga: null, pensa: 0, olha: null, pula: 0 });
const volta = (a) => { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; };
const ruido = (a, b) => { let h = Math.imul(a ^ 0x5bd1e995, 0x9e3779b1) ^ Math.imul(b + 11, 0x85ebca6b); h ^= h >>> 13; h = Math.imul(h, 0xc2b2ae35); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const PARADO = { b: 0, d: 0, s: 0 };

function compras(w, x, i, s) {
  const j = w.j[i], lado = ladoDe(w, j.time), da = () => (w.livre ? 99999 : j.din), c = (it) => comprar(w, x, i, it, s);
  if (w.modo !== "bomba") return;
  if (!j.prim) {
    if (da() >= 5700 && s.real() < 0.3) c(14); else if (da() >= 3700) c(s.real() < 0.12 ? 12 : lado ? 10 : 11); else if (da() >= 2900) c(s.real() < 0.6 ? 9 : 6); else if (da() >= 2000 && w.rodada > 2) c(s.um([5, 7, 13, 4])); else if (da() >= 1700 && w.rodada > 1 && s.real() < 0.5) c(s.um([4, 5]));
  }
  if (da() >= 1000 || (da() >= 650 && w.rodada === 1)) c(da() >= 1000 ? 31 : 30);
  if (lado && da() >= 400 && s.real() < 0.6) c(32);
  if (!j.prim && j.pist === 1 && da() >= 700 && s.real() < 0.4) c(s.um([2, 3]));
  for (const g of s.embaralhar([15, 16, 17, 18])) if (da() >= 600 && s.real() < 0.5) c(g);
}

/** O plano do time que ataca: um lugar por rodada. */
function plano(w, x, s) {
  if (x.plano && x.plano.rodada === w.rodada) return x.plano;
  const v = s.real(), atacam = [...w.j.keys()].filter((i) => ladoDe(w, w.j[i].time) === 0), n = atacam.length;
  return (x.plano = { rodada: w.rodada, sitio: s.int(0, 1), junto: v < 0.3 || n < 3, sai: w.tk + segs(s.int(0, 9)), alarme: null });
}
const ir = (w, x, i, m, x1, y1, z1, tempero = 1) => {
  const g = x.malha, j = w.j[i], sem = m.sem; m.destino = pertoDe(g, x1, y1, z1);
  m.cam = caminho(g, pertoDe(g, j.x, j.y, j.z), m.destino, tempero ? (k) => ruido(sem, ((g.xs[k] / 7) | 0) * 97 + ((g.zs[k] / 7) | 0)) * tempero : null); m.p = 0; m.chega = 0; return m.cam;
};
/** Um lugar perto do ponto dado de onde se vê o ponto. */
function guarda(x, s, [cx, cy, cz], min, max) {
  const g = x.malha; for (let k = 0; k < 40; k++) { const q = s.int(0, g.n - 1), d = Math.hypot(g.xs[q] - cx, g.zs[q] - cz); if (d < min || d > max || g.ys[q] > 2.1 || !x.T.livre(g.xs[q], g.ys[q] + 1.5, g.zs[q], cx, cy + 1, cz)) continue; return [g.xs[q], g.ys[q], g.zs[q]]; }
  return [cx, cy, cz];
}

function olhar(w, x, i, m, N) {
  const j = w.j[i], oy = olhoDe(j); let melhor = -1, nota = 1e9;
  if (j.cego > w.tk + 12 || tregua(w) || m.foge) { m.alvo = -1; return; }
  for (const [k, r] of w.j.entries()) {
    if (!r.vivo || !rivais(w, i, k) || r.prot > w.tk) continue;
    const dx = r.x - j.x, dz = r.z - j.z, d = Math.hypot(dx, dz), ang = Math.abs(volta(Math.atan2(-dx, -dz) - j.yaw));
    if (ang > N.vista && !(d < 3) && k !== m.alvo) continue;
    if (!(x.T.livre(j.x, oy, j.z, r.x, olhoDe(r), r.z) || x.T.livre(j.x, oy, j.z, r.x, r.y + 0.8, r.z)) || tapa(w, j.x, oy, j.z, r.x, r.y + 1.2, r.z)) continue;
    const v = d + ang * 6 - (k === m.alvo ? 6 : 0); if (v < nota) { nota = v; melhor = k; }
  }
  if (melhor >= 0) { if (melhor !== m.alvo) { m.desde = w.tk; m.ex = (ruido(m.sem, w.tk) - 0.5) * 2 * N.erro; m.ey = (ruido(m.sem, w.tk + 5) - 0.5) * N.erro; m.tiros = 0; } const r = w.j[melhor]; m.visto = [r.x, r.y, r.z, w.tk]; if (ladoDe(w, j.time) === 1 && x.plano) { const P = x.plano; P.alarme = [r.x, r.y, r.z, w.tk]; } }
  else if (m.alvo >= 0) m.olha = null;
  m.alvo = melhor;
}

/** Um lugar longe dos rivais e fora da vista do mais perto. */
function refugio(w, x, i, m, s) {
  const g = x.malha, l = w.j.filter((r, k) => r.vivo && rivais(w, i, k)); let melhor = 0, nota = -1e9;
  for (let k = 0; k < 24; k++) { const q = s.int(0, g.n - 1); if (g.ys[q] > 2) continue; let v = Math.min(...l.map((r) => Math.hypot(r.x - g.xs[q], r.z - g.zs[q]))); if (l.some((r) => x.T.livre(r.x, olhoDe(r), r.z, g.xs[q], g.ys[q] + 1.4, g.zs[q]))) v -= 15; if (v > nota) { nota = v; melhor = q; } }
  return ir(w, x, i, m, g.xs[melhor], g.ys[melhor], g.zs[melhor], 0.8);
}

/** Para onde ir quando não há ninguém à vista. */
function objetivo(w, x, i, m, s) {
  const j = w.j[i], B = w.b, g = x.malha;
  if (m.visto && w.tk - m.visto[3] < segs(4) && w.modo !== "bomba" && !m.foge) { const v = m.visto; m.visto = null; return ir(w, x, i, m, v[0], v[1], v[2], 0.4); }
  if (m.foge) { m.pensa = w.tk + segs(1); return refugio(w, x, i, m, s); }
  if (w.modo !== "bomba") {
    if (revelou(w)) { const l = w.j.filter((r, k) => r.vivo && rivais(w, i, k)).sort((a, q) => Math.hypot(a.x - j.x, a.z - j.z) - Math.hypot(q.x - j.x, q.z - j.z)); if (l.length) return ir(w, x, i, m, l[0].x, l[0].y, l[0].z, 0.8); } // todos no mapa: vai no mais perto
    const perto = [...w.j.keys()].filter((k) => rivais(w, i, k) && w.j[k].vivo); // vai atrás de barulho: a pessoa também ouve
    const som = x.ouviu.filter((o) => rivais(w, i, o[1]) && Math.hypot(o[2] - j.x, o[3] - j.z) < o[4]).at(-1);
    if (som && s.real() < (mata(w) ? 0.2 : 0.7)) return ir(w, x, i, m, som[2], 0, som[3], 0.8);
    if (perto.length && s.real() < (mata(w) ? 0.15 : 0.45)) { const r = w.j[s.um(perto)]; return ir(w, x, i, m, r.x + s.int(-8, 8), r.y, r.z + s.int(-8, 8), 1.2); }
    const q = s.int(0, g.n - 1); return ir(w, x, i, m, g.xs[q], g.ys[q], g.zs[q], 1.2);
  }
  const P = plano(w, x, s), S = x.mapa.sitios, C = x.mapa.centro;
  if (ladoDe(w, j.time) === 0) {
    if (B.e === 1) { const perto = [...w.j.keys()].filter((k) => w.j[k].vivo && w.j[k].time === j.time).sort((a, b) => Math.hypot(w.j[a].x - B.x, w.j[a].z - B.z) - Math.hypot(w.j[b].x - B.x, w.j[b].z - B.z)).slice(0, 2); if (perto.includes(i)) { m.papel = "bomba"; return ir(w, x, i, m, B.x, B.y, B.z, 0.3); } }
    if (B.e === 2) { m.papel = "guarda"; const p = guarda(x, s, [B.x, B.y, B.z], 4, 14); m.olha = null; return ir(w, x, i, m, ...p, 0.5); }
    const sitio = j.bomba || P.junto || i % 3 ? P.sitio : 1 - P.sitio;
    if (j.bomba) { m.papel = "planta"; return ir(w, x, i, m, ...s.um(S[sitio]), 0.8); }
    m.papel = "ataca"; return ir(w, x, i, m, ...guarda(x, s, C[sitio], 1, 9), 1.3);
  }
  if (B.e === 2) { m.papel = "desarma"; return ir(w, x, i, m, B.x, B.y, B.z, 0.6); }
  const meus = [...w.j.keys()].filter((k) => w.j[k].time === j.time), ordem = meus.indexOf(i), casa = m.papel === "defende" && m.casa !== undefined ? m.casa : (ordem + w.rodada) % 2; m.casa = casa;
  if (P.alarme && w.tk - P.alarme[3] < segs(6)) { const a = P.alarme, d = [0, 1].map((q) => Math.hypot(C[q][0] - a[0], C[q][2] - a[2])), q = d[0] < d[1] ? 0 : 1; if (Math.min(...d) < 16 && q !== casa && s.real() < 0.5) m.casa = q; }
  m.papel = "defende"; const onde = s.real() < 0.16 && ordem % 3 === 2 ? guarda(x, s, [x.mapa.larg / 2, 0, x.mapa.fundo / 2], 0, 10) : guarda(x, s, C[m.casa], 2, 12); return ir(w, x, i, m, ...onde, 0.8);
}

/** Vigiar: olha para o caminho por onde os rivais viriam. */
function vigia(w, x, i, m, s) {
  const j = w.j[i], g = x.malha, lado = ladoDe(w, j.time), de = w.modo === "bomba" ? x.mapa.nasce[1 - lado][0] : [x.mapa.larg / 2, 0, x.mapa.fundo / 2];
  if (!m.rota) m.rota = caminho(g, pertoDe(g, j.x, j.y, j.z), pertoDe(g, ...de), (k) => ruido(m.sem + (w.tk >> 9), ((g.xs[k] / 7) | 0) * 97 + ((g.zs[k] / 7) | 0)) * 2) ?? [];
  let q = null; for (const k of m.rota) if (x.T.livre(j.x, olhoDe(j), j.z, g.xs[k], g.ys[k] + 1.4, g.zs[k])) q = k; else if (q !== null) break;
  const t = q === null ? s.real() * 6.28 : Math.atan2(-(g.xs[q] - j.x), -(g.zs[q] - j.z)); return [t + (s.real() - 0.5) * 0.5, 0];
}

export function pensar(w, x, i, s) {
  const j = w.j[i], m = x.mentes[i], alvo = w.modo === "treino" ? w.alvos[i] : 0, N = NIVEIS[w.nivel], c = { b: 0, d: 0, yaw: j.yaw, pit: j.pit, s: 0 };
  if (w.fase === 0) { if (!m.comprou && w.tk % 8 === i % 8 && (w.modo !== "bomba" || w.tk > w.ate - segs(6))) { m.comprou = true; if (donoDe(w, i) === i) compras(w, x, i, s); } return c; }
  if (alvo === 1) { // alvo do treino: anda de um lado para o outro
    if (i % 4 === 1) { const t = Math.floor(w.tk / 60 + i) % 2; c.d = t ? 9 : 25; c.b = QUIETO; } return c;
  }
  // Uma vida só: machucado, sai da briga para recuperar o fôlego, como gente. Depois que todos aparecem no mapa, ninguém foge mais.
  if (mata(w)) { const foge = !revelou(w) && !tregua(w) && j.hp < (m.foge ? 95 : 80); if (foge && !m.foge) { m.cam = refugio(w, x, i, m, s); m.alvo = -1; m.visto = m.susto = null; } m.foge = foge; }
  if ((w.tk + i) % 4 === 0) olhar(w, x, i, m, N);
  const r = m.alvo >= 0 && w.j[m.alvo].vivo ? w.j[m.alvo] : null, a = ARMAS[naMao(j)];
  // ---- mirar ----
  let ty = null, tp = 0;
  if (r) {
    const d = Math.max(0.5, Math.hypot(r.x - j.x, r.z - j.z)), t = w.tk - m.desde, sobra = Math.max(N.fixa, N.erro * Math.exp(-t / (N.reage * 1.6)));
    if (w.tk % 9 === 0) { m.ex = (ruido(m.sem, w.tk) - 0.5) * 2 * sobra * (1 + Math.min(1, Math.hypot(r.vx, r.vz) / 5) * 0.8); m.ey = (ruido(m.sem, w.tk + 5) - 0.5) * 1.3 * sobra; }
    const cabeca = w.nivel >= 2 && ruido(m.sem, m.desde) < (w.nivel === 3 ? 0.55 : 0.3) && a.classe !== "escopeta", y = cabeca ? r.y + (r.ag ? 1 : 1.54) : r.y + (r.ag ? 0.62 : 1.0);
    ty = Math.atan2(-(r.x + r.vx * 0.05 - j.x), -(r.z + r.vz * 0.05 - j.z)) + m.ex - (j.ry / 1e4) * N.recua; tp = Math.atan2(y - olhoDe(j), d) + m.ey - (j.rp / 1e4) * N.recua;
  } else if (m.susto && w.tk - m.susto[2] < segs(1.5) && w.tk - m.susto[2] > N.reage / 2) ty = Math.atan2(-(m.susto[0] - j.x), -(m.susto[1] - j.z));
  else if (m.visto && w.tk - m.visto[3] < segs(3)) ty = Math.atan2(-(m.visto[0] - j.x), -(m.visto[2] - j.z));
  // ---- andar ----
  const longe = r ? Math.hypot(r.x - j.x, r.z - j.z) : 99; let anda = null;
  const planta = j.bomba && w.b.e === 0 && x.mapa.zona(j.x, j.z) && m.papel === "planta" && !r, desarma = w.modo === "bomba" && w.b.e === 2 && ladoDe(w, j.time) === 1 && Math.hypot(j.x - w.b.x, j.z - w.b.z) < 1.4 && Math.abs(j.y - w.b.y) < 1.2;
  if (planta && (!m.cam || m.p >= m.cam.length - 1 || j.usa)) { c.b |= USA; return c; }
  if (desarma && (!r || j.usa > 300 || w.b.fim - w.tk < segs(8))) { c.b |= USA; return c; }
  if (r && !(desarma) && a.classe !== "faca") { // no tiroteio: para para atirar bem, ou anda de lado
    if (w.tk % 26 === 0) m.lado = s.real() < 0.5 ? 1 : -1;
    const passeia = a.classe === "sub" || a.classe === "escopeta" || w.nivel >= 2; if (a.classe === "escopeta" && longe > 6) anda = 1; else if (passeia && j.ps > 6 && w.tk % 26 < 12) anda = m.lado > 0 ? 9 : 25;
  } else {
    if (!m.cam || (m.p >= m.cam.length && m.chega && w.tk - m.chega > segs(w.modo === "bomba" ? (m.papel === "defende" ? 40 : 5) : 0.7)) || (w.modo === "bomba" && w.b.e !== m.eraB)) { if (w.tk >= m.pensa) { m.eraB = w.b.e; m.rota = null; m.olha = null; m.pensa = w.tk + 12; if (w.modo === "bomba" && ladoDe(w, j.time) === 0 && w.b.e === 0 && w.tk < plano(w, x, s).sai) m.pensa = plano(w, x, s).sai + segs(s.real() * 7); else objetivo(w, x, i, m, s); } }
    if (m.cam && m.p < m.cam.length) {
      const g = x.malha; let k = m.cam[m.p]; while (m.p < m.cam.length - 1 && Math.hypot(g.xs[k] - j.x, g.zs[k] - j.z) < 0.55) k = m.cam[++m.p];
      const dx = g.xs[k] - j.x, dz = g.zs[k] - j.z, d = Math.hypot(dx, dz); if (m.p === m.cam.length - 1 && d < 0.45) { m.p++; m.chega = w.tk; }
      const rumo = Math.atan2(-dx, -dz); if (ty === null) { const f = m.cam[Math.min(m.cam.length - 1, m.p + 5)]; ty = Math.atan2(-(g.xs[f] - j.x), -(g.zs[f] - j.z)); if (m.cam.length - m.p < 4) ty = rumo; }
      anda = (Math.round((volta(j.yaw - rumo) / (2 * Math.PI)) * 32) + 32) % 32 + 1;
      if (g.ys[k] - j.y > 0.55 && d < 1.5) c.b |= PULA * (w.tk % 6 < 3 ? 1 : 0);
      if (w.tk % 30 === 0) { const mexeu = Math.hypot(j.x - m.px, j.z - m.pz); m.px = j.x; m.pz = j.z; m.preso = mexeu < 0.5 ? m.preso + 1 : 0; if (m.preso > 1) { m.pula = w.tk + 20; m.cam = m.preso > 3 ? null : m.cam; } }
      if (w.tk < m.pula) { if (w.tk % 8 < 3) c.b |= PULA; anda = ((anda - 1 + (m.lado > 0 ? 6 : 26)) % 32) + 1; }
      if (w.modo === "bomba" && m.papel === "defende" && w.nivel >= 1 && m.cam && m.cam.length - m.p < 7) c.b |= QUIETO;
    } else if (ty === null) { if (!m.olha || (w.tk + i * 7) % 90 === 0) m.olha = vigia(w, x, i, m, s); ty = m.olha[0]; if (w.nivel && m.papel === "defende" && i % 2) c.b |= AGACHA; }
  }
  if (anda) c.d = anda;
  // ---- girar, com pressa limitada ----
  if (ty !== null) { const g = r ? N.gira : N.gira * 0.7, dy = volta(ty - j.yaw), dp = tp - j.pit; c.yaw = volta(j.yaw + Math.max(-g, Math.min(g, dy * 0.45))); c.pit = Math.max(-1.4, Math.min(1.4, j.pit + Math.max(-g, Math.min(g, dp * 0.45)))); }
  // ---- arma ----
  const quer = j.prim && (j.pe[0] || j.re[0]) ? PRINCIPAL : j.pist && (j.pe[1] || j.re[1]) ? PISTOLA : FACA;
  if (r && j.mao === PRINCIPAL && !j.pe[0] && longe < 14 && j.pist && j.pe[1]) c.s = PISTOLA + 1; else if (j.mao !== quer && !(r && j.mao === PISTOLA && j.pe[1]) && !(j.mao >= GRANADA && j.mao < BOMBA)) c.s = quer + 1;
  if (!r && w.tk - m.desde > 60 && j.mao < 2 && j.pe[j.mao] < a.pente * 0.55) c.b |= RECARREGA;
  // granada no último lugar em que viu alguém
  if (!r && m.visto && w.nivel >= 1) {
    const d = Math.hypot(m.visto[0] - j.x, m.visto[2] - j.z), t = w.tk - m.visto[3];
    if (j.mao >= GRANADA && j.mao < BOMBA) { c.pit = 0.12 + d * 0.012; if (t > 14) c.b |= ATIRA * (w.tk % 4 < 2 ? 1 : 0); }
    else if (t > 6 && t < 30 && d > 9 && d < 24 && m.joga !== m.desde) { m.joga = m.desde; const k = [0, 3, 2, 1].find((q) => j.gra[q] > 0); if (k !== undefined && ruido(m.sem, m.desde + 9) < 0.5) c.s = GRANADA + k + 1; }
  } else if (j.mao >= GRANADA && j.mao < BOMBA) c.s = quer + 1;
  const espera = m.papel === "defende" && m.chega && m.p >= (m.cam?.length ?? 0); // parado de tocaia, já com a mira no caminho: reage antes
  if (r && w.tk - m.desde >= N.reage * (espera ? 0.35 : 1) && !c.s) {
    if (a.classe === "faca") { c.d = 1; if (longe < 1.7) c.b |= ATIRA; if (w.tk % 40 === 0) c.b |= PULA; }
    else {
      if (a.zoom && !j.lun && !j.rec) c.b |= MIRA * (w.tk % 4 < 2 ? 1 : 0);
      const dy = Math.abs(volta(Math.atan2(-(r.x - j.x), -(r.z - j.z)) - j.yaw - j.ry / 1e4)), larg = Math.max(0.03, 0.55 / longe) + N.fixa * 1.5, abre = espalha(j, a, Math.hypot(j.vx, j.vz), j.ch);
      if (dy < larg && w.tk >= m.solta && (abre < 0.09 || longe < 5) && (!a.zoom || j.lun || longe < 8)) { if (a.auto) c.b |= ATIRA; else c.b |= ATIRA * (w.tk % 4 < 2 ? 1 : 0); if (j.ps < 3) m.tiros++; const max = longe < 7 ? 40 : N.rajada * 3; if (m.tiros > max) { m.tiros = 0; m.solta = w.tk + N.pausa; } }
      if (a.zoom && j.lun) c.d = 0;
    }
  } else if (!r && j.lun && a.zoom) c.b |= MIRA * (w.tk % 4 < 2 ? 1 : 0);
  void PARADO; return c;
}
