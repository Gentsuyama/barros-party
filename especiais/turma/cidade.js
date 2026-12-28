// A cidade: quarteirões sorteados pela semente, iguais dos dois lados (a metade de baixo é a de cima virada). Só retângulos, para a conta ser leve.
export const ALTO = 0, BAIXO = 1, CAIXA = 2; // alto segura tudo; baixo e caixa seguram a geleca que vem de longe
export const QUADRA = 520, LOTE = 370, CASA = 130;
const guardadas = new Map();
/** { L, G, r: retângulos { x, y, a, b (metades), t, v (desenho), k (número da caixa) }, casas (que têm porta), lotes, caixas, grade, livre(x, y, raio), tetoEm(x, y) } */
export function cidade(semente, n) {
  const ch = semente + ":" + n, tem = guardadas.get(ch); if (tem) return tem;
  let g = (semente ^ 0x5bd1e995) >>> 0; const rnd = () => { g = (g + 0x6d2b79f5) >>> 0; let t = g; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }, int = (a, b) => a + Math.floor(rnd() * (b - a + 1));
  const G = n <= 4 ? 3 : n <= 8 ? 4 : 5, L = G * QUADRA, r = [], casas = [], lotes = [];
  // As plantas: tudo em relação ao meio do lote. p(x, y, largura, altura, tipo, desenho).
  const PLANTAS = {
    casa(p, l) { // dá para entrar: duas portas largas, uma em frente à outra
      const W = 330, H = 270, e = 20, porta = 136, deitada = rnd() < 0.5; l.casa = { a: W / 2, b: H / 2 };
      const linha = (hor, onde, furo) => { const c = hor ? W : H, bota = (de, ate) => { const m = (de + ate) / 2, t = ate - de; hor ? p(m, onde, t, e, ALTO, "parede") : p(onde, m, e, t, ALTO, "parede"); }; if (!furo) return bota(-c / 2, c / 2); bota(-c / 2, -porta / 2); bota(porta / 2, c / 2); };
      linha(true, -H / 2 + e / 2, deitada); linha(true, H / 2 - e / 2, deitada); linha(false, -W / 2 + e / 2, !deitada); linha(false, W / 2 - e / 2, !deitada);
      const q = rnd() < 0.5 ? -1 : 1; p(q * 105, -70, 42, 42, CAIXA, "caixa"); p(-q * 105, 72, 42, 42, CAIXA, "caixa");
    },
    predios(p) { const q = rnd() < 0.5 ? -1 : 1; p(-q * 95, -95, 160, 140, ALTO, "predio"); p(q * 100, 90, 150, 150, ALTO, "predio"); p(q * 95, -95, 120, 26, BAIXO, "muro"); p(-q * 95, 90, 26, 120, BAIXO, "muro"); p(-q * 30, 20, 42, 42, CAIXA, "caixa"); },
    praca(p) { p(0, 0, 96, 96, BAIXO, "fonte"); for (const [x, y] of [[-1, -1], [1, 1]]) { p(x * 125, y * 145, 110, 26, BAIXO, "cerca"); p(x * 165, y * 95, 26, 90, BAIXO, "cerca"); } for (const [x, y] of [[-1, 1], [1, -1]]) { p(x * 130, y * 130, 44, 44, ALTO, "arvore"); p(x * 60, y * 150, 80, 26, BAIXO, "banco"); } },
    carros(p) { for (const [x, y] of [[-110, -110], [15, -110], [-15, 110], [110, 110]]) p(x, y, 58, 112, BAIXO, "carro"); p(125, -100, 42, 42, CAIXA, "caixa"); p(-125, 100, 42, 42, CAIXA, "caixa"); p(-70, 0, 120, 24, BAIXO, "muro"); p(110, 0, 42, 42, CAIXA, "caixa"); },
    obra(p) { for (const [x, y] of [[-140, -120], [-96, -120], [-140, -76], [130, 110], [86, 110], [130, 66]]) p(x, y, 42, 42, CAIXA, "caixa"); p(90, -110, 130, 60, ALTO, "tanque"); p(-90, 110, 130, 60, ALTO, "tanque"); p(0, 0, 150, 26, BAIXO, "muro"); },
  };
  const nomes = ["casa", "predios", "praca", "carros", "obra"]; let saco = [];
  const meio = (G * G) >> 1, total = G * G, quantos = G % 2 ? meio + 1 : meio;
  for (let i = 0; i < quantos; i++) {
    const q = i === meio && G % 2; if (!saco.length) { saco = ["casa", ...nomes]; for (let k = saco.length - 1; k > 0; k--) { const m = int(0, k); [saco[k], saco[m]] = [saco[m], saco[k]]; } }
    const nome = q ? "praca" : saco.pop(), pecas = [], l = {}; PLANTAS[nome]((x, y, w, h, t, v) => pecas.push([x, y, w / 2, h / 2, t, v]), l);
    for (const vira of q ? [1] : [1, -1]) { const c = vira > 0 ? i : total - 1 - i, X = (c % G) * QUADRA + QUADRA / 2, Y = Math.floor(c / G) * QUADRA + QUADRA / 2; lotes.push({ x: X, y: Y, nome }); if (l.casa) casas.push({ x: X, y: Y, ...l.casa }); for (const [x, y, a, b, t, v] of pecas) r.push({ x: X + x * vira, y: Y + y * vira, a, b, t, v }); }
  }
  // Umas caixas e muretas nas ruas, também em pares.
  for (let i = 0; i < G * G; i++) { const deitada = rnd() < 0.5, rua = int(1, G - 1) * QUADRA + int(-28, 28), ao = Math.floor(rnd() * G) * QUADRA + QUADRA / 2 + int(-90, 90), x = deitada ? ao : rua, y = deitada ? rua : ao, muro = rnd() < 0.45, [a, b] = muro ? (deitada ? [13, 42] : [42, 13]) : [21, 21]; if (r.some((o) => Math.abs(o.x - x) < o.a + a + 56 && Math.abs(o.y - y) < o.b + b + 56) || (Math.abs(x - L / 2) < 90 && Math.abs(y - L / 2) < 90)) continue; for (const s of [1, -1]) r.push({ x: s > 0 ? x : L - x, y: s > 0 ? y : L - y, a, b, t: muro ? BAIXO : CAIXA, v: muro ? "muro" : "caixa" }); }
  let caixas = 0; for (const o of r) o.k = o.t === CAIXA ? caixas++ : -1;
  const lado = Math.ceil(L / CASA) + 1, grade = Array.from({ length: lado * lado }, () => []); r.forEach((o, i) => { for (let v = Math.max(0, Math.floor((o.y - o.b - 30) / CASA)); v <= Math.min(lado - 1, Math.floor((o.y + o.b + 30) / CASA)); v++) for (let u = Math.max(0, Math.floor((o.x - o.a - 30) / CASA)); u <= Math.min(lado - 1, Math.floor((o.x + o.a + 30) / CASA)); u++) grade[v * lado + u].push(i); });
  const m = { L, G, r, casas, lotes, caixas, altos: r.filter((o) => o.t === ALTO), lado, grade,
    livre: (x, y, q) => x > q && y > q && x < L - q && y < L - q && !r.some((o) => Math.abs(o.x - x) < o.a + q && Math.abs(o.y - y) < o.b + q),
    tetoEm(x, y) { for (let i = 0; i < casas.length; i++) { const c = casas[i]; if (Math.abs(c.x - x) < c.a - 4 && Math.abs(c.y - y) < c.b - 4) return i; } return -1; } };
  if (guardadas.size > 12) guardadas.delete(guardadas.keys().next().value); guardadas.set(ch, m); return m;
}
