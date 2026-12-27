// Poker: as cartas, quanto vale cada mão, os potes e a conta da chance. Conta pura, igual na sala e nos aparelhos: sem página, sem relógio, sem sorteio próprio.
// Uma carta é um número de 0 a 51: valor = c >> 2 (0 é o dois, 12 é o ás), naipe = c & 3 (espadas, copas, ouros, paus).

export const NAIPES = ["♠", "♥", "♦", "♣"], NOME_NAIPE = ["espadas", "copas", "ouros", "paus"];
export const LETRAS = ["2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K", "A"];
const PLURAL = ["dois", "três", "quatros", "cincos", "seis", "setes", "oitos", "noves", "dez", "valetes", "damas", "reis", "ases"];
const ATE = ["o dois", "o três", "o quatro", "o cinco", "o seis", "o sete", "o oito", "o nove", "o dez", "o valete", "a dama", "o rei", "o ás"];
const SOZINHO = ["dois", "três", "quatro", "cinco", "seis", "sete", "oito", "nove", "dez", "valete", "dama", "rei", "ás"];
export const nomeDaCarta = (c) => `${SOZINHO[c >> 2]} de ${NOME_NAIPE[c & 3]}`;

// ---------- tabelas de 13 bits: um bit por valor de carta ----------
const BITS = new Uint8Array(8192), RETA = new Uint8Array(8192), TOPO = new Int8Array(8192), CINCO = new Int32Array(8192);
for (let m = 0; m < 8192; m++) {
  let n = 0, t = -1, p = 0, k = 0;
  for (let r = 12; r >= 0; r--) if (m & (1 << r)) { n++; if (t < 0) t = r; if (k < 5) p |= (r + 1) << (16 - 4 * k++); }
  BITS[m] = n; TOPO[m] = t; CINCO[m] = p;
  for (let r = 12; r >= 4 && !RETA[m]; r--) if (((m >> (r - 4)) & 31) === 31) RETA[m] = r + 1;
  if (!RETA[m] && (m & 0x100f) === 0x100f) RETA[m] = 4; // ás, dois, três, quatro e cinco: o ás vale um, e a sequência vai até o cinco
}
const conta = new Uint8Array(13), naipe = new Uint16Array(4);
/** Quanto vale a melhor mão de cinco cartas dentro de `cs` (de 1 a 7 cartas). Número maior ganha, igual empata. O tipo da mão é v >> 20. */
export function valor(cs) {
  conta.fill(0); naipe[0] = naipe[1] = naipe[2] = naipe[3] = 0;
  for (let i = 0; i < cs.length; i++) { const c = cs[i]; conta[c >> 2]++; naipe[c & 3] |= 1 << (c >> 2); }
  const todos = naipe[0] | naipe[1] | naipe[2] | naipe[3];
  let cor = 0; for (let s = 0; s < 4; s++) if (BITS[naipe[s]] >= 5) cor = naipe[s];
  if (cor && RETA[cor]) return (8 << 20) | (RETA[cor] << 16);
  let quatro = -1, tres = -1, par = -1, par2 = -1;
  for (let r = 12; r >= 0; r--) {
    const n = conta[r];
    if (n === 4) { if (quatro < 0) quatro = r; } else if (n === 3) { if (tres < 0) tres = r; else if (par < 0) par = r; } else if (n === 2) { if (par < 0) par = r; else if (par2 < 0) par2 = r; }
  }
  if (tres >= 0) for (let r = 12; r >= 0; r--) if (conta[r] >= 2 && r !== tres) { par = r; break; } // a segunda trinca, ou o maior par
  if (quatro >= 0) return (7 << 20) | ((quatro + 1) << 16) | ((TOPO[todos & ~(1 << quatro)] + 1) << 12);
  if (tres >= 0 && par >= 0) return (6 << 20) | ((tres + 1) << 16) | ((par + 1) << 12);
  if (cor) return (5 << 20) | CINCO[cor];
  if (RETA[todos]) return (4 << 20) | (RETA[todos] << 16);
  if (tres >= 0) return (3 << 20) | ((tres + 1) << 16) | ((CINCO[todos & ~(1 << tres)] >> 4) & 0xff00);
  if (par2 >= 0) return (2 << 20) | ((par + 1) << 16) | ((par2 + 1) << 12) | ((TOPO[todos & ~(1 << par) & ~(1 << par2)] + 1) << 8);
  if (par >= 0) return (1 << 20) | ((par + 1) << 16) | ((CINCO[todos & ~(1 << par)] >> 4) & 0xfff0);
  return CINCO[todos];
}

