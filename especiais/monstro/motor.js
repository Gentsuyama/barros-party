// O motor do Monstrão na Cidade: passos fixos, sem relógio, sem Math.random, sem tela. A sala e cada aparelho rodam ESTE arquivo e chegam ao mesmo jogo:
// a cidade nasce de uma semente, e pela rede só passam os botões de cada um. Só soma, conta de vezes, divisão e raiz (o seno sai de uma tabela arredondada).
import { CIDADES } from "./cidades.js?v=4dcc2e86f7";
import { MONSTROS } from "./monstros.js?v=4dcc2e86f7";

export const PASSO = 50, SEG = 20, DIRS = 32, SOPRO = 64, JOGA = 1024; // JOGA + o número do prédio: quem saiu do mata-mata levanta um prédio caído; ms por passo; passos por segundo; botões: 0 parado, 1 a 32 a direção (1 é para o fundo da tela, segue o relógio), + 64 o sopro
const arr = (x) => Math.round(x * 4096) / 4096;
export const DX = [0], DZ = [0]; for (let i = 0; i < DIRS; i++) { DX.push(arr(Math.sin((i * 2 * Math.PI) / DIRS))); DZ.push(-arr(Math.cos((i * 2 * Math.PI) / DIRS))); }

/** O tamanho em cada nível (o primeiro é 1), quanto é preciso comer para chegar lá, e o soco. */
export const RAIOS = [1, 1.22, 1.46, 1.74, 2.05, 2.4, 2.78, 3.2, 3.65, 4.15], PRECISA = [0, 24, 70, 160, 320, 580, 960, 1500, 2250, 3300], SOCO = [10, 13, 17, 22, 28, 35, 43, 52, 62, 74];
/** O que se derruba: lado, andares, altura de cada andar, que tamanho pede, força de cada andar e quanto ele alimenta. */
export const TIPOS = [
  { w: 1.5, n: 1, h: 1.7, pede: 1, hp: 8, val: 2 }, { w: 3.2, n: 2, h: 1.5, pede: 1, hp: 14, val: 3 }, { w: 4.2, n: 3, h: 1.7, pede: 2, hp: 26, val: 5 },
  { w: 5, n: 5, h: 1.8, pede: 4, hp: 45, val: 8 }, { w: 6, n: 8, h: 1.9, pede: 6, hp: 70, val: 12 }, { w: 9, n: 9, h: 2.2, pede: 8, hp: 130, val: 25 },
];
export const BRIGA = 4, VIDA = 100, CHEIO = 100, CAIDO = 70, PROTEGE = 50, CORPO = 0.72; // tamanho para brigar; energia; fôlego cheio; passos fora; passos protegido ao voltar; quanto do raio encosta
export const PRESENTE = 8 * SEG, LIBERA = 55 * SEG; // de quanto em quanto tempo quem saiu levanta um prédio; quando, no mata-mata, a briga passa a valer em qualquer tamanho
const BATE = 8, CELA = 10, RENASCE = 45 * SEG; // passos entre socos; quadrado do índice; prédio de volta
/** Sem tempo, o jogo acaba quando a turma juntou estes blocos. Os prédios voltam, então sempre dá para chegar lá. */
export const metaDe = (n) => 1500 + 1050 * n;
export const CHEFE_R = 4.2, MIRA = 34;
export const nivelDe = (massa) => { let n = 1; while (n < PRECISA.length && massa >= PRECISA[n]) n++; return n; };
export const raioDe = (q) => RAIOS[q.nv - 1];
export const andaresDe = (t, hp) => Math.ceil(hp / TIPOS[t].hp);
export const cheioDe = (t) => TIPOS[t].hp * TIPOS[t].n;
const J = MONSTROS.map((m) => ({ vel: 1, soco: 1, ritmo: 1, braco: 1, casca: 1, folego: 1, firme: 1, pisa: 0, cresce: 1, ...m.jeito }));

function sorte(v, ate) { v.rng = (v.rng + 0x6d2b79f5) >>> 0; let t = v.rng; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) % ate; }

