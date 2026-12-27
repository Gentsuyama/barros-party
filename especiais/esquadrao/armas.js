// Esquadrão Massinha: as armas e tudo que se compra. A sala e o aparelho usam esta mesma conta: por isso o tiro sai na hora, sem esperar a rede.
// Tempo em "u": 1 u = 1/120 de segundo. O passo de uma pessoa tem 2 u; o de um robô, 3 u. Ângulo do recuo em décimos de milirradiano (número inteiro).
export const U = 120, PASSO_G = 2, PASSO_R = 3;
const ms = (v) => Math.round((v * U) / 1000);

// Botões de um comando.
export const ATIRA = 1, MIRA = 2, PULA = 4, AGACHA = 8, QUIETO = 16, RECARREGA = 32, USA = 64, LARGA = 128;
// O que se tem na mão: 0 principal, 1 pistola, 2 espátula, 3 a 6 granadas, 7 bomba.
export const PRINCIPAL = 0, PISTOLA = 1, FACA = 2, GRANADA = 3, BOMBA = 7;

/** dano no corpo; furo: quanto passa pelo colete; queda: quanto sobra a cada 10 m; cad: ms entre tiros; esp/mov/ar: espalhamento parado, correndo e no ar (rad);
 *  sobe/lado/onda: o desenho do recuo; vel: quanto se anda com ela; premio: dinheiro por eliminação. */
