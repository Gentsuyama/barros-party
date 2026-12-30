// O motor do labirinto de bombas (jogo 62). Conta inteira, sem sorteio solto: a sala e todos os aparelhos fazem os mesmos passos e chegam ao mesmo jogo.
// A sala manda só os comandos [passo, quem, código]. Código: 0 a 24 = direção principal + 5 x a reserva (0 parado, 1 cima, 2 direita, 3 baixo, 4 esquerda), 25 = bomba, 26 = especial.
import { AVENTURA, FASES, planta, saidas } from "./fases.js?v=f77ef1637f";

export const PASSO = 50, U = 240, M = U / 2, PAVIO = 50, FOGO = 9, CODIGOS = 27, BOMBA = 25, ESPECIAL = 26;
export const DX = [0, 0, 1, 0, -1], DY = [0, -1, 0, 1, 0], OPOSTO = [0, 3, 4, 1, 2];
export const NATUREZA = 1 << 12; // fogo que não é de ninguém: meteoro, chefão
export const CONFETE = 1 << 13; // de quem está na borda: só deixa tonto
export const VOLTA = 60, RENASCE = 130; // na partida com vidas: passos fora até voltar, e de quanto em quanto nascem blocos novos
export const AVISO = 24; // passos entre a sombra e a queda (aperto, neve, meteoro)
/** Bônus: 1 bomba, 2 alcance, 3 velocidade, 4 chute, 5 luva (jogar), 6 fantasma (atravessar), 7 controle, 8 escudo, 9 azar, 10 pedra do tesouro. */
export const BONUS = { 1: "Mais uma bomba", 2: "Mais alcance", 3: "Mais rápido", 4: "Chute", 5: "Luva: jogue a bomba", 6: "Atravessa blocos", 7: "Controle remoto", 8: "Escudo", 9: "Azar", 10: "Pedra preciosa" };
/** Azares: 1 pés trocados, 2 soluço, 3 tartaruga, 4 foguete, 5 bombinha, 6 troca-troca. */
export const AZARES = { 1: "Pés trocados!", 2: "Soluço de bomba!", 3: "Virou tartaruga!", 4: "Foguete no pé!", 5: "Bombinha fraca!", 6: "Troca de lugar!" };
const SORTE = [[1, 24], [2, 24], [3, 17], [4, 8], [5, 6], [6, 3], [7, 4], [8, 6], [9, 8]], TOTAL = SORTE.reduce((t, x) => t + x[1], 0);

