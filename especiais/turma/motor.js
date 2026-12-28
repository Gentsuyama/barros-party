// O motor da Turma da Geleca: passos fixos e só contas iguais em todo aparelho. A sala e cada celular rodam ESTE arquivo, então pela rede só passam os dedos.
// Sem relógio, sem Math.random, sem tela. j: as turmas; u: cada pessoinha; b: a geleca no ar; q: os bônus no chão; cx: as caixas que quebram.
import { ALTO, CASA, cidade } from "./cidade.js?v=4dcc2e86f7";
import { ar, CASAS, CX, FACIL, JOGA, rumo, SEG, SY } from "./conta.js?v=4dcc2e86f7";
import { BALDINHO, DOUTORA, ESCUDO, GELECAO, GOSMINHA, LANCADOR, LIGEIRO, TIPOS } from "./tipos.js?v=4dcc2e86f7";

export const LIVRE = 0, TIMES = 1, CHEFAO = 2, MAX = 14, GRANDE = 7, VOLTA = 3 * SEG, PROTEGE = 3 * SEG, GRUDADO = 7 * SEG, PUXAR = 10, SALVAR = 24, CALMA = 3 * SEG, DOBRO = 30 * SEG, BONUS = 9 * SEG;
export const CORRE = 0, FORCA = 1; // os bônus
const POR_CIMA = 95; // de perto do muro a geleca passa por cima dele; de longe, bate
const VIDA_CAIXA = 90, CAIXA_VOLTA = 25 * SEG, RU = 14;
/** Quantos cabem numa turma. Em time, um pouco menos: senão um lado só cresce. */
export const teto = (w) => (w.cfg.modo === TIMES ? 10 : MAX);
/** O raio que uma turma ocupa e a pressa dela: turma grande anda mais devagar. */
export const raioTurma = (n) => 24 * Math.sqrt(Math.max(1, n)), pressa = (n) => 10.6 - 0.33 * (Math.max(1, n) - 1);
export const amigo = (w, a, b) => w.cfg.lados[a] === w.cfg.lados[b];

function sorte(w) { w.rng = (w.rng + 0x6d2b79f5) >>> 0; let t = w.rng; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }

