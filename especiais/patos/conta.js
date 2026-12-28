// Contas que dão o MESMO resultado em todo aparelho: só + - * / e raiz (Math.sin, Math.hypot e ** podem mudar de um navegador para outro). A ideia e o seno vieram do Último de Pé.
export const PASSO = 33, DT = 1 / 30, SEG = 30; // ms por passo; segundos por passo; passos por segundo
export const seg = (s) => Math.round(s * SEG);
const PI = 3.141592653589793, V = 2 * PI;
export function sen(x) {
  x -= V * Math.floor(x / V + 0.5); if (x > PI / 2) x = PI - x; else if (x < -PI / 2) x = -PI - x;
  const q = x * x; return x * (1 + q * (-1 / 6 + q * (1 / 120 + q * (-1 / 5040 + q * (1 / 362880 - q / 39916800)))));
}
export const cos = (x) => sen(x + PI / 2);
/** Sorteio com memória num número só, guardado em `o.r`. De 0 a quase 1. */
export function sorte(o) { o.r = (o.r + 0x6d2b79f5) >>> 0; let t = o.r; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
/** As 24 direções do dedo. 0 é parado; 1 é para o fundo da tela, e segue como o relógio. */
export const DIRS = 24, DX = [0], DZ = [0];
for (let i = 0; i < DIRS; i++) { DX.push(Math.round(sen((i * V) / DIRS) * 1e6) / 1e6); DZ.push(-Math.round(cos((i * V) / DIRS) * 1e6) / 1e6); }
/** O que o aparelho manda: a direção (0 a 24) e o Quá. FACIL só a sala marca. */
export const QUA = 32, FACIL = 128;
export const codigoVale = (c) => Number.isInteger(c) && c >= 0 && c < 64 && (c & 31) <= DIRS;
export const raiz = Math.sqrt;