// ---------- a cidade ----------
const feitas = new Map();
/** Quantas quadras de lado: a cidade cresce com a turma. */
export const quadrasPara = (n) => (n > 8 ? 7 : 5);
export function gerar(cidade, semente, lado) {
  const chave = cidade + "/" + semente + "/" + lado, tem = feitas.get(chave); if (tem) return tem;
  const C = CIDADES[cidade], s = { rng: semente >>> 0 }, real = () => sorte(s, 65536) / 65536, Q = C.quadra, R = C.rua, meia = (lado * Q + (lado + 1) * R) / 2;
  const m = { cidade, lado, meia, t: [], x: [], z: [], c: [], quadras: [], total: 0 }, meio = (lado - 1) / 2;
  const poe = (t, x, z) => { m.t.push(t); m.x.push(arr(x)); m.z.push(arr(z)); m.c.push(sorte(s, 256)); };
  const pesado = (o) => { const l = Object.entries(o); let k = real() * l.reduce((q, e) => q + e[1], 0); for (const [n, p] of l) { k -= p; if (k < 0) return n; } return l[l.length - 1][0]; };
  const grade = (t, k, oco, falta, X, Z) => { const passo = (Q - TIPOS[t].w - 0.8) / (k - 1); for (let a = 0; a < k; a++) for (let b = 0; b < k; b++) { if (oco && a && b && a < k - 1 && b < k - 1) continue; const x = X - (passo * (k - 1)) / 2 + passo * a, z = Z - (passo * (k - 1)) / 2 + passo * b; if (real() < falta) { if (real() < 0.6) poe(0, x, z); continue; } poe(t, x, z); } };
  for (let i = 0; i < lado; i++) for (let j = 0; j < lado; j++) {
    const X = -meia + R + Q / 2 + i * (Q + R), Z = -meia + R + Q / 2 + j * (Q + R), anel = Math.max(Math.abs(i - meio), Math.abs(j - meio)), tipo = anel === 0 ? "marco" : pesado(C.aneis[Math.min(2, anel - 1 + (lado === 5 && anel === 2 && real() < 0.35 ? 1 : 0))]);
    m.quadras.push({ x: X, z: Z, tipo });
    if (tipo === "marco") { poe(5, X, Z); for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) poe(0, X + a * (Q / 2 - 1.2), Z + b * (Q / 2 - 1.2)); }
    else if (tipo === "torres") { grade(4, 2, false, 0.12, X, Z); poe(0, X, Z); }
    else if (tipo === "predios") { grade(3, 2, false, 0.08, X, Z); poe(0, X, Z); poe(0, X, Z - Q / 2 + 1.2); poe(0, X, Z + Q / 2 - 1.2); }
    else if (tipo === "lojas") grade(2, 3, true, 0.12, X, Z);
    else if (tipo === "casas") grade(1, 4, true, 0.16, X, Z);
    else for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) { const x = X + (a - 1) * (Q / 3) + (real() - 0.5) * 2, z = Z + (b - 1) * (Q / 3) + (real() - 0.5) * 2; poe(a === 1 && b === 1 ? 1 : 0, x, z); }
  }
  m.n = m.t.length; for (const t of m.t) m.total += TIPOS[t].val * TIPOS[t].n;
  m.k = Math.ceil((2 * meia) / CELA) + 1; m.celas = Array.from({ length: m.k * m.k }, () => []); for (let i = 0; i < m.n; i++) m.celas[cela(m, m.z[i]) * m.k + cela(m, m.x[i])].push(i);
  feitas.set(chave, m); if (feitas.size > 6) feitas.delete(feitas.keys().next().value); return m;
}
const cela = (m, x) => Math.max(0, Math.min(m.k - 1, Math.floor((x + m.meia) / CELA)));
/** Chama `f(i, dx, dz, d2)` para cada prédio de pé com a parede a até `raio` de (x, z); dx, dz vão até o ponto mais perto. Achou o que queria? `f` devolve true. */
export function porPerto(v, x, z, raio, f) {
  const m = v.mapa, R = raio + 4.5, x1 = cela(m, x + R), z1 = cela(m, z + R), r2 = raio * raio;
  for (let b = cela(m, z - R); b <= z1; b++) for (let a = cela(m, x - R); a <= x1; a++) for (const i of m.celas[b * m.k + a]) {
    if (v.hp[i] <= 0) continue; const h = TIPOS[m.t[i]].w / 2, px = Math.max(m.x[i] - h, Math.min(m.x[i] + h, x)), pz = Math.max(m.z[i] - h, Math.min(m.z[i] + h, z)), dx = px - x, dz = pz - z, d = dx * dx + dz * dz; if (d < r2 && f(i, dx, dz, d)) return;
  }
}

