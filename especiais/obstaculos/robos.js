// Os robôs: antes de decidir, ensaiam no próprio motor umas poucas ideias (correr, pular, esperar, desviar, mergulhar) e ficam com a melhor.
// Eles só sabem o que se vê: porta e piso secretos são tentativa e erro. O nível muda o atraso, o erro de tempo e a distração.
import { AGARRA, comando, CIPO, FORA, MERGULHA, NORMAL, noPasso, passoCorpo, progresso, PULA, rumoDe, solida, TOMBO } from "./motor.js?v=f77ef1637f";

export const NIVEIS = [{ nome: "Fácil", cada: 9, erro: 6, vacilo: 0.13, medo: 1 }, { nome: "Normal", cada: 6, erro: 2.4, vacilo: 0.035, medo: 1 }, { nome: "Difícil", cada: 4, erro: 0.8, vacilo: 0.006, medo: 1 }];
export const menteNova = (i, semente = 1) => { const m = { s: (semente * 7919 + i * 104729 + 11) >>> 0, prox: (i * 5) % 9, faixa: 0, n: 0, d: 0, b: 0, em: 0, espera: 0, escolha: {}, erro: 0, humor: 0, alvo: null, x: 0, z: 0 }; m.faixa = real(m) * 2 - 1; m.humor = real(m); return m; };
function real(m) { m.s = (m.s + 0x6d2b79f5) >>> 0; let t = m.s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }

const ENSAIO = { ens: true, otim: true, bolas: [], ev: [], p: 0 }, rasc = {};
const larguraDe = (c) => c.l;
/** O lugar exato que o robô quer pisar no ponto n do caminho. */
function pontoDe(M, c, m, n, t, sai) {
  const R = M.pista.rota, q = R[n]; sai.x = q.x + Math.cos(q.a) * m.faixa * larguraDe(q); sai.z = q.z + Math.sin(q.a) * m.faixa * larguraDe(q); sai.y = q.y; if (q.dois) { const f = (m.faixa < 0 ? -1 : 1) * q.l; sai.x = q.x + Math.cos(q.a) * f; sai.z = q.z + Math.sin(q.a) * f; } if (!q.op) return sai;
  const P = M.pista.pecas; let e = m.escolha[q.op[0]];
  if (q.modo === "porta") { const aberta = q.op.filter((i) => M.est[i] > 0); if (aberta.length) e = aberta.includes(e) ? e : aberta.reduce((a, b) => (longe(P[b], c) < longe(P[a], c) ? b : a)); else if (e === undefined || M.est[e] < 0) { const l = q.op.filter((i) => M.est[i] === undefined); e = l.length ? l[Math.floor(real(m) * l.length)] : q.op[0]; } m.escolha[q.op[0]] = e; }
  else if (q.modo === "sec") { // pedra acesa ao alcance; senão, uma que ainda não caiu
    const perto = q.op.filter((i) => longe(P[i], n > 0 && R[n - 1].op ? P[R[n - 1].op.reduce((a, b) => (longe(P[b], c) < longe(P[a], c) ? b : a))] : c) < 3.3 || !R[n - 1].op), boa = (perto.length ? perto : q.op).filter((i) => M.est[i] < 0), l = boa.length ? boa : perto.filter((i) => M.est[i] === undefined); if (e === undefined || M.est[e] > 0 || (boa.length && !boa.includes(e)) || !perto.includes(e)) e = l.length ? l[Math.floor(real(m) * l.length)] : q.op.find((i) => !(M.est[i] > 0)) ?? q.op[0]; m.escolha[q.op[0]] = e; }
  else if (q.modo === "perto") { let d = 1e9; for (const i of q.op) { const p = P[i]; if (!solida(p, M, t + 12)) continue; const l = longe(p, c); if (l < d) { d = l; e = i; } } e ??= q.op[0]; }
  else if (e === undefined || q.op.length === 1) { e = q.op[Math.floor(real(m) * q.op.length)]; m.escolha[q.op[0]] = e; }
  const p = P[e], o = noPasso(p, t); if (q.modo === "livre" && p.m && p.m.dy && !q.antes) { sai.x = p.q[o + 1]; sai.z = p.q[o + 3]; sai.y = q.y > p.y + 1 ? q.y : p.q[o + 2]; if (q.y > p.y + 1) { sai.x = q.x + (p.x - q.x) * Math.abs(Math.cos(q.a)); sai.z = q.z + (p.z - q.z) * Math.abs(Math.sin(q.a)); } } else if (q.antes) { sai.x = q.x + (p.x - q.x) * Math.abs(Math.cos(q.a)); sai.z = q.z + (p.z - q.z) * Math.abs(Math.sin(q.a)); }
  else if (q.modo === "porta" || (q.modo === "livre" && p.m)) { sai.x = q.x + (p.q[o + 1] - q.x) * Math.abs(Math.cos(q.a)); sai.z = q.z + (p.q[o + 3] - q.z) * Math.abs(Math.sin(q.a)); if (p.vis === "balsa") { sai.x = p.q[o + 1]; sai.z = p.q[o + 3]; } } else { sai.x = p.q[o + 1]; sai.z = p.q[o + 3]; }
  return sai;
}
const longe = (p, c) => Math.hypot(p.x - c.x, p.z - c.z);
const A = { x: 0, y: 0, z: 0 };
/** Já passou do ponto n? */
function passou(M, c, m, n, t) {
  const R = M.pista.rota, q = R[n]; if (q.bot !== undefined && M.est[q.bot] === undefined && (n + 1 < R.length && R[n + 1].bot === q.bot && n && R[n - 1].bot === q.bot)) return false;
  if (q.bot !== undefined && M.est[q.bot] !== undefined) return true;
  if (c.y < q.y - 1.3) return false; const p = pontoDe(M, c, m, n, t, A), dx = c.x - p.x, dz = c.z - p.z, l = Math.hypot(dx, dz); if (l < 0.75) return !q.antes || true; if (q.op && q.modo !== "perto" && !q.antes) return false; if (q.bot !== undefined) return false;
  const along = dx * Math.sin(q.a) - dz * Math.cos(q.a), lat = Math.abs((c.x - q.x) * Math.cos(q.a) + (c.z - q.z) * Math.sin(q.a)); return along > -0.25 && lat < q.l + 1.1;
}