/** cfg: { semente, n, modo, lados[], gente (quantas pessoas), facil[], dura, manso, giga, semFim }. */
export function criar(cfg) {
  const m = cidade(cfg.semente, cfg.n), w = { cfg, m, L: m.L, passo: 0, rng: cfg.semente >>> 0, prox: 1, j: [], u: [], b: [], q: [], cx: Array(m.caixas).fill(VIDA_CAIXA), ev: [], fim: false, pontos: [0, 0], cora: cfg.modo === CHEFAO ? 4 + cfg.n : 0, golpe: 80, conta: 0, alvo: [0, 0, 0], raiva: 0 };
  for (let i = 0; i < cfg.n; i++) w.j.push({ x: 0, y: 0, vx: 0, vy: 0, mov: 0, dir: 64, pts: 0, vivo: 0, volta: 0, prot: 0, cor: 0, for: 0, facil: cfg.facil[i] ? 1 : 0, n: 0, grudou: 0, venceu: 0, puxou: 0, caiu: 0, topo: 0, seg: 0, sobra: 0, briga: -999, saiu: 0 });
  for (let i = 0; i < cfg.n; i++) if (i === cfg.giga) { Object.assign(w.j[i], { x: w.L / 2, y: w.L / 2, vivo: 1, n: 1 }); novo(w, GELECAO, i, w.L / 2, w.L / 2).hp = vidaDoChefe(cfg); } else nascer(w, i, 3);
  while (soltos(w) < quantos(w)) if (!ajudante(w)) break;
  for (let k = 0; k < 2 + (cfg.n >> 2); k++) bonus(w); w.ev = []; return w;
}
export const vidaDoChefe = (cfg) => Math.round((cfg.manso ? 1200 : 1700) * (cfg.n - 1) * (0.3 + 0.13 * (cfg.n - 1)));
const quantos = (w) => Math.round(4 + w.cfg.n * 1.2), soltos = (w) => { let n = 0; for (const u of w.u) if (u.o < 0) n++; return n; };
function novo(w, k, o, x, y, l = 0) { const u = { id: w.prox++, x: ar(x), y: ar(y), k, o, l, hp: TIPOS[k].hp + (l ? 14 : 0), rec: w.passo + 6 + (w.prox % 7), e: 0, t: 0, c: 0, a: 64, dano: -999, p: -1 }; w.u.push(u); return u; }
export const vidaCheia = (w, u) => (u.k === GELECAO ? vidaDoChefe(w.cfg) : TIPOS[u.k].hp + (u.l ? 14 : 0));
/** Um lugar da rua, o mais longe possível dos rivais de `i` (ou de todas as turmas). */
function lugar(w, i, q, tentativas) {
  const { L, cfg } = w; let bx = 0, by = 0, melhor = -1;
  for (let v = 0; v < tentativas; v++) {
    let x = 70 + sorte(w) * (L - 140); const y = 70 + sorte(w) * (L - 140); if (i >= 0 && cfg.modo === TIMES) x = cfg.lados[i] ? L - 70 - sorte(w) * L * 0.3 : 70 + sorte(w) * L * 0.3;
    if (!w.m.livre(x, y, q)) continue; let d = 1e12; for (let k = 0; k < w.j.length; k++) { const o = w.j[k]; if (k !== i && o.vivo && (i < 0 || !amigo(w, i, k))) d = Math.min(d, (o.x - x) ** 2 + (o.y - y) ** 2); }
    if (i < 0 && d > 200 * 200) d = 1e6 + sorte(w); // ajudante e bônus: basta não nascer em cima de alguém
    if (d > melhor) { melhor = d; bx = x; by = y; if (i < 0 && d >= 1e6) break; }
  }
  return melhor < 0 ? null : [Math.round(bx), Math.round(by)];
}
function nascer(w, i, quantas) {
  const j = w.j[i], p = lugar(w, i, 45, 16) ?? [40, 40]; j.x = p[0]; j.y = p[1]; j.vx = j.vy = 0; j.vivo = 1; j.prot = w.passo + PROTEGE; j.n = quantas; if (j.topo < quantas) j.topo = quantas;
  for (let k = 0; k < quantas; k++) novo(w, BALDINHO, i, j.x + CX[(k * 85) & 255] * 24, j.y + SY[(k * 85) & 255] * 24, k ? 0 : 1);
}
function ajudante(w) { const p = lugar(w, -1, 24, 8), s = sorte(w); if (!p) return false; novo(w, s < 0.4 ? BALDINHO : s < 0.56 ? LANCADOR : s < 0.71 ? ESCUDO : s < 0.86 ? LIGEIRO : DOUTORA, -1, p[0], p[1]); return true; }
function bonus(w) { // os prédios de entrar são o melhor lugar para achar bônus
  const k = sorte(w) < 0.5 ? CORRE : FORCA, c = w.m.casas; let p = null; if (c.length && sorte(w) < 0.65) { const o = c[Math.floor(sorte(w) * c.length)]; p = [o.x, o.y]; } else p = lugar(w, -1, 24, 6);
  if (p && !w.q.some((b) => (b.x - p[0]) ** 2 + (b.y - p[1]) ** 2 < 60 * 60)) w.q.push({ x: p[0], y: p[1], k });
}
/** Mata-mata: turma que grudou inteira sai, e `volta` passa a ser quando a pessoa pode jogar o próximo bônus. */
export const mata = (w) => w.cfg.renasce === false, PRESENTE = 8 * SEG;
/** No mata-mata a geleca começa fraca, para dar tempo de juntar gente, e vai ficando forte, para o último duelo acabar. */
const furia = (w) => { const s = w.passo / SEG; return s < 20 ? 0.45 : s < 70 ? 0.45 + (s - 20) * 0.011 : Math.min(3, 1 + (s - 70) * 0.025); };
function jogarBonus(w, i, k) {
  const j = w.j[i], T = w.L / CASAS; if (!j.saiu || w.passo < j.volta || w.q.length >= 12) return; const x = ((k % CASAS) + 0.5) * T, y = (Math.floor(k / CASAS) + 0.5) * T;
  for (let r = 0; r < 4; r++) for (let g = 0; g < (r ? 8 : 1); g++) { const a = Math.round(x + CX[g * 32] * r * 34), b = Math.round(y + SY[g * 32] * r * 34); if (a < 40 || b < 40 || a > w.L - 40 || b > w.L - 40 || !w.m.livre(a, b, 24)) continue; j.volta = w.passo + PRESENTE; w.q.push({ x: a, y: b, k: sorte(w) < 0.5 ? CORRE : FORCA }); w.ev.push({ t: "presente", i, x: a, y: b }); return; } // tocou em cima de um prédio: cai na rua do lado
}
export const valeDobro = (w) => !w.cfg.semFim && w.passo >= w.cfg.dura - DOBRO;
function ganhar(w, i, v) { if (i < 0 || i === w.cfg.giga) return; if (valeDobro(w)) v *= 2; w.j[i].pts += v; if (w.cfg.modo === TIMES) w.pontos[w.cfg.lados[i]] += v; }