// ---------- a partida ----------
/** cfg: cidade, semente, lado, mons (o monstrão de cada um), facil, juntos, dura (passos; 0 = sem tempo), lugar. */
export function criar(cfg) {
  const n = cfg.mons.length, v = { cfg, mapa: gerar(cfg.cidade, cfg.semente, cfg.lado), passo: 0, rng: cfg.semente >>> 0, hp: null, volta: null, caido: 0, fim: 0, b: null, ev: [], j: [] }, m = v.mapa;
  v.hp = m.t.map(cheioDe); v.volta = m.t.map(() => 0);
  for (let i = 0; i < n; i++) { // na rua de fora, em volta da cidade
    const k = (cfg.lugar[i] + 0.5) / n, L = m.meia - CIDADES[cfg.cidade].rua / 2, d = k * 8 * L, lado = Math.floor(d / (2 * L)), p = d - lado * 2 * L - L, [x, z] = [[p, -L], [L, p], [-p, L], [-L, -p]][lado];
    v.j.push({ x: arr(x), z: arr(z), vx: 0, vz: 0, c: 0, dir: ((Math.floor(k * DIRS) + 12) % DIRS) + 1, massa: 0, nv: 1, pontos: 0, vida: VIDA, folego: 40, sopra: 0, soco: 0, vivo: 1, volta: 0, prot: 60, arde: 0, bolha: 0, gelo: 0, lento: 0, levou: -99, por: -1, tromba: 0, ko: 0, caiu: 0, derr: 0, saiu: 0 });
  }
  if (cfg.juntos) { const max = Math.round((cfg.forca ?? 1) * (3400 + 4700 * n)); v.b = { x: 0, z: arr(-(CIDADES[cfg.cidade].quadra + CIDADES[cfg.cidade].rua) / 2), dir: 17, hp: max, max, em: 0, ate: 8 * SEG, ax: 0, az: 0, alvo: -1 }; }
  return v;
}
const facil = (v, i) => !!v.cfg.facil[i];
/** cfg.renasce false é o mata-mata: desmontou, saiu. Nele a briga começa no tamanho 4, como sempre, e depois de um tempo vale para todos: ninguém se salva ficando pequeno. */
export const mataMata = (v) => v.cfg.renasce === false;
export const brigaEm = (v) => (mataMata(v) && v.passo >= LIBERA ? 1 : BRIGA);
/** Sobrou um só: a partida está ganha, e fogo perdido não desmonta mais ninguém. */
export const sobrou = (v) => mataMata(v) && v.j.filter((q) => q.vivo).length < 2;
/** Ninguém em cima do terreno deste prédio caído? */
function terrenoLivre(v, o) { const m = v.mapa, h = TIPOS[m.t[o]].w / 2 + 1; for (const q of v.b ? [...v.j, v.b] : v.j) { if (q.saiu) continue; const R = h + (q.nv ? raioDe(q) : CHEFE_R); if (Math.abs(q.x - m.x[o]) < R && Math.abs(q.z - m.z[o]) < R) return false; } return true; }
function erguer(v, o) { v.volta[o] = 0; v.hp[o] = cheioDe(v.mapa.t[o]); v.ev.push({ t: "nasce", o }); }
/** O prédio caído mais perto de um ponto, até 9 de distância, ou -1. */
export function caidoPerto(v, x, z) { const m = v.mapa; let bom = -1, d = 81; for (let o = 0; o < m.n; o++) if (v.hp[o] <= 0) { const q = (m.x[o] - x) * (m.x[o] - x) + (m.z[o] - z) * (m.z[o] - z); if (q < d && terrenoLivre(v, o)) { d = q; bom = o; } } return bom; }
function levantar(v, i, o) { const q = v.j[i]; if (!q.saiu || v.passo < q.volta || !(v.hp[o] <= 0) || !terrenoLivre(v, o)) return; q.volta = v.passo + PRESENTE; erguer(v, o); v.ev.push({ t: "ergueu", i, o }); }
const curar = (q, k) => { q.vida = Math.min(VIDA, q.vida + k); };
/** Freio: quem está para trás cresce mais depressa. Os pontos não mudam. */
function engordar(v, i, k) {
  const q = v.j[i]; let maior = 1; for (const o of v.j) if (o.nv > maior) maior = o.nv;
  q.massa += k * J[v.cfg.mons[i]].cresce * (1 + Math.min(4, maior - q.nv) * 0.4) * (facil(v, i) ? 1.2 : 1); q.massa = Math.round(q.massa * 16) / 16;
  const n = nivelDe(q.massa); if (n > q.nv) { q.nv = n; curar(q, 25); v.ev.push({ t: "cresce", i, n }); }
}
/** Tira força de um prédio. `i` -1: foi o robozão, ninguém ganha. */
function machucar(v, o, dano, i) {
  const t = v.mapa.t[o], T = TIPOS[t], era = andaresDe(t, v.hp[o]); v.hp[o] = Math.max(0, Math.round((v.hp[o] - dano) * 16) / 16); const foi = era - andaresDe(t, v.hp[o]); if (!foi) return;
  v.caido += foi * T.val; v.ev.push({ t: "andar", i, o, foi, resta: era - foi });
  if (i >= 0) { const q = v.j[i]; q.pontos += foi * T.val; curar(q, foi); engordar(v, i, foi * T.val); }
  if (v.hp[o] <= 0) { v.volta[o] = v.passo + (t < 3 ? RENASCE * 0.6 : RENASCE) + (o % 7) * SEG; if (i >= 0) v.j[i].derr++; v.ev.push({ t: "caiu", i, o }); }
}
function empurrar(v, i, dx, dz, k) { const q = v.j[i], d = Math.sqrt(dx * dx + dz * dz) || 1; k *= J[v.cfg.mons[i]].firme; q.vx += (dx / d) * k; q.vz += (dz / d) * k; }
/** Dano num monstrão. `de` -1: o robozão. */
function doer(v, i, dano, de) {
  const q = v.j[i]; if (!q.vivo || v.passo < q.prot || sobrou(v)) return; q.vida = Math.round((q.vida - dano * J[v.cfg.mons[i]].casca * (facil(v, i) ? 0.55 : 1)) * 16) / 16; q.levou = v.passo; q.por = de;
  if (q.vida > 0) return;
  q.vivo = 0; q.volta = v.passo + CAIDO; q.caiu++; q.sopra = 0; q.arde = q.bolha = q.gelo = q.lento = 0; const era = q.massa; if (mataMata(v)) { q.saiu = v.passo; q.volta = v.passo + 2 * SEG; } // não volta; `volta` passa a ser quando ele pode levantar o próximo prédio
  else q.massa = Math.round(q.massa * (facil(v, i) ? 0.88 : 0.75)); q.nv = nivelDe(q.massa);
  let g = 0; if (de >= 0) { const o = v.j[de]; g = 12 + Math.floor(era * 0.08); o.ko++; o.pontos += g; curar(o, 30); engordar(v, de, g); } v.ev.push({ t: "ko", i, de, g });
}
const podeBrigar = (v, i, k) => i !== k && !v.cfg.juntos && v.j[k].vivo && v.j[i].nv >= brigaEm(v) && v.j[k].nv >= brigaEm(v) && v.passo >= v.j[k].prot;
const forcaEm = (a, b) => Math.max(0.6, Math.min(1.5, 1 + (a.nv - b.nv) * 0.12));

