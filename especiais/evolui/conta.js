// Contas do Bicho Cresce que dão o MESMO resultado em todo aparelho: só + - * / e raiz (Math.sin e ** podem mudar de um navegador para outro).
export const PASSO = 33, DT = 1 / 30, SEG = 30; // ms por passo; segundos por passo; passos por segundo
export const seg = (s) => Math.round(s * SEG);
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
/** As 24 direções do dedo. 0 é parado; 1 é para cima, e segue como o relógio. */
export const DIRS = 24, DX = [0], DY = [0];
for (let i = 0; i < DIRS; i++) { DX.push(Math.round(sen((i * V) / DIRS) * 1e6) / 1e6); DY.push(-Math.round(cos((i * V) / DIRS) * 1e6) / 1e6); }
/** O que o aparelho manda: direção (0 a 24), mais HAB com o botão apertado; ou FACIL / FACIL + 1 para desligar e ligar o modo Fácil. */
export const HAB = 32, FACIL = 64;
export const valido = (c) => Number.isInteger(c) && (c === FACIL || c === FACIL + 1 || (c >= 0 && c < 64 && (c & 31) <= DIRS));
/** No mata-mata, quem saiu solta uma comida no mapa: SOLTA + a casa, numa grade de GRADE por GRADE. */
export const SOLTA = 100, GRADE = 32;
export const validoFora = (c) => Number.isInteger(c) && c >= SOLTA && c < SOLTA + GRADE * GRADE;
/** A direção mais perto de (x, y). */
export const direcao = (x, y) => (Math.abs(x) + Math.abs(y) < 1e-9 ? 0 : ((Math.round((Math.atan2(x, -y) * DIRS) / V) + DIRS) % DIRS) + 1);