// ---------- as paredes ----------
const de = (m, x, y) => m.grade[Math.max(0, Math.min(m.lado - 1, Math.floor(y / CASA))) * m.lado + Math.max(0, Math.min(m.lado - 1, Math.floor(x / CASA)))];
const empe = (w, o) => o.k < 0 || w.cx[o.k] > 0;
/** Empurra um círculo para fora dos retângulos e da beirada. */
function sair(w, o, q, soAlto = false) {
  for (const i of de(w.m, o.x, o.y)) { const r = w.m.r[i]; if (!empe(w, r) || (soAlto && r.t !== ALTO)) continue; const px = Math.max(r.x - r.a, Math.min(r.x + r.a, o.x)), py = Math.max(r.y - r.b, Math.min(r.y + r.b, o.y)), dx = o.x - px, dy = o.y - py, d2 = dx * dx + dy * dy;
    if (d2 >= q * q) continue; if (d2 > 0) { const d = Math.sqrt(d2); o.x = px + (dx * q) / d; o.y = py + (dy * q) / d; continue; }
    const e = o.x - r.x + r.a, f = r.x + r.a - o.x, g = o.y - r.y + r.b, h = r.y + r.b - o.y, m = Math.min(e, f, g, h); if (m === e) o.x = r.x - r.a - q; else if (m === f) o.x = r.x + r.a + q; else if (m === g) o.y = r.y - r.b - q; else o.y = r.y + r.b + q; }
  o.x = Math.max(q, Math.min(w.L - q, o.x)); o.y = Math.max(q, Math.min(w.L - q, o.y));
}
/** Um prédio no caminho? */
export function tapado(w, x, y, X, Y) {
  const dx = X - x, dy = Y - y, x0 = Math.min(x, X), x1 = Math.max(x, X), y0 = Math.min(y, Y), y1 = Math.max(y, Y);
  for (const r of w.m.altos) { if (r.x + r.a < x0 || r.x - r.a > x1 || r.y + r.b < y0 || r.y - r.b > y1) continue; let a = 0, b = 1;
    if (dx) { let p = (r.x - r.a - x) / dx, q = (r.x + r.a - x) / dx; if (p > q) { const t = p; p = q; q = t; } if (p > a) a = p; if (q < b) b = q; } if (dy) { let p = (r.y - r.b - y) / dy, q = (r.y + r.b - y) / dy; if (p > q) { const t = p; p = q; q = t; } if (p > a) a = p; if (q < b) b = q; } if (a <= b) return true; }
  return false;
}
/** A turma está encostada num muro ou caixa que a protege? (só para a tela e os robôs) */
export function abrigo(w, x, y) { for (const i of de(w.m, x, y)) { const r = w.m.r[i]; if (r.t === ALTO || !empe(w, r)) continue; const dx = Math.max(0, Math.abs(x - r.x) - r.a), dy = Math.max(0, Math.abs(y - r.y) - r.b); if (dx * dx + dy * dy < 62 * 62) return i; } return -1; }

// ---------- quem está perto (refeito a cada passo) ----------
const QUADRO = 120; let lados = 0, cabeca = new Int16Array(0), segue = new Int16Array(512), donos = [];
function arrumarGrade(w) {
  lados = Math.ceil(w.L / QUADRO) + 1; if (cabeca.length < lados * lados) cabeca = new Int16Array(lados * lados); cabeca.fill(-1); if (segue.length < w.u.length) segue = new Int16Array(w.u.length * 2); donos = w.j.map(() => []);
  for (let k = 0; k < w.u.length; k++) { const u = w.u[k]; if (u.o < 0 || u.e) continue; donos[u.o].push(u); const c = Math.floor(u.y / QUADRO) * lados + Math.floor(u.x / QUADRO); segue[k] = cabeca[c]; cabeca[c] = k; }
}
/** O rival que dá para acertar: o mais perto, sem prédio no caminho; quem está atrás de muro fica para depois. */
export function alvoDe(w, u, alc) {
  let m = null, melhor = 1e9; const a = Math.max(0, Math.floor((u.x - alc) / QUADRO)), b = Math.min(lados - 1, Math.floor((u.x + alc) / QUADRO)), c = Math.max(0, Math.floor((u.y - alc) / QUADRO)), d = Math.min(lados - 1, Math.floor((u.y + alc) / QUADRO));
  for (let v = c; v <= d; v++) for (let h = a; h <= b; h++) for (let k = cabeca[v * lados + h]; k >= 0; k = segue[k]) {
    const o = w.u[k]; if (o.e || o.o < 0 || amigo(w, u.o, o.o) || w.j[o.o].prot > w.passo) continue; const q = Math.sqrt((o.x - u.x) ** 2 + (o.y - u.y) ** 2) - (o.k === GELECAO ? 60 : 0); if (q > alc || q >= melhor || tapado(w, u.x, u.y, o.x, o.y)) continue; melhor = q; m = o;
  }
  return m;
}