const A = (nome, classe, preco, o) => ({ nome, classe, preco, balas: 1, zoom: null, auto: false, premio: 300, furo: 0.6, queda: 0.95, vel: 1, sacar: 450, longe: 200, ...o, cadU: ms(o.cad), recU: ms(o.recarga ?? 0), sacarU: ms(o.sacar ?? 450) });
export const ARMAS = [
  A("Espátula", "faca", 0, { dano: 40, cad: 450, pente: 0, reserva: 0, esp: 0, mov: 0, ar: 0, sobe: 0, lado: 0, onda: 0, premio: 1000, longe: 1.9, vel: 1.06, furo: 0.85, sacar: 250 }),
  A("Pitoco", "pistola", 200, { dano: 27, cad: 160, pente: 13, reserva: 52, recarga: 2000, esp: 0.006, mov: 0.018, ar: 0.09, sobe: 95, lado: 25, onda: 1.3, furo: 0.52, queda: 0.9, sacar: 300 }),
  A("Rajadinha", "pistola", 500, { dano: 24, cad: 480, rajada: 3, entre: 60, pente: 18, reserva: 72, recarga: 2200, esp: 0.008, mov: 0.022, ar: 0.09, sobe: 75, lado: 40, onda: 2.1, furo: 0.55, queda: 0.88, sacar: 300 }),
  A("Trovoada", "pistola", 700, { dano: 54, cad: 260, pente: 7, reserva: 28, recarga: 2200, esp: 0.005, mov: 0.05, ar: 0.14, sobe: 290, lado: 60, onda: 1.7, furo: 0.92, queda: 0.88, sacar: 400 }),
  A("Grilo", "sub", 1050, { dano: 23, cad: 72, auto: true, pente: 30, reserva: 120, recarga: 1900, esp: 0.012, mov: 0.012, ar: 0.06, sobe: 42, lado: 34, onda: 0.9, furo: 0.55, queda: 0.84, premio: 600, vel: 1 }),
  A("Cigarra", "sub", 1300, { dano: 27, cad: 88, auto: true, pente: 30, reserva: 120, recarga: 2200, esp: 0.01, mov: 0.014, ar: 0.07, sobe: 46, lado: 26, onda: 0.7, furo: 0.62, queda: 0.87, premio: 600, vel: 0.97 }),
  A("Marimbondo", "sub", 2300, { dano: 25, cad: 66, auto: true, pente: 50, reserva: 100, recarga: 2800, esp: 0.011, mov: 0.011, ar: 0.06, sobe: 38, lado: 36, onda: 0.55, furo: 0.68, queda: 0.87, premio: 600, vel: 0.97 }),
  A("Sopapo", "escopeta", 1100, { dano: 15, balas: 9, cad: 880, pente: 8, reserva: 32, recarga: 520, umPorUm: true, esp: 0.045, mov: 0.012, ar: 0.04, sobe: 330, lado: 50, onda: 1.1, furo: 0.5, queda: 0.66, premio: 900, vel: 0.94 }),
  A("Vendaval", "escopeta", 2000, { dano: 13, balas: 7, cad: 260, auto: true, pente: 7, reserva: 35, recarga: 460, umPorUm: true, esp: 0.055, mov: 0.014, ar: 0.05, sobe: 210, lado: 80, onda: 1.6, furo: 0.6, queda: 0.66, premio: 900, vel: 0.92 }),
  A("Tucano", "fuzil", 1900, { dano: 29, cad: 94, auto: true, pente: 25, reserva: 90, recarga: 2400, esp: 0.0075, mov: 0.036, ar: 0.12, sobe: 62, lado: 44, onda: 0.8, furo: 0.72, queda: 0.96, vel: 0.93 }),
  A("Gavião", "fuzil", 2900, { dano: 32, cad: 90, auto: true, pente: 30, reserva: 90, recarga: 2600, esp: 0.0045, mov: 0.036, ar: 0.12, sobe: 60, lado: 34, onda: 0.62, furo: 0.7, queda: 0.97, vel: 0.92 }),
  A("Carcará", "fuzil", 2700, { dano: 36, cad: 100, auto: true, pente: 30, reserva: 90, recarga: 2400, esp: 0.0055, mov: 0.042, ar: 0.13, sobe: 78, lado: 48, onda: 0.5, furo: 0.78, queda: 0.98, vel: 0.9 }),
  A("Britadeira", "pesada", 4000, { dano: 32, cad: 74, auto: true, pente: 100, reserva: 200, recarga: 5000, esp: 0.012, mov: 0.045, ar: 0.14, sobe: 54, lado: 60, onda: 0.35, furo: 0.76, queda: 0.96, vel: 0.8, sacar: 800 }),
  A("Coruja", "precisao", 1700, { dano: 75, cad: 1150, pente: 10, reserva: 50, recarga: 3000, zoom: [38, 15], cru: 0.03, esp: 0.002, mov: 0.02, ar: 0.05, sobe: 260, lado: 0, onda: 0, furo: 0.85, queda: 0.99, vel: 1, sacar: 600 }),
  A("Harpia", "precisao", 4700, { dano: 118, cad: 1450, pente: 5, reserva: 25, recarga: 3600, zoom: [38, 11], cru: 0.06, esp: 0.0015, mov: 0.09, ar: 0.2, sobe: 480, lado: 0, onda: 0, furo: 0.97, queda: 0.995, vel: 0.84, sacar: 900, premio: 100 }),
  A("Pipocão", "granada", 300, { dano: 98, cad: 700, pente: 0, reserva: 0, esp: 0, mov: 0, ar: 0, sobe: 0, lado: 0, onda: 0, sacar: 300, vel: 1.02 }),
  A("Nevoeiro", "granada", 300, { dano: 0, cad: 700, pente: 0, reserva: 0, esp: 0, mov: 0, ar: 0, sobe: 0, lado: 0, onda: 0, sacar: 300, vel: 1.02 }),
  A("Clarão", "granada", 200, { dano: 0, cad: 700, pente: 0, reserva: 0, esp: 0, mov: 0, ar: 0, sobe: 0, lado: 0, onda: 0, sacar: 300, vel: 1.02 }),
  A("Pimenta", "granada", 500, { dano: 28, cad: 700, pente: 0, reserva: 0, esp: 0, mov: 0, ar: 0, sobe: 0, lado: 0, onda: 0, sacar: 300, vel: 1.02 }),
  A("Bomba", "bomba", 0, { dano: 0, cad: 300, pente: 0, reserva: 0, esp: 0, mov: 0, ar: 0, sobe: 0, lado: 0, onda: 0, sacar: 300, vel: 1.02 }),
];
export const EXPLOSIVA = 15, FUMACA = 16, CLARAO = 17, FOGO = 18, A_BOMBA = 19;
export const COLETE = 30, CAPACETE = 31, KIT = 32, PRECO = { 30: 650, 31: 1000, 32: 400 };
export const MAX_GRANADAS = [1, 1, 2, 1], TETO = 12000;
/** O que faz cada item da loja, em poucas palavras. */
export const DIZ = { 0: "Corra e encoste.", 1: "Barata e certeira.", 2: "Três tiros por toque.", 3: "Forte. Pare para atirar.", 4: "Leve e muito rápida.", 5: "Boa de perto e de meio.", 6: "50 tiros sem parar.", 7: "Encostou, desmanchou.", 8: "Atira sem bombear.", 9: "Fuzil barato.", 10: "Preciso, coice menor.", 11: "Forte. Coice maior.", 12: "100 tiros. Pesada.", 13: "Luneta leve.", 14: "Um tiro basta. Lenta.", 15: "Estoura em área.", 16: "Tapa a visão.", 17: "Cega quem olhar.", 18: "Fogo no chão.", 30: "Segura parte do dano.", 31: "Protege corpo e cabeça.", 32: "Desarma na metade do tempo." };
export const LOJA = [
  { nome: "Pistolas", emoji: "🔫", itens: [1, 2, 3] }, { nome: "Rápidas", emoji: "🐝", itens: [4, 5, 6, 7, 8] }, { nome: "Fuzis", emoji: "🦅", itens: [9, 10, 11, 12] },
  { nome: "Luneta", emoji: "🔭", itens: [13, 14] }, { nome: "Granadas", emoji: "💣", itens: [15, 16, 17, 18] }, { nome: "Proteção", emoji: "🛡️", itens: [30, 31, 32] },
];
export const CORRIDA = [9, 11, 10, 6, 5, 4, 7, 8, 12, 13, 14, 3, 2, 1, 0]; // a ordem da Corrida das armas: termina na espátula