/** Sorteio sem memória: a mesma pergunta tem sempre a mesma resposta, até na previsão do aparelho. */
export function acaso(a, b, c) { let h = Math.imul(a ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(b + 0x3c6ef372, 0xc2b2ae35) ^ Math.imul(c + 0x1b873593, 0x27d4eb2f); h ^= h >>> 15; h = Math.imul(h, 0x2c1b3c6d); h ^= h >>> 12; h = Math.imul(h, 0x297a2d39); return (h ^ (h >>> 15)) >>> 0; }
const sorte = (v, sal) => acaso(v.c.semente, v.passo, sal);

// ---------- a planta ----------
const mapas = new WeakMap();
export function mapa(c) {
  let m = mapas.get(c); if (m) return m;
  const { n, chao, base } = planta(c.f, c.n, !!c.chefe), F = c.chefe ? { nome: FASES[c.f].nome, tema: FASES[c.f].tema } : FASES[c.f];
  const tem = new Set(chao), trilhos = []; for (let y = 0; y < n; y++) if (chao[y * n] === "T") trilhos.push(y);
  const aberta = (x, y) => (x < 0 || y < 0 || x >= n || y >= n ? 0 : 1);
  // A ordem em que as paredes fecham: de fora para dentro, começando num canto sorteado e para um lado sorteado.
  const aperto = [], g = acaso(c.semente, 7, 7) % 4, esp = acaso(c.semente, 8, 8) & 1;
  for (let a = 0; a <= (n - 1) / 2; a++) { const l = n - 1 - 2 * a, anel = []; if (!l) anel.push([a, a]); else for (let k = 0; k < 4 * l; k++) { const s = (k / l) | 0, r = k % l; anel.push(s === 0 ? [a + r, a] : s === 1 ? [a + l, a + r] : s === 2 ? [a + l - r, a + l] : [a, a + l - r]); } for (let [x, y] of anel) { for (let k = 0; k < g; k++) [x, y] = [n - 1 - y, x]; if (esp) [x, y] = [y, x]; if (chao[y * n + x] !== "#") aperto.push(y * n + x); } }
  m = { n, chao, base, F, tem, trilhos, aperto, ritmo: Math.max(3, Math.round(800 / aperto.length)), saidas: saidas(n, c.lados.length), dentro: aberta };
  mapas.set(c, m); return m;
}
export const casa = (v, p) => ((p.y / U) | 0) * v.m.n + ((p.x / U) | 0);
/** Portas que se revezam: D e E nunca estão abertas juntas. */
export const fechada = (l, passo) => (l === "D" ? ((passo / 120) | 0) % 2 === 0 : l === "E" ? ((passo / 120) | 0) % 2 === 1 : false);
export const mareAlta = (passo) => passo % 300 >= 200;
/** Jato: 0 quieto, 1 avisando, 2 soltando. Metade solta de cada vez. */
export const jato = (m, c, passo) => { const t = (passo + ((((c % m.n) + ((c / m.n) | 0)) >> 1) & 1) * 80) % 160; return t >= 144 ? 2 : t >= 120 ? 1 : 0; };
/** Trem do trilho k: { avisa, de, ate (casas ocupadas; de > ate = nenhuma), lado }. */
export function trem(m, k, passo) {
  const p = passo + k * 130, t = p % 260, lado = (((p / 260) | 0) + k) & 1, cabeca = ((t - 200) * 150) / U;
  const de = Math.max(0, Math.floor(cabeca - 4)), ate = Math.min(m.n - 1, Math.floor(cabeca)); // andando para a direita; do outro lado, espelha
  return { avisa: t >= 160 && t < 200, corre: t >= 200 && de < m.n, cabeca, lado, de: t < 200 ? 1 : lado ? m.n - 1 - ate : de, ate: t < 200 ? 0 : lado ? m.n - 1 - de : ate };
}
const DIR_ESTEIRA = { "^": 1, ">": 2, v: 3, "<": 4 };
export function esteira(v, c) { const d = DIR_ESTEIRA[v.m.chao[c]]; return !d ? 0 : v.m.F.inverte && ((v.passo / v.m.F.inverte) | 0) & 1 ? OPOSTO[d] : d; }
/** O trem, o jato e a maré numa casa: machuca agora? */
export function machuca(v, c, passo = v.passo) {
  const l = v.m.chao[c]; if (l === "J") return jato(v.m, c, passo) === 2;
  if (l === "T") { const y = (c / v.m.n) | 0, k = v.m.trilhos.indexOf(y); if (k < 0) return false; const t = trem(v.m, k, passo), x = c % v.m.n; return x >= t.de && x <= t.ate; }
  return false;
}

// ---------- o estado ----------
// b: 0 livre, 1 bloco, 2 parede do aperto, 3 buraco, 4 bloco duro. it: bônus à vista. fa/fq: fogo até que passo, e de quem (um bit por pessoa). g: rachado. bu: buraco até.
const CP = ["x", "y", "d", "e", "olha", "and", "quando", "vivo", "bombas", "alc", "vel", "chute", "luva", "passa", "ctrl", "escudo", "azar", "azarAte", "prot", "voo", "gemas", "volta", "voltou", "r", "espera", "por", "abates", "quem", "caiu", "blocos", "tarde", "vidas"];
const novoP = (x, y) => ({ x, y, d: 0, e: 0, olha: 3, and: 0, quando: 0, vivo: 1, bombas: 1, alc: 2, vel: 0, chute: 0, luva: 0, passa: 0, ctrl: 0, escudo: 0, azar: 0, azarAte: 0, prot: 0, voo: null, gemas: 0, volta: 0, voltou: 0, r: 0, espera: 0, por: -1, abates: 0, quem: -1, caiu: 0, blocos: 0, tarde: 0, vidas: 1 });
/** c: { f, n, lados, vagas, modo, semente, facil, bonus, volta, limite, meta, chefe, av, vidas (1 se faltar) } */
export function criar(c) {
  const m = mapa(c), n = m.n, F = m.F, n2 = n * n, v = { c, m, passo: 0, b: Array(n2).fill(0), it: Array(n2).fill(0), fa: Array(n2).fill(0), fq: Array(n2).fill(0), g: Array(n2).fill(0), bu: Array(n2).fill(0), p: [], bo: [], mo: [], qu: [], nb: 0, aperto: 0, calmo: 0, quente: 0, acaba: 0, fim: null, cor: 0, ev: [] };
  const ocupa = new Set(); for (const i of c.vagas) { const [x, y] = m.saidas[i]; for (let d = 0; d < 5; d++) if (m.dentro(x + DX[d], y + DY[d])) ocupa.add((y + DY[d]) * n + x + DX[d]); }
  const cheio = c.modo === "aventura" ? (c.chefe ? 0.22 : 0.5) : 0.74;
  for (let k = 0; k < n2; k++) { const l = m.chao[k]; if (l === "=") { if (!ocupa.has(k)) v.b[k] = 4; } else if (!ocupa.has(k) && (l === "+" || (".~mwc".includes(l) && acaso(c.semente, m.base[k], 1) % 1000 < cheio * 1000))) v.b[k] = 1; }
  for (const [i] of c.lados.entries()) { const [x, y] = m.saidas[c.vagas[i]], p = novoP(x * U + M, y * U + M); p.vidas = c.vidas ?? 1; v.p.push(p); if (y > n / 2) p.olha = 1; if (c.facil[i]) p.escudo = 1; if (F.ini) Object.assign(p, F.ini); if (c.modo === "aventura") { p.bombas = 2; p.escudo = c.facil[i] ? 2 : 0; } }
  if (c.modo === "aventura") {
    v.cor = 3 + c.lados.length; const livres = []; for (let k = 0; k < n2; k++) { const x = k % n, y = (k / n) | 0; if (".~_mcM".includes(m.chao[k]) && c.vagas.every((i) => Math.abs(m.saidas[i][0] - x) + Math.abs(m.saidas[i][1] - y) > 5)) livres.push(k); }
    const lista = AVENTURA[c.av].m, mais = c.chefe ? 0 : Math.max(0, c.lados.length - 2) >> 1;
    for (let q = 0; q < lista.length + mais; q++) { const t = lista[q % lista.length], k = t >= 10 ? ((n2 - 1) / 2) : livres[acaso(c.semente, q, 5) % livres.length]; v.b[k] = 0; v.mo.push(monstro(t, k, n, c.lados.length)); }
  }
  if (c.modo === "tesouro") for (let q = 0; q < 4; q++) pedra(v, q);
  return v;
}
const monstro = (t, k, n, gente) => ({ t, x: (k % n) * U + M, y: ((k / n) | 0) * U + M, d: 0, hp: t >= 10 ? 4 + Math.min(6, gente) + (t - 10) : 1, prot: 0, come: 0, id: k * 31 + t });
const comprime = (l) => { let r = "", k = 0; while (k < l.length) { let j = k; while (j < l.length && l[j] === l[k] && j - k < 35) j++; r += l[k].toString(36) + (j - k).toString(36); k = j; } return r; };
const abre = (t) => { const r = []; for (let k = 0; k < t.length; k += 2) { const x = parseInt(t[k], 36); for (let j = parseInt(t[k + 1], 36); j; j--) r.push(x); } return r; };
export function tirarFoto(v) {
  const fogo = [], gasto = [], bu = []; for (let k = 0; k < v.b.length; k++) { if (v.fa[k] > v.passo) fogo.push(k, v.fa[k], v.fq[k]); if (v.g[k]) gasto.push(k, v.g[k]); if (v.b[k] === 3) bu.push(k, v.bu[k]); }
  return JSON.stringify([v.passo, comprime(v.b), comprime(v.it), fogo, gasto, bu, v.p.map((p) => CP.map((k) => p[k])), v.bo, v.mo, v.qu, [v.nb, v.aperto, v.calmo, v.acaba, v.fim, v.cor, v.quente]]);
}
export function daFoto(c, t) {
  const [passo, b, it, fogo, gasto, bu, p, bo, mo, qu, x] = JSON.parse(t), m = mapa(c), n2 = m.n * m.n, z = () => Array(n2).fill(0), v = { c, m, passo, b: abre(b), it: abre(it), fa: z(), fq: z(), g: z(), bu: z(), p: p.map((l) => Object.fromEntries(CP.map((k, i) => [k, l[i]]))), bo, mo, qu, nb: x[0], aperto: x[1], calmo: x[2], acaba: x[3], fim: x[4], cor: x[5], quente: x[6], ev: [] };
  for (let i = 0; i < fogo.length; i += 3) { v.fa[fogo[i]] = fogo[i + 1]; v.fq[fogo[i]] = fogo[i + 2]; } for (let i = 0; i < gasto.length; i += 2) v.g[gasto[i]] = gasto[i + 1]; for (let i = 0; i < bu.length; i += 2) v.bu[bu[i]] = bu[i + 1];
  return v;
}
export const clonar = (v) => ({ ...v, b: v.b.slice(), it: v.it.slice(), fa: v.fa.slice(), fq: v.fq.slice(), g: v.g.slice(), bu: v.bu.slice(), p: v.p.map((p) => ({ ...p })), bo: v.bo.map((b) => ({ ...b })), mo: v.mo.map((q) => ({ ...q })), qu: v.qu.map((q) => q.slice()), ev: [] });
export function resumo(v) { const t = tirarFoto(v); let h = 0x811c9dc5; for (let i = 0; i < t.length; i++) h = Math.imul(h ^ t.charCodeAt(i), 0x01000193); return h >>> 0; }

// ---------- quem passa por onde ----------
export const bombaEm = (v, c) => { for (const b of v.bo) if (!b.voo && casa(v, b) === c) return b; return null; };
export function livre(v, c, p) {
  const b = v.b[c]; if (b === 2 || b === 3 || (b && !p?.passa)) return false;
  const l = v.m.chao[c]; return l !== "#" && l !== "O" && !fechada(l, v.passo) && !bombaEm(v, c);
}
const vizinha = (v, c, d) => { const n = v.m.n, x = (c % n) + DX[d], y = ((c / n) | 0) + DY[d]; return x < 0 || y < 0 || x >= n || y >= n ? -1 : y * n + x; };
export { vizinha };
export const passoDe = (v, p) => { let k = 42 + p.vel * 5; const l = v.m.chao[casa(v, p)]; if (p.azar === 3) k = 24; if (p.azar === 4) k = 78; if (l === "~") k = Math.round(k * 1.25); if (l === "m" || (l === "w" && mareAlta(v.passo))) k = Math.round(k * 0.6); return Math.min(84, k); };
/** Lado de quem é: na dupla, a bomba do parceiro não pega. */
const lado = (v, i) => v.c.lados[i];

/** Tenta andar para `d`. Devolve quanto andou. A esquina perdoa: fora do centro da casa, o boneco escorrega para a passagem mais perto. */
function tenta(v, p, d, anda) {
  if (!d || anda <= 0) return 0;
  const hor = d === 2 || d === 4, s = d === 2 || d === 3 ? 1 : -1, c = casa(v, p), n = v.m.n, ca = (hor ? c % n : (c / n) | 0) * U + M, co = (hor ? (c / n) | 0 : c % n) * U + M;
  const antes = (ca - (hor ? p.x : p.y)) * s, fora = (hor ? p.y : p.x) - co, f = vizinha(v, c, d), abre = f >= 0 && livre(v, f, p);
  const poe = (ao, la) => { if (hor) { p.x += ao; p.y += la; } else { p.y += ao; p.x += la; } };
  if (abre || antes > 0) {
    const k = Math.min(Math.abs(fora), anda), r = abre ? anda - k : Math.min(antes, anda - k);
    poe(s * r, -Math.sign(fora) * k); return k + r;
  }
  if (Math.abs(fora) >= U * 0.1) { const q = hor ? (fora > 0 ? 3 : 1) : fora > 0 ? 2 : 4, l = vizinha(v, c, q); if (l >= 0 && livre(v, l, p)) { const e = vizinha(v, l, d); if (e >= 0 && livre(v, e, p)) { poe(0, Math.sign(fora) * anda); return anda; } } }
  if (p.chute && Math.abs(fora) < U * 0.3 && f >= 0) { const b = bombaEm(v, f); if (b && !b.d && podeRolar(v, b, d)) { b.d = d; v.ev.push({ t: "chute", c: f }); } }
  return 0;
}
const temGente = (v, c) => v.p.some((q) => q.vivo && !q.voo && casa(v, q) === c) || v.mo.some((q) => casa(v, q) === c);
function podeRolar(v, b, d) { const f = vizinha(v, casa(v, b), d); if (f < 0 || v.b[f]) return false; const l = v.m.chao[f]; return l !== "#" && l !== "O" && !fechada(l, v.passo) && !bombaEm(v, f) && !temGente(v, f); }
/** Um passo da bomba no chão: chutada ou na esteira. Para no meio de uma casa, nunca na linha. */
function rolar(v, b) {
  const c = casa(v, b), n = v.m.n, e = b.d ? 0 : esteira(v, c), d = b.d || b.leva || e; if (!d) return;
  let anda = b.d ? 58 : 14; const cx = (c % n) * U + M, cy = ((c / n) | 0) * U + M, hor = d === 2 || d === 4, s = d === 2 || d === 3 ? 1 : -1, antes = (hor ? cx - b.x : cy - b.y) * s;
  if (antes > 0 && antes > anda) { if (hor) b.x += s * anda; else b.y += s * anda; return; }
  if (antes >= 0) { // passa pelo meio da casa: é aqui que ela vira, entra no portal ou para
    b.x = cx; b.y = cy; anda -= antes; const l = v.m.chao[c];
    if (!b.d) { b.leva = e; if (e && e !== d) return; }
    if (b.d && "1234".includes(l)) b.d = Number(l); if (b.d && l === "P" && b.por !== c) { const o = v.b.length - 1 - c; if (!v.b[o] && !bombaEm(v, o) && !temGente(v, o)) { b.x = (o % n) * U + M; b.y = ((o / n) | 0) * U + M; b.por = o; } }
    const q = b.d || b.leva; if (!q || !podeRolar(v, b, q)) { b.d = 0; b.leva = 0; return; }
    b.x += DX[q] * anda; b.y += DY[q] * anda; return;
  }
  const f = vizinha(v, c, d), l = f < 0 ? "#" : v.m.chao[f];
  if (f < 0 || v.b[f] || l === "#" || l === "O" || fechada(l, v.passo) || v.bo.some((q) => q !== b && !q.voo && casa(v, q) === f)) { b.d = b.d ? OPOSTO[d] : 0; b.leva = b.d ? 0 : OPOSTO[d]; return; } // fecharam a frente no meio do caminho: volta ao centro
  if (hor) b.x += s * anda; else b.y += s * anda;
}
/** Onde a bomba vai estar quando estourar (robôs e aviso no chão). */
export function destino(v, b) { if (b.voo) return ((b.voo[3] / U) | 0) * v.m.n + ((b.voo[2] / U) | 0); if (!b.d && !b.leva && !esteira(v, casa(v, b))) return casa(v, b); const q = { ...b }, w = { ...v, bo: v.bo.map((x) => (x === b ? q : x)), ev: [] }; for (let k = Math.min(60, b.ate - v.passo); k > 0; k--) { rolar(w, q); w.passo++; if (!q.d && !q.leva && !esteira(w, casa(w, q))) break; } return casa(v, q); }

// ---------- estouro ----------
/** As casas que o estouro pega, da bomba em `c`: para no pilar e no primeiro bloco de cada lado. */
export function alcance(v, c, a) {
  const r = [c]; for (let d = 1; d < 5; d++) { let k = c; for (let q = 0; q < a; q++) { k = vizinha(v, k, d); if (k < 0 || v.m.chao[k] === "#" || v.b[k] === 2 || fechada(v.m.chao[k], v.passo)) break; r.push(k); if (v.b[k] === 1 || v.b[k] === 4) break; } } return r;
}
export function pedra(v, sal) { const l = v.b.flatMap((b, k) => (b === 0 && !v.it[k] && ".~_mcM".includes(v.m.chao[k]) ? [k] : [])); if (l.length) v.it[l[sorte(v, 900 + sal) % l.length]] = 10; }
function quebrar(v, c, q) {
  if (v.b[c] === 4) { v.b[c] = 1; return; }
  v.b[c] = 0; if (q >= 0) v.p[q].blocos++; const r = sorte(v, c), t = v.c.modo;
  if (t === "tesouro" && r % 100 < 30) { v.it[c] = 10; return; }
  if (!v.c.bonus || (r >>> 8) % 100 >= (t === "aventura" ? 34 : 40)) return;
  let k = (r >>> 16) % TOTAL; for (const [b, peso] of SORTE) { if ((k -= peso) < 0) { if ((b === 9 && t === "aventura") || (b === 7 && v.m.F.ini?.ctrl)) v.it[c] = 2; else v.it[c] = b; break; } }
}
function estourar(v, primeiras) {
  const fila = [...primeiras], ja = new Set(fila);
  while (fila.length) {
    const b = fila.shift(), c = casa(v, b), cs = alcance(v, c, b.a), bit = b.conf ? CONFETE : b.q < 0 ? NATUREZA : 1 << b.q; v.bo.splice(v.bo.indexOf(b), 1);
    for (const k of cs) { v.fq[k] = v.fa[k] > v.passo ? v.fq[k] | bit : bit; v.fa[k] = v.passo + FOGO; if (v.b[k] === 1 || v.b[k] === 4) quebrar(v, k, b.q); else if (v.it[k] && v.it[k] !== 10) v.it[k] = 0; if (v.m.chao[k] === "c" && v.g[k]) v.g[k] = Math.min(2, v.g[k] + 1); }
    v.ev.push({ t: "bum", c, cs, q: b.q });
    for (const o of v.bo) if (!o.voo && !ja.has(o) && cs.includes(casa(v, o))) { ja.add(o); fila.push(o); }
  }
}

// ---------- pessoas ----------
const larga = (v, c, itens, sal) => { const l = []; for (let k = 0; k < v.b.length; k++) if (!v.b[k] && !v.it[k] && ".~_mcMw".includes(v.m.chao[k]) && v.fa[k] <= v.passo && Math.abs((k % v.m.n) - (c % v.m.n)) + Math.abs(((k / v.m.n) | 0) - ((c / v.m.n) | 0)) <= 4) l.push(k); for (const [q, b] of itens.entries()) if (l.length) v.it[l.splice(sorte(v, sal + q) % l.length, 1)[0]] = b; };
/** Alguém foi pego. `quem`: o bit de quem soltou a bomba (NATUREZA = ninguém). `forca`: nem escudo segura. */
function pego(v, i, quem, forca, so) {
  const p = v.p[i]; if (!p.vivo || p.voo || (!forca && p.prot > v.passo)) return;
  if (so >= 0) return; // na previsão do aparelho ninguém sai: isso só a sala diz
  if (p.escudo && !forca) { p.escudo--; p.prot = v.passo + 34; v.ev.push({ t: "escudo", i }); return; }
  const c = casa(v, p), autores = v.p.flatMap((_, q) => (quem & (1 << q) ? [q] : [])), por = autores.includes(i) && autores.length === 1 ? i : (autores.find((q) => q !== i) ?? -1);
  p.quem = por; p.caiu = v.passo; p.vivo = 0; p.d = p.e = 0; p.azar = 0; v.calmo = v.passo; v.quente = 0;
  if (por >= 0 && por !== i) v.p[por].abates++;
  v.ev.push({ t: "caiu", i, por, c, proprio: !!(quem & (1 << i)) });
  if (v.c.modo === "tesouro") { const k = Math.min(5, Math.ceil(p.gemas / 2)); p.gemas -= k; larga(v, c, Array(k).fill(10), 300 + i * 9); p.volta = v.passo + 50; return; }
  if (v.c.modo === "aventura") { p.volta = v.passo + 110; return; }
  const extras = [...Array(p.bombas - 1).fill(1), ...Array(Math.max(0, p.alc - 2)).fill(2), ...Array(p.vel).fill(3), ...(p.chute ? [4] : []), ...(p.luva ? [5] : [])]; if (!forca) larga(v, c, extras.filter((_, k) => k % 2 === 0).slice(0, 4), 200 + i * 9);
  const x = c % v.m.n, y = (c / v.m.n) | 0, u = v.m.n - 1, perto = [[y, x], [u - x, v.m.n + y], [u - y, 3 * v.m.n - 1 - x], [x, 4 * v.m.n - 1 - y]].sort((a, b) => a[0] - b[0])[0][1]; // vai para a borda mais perto
  p.r = perto * U + M; p.espera = v.passo + 50; p.por = -1;
  if (v.c.vidas > 1) { if (p.vidas > 0) p.vidas--; if (p.vidas > 0) { p.volta = v.passo + VOLTA; p.espera = p.volta + 1; p.bombas = 1 + ((p.bombas - 1) >> 1); p.alc = 2 + (Math.max(0, p.alc - 2) >> 1); p.vel >>= 1; } }
}
/** Ainda está na disputa: dentro do labirinto, ou voltando porque tem vida. */
export const noJogo = (v, p) => !!p.vivo || (v.c.vidas > 1 && p.vidas > 0);
/** Uma saída livre e sem bomba por perto; com as paredes fechando, a casa livre mais para o meio. */
function renascer(v, i) {
  const p = v.p[i], n = v.m.n, calma = (c) => !v.bo.some((b) => { const k = b.voo ? ((b.voo[3] / U) | 0) * n + ((b.voo[2] / U) | 0) : casa(v, b); return Math.abs((k % n) - (c % n)) + Math.abs(((k / n) | 0) - ((c / n) | 0)) < 4; }), boa = (c) => v.b[c] !== 2 && v.b[c] !== 3 && v.fa[c] <= v.passo && !temGente(v, c) && !bombaEm(v, c), de = v.c.vagas[i], l = v.m.saidas.map((_, k) => { const [x, y] = v.m.saidas[(de + k) % v.m.saidas.length]; return y * n + x; });
  const c = v.aperto ? [...v.m.aperto].reverse().find((k) => boa(k) && livre(v, k, null) && !"JTPSc".includes(v.m.chao[k])) : l.find((k) => boa(k) && calma(k)) ?? l.find(boa); if (c === undefined) { if (v.aperto) p.vidas = 0; else p.volta = v.passo + 10; return; }
  v.b[c] = 0; Object.assign(p, { x: (c % n) * U + M, y: ((c / n) | 0) * U + M, vivo: 1, prot: v.passo + 60, por: c, and: 0, d: 0, e: 0, voo: null }); v.ev.push({ t: "volta", i });
}
/** Onde fica, na borda, quem já saiu: [x, y] em casas, com o lado (0 cima, 1 direita, 2 baixo, 3 esquerda). */
export function naBorda(n, r) { const s = Math.floor(r / (n * U)) % 4, k = (r % (n * U)) / U; return s === 0 ? [k, -0.35, 0] : s === 1 ? [n + 0.35, k, 1] : s === 2 ? [n - k, n + 0.35, 2] : [-0.35, n - k, 3]; }
function borda(v, p, i, codigos) {
  const n = v.m.n, volta = 4 * n * U, s = Math.floor(p.r / (n * U)) % 4, frente = [2, 3, 4, 1][s], k = p.r % (n * U), d = p.d;
  let g = d === frente ? 1 : d === OPOSTO[frente] ? -1 : 0; if (!g && d) g = d === [3, 4, 1, 2][s] ? (k > (n * U) / 2 ? 1 : -1) * (Math.min(k, n * U - k) < U * 1.5 ? 1 : 0) : 0;
  p.r = (p.r + g * 52 + volta) % volta;
  if (codigos.includes(BOMBA) && p.espera <= v.passo && !v.fim) {
    const [x, y, l] = naBorda(n, p.r), cx = Math.max(0, Math.min(n - 1, Math.floor(x))), cy = Math.max(0, Math.min(n - 1, Math.floor(y))), dd = [3, 4, 1, 2][l]; let alvo = -1;
    for (const q of [2, 3, 1, 4, 0]) { const a = cx + DX[dd] * q, b = cy + DY[dd] * q, c = b * n + a; if (a >= 0 && b >= 0 && a < n && b < n && !v.b[c] && !"#OP".includes(v.m.chao[c]) && !bombaEm(v, c)) { alvo = c; break; } }
    if (alvo >= 0) { v.bo.push({ id: v.nb++, x: Math.round(x * U), y: Math.round(y * U), d: 0, leva: 0, q: i, a: 1, ate: v.passo + 44, ctrl: 0, voo: [Math.round(x * U), Math.round(y * U), (alvo % n) * U + M, ((alvo / n) | 0) * U + M, v.passo, v.passo + 10], por: -1, conf: v.c.volta ? 0 : 1 }); p.espera = v.passo + 70; v.ev.push({ t: "joga", i }); }
  }
}
function agirP(v, i, codigos, so) {
  const p = v.p[i], c = casa(v, p), l = v.m.chao[c], n = v.m.n;
  if (codigos.includes(BOMBA) || (p.azar === 2 && v.passo % 16 === 0)) {
    let minhas = 0; for (const b of v.bo) if (b.q === i) minhas++;
    if (minhas < p.bombas && !v.b[c] && !"PSTO#".includes(l) && !fechada(l, v.passo) && !bombaEm(v, c) && !(l === "w" && mareAlta(v.passo))) {
      const remota = p.ctrl && p.azar !== 2; v.bo.push({ id: v.nb++, x: (c % n) * U + M, y: ((c / n) | 0) * U + M, d: 0, leva: 0, q: i, a: p.azar === 5 ? 1 : p.alc, ate: v.passo + (remota ? 200 : (v.m.F.pavio ?? PAVIO) + (v.c.facil[i] ? 6 : 0)), ctrl: remota ? 1 : 0, voo: null, por: -1, conf: 0 });
      v.ev.push({ t: "poe", i, c });
    }
  }
  if (codigos.includes(ESPECIAL)) {
    const f = p.olha ? vizinha(v, c, p.olha) : -1, b = p.luva ? bombaEm(v, c) ?? (f >= 0 ? bombaEm(v, f) : null) : null, minha = v.bo.find((q) => q.q === i && q.ctrl && !q.voo);
    if (b) { // joga por cima de tudo: cai na primeira casa livre, da terceira em diante; no fim do labirinto dá a volta
      const o = casa(v, b); let x = o % n, y = (o / n) | 0, alvo = -1; for (let k = 1; k <= n + 2; k++) { x = (x + DX[p.olha] + n) % n; y = (y + DY[p.olha] + n) % n; const q = y * n + x; if (k >= 3 && !v.b[q] && !"#OP".includes(v.m.chao[q]) && !fechada(v.m.chao[q], v.passo) && !bombaEm(v, q)) { alvo = q; break; } }
      if (alvo >= 0) { b.voo = [b.x, b.y, (alvo % n) * U + M, ((alvo / n) | 0) * U + M, v.passo, v.passo + 10]; b.d = b.leva = 0; b.ate += 10; v.ev.push({ t: "joga", i }); }
    } else if (minha) minha.ate = Math.min(minha.ate, v.passo);
  }
  let d = p.d, e = p.e; if (p.azar === 1) { d = OPOSTO[d]; e = OPOSTO[e]; }
  const anda = passoDe(v, p); if (d) p.olha = d; if (!d && l === "~" && p.and) d = p.and; // no gelo, soltar o dedo não para
  let m = tenta(v, p, d, anda), foi = d;
  if (!m && e && e !== d) { m = tenta(v, p, e, anda); foi = e; }
  if (!m && d && p.and && p.and !== d && p.and !== OPOSTO[d] && p.tarde < 9) { // virou um pouco antes da esquina: segue até ela, e vira lá
    const f = vizinha(v, c, p.and), g = f >= 0 && livre(v, f, p) ? vizinha(v, f, d) : -1; if (g >= 0 && livre(v, g, p)) { m = tenta(v, p, p.and, anda); foi = p.and; p.tarde++; }
  } else if (m) p.tarde = 0;
  if (m) p.and = foi; else if (!d) { p.and = 0; p.tarde = 0; }
  const e2 = esteira(v, casa(v, p)); if (e2) { const era = p.chute; p.chute = 0; tenta(v, p, e2, 14); p.chute = era; }
  const c2 = casa(v, p); if (c2 !== c) { p.por = p.por === c2 ? c2 : -1; pisar(v, c); }
  const l2 = v.m.chao[c2], meio = Math.abs(p.x - (c2 % n) * U - M) + Math.abs(p.y - ((c2 / n) | 0) * U - M) < U * 0.3;
  if (l2 === "P" && meio && p.por !== c2) { const o = v.b.length - 1 - c2; if (!v.b[o] && !bombaEm(v, o)) { p.x = (o % n) * U + M; p.y = ((o / n) | 0) * U + M; p.por = o; v.ev.push({ t: "portal", i, c: c2 }); } }
  if (l2 === "S" && meio && p.por !== c2 && p.and) { let k = c2, alvo = -1; for (let q = 1; q <= 5; q++) { k = vizinha(v, k, p.and); if (k < 0) break; if (q >= 2 && livre(v, k, null) && v.m.chao[k] !== "S") { alvo = k; break; } } p.por = c2; if (alvo >= 0) { p.voo = [p.x, p.y, (alvo % n) * U + M, ((alvo / n) | 0) * U + M, v.passo, v.passo + 9]; v.ev.push({ t: "mola", i, c: c2 }); } }
  // bônus
  const it = v.it[c2]; if (it && !v.b[c2] && !(so >= 0 && so !== i)) { v.it[c2] = 0; pegar(v, i, it, so); }
}
function pisar(v, c) { if (v.m.chao[c] !== "c" || v.b[c]) return; if (++v.g[c] >= 3) { v.g[c] = 0; v.b[c] = 3; v.bu[c] = v.passo + 300; v.it[c] = 0; v.ev.push({ t: "cai", c }); } }
function pegar(v, i, it, so) {
  const p = v.p[i]; let az = 0;
  if (it === 1) p.bombas = Math.min(8, p.bombas + 1); else if (it === 2) p.alc = Math.min(9, p.alc + 1); else if (it === 3) p.vel = Math.min(6, p.vel + 1); else if (it === 4) p.chute = 1; else if (it === 5) p.luva = 1; else if (it === 6) p.passa = 1; else if (it === 7) p.ctrl = 1; else if (it === 8) p.escudo = Math.min(2, p.escudo + 1); else if (it === 10) p.gemas++;
  else { az = 1 + (sorte(v, 40 + i) % 6); if (az === 6) { const l = v.p.flatMap((q, k) => (k !== i && q.vivo && !q.voo ? [k] : [])); if (l.length && so < 0) { const o = v.p[l[sorte(v, 41 + i) % l.length]]; [p.x, o.x] = [o.x, p.x]; [p.y, o.y] = [o.y, p.y]; for (const q of [p, o]) { q.prot = Math.max(q.prot, v.passo + 24); q.por = casa(v, q); q.and = 0; } } } else { p.azar = az; p.azarAte = v.passo + 140; } }
  v.ev.push({ t: "pegou", i, b: it, az });
}

// ---------- monstrinhos ----------
const VEL = { 0: 18, 1: 34, 2: 24, 3: 16, 4: 22, 5: 20, 10: 12, 11: 10, 12: 14 };
function monstros(v, so) {
  const n = v.m.n, bravo = v.c.limite && v.passo > v.c.limite * 0.75 ? 1.35 : 1;
  for (const [k, q] of v.mo.entries()) {
    let anda = Math.round(VEL[q.t] * bravo); const c = casa(v, q); let perto = null, dist = 1e9; for (const p of v.p) if (p.vivo) { const e = Math.abs(p.x - q.x) + Math.abs(p.y - q.y); if (e < dist) { dist = e; perto = p; } }
    if (q.t >= 10) { // chefão: flutua por cima de tudo, atrás de quem estiver mais perto
      if (q.t === 12 && q.hp <= 4) anda = Math.round(anda * 1.4); if (perto && q.prot <= v.passo) { const dx = perto.x - q.x, dy = perto.y - q.y; if (Math.abs(dx) > Math.abs(dy)) q.x += Math.sign(dx) * Math.min(anda, Math.abs(dx)); else q.y += Math.sign(dy) * Math.min(anda, Math.abs(dy)); q.x = Math.max(U * 1.5, Math.min((n - 1.5) * U, q.x)); q.y = Math.max(U * 1.5, Math.min((n - 1.5) * U, q.y)); }
      if (q.t !== 11 && v.passo % 150 === 120 && v.mo.length < 5) { const nv = monstro(q.t === 12 ? 1 : 0, casa(v, q), n, 1); nv.id = v.passo; if (!v.b[casa(v, q)] && v.m.chao[casa(v, q)] !== "#") { v.mo.push(nv); v.ev.push({ t: "filhote", c: casa(v, q) }); } }
      if (q.t !== 10 && v.passo % 100 === 60) for (let z = 0; z < 3; z++) { const alvo = perto && z < 2 ? casa(v, perto) : 0, x = Math.max(0, Math.min(n - 1, (alvo % n) + (sorte(v, 60 + z) % 5) - 2)), y = Math.max(0, Math.min(n - 1, ((alvo / n) | 0) + (sorte(v, 70 + z) % 5) - 2)), o = y * n + x; if (!v.b[o] && v.m.chao[o] !== "#" && !bombaEm(v, o)) v.bo.push({ id: v.nb++, x: q.x, y: q.y, d: 0, leva: 0, q: -1, a: 1 + (q.t === 12 ? 1 : 0), ate: v.passo + 52, ctrl: 0, voo: [q.x, q.y, x * U + M, y * U + M, v.passo, v.passo + 14], por: -1, conf: 0 }); }
      continue;
    }
    const cx = (c % n) * U + M, cy = ((c / n) | 0) * U + M, pode = (d) => { const f = vizinha(v, c, d); if (f < 0) return false; const l = v.m.chao[f]; return l !== "#" && l !== "O" && !fechada(l, v.passo) && (v.b[f] === 0 || (q.t === 3 && v.b[f] !== 2 && v.b[f] !== 3)) && (q.t === 4 || !bombaEm(v, f)); };
    const antes = q.d ? (cx - q.x) * DX[q.d] + (cy - q.y) * DY[q.d] : 0;
    if (q.d && antes > anda) { q.x += DX[q.d] * anda; q.y += DY[q.d] * anda; continue; }
    if (q.d && antes < 0) { if (pode(q.d)) { q.x += DX[q.d] * anda; q.y += DY[q.d] * anda; } else q.d = OPOSTO[q.d]; continue; }
    q.x = cx; q.y = cy; if (q.come > v.passo) { q.d = 0; continue; } // mastigando: é a hora de acertar o Comilão
    const op = [1, 2, 3, 4].filter(pode); if (!op.length) { q.d = 0; continue; }
    const semVolta = op.filter((d) => d !== OPOSTO[q.d]), l = semVolta.length ? semVolta : op, r = sorte(v, 500 + k); let d = l[r % l.length];
    if (q.t === 1 && l.includes(q.d) && (r >>> 8) % 100 < 80) d = q.d; if ((q.t === 2 || q.t === 3) && perto && (r >>> 8) % 100 < 65) { const dx = perto.x - q.x, dy = perto.y - q.y, quer = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 2 : 4) : dy > 0 ? 3 : 1; if (l.includes(quer)) d = quer; }
    if (q.t === 4) { const b = v.bo.find((z) => !z.voo && z.q >= 0 && (casa(v, z) === c)); if (b) { v.bo.splice(v.bo.indexOf(b), 1); q.come = v.passo + 36; v.ev.push({ t: "nhac", c }); } const f = op.find((z) => bombaEm(v, vizinha(v, c, z))); if (f) d = f; }
    q.d = d; q.x += DX[d] * anda; q.y += DY[d] * anda;
  }
  const novos = [];
  v.mo = v.mo.filter((q) => {
    if (q.prot > v.passo) return true; const c = casa(v, q); let pegou = false;
    if (q.t >= 10) { for (let y = -1; y <= 1; y++) for (let x = -1; x <= 1; x++) { const a = (c % n) + x, b = ((c / n) | 0) + y; if (a >= 0 && b >= 0 && a < n && b < n && v.fa[b * n + a] > v.passo && v.fq[b * n + a] & ~NATUREZA) pegou = true; } } else pegou = (v.fa[c] > v.passo && !!(v.fq[c] & ~NATUREZA)) || v.b[c] === 2;
    if (!pegou) return true; if (so >= 0) return true;
    if (--q.hp > 0) { q.prot = v.passo + 34; v.ev.push({ t: "chefe", c, hp: q.hp }); return true; }
    v.ev.push({ t: "estoura", c, m: q.t }); if (q.t === 5) for (const d of [1, 3]) { const z = monstro(0, c, n, 1); z.d = 0; z.prot = v.passo + 20; z.id = v.passo * 3 + d; novos.push(z); } return false;
  }); v.mo.push(...novos);
  for (const [i, p] of v.p.entries()) if (p.vivo && !p.voo) for (const q of v.mo) if (Math.abs(p.x - q.x) + Math.abs(p.y - q.y) < U * (q.t >= 10 ? 1.5 : 0.62) && !(q.t >= 10 && q.prot > v.passo)) { pego(v, i, NATUREZA, false, so); break; }
}