// ---------- as turmas andam ----------
function turmas(w) {
  const { cfg, passo: p } = w;
  for (let i = 0; i < w.j.length; i++) {
    const j = w.j[i]; if (i === cfg.giga) continue;
    if (!j.vivo) { if (!j.saiu && p >= j.volta && !w.fim) { let topo = 0, meu = j.pts; if (cfg.modo === TIMES) { meu = w.pontos[cfg.lados[i]]; topo = w.pontos[1 - cfg.lados[i]]; } else for (const o of w.j) topo = Math.max(topo, o.pts); const atras = cfg.modo === TIMES ? 6 : 2; nascer(w, i, 3 + (meu * 3 < topo * 2 ? atras : meu * 6 < topo * 5 ? atras >> 1 : 0)); w.ev.push({ t: "volta", i }); } continue; } // quem está atrás volta com mais gente
    let lig = 0; for (const u of donos[i]) if (u.k === LIGEIRO) lig++;
    const v = (pressa(j.n) + Math.min(3, lig) * 0.45) * (j.cor > p ? 1.4 : 1), m = j.mov ? (j.mov - 1) * 8 : 0; j.vx += ((j.mov ? CX[m] * v : 0) - j.vx) * 0.4; j.vy += ((j.mov ? SY[m] * v : 0) - j.vy) * 0.4; j.x += j.vx; j.y += j.vy; if (j.mov) j.dir = m; sair(w, j, 20); j.x = ar(j.x); j.y = ar(j.y); j.vx = ar(j.vx); j.vy = ar(j.vy); j.seg += j.n;
  }
  for (let a = 0; a < w.j.length; a++) for (let b = a + 1; b < w.j.length; b++) { const A = w.j[a], B = w.j[b]; if (!A.vivo || !B.vivo || a === cfg.giga || b === cfg.giga) continue; const dx = B.x - A.x, dy = B.y - A.y, q = (raioTurma(A.n) + raioTurma(B.n)) * 0.8 + 16, d2 = dx * dx + dy * dy; if (d2 >= q * q) continue; const d = Math.sqrt(d2) || 1, s = Math.min(5, (q - d) / 3) / d; A.x -= dx * s; A.y -= dy * s; B.x += dx * s; B.y += dy * s; sair(w, A, 20); sair(w, B, 20); A.x = ar(A.x); A.y = ar(A.y); B.x = ar(B.x); B.y = ar(B.y); } // turmas não se atravessam
}
function pessoinhas(w) {
  const { passo: p, cfg } = w;
  for (let i = 0; i < w.j.length; i++) {
    const j = w.j[i], l = donos[i]; if (i === cfg.giga || !j.vivo) continue; let frente = 0, resto = 0, escudos = 0; for (const u of l) if (u.k === ESCUDO) escudos++; const R = raioTurma(l.length - escudos) + 20;
    for (const u of l) {
      let x, y; if (u.k === ESCUDO) { const g = (j.dir + (frente % 2 ? 1 : -1) * Math.ceil(frente / 2) * Math.round(1200 / R) + 512) & 255; frente++; x = j.x + CX[g] * R; y = j.y + SY[g] * R; } else { const g = (resto * 98) & 255, q = resto ? 24 * Math.sqrt(resto + 0.3) : 0; resto++; x = j.x + CX[g] * q; y = j.y + SY[g] * q; } // caracol: todos perto, ninguém no lugar do outro
      const dx = x - u.x, dy = y - u.y, d = Math.sqrt(dx * dx + dy * dy), v = Math.min(d, 5 + d * 0.22, 26); if (d > 0.5) { u.x += (dx / d) * v; u.y += (dy / d) * v; }
      const longe = (j.x - u.x) ** 2 + (j.y - u.y) ** 2; u.c = longe > 170 * 170 || (u.c && longe > 100 * 100) ? 1 : 0; if (!u.c) sair(w, u, RU); u.x = ar(Math.max(RU, Math.min(w.L - RU, u.x))); u.y = ar(Math.max(RU, Math.min(w.L - RU, u.y))); // quem ficou para trás pula o muro
      const cheio = TIPOS[u.k].hp + (u.l ? 14 : 0); if (u.hp < cheio && p - u.dano > 4 * SEG) u.hp = Math.min(cheio, ar(u.hp + 0.25));
      if (p >= u.rec) lancar(w, u, i, j);
    }
  }
}
function lancar(w, u, i, j) {
  const T = TIPOS[u.k], a = alvoDe(w, u, T.alc), p = w.passo;
  if (u.k === DOUTORA) { let m = null; for (const o of donos[i]) if (o.hp < vidaCheia(w, o) && (!m || o.hp < m.hp)) m = o; if (m) { m.hp = Math.min(vidaCheia(w, m), m.hp + 13); u.rec = p + 18; w.ev.push({ t: "cura", x: m.x, y: m.y, i, id: m.id }); return; } }
  if (!a) { u.rec = p + 4; return; }
  const d = Math.sqrt((a.x - u.x) ** 2 + (a.y - u.y) ** 2) || 1, o = w.j[a.o], f = a.k >= GELECAO ? 0 : Math.min(14, d / T.v) * 0.55, g = rumo(a.x + o.vx * f - u.x || 1, a.y + o.vy * f - u.y), torto = Math.floor(sorte(w) * 7) - 3, m = (g + torto) & 255; u.a = g;
  u.rec = p + Math.round(T.rec * (j.mov ? 1.45 : 1)) + Math.floor(sorte(w) * 3); // parado, joga mais depressa
  const forca = T.d * (j.for > p ? 1.6 : 1) * (j.facil ? 1.25 : 1); w.b.push({ x: u.x, y: u.y, vx: ar(CX[m] * T.v), vy: ar(SY[m] * T.v), ox: u.x, oy: u.y, d: ar(forca), r: T.r, fim: p + Math.ceil((u.k === LANCADOR ? Math.min(T.alc, d) : T.alc + 20) / T.v), o: i, k: u.k });
  if (j.prot > p + 8) j.prot = p + 8; w.ev.push({ t: "lance", i, id: u.id, x: u.x, y: u.y });
}