export const precoDe = (i) => PRECO[i] ?? ARMAS[i].preco;
export const nomeItem = (i) => ({ 30: "Colete", 31: "Colete e capacete", 32: "Kit de desarme" })[i] ?? ARMAS[i].nome;

/** A arma que está na mão. */
export const naMao = (j) => (j.mao === PRINCIPAL ? j.prim : j.mao === PISTOLA ? j.pist : j.mao === FACA ? 0 : j.mao === BOMBA ? A_BOMBA : EXPLOSIVA + j.mao - GRANADA);
export const tem = (j, s) => (s === PRINCIPAL ? j.prim > 0 : s === PISTOLA ? j.pist > 0 : s === FACA ? true : s === BOMBA ? !!j.bomba : j.gra[s - GRANADA] > 0);
/** Metros por segundo com o que tem na mão. */
export const velDe = (j) => 5.1 * ARMAS[naMao(j)].vel * (j.lun ? 0.55 : 1);
export const melhorSlot = (j) => (j.prim > 0 ? PRINCIPAL : j.pist > 0 ? PISTOLA : FACA);

export function sacar(j, s) { j.mao = s; j.t = ARMAS[naMao(j)].sacarU; j.rec = 0; j.lun = 0; j.tiros = 0; j.raj = 0; }

/** O empurrão do tiro `n` da rajada: sempre o mesmo desenho, para se aprender a segurar. [para cima, para o lado] */
export function recuo(a, n) {
  if (!a.sobe) return [0, 0];
  const cima = a.sobe * (n < 9 ? 1 - n * 0.075 : 0.2), lado = n < 2 ? 0 : a.lado * Math.sin((n - 2) * a.onda + 0.6) * (n < 6 ? 0.6 : 1);
  return [Math.round(cima), Math.round(lado)];
}
/** Quanto o tiro pode fugir da mira agora (rad). `rapidez`: velocidade no chão, em m/s. */
export function espalha(j, a, rapidez, noChao) {
  const anda = Math.max(0, Math.min(1, (rapidez - 1.9) / 3)); // andando em silêncio quase não atrapalha
  return (a.esp * (j.ag && noChao ? 0.7 : 1) + a.mov * anda + (noChao ? 0 : a.ar) + Math.min(j.tiros, 12) * a.esp * 0.09 + (a.zoom && !j.lun ? a.cru : 0));
}
/** Sorteio do tiro: sai do número do comando, igual na sala e no aparelho. */
export function acaso(seq, k) { let h = Math.imul(seq + 1, 0x9e3779b1) ^ Math.imul(k + 7, 0x85ebca6b); h ^= h >>> 15; h = Math.imul(h, 0xc2b2ae35); h ^= h >>> 13; h = Math.imul(h, 0x27d4eb2f); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }

const SOLTA = { 2: 0.93, 3: 0.897 };
/**
 * Um passo da arma na mão. Muda `j` e devolve o que saiu: { arma, tiros: [[yaw, pitch]...] }, { joga, curto }, { golpe, forte } ou null.
 * `c`: { b botões, s troca (0 = nada, 1 a 8 = o que pôr na mão), yaw, pit }. `livre`: pente sem fim (treino).
 */