export const TIPOS = ["Carta alta", "Par", "Dois pares", "Trinca", "Sequência", "Flush", "Full house", "Quadra", "Sequência do mesmo naipe", "Sequência real"];
export const tipoDe = (v) => (v >> 20 === 8 && ((v >> 16) & 15) === 13 ? 9 : v >> 20);
/** A mão em português: "Par de ases", "Sequência até o rei". */
export function nomeDaMao(v) {
  const t = tipoDe(v), a = ((v >> 16) & 15) - 1, b = ((v >> 12) & 15) - 1;
  if (t === 0) return `Carta alta: ${SOZINHO[a]}`;
  if (t === 1) return `Par de ${PLURAL[a]}`;
  if (t === 2) return `Dois pares: ${PLURAL[a]} e ${PLURAL[b]}`;
  if (t === 3) return `Trinca de ${PLURAL[a]}`;
  if (t === 4) return `Sequência até ${ATE[a]}`;
  if (t === 5) return `Flush até ${ATE[a]}`;
  if (t === 6) return `Full house: ${PLURAL[a]} e ${PLURAL[b]}`;
  if (t === 7) return `Quadra de ${PLURAL[a]}`;
  if (t === 8) return `Sequência do mesmo naipe até ${ATE[a]}`;
  return "Sequência real";
}
/** Da mais forte para a mais fraca, com um exemplo de cada. */
const C = (t) => t.split(" ").map((x) => LETRAS.indexOf(x.slice(0, -1)) * 4 + "ECOP".indexOf(x.at(-1)));
export const TABELA = [
  [9, "Do dez ao ás, tudo do mesmo naipe", C("10C JC QC KC AC")], [8, "Cinco seguidas do mesmo naipe", C("5E 6E 7E 8E 9E")], [7, "Quatro cartas iguais", C("9E 9C 9O 9P KE")],
  [6, "Uma trinca e um par", C("QE QC QO 4P 4C")], [5, "Cinco do mesmo naipe, sem ordem", C("2O 6O 8O JO KO")], [4, "Cinco seguidas, de qualquer naipe", C("4C 5E 6P 7O 8C")],
  [3, "Três cartas iguais", C("7E 7O 7P JC 2E")], [2, "Dois pares diferentes", C("KE KC 5O 5P 9E")], [1, "Duas cartas iguais", C("AE AO 8C 6P 3E")], [0, "Nada disso: vale a maior carta", C("AC JE 8P 6O 2C")],
];

// ---------- as regras de cada jeito de jogar ----------
const pares = (n, k) => { const r = [], anda = (i, a) => { if (a.length === k) return void r.push(a); for (let j = i; j < n; j++) anda(j + 1, [...a, j]); }; anda(0, []); return r; };
const COMB = {}; const combinar = (n, k) => (COMB[n * 10 + k] ??= pares(n, k));
const cinco = [0, 0, 0, 0, 0];
/** Quanto vale a mão de uma pessoa. No Omaha são exatamente duas da mão e três da mesa; nos outros, as cinco melhores de todas. */
export function forca(mao, mesa, variante) {
  if (variante !== "omaha") return valor(mesa.length ? mao.concat(mesa) : mao);
  const k = Math.min(3, mesa.length), as = combinar(mao.length, 2), bs = combinar(mesa.length, k), t = k === 3 ? cinco : new Array(2 + k); let r = 0;
  for (const [a, b] of as) { t[0] = mao[a]; t[1] = mao[b]; for (const q of bs) { for (let i = 0; i < k; i++) t[2 + i] = mesa[q[i]]; const v = valor(t); if (v > r) r = v; } }
  return r;
}
/** A melhor mão e quais cartas a formam, para acender na tela. */
export function melhor(mao, mesa, variante) {
  const todas = mao.concat(mesa); let v = 0, cartas = [];
  const ve = (cs) => { const x = valor(cs); if (x > v) { v = x; cartas = cs; } };
  if (variante === "omaha") for (const a of combinar(mao.length, 2)) for (const b of combinar(mesa.length, Math.min(3, mesa.length))) ve([...a.map((i) => mao[i]), ...b.map((i) => mesa[i])]);
  else if (todas.length <= 5) ve(todas); else for (const q of combinar(todas.length, 5)) ve(q.map((i) => todas[i]));
  // só o que faz a mão: num par, as duas do par
  const t = v >> 20, a = ((v >> 16) & 15) - 1, b = ((v >> 12) & 15) - 1;
  const fazem = t === 0 ? cartas.filter((c) => c >> 2 === a) : t === 1 || t === 3 || t === 7 ? cartas.filter((c) => c >> 2 === a) : t === 2 ? cartas.filter((c) => c >> 2 === a || c >> 2 === b) : cartas;
  return { v, cartas, fazem };
}

