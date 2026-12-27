// Os campos do Futebol de Carros: a forma de cada um, em conta, sem desenho. Quem pergunta "a que distância estou da parede?" é a física;
// quem desenha usa a mesma conta, então o que se vê é o que se bate. Só soma, multiplicação e raiz: dá o mesmo número em qualquer aparelho.

/** Dois lados que se encontram numa curva de raio R, por dentro. É a rampa entre o chão e a parede. */
const curva = (a, b, R) => { const u = a < R ? R - a : 0, v = b < R ? R - b : 0, m = a < b ? a : b; return R - Math.sqrt(u * u + v * v) + (m > R ? m - R : 0); };
/** Uma quina que entra no campo (a trave, o canto da cruz): a parede só existe onde os dois são negativos. */
const quina = (a, b) => { const u = a > 0 ? a : 0, v = b > 0 ? b : 0, m = a > b ? a : b; return Math.sqrt(u * u + v * v) + (m < 0 ? m : 0); };

/** x e z já vêm sem sinal. W: meia largura; L: meio comprimento. Devolve a distância até a parede, sem contar o gol. */
const FORMAS = {
  reto: (x, z, W, L, o) => curva(W - x, L - z, o.canto),
  oito: (x, z, W, L, o) => curva(curva(W - x, L - z, 3), (W + L - o.corte - x - z) * 0.70710678, 5),
  oval: (x, z, W, L) => { const m = z - (L + 2.4 - W); return curva(m > 0 ? W - Math.sqrt(x * x + m * m) : W - x, L - z, 4); },
  redondo: (x, z, W, L) => curva(W - Math.sqrt(x * x + z * z), L - z, 4),
  ampulheta: (x, z, W, L, o) => { const dx = W + o.raio - o.aperto - x; return curva(curva(W - x, L - z, 5), Math.sqrt(dx * dx + z * z) - o.raio, 5); },
  losango: (x, z, W, L, o) => { const k = Math.sqrt(1 + o.afina * o.afina); return curva(curva((W - x - o.afina * z) / k, W * 0.94 - x, 4), L - z, 4); },
  cruz: (x, z, W, L, o) => curva(curva(W - x, L - z, 4), quina(o.meio - x + 1.5, o.braco - z + 1.5) - 1.5, 3),
};

// Medidas de um jogo de 3 contra 3. bossas: morros e rampas [x, z, raio em x, raio em z, altura]; pilares: [x, z, raio]. O tema é só do desenho.
export const CAMPOS = [
  { id: "quintal", nome: "Quintal", emoji: "🌻", forma: "reto", W: 25, L: 37, canto: 8, alto: 17 },
  { id: "praia", nome: "Praia", emoji: "🏖️", forma: "oval", W: 25, L: 38, alto: 18 },
  { id: "gelo", nome: "Lagoa Gelada", emoji: "⛄", forma: "reto", W: 24, L: 38, canto: 13, alto: 16 },
  { id: "cozinha", nome: "Mesa da Cozinha", emoji: "🍳", forma: "oito", W: 26, L: 36, corte: 15, alto: 17 },
  { id: "lua", nome: "Base na Lua", emoji: "🌙", forma: "redondo", W: 34, L: 31.6, alto: 22, gravidade: 0.62, bossas: [[17, 9, 6, 6, 1], [-17, -9, 6, 6, 1], [-14, 14, 5, 5, 0.8], [14, -14, 5, 5, 0.8]] },
  { id: "doces", nome: "Vale dos Doces", emoji: "🍭", forma: "ampulheta", W: 28, L: 38, raio: 22, aperto: 9, alto: 17 },
  { id: "quarto", nome: "Quarto de Brinquedo", emoji: "🧸", forma: "cruz", W: 31, L: 37, meio: 18, braco: 17, alto: 17 },
  { id: "oficina", nome: "Oficina das Rampas", emoji: "🔧", forma: "losango", W: 31, L: 37, afina: 0.36, alto: 18, bossas: [[14, 0, 5, 8, 2], [-14, 0, 5, 8, 2]] },
  { id: "mar", nome: "Fundo do Mar", emoji: "🐠", forma: "oito", W: 27, L: 37, corte: 22, alto: 20, gravidade: 0.8, pilares: [[14, 13, 1.7], [-14, 13, 1.7], [14, -13, 1.7], [-14, -13, 1.7]] },
  { id: "telhado", nome: "Telhado à Noite", emoji: "🌃", forma: "reto", W: 20, L: 42, canto: 6, alto: 16, bossas: [[0, 15, 7, 4, 0.9], [0, -15, 7, 4, 0.9]] },
];

export const RAMPA = 4, FUNDO = 5.4; // raio da curva do pé da parede; quanto o gol entra na parede