// ---------- a geleca ----------
function sujar(w, u, d, por) {
  const j = w.j[u.o], p = w.passo; if (u.e || u.o < 0 || j.prot > p || w.fim) return; const deGente = u.o < w.cfg.gente, deRobo = por >= w.cfg.gente;
  if (mata(w)) d *= furia(w); if (j.facil) d *= 0.55; if (deGente && deRobo) d *= w.cfg.manso ? 0.6 : 0.85; u.hp = ar(u.hp - d); u.dano = j.briga = p; if (u.k === GELECAO) ganharDano(w, por, d); w.ev.push({ t: "suja", i: u.o, id: u.id, por, x: u.x, y: u.y, l: u.l }); if (u.hp <= 0) grudar(w, u, por);
}
function ganharDano(w, i, d) { if (i < 0 || i === w.cfg.giga) return; const j = w.j[i]; j.sobra = ar(j.sobra + d); while (j.sobra >= 40) { j.sobra -= 40; ganhar(w, i, 1); } }
function grudar(w, u, por) {
  const { cfg, passo: p } = w, i = u.o, j = w.j[i]; u.hp = 0;
  if (u.k === GELECAO) { w.fim = true; w.ev.push({ t: "chefe", x: u.x, y: u.y, por }); u.e = 2; return; }
  if (u.k === GOSMINHA) { u.e = 2; j.n--; ganhar(w, por, 1); if (por >= 0) w.j[por].grudou++; w.ev.push({ t: "poc", x: u.x, y: u.y, o: i, r: 14 }); return; }
  const dela = j.n; j.n--; if (por >= 0 && por !== i) { ganhar(w, por, w.j[por].n < dela ? 3 : 2); w.j[por].grudou++; } // sujar gente de turma maior vale mais
  if (u.l) { u.l = 0; const s = donos[i].find((o) => o !== u && !o.e); if (s) { s.l = 1; s.hp = Math.min(TIPOS[s.k].hp + 14, s.hp + 14); } } // a bandeira passa para outro
  u.e = 1; u.t = p + GRUDADO; u.c = 0; u.p = por; w.ev.push({ t: "grudou", i, por, id: u.id, x: u.x, y: u.y });
  if (j.n > 0) return;
  j.vivo = 0; j.caiu++; j.volta = p + VOLTA; if (mata(w)) { j.saiu = p; j.volta = p + 2 * SEG; } j.mov = 0; j.cor = j.for = 0; w.ev.push({ t: "caiu", i, por, x: j.x, y: j.y });
  if (cfg.modo === CHEFAO) { w.cora--; if (w.cora <= 0) w.fim = true; }
  if (por < 0 || por === cfg.giga || !w.j[por].vivo) return; ganhar(w, por, 5); w.j[por].venceu++;
  const presos = w.u.filter((o) => o.e === 1 && o.o === i); let vao = Math.ceil(presos.length / 2); for (const o of presos) if (vao > 0 && w.j[por].n < teto(w)) { vao--; entrar(w, o, por); } // metade da turma derrotada muda de lado na hora
}
function entrar(w, u, i) { const j = w.j[i]; u.o = i; u.e = 0; u.l = 0; u.p = -1; u.c = 1; u.hp = TIPOS[u.k].hp; u.rec = w.passo + 14; j.n++; if (j.n > j.topo) j.topo = j.n; j.puxou++; w.ev.push({ t: "entrou", i, k: u.k, id: u.id, x: u.x, y: u.y, n: j.n }); }
function estourar(w, b, bateu) {
  w.ev.push({ t: "poc", x: b.x, y: b.y, o: b.o, r: b.r }); const R = TIPOS[b.k].estouro; if (!R) return; for (const u of w.u) if (!u.e && u.o >= 0 && u !== bateu && !amigo(w, u.o, b.o) && (u.x - b.x) ** 2 + (u.y - b.y) ** 2 < (R + (u.k === GELECAO ? 60 : 0)) ** 2) sujar(w, u, b.d * (bateu ? 0.6 : 1), b.o);
}
function gelecas(w) {
  const p = w.passo; let sumiu = false;
  for (const b of w.b) {
    b.x = ar(b.x + b.vx); b.y = ar(b.y + b.vy); let fim = false, acertou = null;
    if (b.x < 0 || b.y < 0 || b.x > w.L || b.y > w.L) fim = true;
    else for (const i of de(w.m, b.x, b.y)) { const r = w.m.r[i]; if (Math.abs(b.x - r.x) > r.a + 3 || Math.abs(b.y - r.y) > r.b + 3 || !empe(w, r)) continue; if (r.t !== ALTO && (b.k === LANCADOR || (b.x - b.ox) ** 2 + (b.y - b.oy) ** 2 < POR_CIMA * POR_CIMA)) continue; fim = true; if (r.k >= 0) { w.cx[r.k] = ar(w.cx[r.k] - b.d); if (w.cx[r.k] <= 0) { w.cx[r.k] = -(p + CAIXA_VOLTA); w.ev.push({ t: "caixa", x: r.x, y: r.y }); } } else w.ev.push({ t: "muro", x: b.x, y: b.y, o: b.o }); break; }
    if (!fim && !(b.k === LANCADOR && p < b.fim - 1)) { // a do Lançador passa por cima e só cai no lugar
      const a = Math.max(0, Math.floor((b.x - 24) / QUADRO)), c = Math.min(lados - 1, Math.floor((b.x + 24) / QUADRO)), d = Math.max(0, Math.floor((b.y - 24) / QUADRO)), e = Math.min(lados - 1, Math.floor((b.y + 24) / QUADRO));
      for (let v = d; v <= e && !acertou; v++) for (let h = a; h <= c && !acertou; h++) for (let k = cabeca[v * lados + h]; k >= 0; k = segue[k]) { const u = w.u[k]; if (u.e || amigo(w, u.o, b.o)) continue; const q = b.r + (u.k === ESCUDO ? 20 : RU); if ((u.x - b.x) ** 2 + (u.y - b.y) ** 2 < q * q) { acertou = u; break; } }
      if (!acertou && w.cfg.giga >= 0 && b.o !== w.cfg.giga) { const g = donos[w.cfg.giga][0]; if (g?.k === GELECAO && !g.e && (g.x - b.x) ** 2 + (g.y - b.y) ** 2 < 74 * 74) acertou = g; }
    }
    if (acertou) { sujar(w, acertou, b.d, b.o); fim = true; } if (p >= b.fim) fim = true; if (fim) { estourar(w, b, acertou); b.r = 0; sumiu = true; }
  }
  if (sumiu) w.b = w.b.filter((b) => b.r > 0);
}

