// Contas dos Piratas da Banheira que dão o MESMO resultado em todo aparelho: só + - * / e raiz (Math.sin e Math.hypot podem mudar de um navegador para outro).
export const PASSO = 33, SEG = 30, DT = 1 / 30; // ms por passo; passos por segundo; segundos por passo
const PI = 3.141592653589793, V = 2 * PI;
export function sen(x) {
  x -= V * Math.floor(x / V + 0.5); if (x > PI / 2) x = PI - x; else if (x < -PI / 2) x = -PI - x;
  const q = x * x; return x * (1 + q * (-1 / 6 + q * (1 / 120 + q * (-1 / 5040 + q * (1 / 362880 - q / 39916800)))));
}
export const cos = (x) => sen(x + PI / 2);
/** Sorteio sem memória: a mesma pergunta dá sempre a mesma resposta, de 0 a quase 1. */
export function acaso(semente, a, b = 0, c = 0) {
  let h = (semente ^ Math.imul(a + 1, 0x9e3779b1) ^ Math.imul(b + 1, 0x85ebca6b) ^ Math.imul(c + 1, 0xc2b2ae35)) >>> 0;
  h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d); h = Math.imul(h ^ (h >>> 12), 0x297a2d39); return ((h ^ (h >>> 15)) >>> 0) / 4294967296;
}
/** As 32 direções do dedo. 0 é solto; 1 é para o fundo da tela, e segue como o relógio. */
export const DIRS = 32, DX = [0], DZ = [0];
for (let i = 0; i < DIRS; i++) { DX.push(Math.round(sen((i * V) / DIRS) * 1e6) / 1e6); DZ.push(-Math.round(cos((i * V) / DIRS) * 1e6) / 1e6); }
/** O que o aparelho manda: direção mais FOGO; ou uma escolha de uma vez só: MELHORA + 0, 1, 2 (velas, canhões, casco) e FACIL + 0, 1. */
export const FOGO = 64, MELHORA = 128, FACIL = 136;
export const codigoBom = (c) => Number.isInteger(c) && c >= 0 && ((c < MELHORA && (c & 63) <= DIRS && c <= FOGO + DIRS) || (c >= MELHORA && c < MELHORA + 3) || c === FACIL || c === FACIL + 1);
/** Quem saiu do mata-mata joga um baú: o mar vira uma grade de 64 por 64, e o código diz a casa. */
export const JOGA = 1024, GRADE = 64;
/** Tudo fica em pedacinhos de 1/4096: a foto vai em números inteiros e volta igualzinha. */
export const Q = 4096, q = (v) => Math.round(v * Q) / Q;