function voltar(v, i) {
  const q = v.j[i], m = v.mapa, passo = CIDADES[m.cidade].quadra + CIDADES[m.cidade].rua; let bom = -1, bx = 0, bz = 0;
  for (let k = 0; k < 8; k++) { const x = -m.meia + CIDADES[m.cidade].rua / 2 + sorte(v, m.lado + 1) * passo, z = -m.meia + CIDADES[m.cidade].rua / 2 + sorte(v, m.lado + 1) * passo; let perto = 1e9; for (const o of v.b ? [...v.j, v.b] : v.j) if (o !== q && (o.vivo ?? 1)) { const d = (o.x - x) * (o.x - x) + (o.z - z) * (o.z - z); if (d < perto) perto = d; } if (perto > bom) { bom = perto; bx = x; bz = z; } }
  q.x = arr(bx); q.z = arr(bz); q.vx = q.vz = 0; q.vivo = 1; q.vida = VIDA; q.folego = Math.max(q.folego, 50); q.prot = v.passo + PROTEGE; v.ev.push({ t: "volta", i });
}

function mover(v, i) {
  const q = v.j[i], s = v.passo, k = J[v.cfg.mons[i]], d = q.c & 63, r = raioDe(q), m = v.mapa, solto = s >= q.gelo; if (d && solto) q.dir = d;
  const vel = (0.37 + 0.012 * q.nv) * k.vel * (s < q.lento ? 0.5 : 1) * (s < q.bolha ? 0.4 : 1) * (s < q.sopra ? 0.55 : 1), a = q.vx * q.vx + q.vz * q.vz > 0.5 ? 0.12 : 0.36; // empurrado: custa mais a mandar em si
  q.vx = arr(q.vx + ((solto ? DX[d] * vel : 0) - q.vx) * a); q.vz = arr(q.vz + ((solto ? DZ[d] * vel : 0) - q.vz) * a); q.x = arr(q.x + q.vx); q.z = arr(q.z + q.vz);
  const R = r * CORPO; let pisou = null;
  porPerto(v, q.x, q.z, R, (o, dx, dz, d2) => {
    const T = TIPOS[m.t[o]]; if (T.pede + 2 - k.pisa <= q.nv) { (pisou ??= []).push(o); return; } // coisa miúda: pisa e segue
    if (d2 > 1e-6) { const l = Math.sqrt(d2), f = (R - l) / l; q.x -= dx * f; q.z -= dz * f; } else { const h = T.w / 2 + R, ex = q.x - m.x[o], ez = q.z - m.z[o]; if (Math.abs(ex) > Math.abs(ez)) q.x = m.x[o] + (ex < 0 ? -h : h); else q.z = m.z[o] + (ez < 0 ? -h : h); }
  });
  if (pisou) for (const o of pisou) machucar(v, o, 1e6, i);
  const L = m.meia - R; q.x = arr(Math.max(-L, Math.min(L, q.x))); q.z = arr(Math.max(-L, Math.min(L, q.z)));
}
function socar(v, i) {
  const q = v.j[i], s = v.passo, k = J[v.cfg.mons[i]], r = raioDe(q), fx = DX[q.dir], fz = DZ[q.dir], alc = r * CORPO + (0.55 + r * 0.42) * k.braco; if (s < q.soco || s < q.gelo || s < q.bolha || s < q.sopra) return;
  let alvo = -1, perto = 1e9; for (let o = 0; o < v.j.length; o++) if (podeBrigar(v, i, o)) { const p = v.j[o], dx = p.x - q.x, dz = p.z - q.z, d = Math.sqrt(dx * dx + dz * dz), e = d - raioDe(p) * CORPO; if (e < alc && dx * fx + dz * fz > d * 0.35 && e < perto) { perto = e; alvo = o; } }
  const pausa = Math.round(BATE * k.ritmo);
  if (alvo >= 0) { const p = v.j[alvo]; q.soco = s + pausa; q.folego = Math.min(CHEIO, q.folego + 4 * k.folego); v.ev.push({ t: "soco", i, j: alvo, x: p.x, z: p.z }); empurrar(v, alvo, p.x - q.x, p.z - q.z, 0.3); return doer(v, alvo, 6.5 * k.soco * forcaEm(q, p), i); }
  if (v.b && v.b.hp > 0) { const dx = v.b.x - q.x, dz = v.b.z - q.z, d = Math.sqrt(dx * dx + dz * dz); if (d - CHEFE_R < alc && dx * fx + dz * fz > d * 0.3) { q.soco = s + pausa; q.folego = Math.min(CHEIO, q.folego + 4 * k.folego); v.ev.push({ t: "soco", i, j: -2, x: q.x + (dx * alc) / d, z: q.z + (dz * alc) / d }); return noChefe(v, i, SOCO[q.nv - 1] * k.soco); } }
  let pode = -1, dp = 1e9, naoPode = -1, dn = 1e9, px = 0, pz = 0; // o que dá para quebrar tem a vez
  porPerto(v, q.x, q.z, alc, (o, dx, dz, d2) => { const d = Math.sqrt(d2); if (d > 0.01 && dx * fx + dz * fz < d * 0.35) return; if (TIPOS[v.mapa.t[o]].pede <= q.nv) { if (d < dp) { dp = d; pode = o; px = q.x + dx; pz = q.z + dz; } } else if (d < dn) { dn = d; naoPode = o; } });
  if (pode >= 0) { q.soco = s + pausa; q.folego = Math.min(CHEIO, q.folego + 5 * k.folego); v.ev.push({ t: "soco", i, o: pode, x: px, z: pz }); machucar(v, pode, SOCO[q.nv - 1] * k.soco * (facil(v, i) ? 1.2 : 1), i); }
  else if (naoPode >= 0 && dn < r * CORPO + 0.3 && q.c & 63) { q.soco = s + 14; v.ev.push({ t: "boing", i, o: naoPode, n: TIPOS[v.mapa.t[naoPode]].pede }); }
}
/** Alguém dentro do leque do sopro? dx, dz: do monstrão até lá. */
const noLeque = (q, S, dx, dz, r) => { const d = Math.sqrt(dx * dx + dz * dz); return d < r * (S.longe + CORPO) && (S.abre < 0 || d < r * 0.9 || dx * DX[q.dir] + dz * DZ[q.dir] > d * S.abre); };
export const soproDe = (v, i) => MONSTROS[v.cfg.mons[i]].sopro;
/** O sopro alcança um tamanho a mais que o soco: serve para derrubar o que a mão ainda não derruba. */
function soprar(v, i) {
  const q = v.j[i], S = soproDe(v, i), s = v.passo, r = raioDe(q); if ((q.sopra - s) % 4) return; const f = SOCO[q.nv - 1] * S.forca, foi = [];
  porPerto(v, q.x, q.z, r * (S.longe + CORPO), (o, dx, dz) => { if (TIPOS[v.mapa.t[o]].pede <= q.nv + 1 && noLeque(q, S, dx, dz, r)) foi.push(o); }); for (const o of foi) machucar(v, o, f, i);
  if (v.b && v.b.hp > 0) { const dx = v.b.x - q.x, dz = v.b.z - q.z, d = Math.sqrt(dx * dx + dz * dz) || 1, g = Math.max(0, d - CHEFE_R) / d; if (noLeque(q, S, dx * g, dz * g, r)) noChefe(v, i, f * 1.3); }
  for (let o = 0; o < v.j.length; o++) if (podeBrigar(v, i, o)) {
    const p = v.j[o], dx = p.x - q.x, dz = p.z - q.z; if (!noLeque(q, S, dx, dz, r)) continue; const F = S.faz; // o efeito não se renova enquanto dura: ninguém fica preso para sempre
    if (F === "arde") p.arde = s + 40; else if (F === "bolha" && s >= p.bolha + 60) p.bolha = s + 30; else if (F === "gelo" && s >= p.gelo + 60) p.gelo = s + 22; else if (F === "lento") p.lento = s + 50; else if (F === "cura") curar(q, 4); if (F === "arde") p.por = i;
    empurrar(v, o, dx, dz, F === "empurra" ? 0.42 : F === "escorrega" ? 0.55 : 0.1); v.ev.push({ t: "soprou", i, j: o }); doer(v, o, 5 * forcaEm(q, p) * S.forca, i);
  }
}