/** Ensaia uma ideia por uns passos. Devolve a nota: mais caminho andado é melhor; cair é o pior. */
function ensaiar(M, c, m, ideia, t0, caminho, alvo) {
  const E = ENSAIO, P = M.pista; E.pista = P; E.est = M.est; E.din = M.din; E.cham = M.cham; E.tr = M.tr; const b = Object.assign(rasc, c); b.im = 0; let n = m.n, nota = 0, d = 0; const N = P.rota.length - 1, H = ideia.H ?? 26; let tombos = 0, k = 0; const y0 = c.y;
  for (; k < H + 26; k++) {
    E.p = t0 + k + 1; if (k % 3 === 0 && (k < H || ideia.pa !== undefined)) { let ax, az; if (caminho) { while (n < N && passou(M, b, m, n, E.p)) n++; const q = pontoDe(M, b, m, n, E.p + 4, A); ax = q.x; az = q.z; } else { ax = alvo.x; az = alvo.z; } let g = Math.atan2(ax - b.x, -(az - b.z)); if (ideia.v && k < (ideia.ate ?? 10)) g += ideia.v; const l = Math.hypot(ax - b.x, az - b.z); d = ideia.para || (l < 0.25 && !(ideia.v && k < 10)) ? 0 : rumoDe(Math.sin(g), -Math.cos(g)); if (ideia.pa !== undefined && k >= ideia.pa && b.ch === 0) d = 0; }
    let bt = 0; if (ideia.pula !== undefined && k >= ideia.pula && k < ideia.pula + 3) bt |= PULA; if (ideia.merg !== undefined && k === ideia.merg) bt |= MERGULHA; if (ideia.pula !== undefined) bt |= k > ideia.pula + 4 ? AGARRA : 0;
    const era = b.st; passoCorpo(E, 0, b, comando(d, bt)); if (b.st === TOMBO && era !== TOMBO) { tombos++; } if (b.st === FORA) return -60 + k * 0.4; if (k >= H && (b.ch === 0 || b.st === CIPO)) break;
  }
  if (b.ch > 0 && b.st !== CIPO && b.vy < -6) nota -= b.y < y0 - 2 ? 40 : 8; nota -= tombos * 7;
  if (caminho) { const s0 = c.ri, s1 = progresso(P, b); void s0; const q = pontoDe(M, b, m, Math.min(n, N), E.p, A); nota += s1 + (N > n ? 0 : 0) - Math.hypot(q.x - b.x, q.z - b.z, 0) * 0.55 + (n - m.n) * 1.2 + P.rota[Math.min(n, N)].s * 0.55; }
  else { const l = Math.hypot(alvo.x - b.x, alvo.z - b.z); nota -= Math.max(0, l - (alvo.r ?? 0.6)); if (alvo.y !== undefined && b.y < alvo.y - 1) nota -= 6; }
  return nota;
}
const BASE = [{}, { pula: 0 }, { para: 1, H: 14 }, { v: 0.6 }, { v: -0.6 }, { v: 0.5, pula: 0 }, { v: -0.5, pula: 0 }, { pula: 0, merg: 12 }, { pula: 0, pa: 14 }, { v: 1.5, ate: 14 }, { v: -1.5, ate: 14 }, { v: Math.PI, ate: 12, H: 14 }, { merg: 1 }, { pula: 5 }];
const ARENA = [{}, { para: 1 }, { pula: 0 }, { v: 0.8 }, { v: -0.8 }, { v: 1.6, ate: 16 }, { v: -1.6, ate: 16 }, { v: 2.4, ate: 16 }, { v: -2.4, ate: 16 }, { v: Math.PI, ate: 14 }, { v: 0.8, pula: 0 }, { v: -0.8, pula: 0 }, { v: 1.6, pula: 0 }, { v: -1.6, pula: 0 }, { para: 1, pula: 0 }, { v: Math.PI, pula: 0 }, { merg: 1 }];

