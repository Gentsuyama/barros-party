// Contas que dão o MESMO resultado em todo aparelho: só + - * / e raiz (Math.sin e parecidos podem mudar de um navegador para outro).
export const PASSO = 50, SEG = 20; // ms por passo; passos por segundo
const PI = 3.141592653589793, V = 2 * PI;
function sen(x) { x -= V * Math.floor(x / V + 0.5); if (x > PI / 2) x = PI - x; else if (x < -PI / 2) x = -PI - x; const q = x * x; return x * (1 + q * (-1 / 6 + q * (1 / 120 + q * (-1 / 5040 + q * (1 / 362880 - q / 39916800))))); }
/** As 256 direções: 0 é para a direita e segue como o relógio (o y cresce para baixo). */
export const CX = [], SY = [];
for (let i = 0; i < 256; i++) { CX.push(Math.round(sen((i * V) / 256 + PI / 2) * 1e5) / 1e5); SY.push(Math.round(sen((i * V) / 256) * 1e5) / 1e5); }
/** A direção (0 a 255) de um vetor, sem Math.atan2. */
export function rumo(dx, dy) {
  const a = dx < 0 ? -dx : dx, b = dy < 0 ? -dy : dy; if (!a && !b) return 0;
  const f = (z) => z * (32 + 11.123 * (1 - z)); let g = a >= b ? f(b / a) : 64 - f(a / b);
  if (dx < 0) g = 128 - g; if (dy < 0) g = 256 - g; return Math.round(g) & 255;
}
export const ar = (v) => Math.round(v * 64) / 64;
// O que um aparelho manda: andar (0 parado, 1 a 32 direções) + 64 x mira (0 a 255) + 16384 se atira. De 32768 em diante: escolha de canhão (0 a 2) e Fácil (8, 9).
export const ATIRA = 16384, ESCOLHE = 32768, FACIL = 32776;
export const juntar = (mov, mira, atira) => mov + (mira & 255) * 64 + (atira ? ATIRA : 0);
/** Quem saiu do mata-mata joga um bloco: a arena vira uma grade de 64 por 64, e o código diz a casa. */
export const JOGA = 65536, GRADE = 64;
export const vale = (c) => Number.isInteger(c) && c >= 0 && ((c < ESCOLHE && (c & 63) <= 32) || (c >= ESCOLHE && c < ESCOLHE + 3));