// ---------- potes ----------
/** `ps`: [{ pos: quanto pôs na mão toda, vivo: não desistiu }]. Devolve [{ v, de }]: cada pote e quem disputa. Quem pôs menos só disputa a parte que cobriu. */
export function potes(ps) {
  const degraus = [...new Set(ps.filter((p) => p.vivo && p.pos > 0).map((p) => p.pos))].sort((a, b) => a - b), r = []; let antes = 0;
  degraus.forEach((d, k) => {
    const ate = k === degraus.length - 1 ? Infinity : d, v = ps.reduce((t, p) => t + Math.max(0, Math.min(p.pos, ate) - antes), 0);
    r.push({ v, de: ps.flatMap((p, i) => (p.vivo && p.pos >= d ? [i] : [])) }); antes = d;
  });
  return r;
}
/** Divide `v` entre `n` ganhadores em fichas de `ficha`. O que sobra vai de uma em uma para os primeiros da fila. */
export function dividir(v, n, ficha = 1) {
  const cada = Math.floor(v / n / ficha) * ficha; let sobra = v - cada * n;
  return Array.from({ length: n }, () => { const mais = Math.min(sobra, ficha); sobra -= mais; return cada + mais; });
}

// ---------- chance de ganhar: só com as cartas que se veem ----------
/** Joga o resto da mão muitas vezes, com as cartas que faltam em qualquer ordem. `sorte()` devolve de 0 a 1. */
export function chance(mao, mesa, rivais, variante, vezes, sorte) {
  const vistas = new Set([...mao, ...mesa]), resto = []; for (let c = 0; c < 52; c++) if (!vistas.has(c)) resto.push(c);
  const naMesa = variante === "troca" ? 0 : variante === "familia" ? 3 : 5, falta = Math.max(0, naMesa - mesa.length), n = mao.length; let soma = 0;
  const tira = (k) => { const j = k + Math.floor(sorte() * (resto.length - k)); const c = resto[j]; resto[j] = resto[k]; return (resto[k] = c); };
  for (let q = 0; q < vezes; q++) {
    let k = 0; const m = [...mesa]; for (let i = 0; i < falta; i++) m.push(tira(k++));
    const eu = forca(mao, m, variante); let iguais = 1;
    for (let r = 0; r < rivais; r++) { const dele = []; for (let i = 0; i < n; i++) dele.push(tira(k++)); const v = forca(dele, m, variante); if (v > eu) { iguais = 0; break; } if (v === eu) iguais++; }
    if (iguais) soma += 1 / iguais;
  }
  return soma / vezes;
}
/** As mãos já estão abertas: a parte de cada uma no que ainda pode vir. */
export function chanceAberta(maos, mesa, variante, vezes, sorte) {
  const vistas = new Set([...maos.flat(), ...mesa]), resto = []; for (let c = 0; c < 52; c++) if (!vistas.has(c)) resto.push(c);
  const falta = Math.max(0, (variante === "troca" ? 0 : variante === "familia" ? 3 : 5) - mesa.length), soma = maos.map(() => 0);
  if (!falta) vezes = 1;
  for (let q = 0; q < vezes; q++) {
    const m = [...mesa]; for (let k = 0; k < falta; k++) { const j = k + Math.floor(sorte() * (resto.length - k)), c = resto[j]; resto[j] = resto[k]; resto[k] = c; m.push(c); }
    const vs = maos.map((x) => forca(x, m, variante)), t = Math.max(...vs), g = vs.filter((v) => v === t).length; vs.forEach((v, i) => { if (v === t) soma[i] += 1 / g; });
  }
  return soma.map((x) => x / vezes);
}