// ---------- quem está solto, quem está grudado, os bônus e as caixas ----------
function chao(w) {
  const p = w.passo; let some = false;
  for (const u of w.u) {
    if (u.e === 2) { some = true; continue; }
    if (u.o >= 0 && u.e !== 1) continue; if (u.e === 1 && p >= u.t) { u.e = 2; some = true; w.ev.push({ t: "sumiu", x: u.x, y: u.y, o: u.p }); continue; }
    let quem = -1, perto = 1e9; for (let i = 0; i < w.j.length; i++) { const j = w.j[i]; if (!j.vivo || i === w.cfg.giga || j.n >= teto(w) || (u.e === 1 && i === u.o && p - j.briga < CALMA)) continue; const q = raioTurma(j.n) + (j.facil ? 46 : 30), d = (j.x - u.x) ** 2 + (j.y - u.y) ** 2; if (d < q * q && d < perto) { perto = d; quem = i; } }
    if (u.e === 1) { if (quem < 0) { u.c = Math.max(0, u.c - 1); continue; } if (++u.c < (quem === u.o ? SALVAR : PUXAR)) continue; } else if (quem < 0) continue; const meu = u.o === quem; entrar(w, u, quem); if (!meu) ganhar(w, quem, 1); // acabou a briga, dá para desgrudar os amigos; não vale ponto
  }
  if (some) w.u = w.u.filter((u) => u.e !== 2);
  for (let k = w.q.length - 1; k >= 0; k--) { const q = w.q[k]; for (let i = 0; i < w.j.length; i++) { const j = w.j[i]; if (!j.vivo || i === w.cfg.giga || (j.x - q.x) ** 2 + (j.y - q.y) ** 2 > (raioTurma(j.n) + 26) ** 2) continue; if (q.k === CORRE) j.cor = p + BONUS; else j.for = p + BONUS; w.q.splice(k, 1); w.ev.push({ t: "bonus", i, k: q.k, x: q.x, y: q.y }); break; } }
  if (p % 30 === 0 && soltos(w) < quantos(w)) ajudante(w); if (p % 90 === 0 && w.q.length < 2 + (w.cfg.n >> 1)) bonus(w);
  if (p % 10 === 0) for (const r of w.m.r) if (r.k >= 0 && w.cx[r.k] < 0 && p >= -w.cx[r.k] && !w.u.some((u) => Math.abs(u.x - r.x) < r.a + 40 && Math.abs(u.y - r.y) < r.b + 40) && !w.j.some((j) => Math.abs(j.x - r.x) < r.a + 40 && Math.abs(j.y - r.y) < r.b + 40)) w.cx[r.k] = VIDA_CAIXA;
}

