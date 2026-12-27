// Contas do Último de Pé que dão o MESMO resultado em todo aparelho: só + - * / e raiz (Math.sin, Math.hypot e ** podem mudar de um navegador para outro).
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
export const mistura = (a, b, f) => a + (b - a) * f;
export const suave = (f) => (f <= 0 ? 0 : f >= 1 ? 1 : f * f * (3 - 2 * f));
/** As 24 direções do dedo. 0 é parado; 1 é para o fundo da tela, e segue como o relógio. */
export const DIRS = 24, DX = [0], DZ = [0];
for (let i = 0; i < DIRS; i++) { DX.push(Math.round(sen((i * V) / DIRS) * 1e6) / 1e6); DZ.push(-Math.round(cos((i * V) / DIRS) * 1e6) / 1e6); }
export const PULA = 32, EMPURRA = 64, DEVAGAR = 128;

// ---------- formas do piso: 0 caixa (a, b = meia largura), 1 hexágono (a = do meio ao lado), 2 prato (a = raio), 3 fatia de anel (a, b = raios; h = abertura) ----------
export const CAIXA = 0, HEXA = 1, PRATO = 2, FATIA = 3, R3 = 0.8660254037844386;
/** O ponto da forma mais perto de (x, z), nas contas dela. Volta em L.x, L.z e a distância ao quadrado. */
export const L = { x: 0, z: 0 };
export function perto(f, a, b, h, x, z) {
  let px = x, pz = z;
  if (f === CAIXA) { px = px < -a ? -a : px > a ? a : px; pz = pz < -b ? -b : pz > b ? b : pz; }
  else if (f === PRATO) { const d = x * x + z * z; if (d > a * a) { const k = a / Math.sqrt(d); px *= k; pz *= k; } }
  else if (f === HEXA) {
    if (x * x + z * z > a * a) for (let v = 0; v < 2; v++) {
      if (px > a) px = a; else if (px < -a) px = -a;
      let t = px * 0.5 + pz * R3, o = t > a ? t - a : t < -a ? t + a : 0; px -= o * 0.5; pz -= o * R3;
      t = -px * 0.5 + pz * R3; o = t > a ? t - a : t < -a ? t + a : 0; px += o * 0.5; pz -= o * R3;
    }
  } else {
    if (px < 0.01) px = 0.01; const m = px * h; if (pz > m) pz = m; else if (pz < -m) pz = -m;
    const d = Math.sqrt(px * px + pz * pz); if (d < a) { px *= a / d; pz *= a / d; } else if (d > b) { px *= b / d; pz *= b / d; }
  }
  L.x = px; L.z = pz; return (x - px) * (x - px) + (z - pz) * (z - pz);
}