// ---------- o robozão (Todos juntos) ----------
function noChefe(v, i, dano) { const b = v.b, q = v.j[i]; if (q.nv < BRIGA) dano *= 0.35; dano = Math.min(b.hp, Math.round(dano)); b.hp -= dano; q.pontos += Math.max(1, Math.round(dano / 8)); engordar(v, i, dano / 14); v.ev.push({ t: "lata", i, dano }); if (b.hp <= 0) { v.fim = v.passo; v.ev.push({ t: "chefeCaiu", i }); } }
/** Anda até alguém, mostra onde vai bater (círculo no chão) e só depois bate. em: 0 andando, 1 mirando o pulo, 2 enchendo o vapor. */
function chefe(v) {
  const b = v.b, s = v.passo, bravo = b.hp < b.max / 2;
  if (b.em === 0) {
    let a = v.j[b.alvo]; if (!a?.vivo || s % 40 === 0) { let perto = 1e9; b.alvo = -1; for (let i = 0; i < v.j.length; i++) { const q = v.j[i]; if (!q.vivo) continue; const d = (q.x - b.x) * (q.x - b.x) + (q.z - b.z) * (q.z - b.z); if (d < perto) { perto = d; b.alvo = i; } } a = v.j[b.alvo]; }
    if (a) { const dx = a.x - b.x, dz = a.z - b.z, d = Math.sqrt(dx * dx + dz * dz); let bom = -2; for (let k = 1; k <= DIRS; k++) { const e = dx * DX[k] + dz * DZ[k]; if (e > bom || bom === -2) { bom = e; b.dir = k; } } if (d > CHEFE_R + 0.5) { const p = bravo ? 0.19 : 0.14; b.x = arr(b.x + (dx / d) * p); b.z = arr(b.z + (dz / d) * p); } }
    if (s >= b.ate && a) { b.em = sorte(v, 100) < 60 ? 1 : 2; b.ate = s + MIRA; const dx = a.x - b.x, dz = a.z - b.z, d = Math.sqrt(dx * dx + dz * dz) || 1, k = Math.min(1, 20 / d); b.ax = arr(b.em === 1 ? b.x + dx * k : b.x); b.az = arr(b.em === 1 ? b.z + dz * k : b.z); v.ev.push({ t: "mira", em: b.em }); }
  } else if (s >= b.ate) {
    const R = raioGolpe(b); b.x = b.ax; b.z = b.az; for (let i = 0; i < v.j.length; i++) { const q = v.j[i], dx = q.x - b.x, dz = q.z - b.z; if (q.vivo && dx * dx + dz * dz < (R + raioDe(q) * 0.4) * (R + raioDe(q) * 0.4)) { empurrar(v, i, dx, dz, 1.1); doer(v, i, 38, -1); } }
    v.ev.push({ t: "golpe", em: b.em, x: b.x, z: b.z }); b.em = 0; b.ate = s + (bravo ? 55 : 85);
  }
  const cai = []; porPerto(v, b.x, b.z, CHEFE_R * 0.7, (o) => { cai.push(o); }); for (const o of cai) machucar(v, o, 1e6, -1);
  for (let i = 0; i < v.j.length; i++) { const q = v.j[i], R = CHEFE_R * 0.9 + raioDe(q) * CORPO, dx = q.x - b.x, dz = q.z - b.z, d2 = dx * dx + dz * dz; if (q.vivo && b.em !== 1 && d2 < R * R) { const d = Math.sqrt(d2) || 1, L = v.mapa.meia - raioDe(q) * CORPO; q.x = arr(Math.max(-L, Math.min(L, b.x + (dx / d) * R))); q.z = arr(Math.max(-L, Math.min(L, b.z + (dz / d) * R))); } }
}
export const raioGolpe = (b) => (b.em === 2 ? 10.5 : 7);