export function passoArma(j, c, u, seq, rapidez, noChao) {
  if (c.s && c.s - 1 !== j.mao && tem(j, c.s - 1)) { j.ant = j.mao; sacar(j, c.s - 1); }
  const id = naMao(j), a = ARMAS[id], s = j.mao, aperta = !!(c.b & ATIRA), novo = aperta && !j.gat, mira = !!(c.b & MIRA), miraNova = mira && !j.gam;
  j.gat = aperta ? 1 : 0; j.gam = mira ? 1 : 0;
  j.t = Math.max(0, j.t - u); j.ps = Math.min(250, j.ps + u);
  if (j.ps > Math.min(a.cadU, 40) + 6) { j.rp = Math.trunc(j.rp * SOLTA[u]); j.ry = Math.trunc(j.ry * SOLTA[u]); if (j.ps > 45) j.tiros = 0; }
  if (a.classe === "faca") {
    if (j.t || !(aperta || mira)) return null;
    const forte = mira && !aperta; j.t = forte ? ms(1000) : a.cadU; j.ps = 0; return { golpe: 1, forte };
  }
  if (a.classe === "granada") {
    if (j.t || !(novo || miraNova)) return null;
    j.gra[s - GRANADA]--; sacar(j, j.ant !== undefined && j.ant < GRANADA && tem(j, j.ant) ? j.ant : melhorSlot(j)); j.t += ms(350); j.ps = 0;
    return { joga: id, curto: miraNova && !novo };
  }
  if (a.classe === "bomba") return null; // plantar é com quem conta o tempo da rodada
  if (a.zoom && miraNova && !j.rec) j.lun = (j.lun + 1) % (a.zoom.length + 1);
  if (j.rec) {
    if (a.umPorUm && novo && j.pe[s]) j.rec = 0;
    else {
      j.rec = Math.max(0, j.rec - u);
      if (!j.rec) { const n = Math.min(a.umPorUm ? 1 : a.pente - j.pe[s], j.re[s], a.pente - j.pe[s]); j.pe[s] += n; j.re[s] -= n; if (a.umPorUm && j.pe[s] < a.pente && j.re[s]) j.rec = a.recU; }
      return null;
    }
  }
  const podeRec = j.pe[s] < a.pente && j.re[s] > 0;
  if (podeRec && !j.raj && ((c.b & RECARREGA) || (!j.pe[s] && !j.t))) { j.rec = a.recU; j.lun = 0; j.tiros = 0; return null; }
  if (a.rajada && novo && !j.t && !j.raj) j.raj = a.rajada;
  const quer = a.rajada ? j.raj > 0 : a.auto ? aperta : novo || (aperta && j.fila); // no semi, o toque dado um pouco antes da hora espera a vez
  if (!a.auto && !a.rajada) j.fila = novo && j.t && j.t < 12 ? 1 : aperta ? j.fila : 0;
  if (!quer || j.t) return null;
  if (!j.pe[s]) { j.raj = 0; return novo ? { seco: 1 } : null; }
  j.pe[s]--; j.fila = 0;
  if (a.rajada) { j.raj--; if (!j.pe[s]) j.raj = 0; j.t = j.raj ? ms(a.entre) : a.cadU; } else j.t = a.cadU;
  const abre = espalha(j, a, rapidez, noChao), yaw = c.yaw + j.ry / 1e4, pit = c.pit + j.rp / 1e4, tiros = [];
  for (let k = 0; k < a.balas; k++) { const r = abre * Math.sqrt(acaso(seq, k * 2)), g = 6.2832 * acaso(seq, k * 2 + 1); tiros.push([yaw + (r * Math.cos(g)) / Math.max(0.3, Math.cos(pit)), pit + r * Math.sin(g)]); }
  const [cima, lado] = recuo(a, j.tiros), calma = j.ag && noChao ? 0.8 : 1;
  j.rp = Math.min(2600, j.rp + Math.round(cima * calma)); j.ry += Math.round(lado * calma); j.tiros = Math.min(80, j.tiros + 1); j.ps = 0;
  return { arma: id, tiros };
}

/** Quanto tira. `parte`: 0 perna, 1 barriga, 2 peito, 3 cabeça. Devolve [vida, colete]. */
export function dano(a, parte, dist, colete, capacete) {
  let d = a.dano * [0.75, 1.2, 1, a.classe === "escopeta" ? 2 : 4][parte] * a.queda ** (dist / 10), c = 0;
  if (colete > 0 && (parte === 3 ? capacete : parte > 0)) { const segura = d * (1 - a.furo); c = Math.min(colete, Math.ceil(segura / 2)); d -= segura; }
  return [Math.max(1, Math.round(d)), c];
}