/** O Gelecão: roda de geleca (o muro protege), pulo com aviso no chão e filhotes. */
function chefe(w) {
  const i = w.cfg.giga, g = donos[i].find((u) => u.k === GELECAO), J = w.j[i], p = w.passo; if (!g) return; const manso = w.cfg.manso, bravo = g.hp < vidaDoChefe(w.cfg) / 2, d = (manso ? 5 : 9) * (bravo ? 1.2 : 1);
  if (bravo && !w.raiva) { w.raiva = 1; w.ev.push({ t: "bravo" }); }
  let a = null, perto = 1e12; for (let k = 0; k < w.j.length; k++) { const j = w.j[k]; if (k === i || !j.vivo) continue; const q = (j.x - g.x) ** 2 + (j.y - g.y) ** 2; if (q < perto) { perto = q; a = j; } }
  if (g.t) { // no ar
    const f = g.t - p; if (f > 0) { g.x = ar(g.x + (w.alvo[0] - g.x) / f); g.y = ar(g.y + (w.alvo[1] - g.y) / f); } else { g.t = 0; w.alvo[2] = 0; w.golpe = p + (manso ? 46 : 32); w.ev.push({ t: "ploft", x: g.x, y: g.y }); for (const r of w.m.r) if (r.k >= 0 && w.cx[r.k] > 0 && (r.x - g.x) ** 2 + (r.y - g.y) ** 2 < 130 * 130) { w.cx[r.k] = -(p + CAIXA_VOLTA); w.ev.push({ t: "caixa", x: r.x, y: r.y }); } for (const u of w.u) if (!u.e && u.o >= 0 && u.o !== i && (u.x - g.x) ** 2 + (u.y - g.y) ** 2 < 125 * 125) sujar(w, u, d * 2.6, i); } }
  else {
    if (a) { const m = rumo(a.x - g.x, a.y - g.y), v = perto > 150 * 150 ? 2.6 : 0; g.a = m; g.x += CX[m] * v; g.y += SY[m] * v; sair(w, g, 62, true); g.x = ar(g.x); g.y = ar(g.y); }
    if (a && p >= w.golpe) { const q = w.conta++ % 3; w.golpe = p + Math.round((manso ? 52 : 38) * (bravo ? 0.75 : 1));
      if (q === 0) { const n = 12 + Math.min(8, w.cfg.n), giro = Math.floor(sorte(w) * 256); for (let k = 0; k < n; k++) { const m = (giro + Math.round((k * 256) / n)) & 255; w.b.push({ x: ar(g.x + CX[m] * 60), y: ar(g.y + SY[m] * 60), vx: ar(CX[m] * 9), vy: ar(SY[m] * 9), ox: g.x - 200, oy: g.y - 200, d, r: 13, fim: p + 46, o: i, k: GELECAO }); } w.ev.push({ t: "golpe", x: g.x, y: g.y }); }
      else if (q === 1) { w.alvo = [a.x, a.y, 1]; g.t = p + 26; w.ev.push({ t: "salto", x: a.x, y: a.y }); }
      else { for (let k = 0; k < Math.min(5, 2 + (w.cfg.n >> 1)) && J.n < 12; k++) { const m = (k * 51) & 255; novo(w, GOSMINHA, i, g.x + CX[m] * 70, g.y + SY[m] * 70); J.n++; } w.ev.push({ t: "filhos", x: g.x, y: g.y }); } }
  }
  J.x = g.x; J.y = g.y;
  if (!g.t) for (let k = 0; k < w.j.length; k++) { const j = w.j[k]; if (k === i || !j.vivo) continue; const q = 74 + raioTurma(j.n) * 0.8, dx = j.x - g.x, dy = j.y - g.y, z = dx * dx + dy * dy; if (z >= q * q) continue; const s = Math.sqrt(z) || 1, f = Math.min(12, q - s) / s; j.x += (dx || 1) * f; j.y += dy * f; sair(w, j, 20); j.x = ar(j.x); j.y = ar(j.y); } // ninguém fica dentro dele
  for (const u of donos[i]) if (u.k === GOSMINHA) { let m = null, q = 1e12; for (let k = 0; k < w.j.length; k++) { const j = w.j[k]; if (k === i || !j.vivo) continue; const z = (j.x - u.x) ** 2 + (j.y - u.y) ** 2; if (z < q) { q = z; m = j; } } if (m && q > 105 * 105) { const s = (rumo(m.x - u.x, m.y - u.y) + ((u.id * 37) % 40) - 20) & 255; u.x += CX[s] * 5; u.y += SY[s] * 5; sair(w, u, RU); u.x = ar(u.x); u.y = ar(u.y); } if (p >= u.rec) lancar(w, u, i, J); }
}

