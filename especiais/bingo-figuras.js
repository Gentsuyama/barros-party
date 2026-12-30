// O que as regras e a tela do Bingo dividem: as figuras, com o nome que a voz canta, e as colunas de números. Desenhos fáceis de diferenciar de longe.
/** @type {readonly (readonly [string, string])[]} */
export const FIGURAS = [
  ["🐶", "cachorro"], ["🐱", "gato"], ["🐮", "vaca"], ["🐷", "porco"], ["🐸", "sapo"], ["🦁", "leão"], ["🐘", "elefante"], ["🦋", "borboleta"], ["🐢", "tartaruga"], ["🐠", "peixe"],
  ["🍎", "maçã"], ["🍌", "banana"], ["🍇", "uva"], ["🍉", "melancia"], ["🍕", "pizza"], ["🍦", "sorvete"], ["🎂", "bolo"], ["🥕", "cenoura"], ["🌽", "milho"], ["🍓", "morango"],
  ["🚗", "carro"], ["🚲", "bicicleta"], ["✈️", "avião"], ["🚀", "foguete"], ["⛵", "barco"], ["🏠", "casa"], ["⚽", "bola"], ["🎸", "violão"], ["🎈", "balão"], ["🔑", "chave"],
  ["☂️", "guarda-chuva"], ["👑", "coroa"], ["🌞", "sol"], ["🌙", "lua"], ["⭐", "estrela"], ["🌈", "arco-íris"], ["🌵", "cacto"], ["🌻", "girassol"], ["👟", "tênis"], ["🤖", "robô"],
];

// ---------- as colunas: de quanto a quanto vai cada uma ----------
export const MAX_COLUNAS = 10, MAX_BOLAS = 100;
/** Divide de 1 a `total` em `n` colunas; o que sobra fica nas primeiras. @returns {[number, number][]} */
export function repartir(total, n) {
  let de = 1;
  return Array.from({ length: n }, (_, k) => { const ate = de + Math.floor(total / n) + (k < total % n ? 1 : 0) - 1, f = /** @type {[number, number]} */ ([de, ate]); de = ate + 1; return f; });
}
/** Os bingos mais comuns. O de 90 é o da cartela comprida: 1 a 9, 10 a 19... 80 a 90. */
export const PRONTAS = { 75: repartir(75, 5), 90: Array.from({ length: 9 }, (_, k) => /** @type {[number, number]} */ ([k * 10 || 1, k === 8 ? 90 : k * 10 + 9])) };
export const quantas = (faixas) => faixas.reduce((s, [de, ate]) => s + ate - de + 1, 0);
export const colunaDe = (faixas, v) => faixas.findIndex(([de, ate]) => v >= de && v <= ate);
/** A letra só existe no bingo de cinco colunas; nos outros, a coluna não tem nome. */
export const letraDe = (faixas, k) => (faixas.length === 5 ? "BINGO"[k] : "");
const nomeDaColuna = (faixas, k) => (letraDe(faixas, k) ? `coluna ${letraDe(faixas, k)}` : `coluna ${k + 1}`);
/** O que está errado nas colunas, em uma frase, ou null. `cartela`: o app vai montar cartelas de 5 por 5 com elas. */
export function erroNasFaixas(faixas, cartela) {
  if (!Array.isArray(faixas) || !faixas.length || faixas.length > MAX_COLUNAS) return `Use de 1 a ${MAX_COLUNAS} colunas.`;
  for (const [k, f] of faixas.entries()) {
    if (!Array.isArray(f) || f.length !== 2 || !f.every((v) => Number.isInteger(v) && v >= 1 && v <= 999)) return `Complete a ${nomeDaColuna(faixas, k)} com números de 1 a 999.`;
    if (f[0] > f[1]) return `Na ${nomeDaColuna(faixas, k)}, o primeiro número é maior que o último.`;
    const j = faixas.findIndex((g, i) => i < k && g[0] <= f[1] && f[0] <= g[1]);
    if (j >= 0) return `A ${nomeDaColuna(faixas, j)} e a ${nomeDaColuna(faixas, k)} repetem números.`;
  }
  if (quantas(faixas) > MAX_BOLAS) return `São ${quantas(faixas)} bolas. O máximo é ${MAX_BOLAS}.`;
  if (quantas(faixas) < 5) return "Coloque pelo menos 5 bolas.";
  if (cartela && faixas.length !== 5) return "A cartela do celular tem 5 colunas.";
  if (cartela) { const k = faixas.findIndex(([de, ate]) => ate - de < 4); if (k >= 0) return `Para a cartela do celular, a ${nomeDaColuna(faixas, k)} precisa de 5 números ou mais.`; }
  return null;
}
