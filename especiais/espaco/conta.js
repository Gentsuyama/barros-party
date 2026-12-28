// Contas do Naves de Papel que dão o MESMO resultado em todo aparelho: só + - * / e raiz (as de sen, cos e acaso vêm do Bicho Cresce, 69).
export { acaso, cos, DT, PASSO, SEG, seg, sen } from "../evolui/conta.js?v=2917761bb5";
/** O dedo vira uma grade de 11 x 11: para os lados (vira) e para cima e para baixo (sobe, desce). 60 é o meio: segue reto e nivela. */
export const MEIO = 60, CORRE = 128, FACIL = 256;
export const valido = (c) => Number.isInteger(c) && (c === FACIL || c === FACIL + 1 || (c >= 0 && c < 256 && (c & 127) <= 120));
/** x para a direita e y para cima, de -1 a 1. */
export const manche = (x, y) => (Math.round(Math.max(-1, Math.min(1, x)) * 5) + 5) + (Math.round(Math.max(-1, Math.min(1, y)) * 5) + 5) * 11;
export const lerX = (c) => (((c & 127) % 11) - 5) / 5;
export const lerY = (c) => (Math.floor((c & 127) / 11) - 5) / 5;