/** Um passo. vs: [[quem, código], ...] do passo. */
export function andar(w, vs) {
  w.ev = []; if (w.fim) return; w.passo++;
  if (vs) for (const [i, c] of vs) { const j = w.j[i]; if (c >= JOGA) jogarBonus(w, i, c - JOGA); else if (c >= FACIL) j.facil = c - FACIL; else if (j.vivo) j.mov = c; }
  arrumarGrade(w); turmas(w); pessoinhas(w); if (w.cfg.giga >= 0) chefe(w); gelecas(w); chao(w); if (valeDobro(w) && w.passo === w.cfg.dura - DOBRO) w.ev.push({ t: "dobro" });
}

// ---------- foto, cópia e conferência ----------
const SOLTOS = ["passo", "rng", "prox", "fim", "pontos", "cora", "golpe", "conta", "alvo", "raiva", "cx"], CJ = ["x", "y", "vx", "vy", "mov", "dir", "pts", "vivo", "volta", "prot", "cor", "for", "facil", "n", "grudou", "venceu", "puxou", "caiu", "topo", "seg", "sobra", "briga", "saiu"], CU = ["id", "x", "y", "k", "o", "l", "hp", "rec", "e", "t", "c", "a", "dano", "p"], CB = ["x", "y", "vx", "vy", "ox", "oy", "d", "r", "fim", "o", "k"], CQ = ["x", "y", "k"];
const chato = (l, c) => l.flatMap((o) => c.map((k) => o[k])), alto = (l, c) => { const r = []; for (let i = 0; i < l.length; i += c.length) { const o = {}; for (let k = 0; k < c.length; k++) o[c[k]] = l[i + k]; r.push(o); } return r; };
export const tirarFoto = (w) => JSON.stringify([SOLTOS.map((k) => w[k]), chato(w.j, CJ), chato(w.u, CU), chato(w.b, CB), chato(w.q, CQ)]);
export function daFoto(cfg, foto) { const m = cidade(cfg.semente, cfg.n), w = { cfg, m, L: m.L, ev: [] }, [s, j, u, b, q] = JSON.parse(foto); SOLTOS.forEach((k, i) => { w[k] = s[i]; }); w.j = alto(j, CJ.slice(0, j.length / cfg.n)); for (const o of w.j) o.saiu ??= 0; w.u = alto(u, CU); w.b = alto(b, CB); w.q = alto(q, CQ); return w; }
export const clonar = (w) => ({ ...w, pontos: [...w.pontos], alvo: [...w.alvo], cx: [...w.cx], ev: [], j: w.j.map((o) => ({ ...o })), u: w.u.map((o) => ({ ...o })), b: w.b.map((o) => ({ ...o })), q: w.q.map((o) => ({ ...o })) });
export function resumo(w) { let h = w.passo; const mais = (x) => { h = Math.imul(h ^ (x | 0), 0x01000193); h ^= h >>> 13; }; mais(w.rng); mais(w.u.length); mais(w.b.length); mais(w.q.length); for (const j of w.j) { mais(j.x * 64); mais(j.y * 64); mais(j.pts); mais(j.n); } for (const u of w.u) { mais(u.x * 64); mais(u.y * 64); mais(u.hp * 64); mais(u.o); } for (const b of w.b) mais(b.x * 64); return h >>> 0; }
