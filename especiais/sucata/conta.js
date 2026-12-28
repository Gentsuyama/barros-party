// Contas da Frota de Sucata que dão o MESMO resultado em todo aparelho: só + - * / e raiz (Math.sin, atan2 e hypot podem mudar de um navegador para outro).
export const PASSO = 33, SEG = 30; // ms por passo; passos por segundo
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
/** As 24 direções do dedo. 0 é sem dedo (o navio segue no rumo em que está); 1 é para o fundo da tela, e segue como o relógio. */
export const DIRS = 24, DX = [0], DZ = [0];
for (let i = 0; i < DIRS; i++) { DX.push(Math.round(sen((i * V) / DIRS) * 1e5) / 1e5); DZ.push(-Math.round(cos((i * V) / DIRS) * 1e5) / 1e5); }
/** O que cada um manda: 0 a 24 é a direção; +32, a âncora; 64 a 69, a peça escolhida; 72 e 73, desligar e ligar o Fácil. */
/** Quem já saiu do mata-mata manda 128 + a casa do mar (64 por 64) onde joga um caixote. */
export const ANCORA = 32, ESCOLHE = 64, FACIL = 72, JOGA = 128, CASAS = 64;
export const vale = (c) => Number.isInteger(c) && (c >= 0 && c < 64 ? (c & 31) <= DIRS : (c >= ESCOLHE && c < ESCOLHE + 6) || c === FACIL || c === FACIL + 1 || (c >= JOGA && c < JOGA + CASAS * CASAS));
/** O ponto do mar que é o meio de cada casa, e a casa de um ponto (-1 se for fora do mar). R: o raio do mar. */
export const pontoDaCasa = (k, R) => [(((k % CASAS) + 0.5) / CASAS * 2 - 1) * R, ((Math.floor(k / CASAS) + 0.5) / CASAS * 2 - 1) * R];
export const casaDoPonto = (x, z, R) => (x * x + z * z >= R * R ? -1 : Math.floor(((x / R + 1) / 2) * CASAS) + CASAS * Math.floor(((z / R + 1) / 2) * CASAS));