/** Um passo. `botoes`: [[quem, código], ...] que mudaram. */
export function andar(v, botoes) {
  v.ev = []; if (v.fim) { v.passo++; return v; } const s = ++v.passo, n = v.j.length, m = v.mapa;
  if (botoes) for (const [i, c] of botoes) if (v.j[i]) { if (c >= JOGA) levantar(v, i, c - JOGA); else v.j[i].c = c; }
  for (let i = 0; i < n; i++) {
    const q = v.j[i]; if (!q.vivo) { if (!q.saiu && s >= q.volta) voltar(v, i); else continue; }
    // no Fácil o sopro sai sozinho assim que enche e há em quem bater
    if ((q.c & SOPRO || (facil(v, i) && s < q.soco)) && q.folego >= CHEIO && s >= q.sopra && s >= q.gelo && s >= q.bolha) { q.folego = 0; q.sopra = s + soproDe(v, i).dura; v.ev.push({ t: "sopro", i }); }
    mover(v, i); if (s < q.arde && s % 10 === 0) { const de = v.j[q.por] ? q.por : -1; doer(v, i, 3, de); }
    if (s - q.levou > 80 && s % (mataMata(v) && s > 110 * SEG ? 40 : 4) === 0) curar(q, 1); /* no fim do mata-mata a energia volta bem devagar: a briga sempre se decide */ if (s % 5 === 0 && s >= q.sopra) q.folego = Math.min(CHEIO, q.folego + 0.5);
  }
  for (let k = 0; k < n; k++) { const i = (k + s) % n, q = v.j[i]; if (!q.vivo) continue; if (s < q.sopra) soprar(v, i); else socar(v, i); } // dois no mesmo passo: a vez de bater roda
  for (let i = 0; i < n; i++) for (let k = i + 1; k < n; k++) {
    const a = v.j[i], b = v.j[k]; if (!a.vivo || !b.vivo) continue; const R = (raioDe(a) + raioDe(b)) * CORPO, dx = b.x - a.x, dz = b.z - a.z, d2 = dx * dx + dz * dz; if (d2 >= R * R) continue;
    const d = Math.sqrt(d2) || 1, f = R - d, ma = raioDe(a) * raioDe(a), mb = raioDe(b) * raioDe(b), ka = mb / (ma + mb), ux = d2 ? dx / d : 1, uz = dz / d; a.x = arr(a.x - ux * f * ka); a.z = arr(a.z - uz * f * ka); b.x = arr(b.x + ux * f * (1 - ka)); b.z = arr(b.z + uz * f * (1 - ka));
    if (s < a.tromba || s < b.tromba) continue; const bate = (a.vx - b.vx) * ux + (a.vz - b.vz) * uz; if (bate < 0.25) continue; // trombada: o maior aguenta mais
    a.tromba = b.tromba = s + 20; empurrar(v, i, -ux, -uz, 1.1 * ka); empurrar(v, k, ux, uz, 1.1 * (1 - ka)); v.ev.push({ t: "tromba", i, j: k, x: (a.x + b.x) / 2, z: (a.z + b.z) / 2 });
    if (podeBrigar(v, i, k) && s >= a.prot) { const A = 14 * ka, B = 14 * (1 - ka); doer(v, k, B, i); if (a.vivo) doer(v, i, A, k); }
  }
  if (v.b && v.b.hp > 0) chefe(v);
  if (s % 10 === 0) for (let o = 0; o < m.n; o++) if (v.volta[o] && s >= v.volta[o] && terrenoLivre(v, o)) erguer(v, o); // o prédio volta quando não há ninguém em cima
  if (!v.fim && (v.cfg.dura ? s >= v.cfg.dura : !v.b && !mataMata(v) && v.caido >= metaDe(n))) v.fim = s;
  if (v.fim) v.ev.push({ t: "fim" });
  return v;
}
/** Quanto falta para a meta do jogo sem tempo, de 0 a 100. */
export const quanto = (v) => Math.min(100, Math.floor((v.caido * 100) / metaDe(v.j.length)));
export const clonar = (v) => ({ ...v, hp: v.hp.slice(), volta: v.volta.slice(), ev: [], b: v.b && { ...v.b }, j: v.j.map((q) => ({ ...q })) });