// ---------- a fase viva ----------
function daFase(v, so) {
  const F = v.m.F, n = v.m.n, n2 = n * n, p = v.passo;
  if (v.m.tem.has("w") && mareAlta(p)) for (let k = v.bo.length - 1; k >= 0; k--) if (!v.bo[k].voo && v.m.chao[casa(v, v.bo[k])] === "w") { v.ev.push({ t: "apaga", c: casa(v, v.bo[k]) }); v.bo.splice(k, 1); }
  const neva = F.neva ?? (v.c.vidas > 1 ? RENASCE : 0); // com vidas a partida é longa: os blocos (e os bônus) vão nascendo de novo
  if (neva && p % neva === neva - 1 && !v.aperto) { let k = 0; for (let q = 0; q < 24 && k < (n > 13 ? 7 : 4); q++) { const c = sorte(v, 100 + q) % n2; if (!v.b[c] && !v.it[c] && v.m.chao[c] === "." && !v.p.some((q) => q.vivo && Math.abs(q.x - (c % n) * U - M) + Math.abs(q.y - ((c / n) | 0) * U - M) < 3 * U) && !v.qu.some((x) => x[0] === c)) { v.qu.push([c, p + AVISO]); k++; } } }
  if (v.qu.length) v.qu = v.qu.filter(([c, t]) => { if (t > p) return true; if (!v.b[c] && !v.it[c] && !temGente(v, c) && !bombaEm(v, c)) v.b[c] = 1; return false; });
  if (F.meteoro && p % F.meteoro === F.meteoro - 1) for (let q = 0; q < (n > 13 ? 4 : 2); q++) { const c = sorte(v, 130 + q) % n2; if (v.m.chao[c] !== "#" && v.b[c] < 2 && !bombaEm(v, c)) v.bo.push({ id: v.nb++, x: (c % n) * U + M, y: ((c / n) | 0) * U + M, d: 0, leva: 0, q: -1, a: 1, ate: p + 36, ctrl: 0, voo: [(c % n) * U + M, -3 * U, (c % n) * U + M, ((c / n) | 0) * U + M, p, p + 36], por: -1, conf: 0 }); }
  if (F.roda && p % F.roda === 0 && so < 0) { const l = v.p.filter((q) => q.vivo && !q.voo); if (l.length > 1) { const onde = l.map((q) => [q.x, q.y]); l.forEach((q, k) => { [q.x, q.y] = onde[(k + 1) % l.length]; q.prot = Math.max(q.prot, p + 30); q.and = 0; q.por = casa(v, q); }); v.ev.push({ t: "roda" }); } }
  if (v.m.tem.has("c")) for (let k = 0; k < n2; k++) if (v.b[k] === 3 && v.bu[k] <= p) { v.b[k] = 0; v.g[k] = 0; }
  if (v.m.trilhos.length) for (const b of v.bo) if (!b.voo && !b.ctrl && machuca(v, casa(v, b))) b.ate = Math.min(b.ate, p); // o trem estoura a bomba que achar
}
function apertar(v, so) {
  const c = v.c, m = v.m; if (c.modo === "aventura" || c.modo === "tesouro") return;
  if (!v.aperto && c.limite && v.passo >= c.limite) { v.aperto = v.passo + AVISO; v.ev.push({ t: "aperto" }); }
  if (!c.limite && !v.aperto && v.passo - v.calmo >= 500 && ++v.quente > 4) { v.aperto = v.passo + AVISO; v.ev.push({ t: "aperto" }); } // nem assim? então as paredes fecham
  else if (!c.limite && !v.aperto && v.passo - v.calmo >= 500) { // jogo sem tempo: em vez de apertar, a festa esquenta. Todos ficam mais fortes até alguém cair
    v.calmo = v.passo - 200; for (const p of v.p) if (p.vivo) { p.alc = Math.min(9, p.alc + 1); p.bombas = Math.min(8, p.bombas + 1); } larga(v, (m.n * m.n - 1) / 2, [3, 8, 5, 4], 700); v.ev.push({ t: "esquenta" });
  }
  if (v.passo === v.aperto && c.vidas > 1) { for (const p of v.p) if (p.vidas > 1) p.vidas = 1; v.ev.push({ t: "subita" }); }
  if (!v.aperto || v.passo < v.aperto) return; const t = v.passo - v.aperto; if (t % m.ritmo) return;
  const k = m.aperto[t / m.ritmo]; if (k === undefined) return; v.b[k] = 2; v.it[k] = 0; v.ev.push({ t: "parede", c: k });
  for (let q = v.bo.length - 1; q >= 0; q--) if (!v.bo[q].voo && casa(v, v.bo[q]) === k) v.bo.splice(q, 1);
  const nela = [...v.p.keys()].filter((i) => v.p[i].vivo && casa(v, v.p[i]) === k); if (!nela.length) return;
  // Todos os que restam na mesma última casa: fica quem mais acertou (depois, quem mais quebrou), para a rodada não acabar sem dono.
  const foraDela = v.p.some((q, i) => noJogo(v, q) && !nela.includes(i)), nota = (i) => v.p[i].abates * 1000 + v.p[i].blocos + acaso(c.semente, i, 77) % 100 / 100; if (!foraDela) nela.sort((a, b) => nota(a) - nota(b)).pop();
  for (const i of nela) { v.p[i].voo = null; pego(v, i, NATUREZA, true, so); }
}
/** As próximas casas a fechar, com o passo em que fecham. */
export function proximas(v, quantas) { if (!v.aperto) return []; const k = Math.max(0, Math.ceil((v.passo - v.aperto) / v.m.ritmo)); return v.m.aperto.slice(k, k + quantas).map((c, i) => [c, v.aperto + (k + i) * v.m.ritmo]); }