/** As contas de um campo, no tamanho pedido. `cesta`: sem gol na parede. */
export function terreno(i, escala, cesta = false) {
  const C = CAMPOS[i], W = C.W * escala, L = C.L * escala, H = C.alto, gx = cesta ? -1 : 6.6, gy = 5.8, forma = FORMAS[C.forma], R = RAMPA, o = {};
  for (const k of ["canto", "corte", "raio", "aperto", "meio", "braco"]) if (C[k]) o[k] = C[k] * escala; o.afina = C.afina;
  const bossas = (C.bossas ?? []).map(([x, z, a, b, h]) => [x * escala, z * escala, a * escala, b * escala, h]), pilares = (C.pilares ?? []).map(([x, z, r]) => [x * escala, z * escala, r]);
  /** Altura dos morros. Fora deles, zero. */
  const morro = (x, z) => { let y = 0; for (const b of bossas) { const u = (x - b[0]) / b[2], v = (z - b[1]) / b[3], q = 1 - u * u - v * v; if (q > 0) y += b[4] * q * q; } return y; };
  const contorno = (x, z) => forma(x < 0 ? -x : x, z < 0 ? -z : z, W, L, o);
  /** Quanto falta, por dentro, até a superfície mais perto: chão, rampa, parede, teto, trave, pilar. Negativo = atravessou. */
  function longe(x, y, z) {
    const ax = x < 0 ? -x : x, az = z < 0 ? -z : z, dw = forma(ax, az, W, L, o), bx = gx - ax; let w = dw, wf = dw;
    if (!cesta && bx > -8 && az > L - 9) { const by = gy - y, f = L + FUNDO - az; w = quina(dw, bx < by ? bx : by); wf = quina(dw, bx); if (f < w) w = f; if (f < wf) wf = f; }
    const p = bossas.length ? y - morro(x, z) : y; let d = curva(wf, p, R); const t = curva(w, H - y, R); if (t < d) d = t;
    for (const q of pilares) { const dx = x - q[0], dz = z - q[1], k = curva(Math.sqrt(dx * dx + dz * dz) - q[2], p, 1.6); if (k < d) d = k; }
    return d;
  }
  /** A altura do chão ali, contando a rampa do pé da parede. É por aqui que o desenho sabe a forma do campo. */
  function chaoEm(x, z) {
    const ax = Math.abs(x), az = Math.abs(z); let w = forma(ax, az, W, L, o); const bx = gx - ax; if (!cesta && bx > -8 && az > L - 9) w = Math.min(quina(w, bx), L + FUNDO - az);
    const sobe = (k, r) => (k >= r ? 0 : r - Math.sqrt(Math.max(0, r * r - (r - k) * (r - k)))); let y = sobe(w, R); for (const q of pilares) y = Math.max(y, sobe(Math.max(0, Math.hypot(x - q[0], z - q[1]) - q[2]), 1.6)); return morro(x, z) + y;
  }
  const E = 0.02;
  /** Para que lado fica o vazio: a direção de quem empurra. Escreve em n. */
  function normal(x, y, z, d, n) { const a = longe(x + E, y, z) - longe(x - E, y, z), b = longe(x, y + E, z) - d, c = longe(x, y, z + E) - longe(x, y, z - E); return dir(a, b * 2, c, n); }
  function dir(a, b, c, n) { const l = Math.sqrt(a * a + b * b + c * c); if (l < 1e-9) { n[0] = 0; n[1] = 1; n[2] = 0; return n; } n[0] = a / l; n[1] = b / l; n[2] = c / l; return n; }
  // Pastilhas de turbo: 6 grandes e 14 pequenas, espelhadas para os dois lados.
  const past = []; const poe = (x, z, g) => { for (const [a, b] of x === 0 && z === 0 ? [[0, 0]] : x === 0 ? [[0, z], [0, -z]] : z === 0 ? [[x, 0], [-x, 0]] : [[x, z], [-x, -z], [x, -z], [-x, z]]) past.push([a, b, g]); };
  // A grande fica o mais aberta possível sem subir na rampa.
  const aberto = (z) => { let x = W; while (x > 4 && contorno(x, z) < R + 1.6) x -= 0.25; return x; };
  const zg = L * 0.62; poe(aberto(0), 0, 1); poe(aberto(zg), zg, 1); poe(0, L * 0.3, 0); poe(0, L * 0.72, 0); poe(aberto(L * 0.32) * 0.62, L * 0.32, 0); poe(aberto(L * 0.8) * 0.45, L * 0.82, 0);
  return { C, W, L, H, gx, gy, cesta, chaoEm, longe, normal, morro, contorno, bossas, pilares, pastilhas: past.filter(([x, z]) => pilares.every((q) => Math.hypot(q[0] - x, q[1] - z) > q[2] + 2)) };
}