// ---------- a foto: o jogo num texto curto ----------
const CAMPOS = ["x", "z", "vx", "vz", "c", "dir", "massa", "nv", "pontos", "vida", "folego", "sopra", "soco", "vivo", "volta", "prot", "arde", "bolha", "gelo", "lento", "levou", "por", "tromba", "ko", "caiu", "derr", "saiu"], DO_B = ["x", "z", "dir", "hp", "max", "em", "ate", "ax", "az", "alvo"];
export function tirarFoto(v) { const p = []; let era = 0; for (let o = 0; o < v.mapa.n; o++) if (v.hp[o] !== cheioDe(v.mapa.t[o])) { p.push(o - era, v.hp[o], v.volta[o]); era = o; } return JSON.stringify([v.passo, v.rng, v.caido, v.fim, p, v.j.map((q) => CAMPOS.map((k) => q[k])), v.b && DO_B.map((k) => v.b[k])]); }
export function daFoto(cfg, foto) {
  const [passo, rng, caido, fim, p, js, b] = JSON.parse(foto), v = criar(cfg); Object.assign(v, { passo, rng, caido, fim, j: js.map((a) => Object.fromEntries(CAMPOS.map((k, i) => [k, a[i] ?? 0]))), b: b && Object.fromEntries(DO_B.map((k, i) => [k, b[i]])) });
  let o = 0; for (let i = 0; i < p.length; i += 3) { o += p[i]; v.hp[o] = p[i + 1]; v.volta[o] = p[i + 2]; } return v;
}
/** Um número que resume tudo: se o do aparelho difere do da sala, ele pede a foto de novo. */
export function resumo(v) {
  let h = v.passo ^ v.rng; const mais = (x) => { h = Math.imul(h ^ x, 0x01000193); }; for (let o = 0; o < v.mapa.n; o++) { mais(v.hp[o] * 16); mais(v.volta[o]); } mais(v.caido);
  for (const q of v.j) for (const k of CAMPOS) mais(Math.round(q[k] * 4096)); if (v.b) for (const k of DO_B) mais(Math.round(v.b[k] * 4096)); return h >>> 0;
}