/** O que este robô aperta neste passo. `alvoArena`: onde ele quer estar, quando não é corrida. */
export function pilotar(M, i, m, nivel, alvoArena) {
  const c = M.c[i], N = NIVEIS[nivel], t = M.p; if (c.st >= FORA) { m.n = 0; m.prox = t + 3; m.espera = 0; return 0; }
  if (m.fim > t) { return comando(m.d, m.b); }
  if (m.b & PULA) m.b &= ~PULA; // solta o botão, para poder apertar de novo
  if (m.pulaEm !== undefined && t >= m.pulaEm) { m.pulaEm = undefined; m.b = PULA; m.fim = t + 2; return comando(m.d, m.b); } if (m.mergEm !== undefined && t >= m.mergEm) { m.mergEm = undefined; return comando(m.d, MERGULHA); }
  if (c.st === TOMBO) { m.prox = Math.max(m.prox, t + 3); return 0; }
  if (t < m.prox && !(c.st === CIPO && t % 3 === 0)) return comando(m.d, m.b);
  const caminho = !alvoArena; let alvo = null;
  if (caminho) { const R = M.pista.rota, u = R.length - 1; progresso(M.pista, c); if (m.n === 0 || c.ri < m.n - 5) { m.n = Math.min(u, c.ri + 1); } while (m.n < u && passou(M, c, m, m.n, t)) m.n++; if (m.n < c.ri && R[m.n].bot === undefined) m.n = Math.min(u, c.ri + 1); } else { alvo = alvoArena; }
  m.prox = t + N.cada + Math.floor(real(m) * 3);
  if (m.pilha !== undefined && t < m.pilha) return comando(m.d, m.b);
  // Parado no mesmo lugar há muito tempo: arrisca, como gente.
  if (Math.hypot(c.x - m.x, c.z - m.z) > 1.6) { m.x = c.x; m.z = c.z; m.espera = t; } const preso = t - m.espera, lista = caminho ? BASE : ARENA;
  if (t % 90 < N.cada) m.erro = (real(m) * 2 - 1) * N.erro; const t0 = t + Math.round(m.erro); let e = lista[0];
  if (real(m) < N.vacilo) e = lista[real(m) < 0.6 ? 0 : 1]; // distraiu
  else if (caminho && preso > 230 && real(m) < 0.3) { e = lista[Math.floor(real(m) * lista.length)]; if (preso > 420) { m.escolha = {}; m.faixa = real(m) * 2 - 1; m.espera = t - 150; } }
  else {
    let melhor = -1e9; const s0 = caminho ? ensaiar(M, c, m, { para: 1, H: 0 }, t0, true) : 0, ini = c.ch === 0 ? 0 : c.st === CIPO ? 0 : 3;
    for (let q = 0; q < lista.length; q++) { const x = lista[q]; if (ini && (x.pula === 0 || x.merg === 1) && !(x.merg && c.ch < 30)) continue; if (c.st === CIPO && !(x.para || x.pula === 0)) continue; let nota = ensaiar(M, c, m, x, t0, caminho, alvo) - (x.pula !== undefined ? 0.25 : 0) - (x.merg !== undefined ? 0.7 : 0) - (x.v ? 0.12 : 0) + real(m) * 0.15; if (q === 0 && caminho && nota > s0 + 3.6) { e = x; break; } if (!caminho && nota > -0.7 && q === (alvo.quieto ? 1 : 0)) { e = x; break; } if (nota > melhor) { melhor = nota; e = x; } }
  }
  let g; if (caminho) { const q = pontoDe(M, c, m, m.n, t + 4, A); g = Math.atan2(q.x - c.x, -(q.z - c.z)); if (Math.hypot(q.x - c.x, q.z - c.z) < 0.25) g = null; } else g = Math.hypot(alvo.x - c.x, alvo.z - c.z) < 0.3 ? null : Math.atan2(alvo.x - c.x, -(alvo.z - c.z));
  if (e.v && g === null) g = c.a; m.d = e.para || g === null ? 0 : rumoDe(Math.sin(g + (e.v ?? 0)), -Math.cos(g + (e.v ?? 0))); m.b = 0; m.pulaEm = m.mergEm = undefined;
  if (e.pula === 0) { m.b = PULA; m.fim = t + 2; } else if (e.pula) m.pulaEm = t + e.pula; if (e.merg !== undefined) { if (e.merg <= 1) { m.b = MERGULHA; m.fim = t + 1; } else m.mergEm = t + e.merg; }
  if (e.pa !== undefined) m.pilha = undefined;
  if (c.ch > 3 && c.st === NORMAL && !m.b) m.b = AGARRA; // no ar, a mão já procura a beirada
  return comando(m.d, m.b);
}