/** Um passo. `cs`: comandos [quem, código] deste passo. `so` >= 0: previsão no aparelho dessa pessoa (ninguém sai do jogo). */
export function andar(v, cs = [], so = -1) {
  v.passo++; v.ev = []; if (v.fim) return; const codigos = v.p.map(() => []), modo = v.c.modo;
  for (const [i, k] of cs) { if (i === -1) { if (!v.aperto && modo !== "aventura" && modo !== "tesouro") { v.aperto = v.passo + AVISO; v.ev.push({ t: "aperto" }); } } else if (k < 25) { const p = v.p[i], d = k % 5; if (d !== p.d) p.tarde = 0; p.d = d; p.e = (k / 5) | 0; } else codigos[i].push(k); }
  daFase(v, so);
  for (const [i, p] of v.p.entries()) {
    if (p.azar && v.passo >= p.azarAte) p.azar = 0;
    if (!p.vivo) {
      if (modo === "tesouro") { if (v.passo >= p.volta) { const [x, y] = v.m.saidas[v.c.vagas[i]]; p.x = x * U + M; p.y = y * U + M; v.b[casa(v, p)] = 0; p.vivo = 1; p.prot = v.passo + 50; v.ev.push({ t: "volta", i }); } }
      else if (modo === "aventura") { const amigo = v.passo - p.caiu > 16 && v.p.some((q) => q.vivo && !q.voo && Math.abs(q.x - p.x) + Math.abs(q.y - p.y) < U); if (amigo || (v.passo >= p.volta && v.cor > 0)) { if (!amigo) v.cor--; p.vivo = 1; p.prot = v.passo + 50; v.ev.push({ t: "volta", i, amigo }); } }
      else { if (v.c.vidas > 1 && p.vidas > 0 && v.passo >= p.volta) renascer(v, i); if (!p.vivo) borda(v, p, i, codigos[i]); }
      continue;
    }
    if (p.voo) { const [a, b, x, y, t0, t1] = p.voo, f = Math.min(1, (v.passo - t0) / (t1 - t0)); p.x = Math.round(a + (x - a) * f); p.y = Math.round(b + (y - b) * f); if (f >= 1) { p.voo = null; p.por = casa(v, p); } continue; }
    agirP(v, i, codigos[i], so);
  }
  // o azar passa para quem encosta
  for (const [i, p] of v.p.entries()) if (p.vivo && p.azar && p.azarAte - v.passo < 120) for (const [j, q] of v.p.entries()) if (j !== i && q.vivo && !q.azar && !q.voo && !p.voo && Math.abs(p.x - q.x) + Math.abs(p.y - q.y) < U * 0.6) { q.azar = p.azar; q.azarAte = v.passo + 140; p.azar = 0; v.ev.push({ t: "passou", i, j }); break; }
  for (const b of v.bo) if (b.voo) { const [a, c, x, y, t0, t1] = b.voo, f = Math.min(1, (v.passo - t0) / (t1 - t0)); b.x = Math.round(a + (x - a) * f); b.y = Math.round(c + (y - c) * f); if (f >= 1) { b.voo = null; const k = casa(v, b), l = v.m.chao[k]; if (l === "O" || v.b[k] === 3 || v.b[k] === 2) b.ate = -1; } } else rolar(v, b);
  v.bo = v.bo.filter((b) => b.ate !== -1);
  const prontas = v.bo.filter((b) => !b.voo && (b.ate <= v.passo || (v.fa[casa(v, b)] > v.passo + 1))); if (prontas.length) estourar(v, prontas);
  if (v.mo.length || modo === "aventura") monstros(v, so);
  apertar(v, so);
  for (const [i, p] of v.p.entries()) if (p.vivo && !p.voo) {
    const c = casa(v, p); if (machuca(v, c)) { pego(v, i, NATUREZA, false, so); continue; }
    if (v.fa[c] > v.passo && v.fa[c] - v.passo > 1) { let q = v.fq[c]; for (let k = 0; k < v.p.length; k++) if (q & (1 << k)) { if (k !== i && lado(v, k) === lado(v, i)) q &= ~(1 << k); if (k === i && v.c.facil[i]) q &= ~(1 << k); if (modo === "aventura" && k !== i) q &= ~(1 << k); } if (q === CONFETE) { if (p.prot <= v.passo && p.azar !== 3) { p.azar = 3; p.azarAte = v.passo + 40; } } else if (q & ~CONFETE) pego(v, i, q, false, so); }
  }
  // quem estava na borda e acertou alguém volta para o jogo, uma vez
  if (v.c.volta && so < 0) for (const e of v.ev) if (e.t === "caiu" && e.por >= 0 && e.por !== e.i) { const q = v.p[e.por]; if (!noJogo(v, q) && q.caiu < v.passo && !q.voltou && lado(v, e.por) !== lado(v, e.i)) { Object.assign(q, { vivo: 1, voltou: 1, x: (e.c % v.m.n) * U + M, y: ((e.c / v.m.n) | 0) * U + M, prot: v.passo + 60, bombas: 1, alc: 2, vel: 0, chute: 0, luva: 0, passa: 0, ctrl: 0, por: -1, and: 0, d: 0, e: 0 }); v.ev.push({ t: "volta", i: e.por, troca: 1 }); } }
  if (so < 0) acabou(v);
}
function acabou(v) {
  const modo = v.c.modo;
  if (modo === "aventura") { if (!v.mo.length) v.acaba ||= v.passo + 20; if (v.acaba && v.passo >= v.acaba) v.fim = { l: 0 }; else if (!v.acaba && ((v.c.limite && v.passo >= v.c.limite) || (!v.cor && v.p.every((p) => !p.vivo)))) v.fim = { l: -1 }; return; }
  if (modo === "tesouro") {
    if (v.passo % 40 === 0) { let k = 0; for (const x of v.it) k += +(x === 10); if (k < Math.max(3, v.p.length)) pedra(v, 9); }
    const somas = pedras(v); if (Math.max(...somas) >= v.c.meta || (v.c.limite && v.passo >= v.c.limite)) { const t = Math.max(...somas), l = somas.flatMap((x, i) => (x === t ? [i] : [])); v.fim = { l: l.length === 1 ? l[0] : -1, l2: l }; } return;
  }
  // Com as paredes fechando, o último de pé ganha na hora; senão, espera um instante, porque o mesmo bum pode pegar os dois.
  const vivos = new Set(v.p.flatMap((p, i) => (noJogo(v, p) ? [lado(v, i)] : []))); if (vivos.size > 1) { v.acaba = 0; return; }
  v.acaba ||= v.passo + (v.aperto && v.passo > v.aperto ? 1 : 16); if (v.passo >= v.acaba || !vivos.size) v.fim = { l: vivos.size ? [...vivos][0] : -1 };
}
/** Pedras de cada lado, no modo tesouro. */
export const pedras = (v) => { const r = Array(Math.max(...v.c.lados) + 1).fill(0); v.p.forEach((p, i) => { r[v.c.lados[i]] += p.gemas; }); return r; };
