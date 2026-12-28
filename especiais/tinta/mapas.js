// Os mapas do Lambança, desenhados com letras: cada letra é um quadrado de 2 metros. Um pedaço é escrito à mão e o resto é o mesmo pedaço girado,
// então nenhum time tem lado melhor. "giro 4": um quarto do mapa, girado quatro vezes (serve de 2 a 4 times). "giro 2": metade (só 2 times).
//  #  parede      .  chão       1 2 3  chão mais alto (metros)      > < ^ v  rampa que sobe 1 m para aquele lado
//  o  caixa de 1 m (dá para pular em cima)   O  caixa de 2 m (só com tinta na parede)   p  árvore ou enfeite que não se pinta
//  a  a base do time     Z  a zona no chão    Y  a zona a 1 m do chão
export const C = 2, POR_M = 4, CEL = 1 / POR_M, MURO = 4; // metros por letra; quadradinhos de tinta por metro; altura das paredes de fora

export const MAPAS = [
  { nome: "Praça do Bolo", emoji: "🎂", diz: "Um bolo de dois andares no meio", tema: "praca", giro: 4, chao: [
    "###########",
    "#aaa.......",
    "#aaa....oo.",
    "#aaa..#....",
    "#.....#....",
    "#...##..vv.",
    "#.o....1111",
    "#.o.p..1111",
    "#......1111",
    "#.....>11YY",
    "#.....>11YY"] },
  { nome: "Quintal da Vó", emoji: "🌻", diz: "Canteiros, árvores e muito espaço", tema: "quintal", giro: 4, chao: [
    "###########",
    "#aaa....p..",
    "#aaa.......",
    "#aaa..11<..",
    "#.....11...",
    "#...p..^..p",
    "#.o........",
    "#.o..11<...",
    "#p...11...o",
    "#.......ZZZ",
    "#....p.oZZZ"] },
  { nome: "Mesa da Cozinha", emoji: "🍳", diz: "Panelas altas e um corredor em volta", tema: "cozinha", giro: 4, chao: [
    "############",
    "#aaa....#...",
    "#aaa....#...",
    "#aaa........",
    "#....22<<...",
    "#....22..o..",
    "#....2......",
    "#.##...OO...",
    "#......O..p.",
    "#..o.....ZZZ",
    "#........ZZZ",
    "#..p..o..ZZZ"] },
  { nome: "Castelo de Areia", emoji: "🏖️", diz: "Muralhas, rampas e quatro torres", tema: "praia", giro: 4, chao: [
    "############",
    "#aaa.....p..",
    "#aaa........",
    "#aaa...###..",
    "#......#....",
    "#...p..#.22.",
    "#...##...22.",
    "#........^..",
    "#.o..>1..^..",
    "#.o..>1...o.",
    "#p......oZZZ",
    "#........ZZZ"] },
  { nome: "Parquinho", emoji: "🎠", diz: "Escadas, blocos e uma torre no centro", tema: "parque", giro: 4, chao: [
    "###########",
    "#aaa...1...",
    "#aaa...1...",
    "#aaa...^...",
    "#....o....p",
    "#...oO.....",
    "#.....p.vv.",
    "#11<....11.",
    "#.....>1111",
    "#.....>11YY",
    "#..p....1YY"] },
  { nome: "Feira Colorida", emoji: "🍉", diz: "Três ruas compridas entre barracas", tema: "feira", giro: 2, chao: [
    "##########################",
    "#......o.......p.........#",
    "#..##......11<......##...#",
    "#..##..o...11...oo..##...#",
    "#.......................p#",
    "#aa....##..p...##........#",
    "#aa..o.##......##..11<...#",
    "#aa........ZZZZ....11....#",
    "#aa...>1...ZZZZ...o......#",
    "#aa...>1...ZZZZ...o......#"] },
  { nome: "Telhados", emoji: "🏘️", diz: "Lajes altas com rampas dos lados", tema: "telhado", giro: 2, chao: [
    "##########################",
    "#.....p.......22<<.......#",
    "#.........o...22....o....#",
    "#..11<........22.........#",
    "#..11....OO.......11.....#",
    "#...^....OO...p...11<....#",
    "#aa.............o........#",
    "#aa...11.........O.......#",
    "#aa..>11...YYYY...o......#",
    "#aa..>11..>YYYY<.........#"] },
  { nome: "Vale do Trenzinho", emoji: "🚂", diz: "Dois morros e um vale no meio", tema: "vale", giro: 2, chao: [
    "##########################",
    "#........p.......p.......#",
    "#..o..............11111..#",
    "#..o.>111<..o....>12221..#",
    "#....>111<.......>12221..#",
    "#..p..............11^11..#",
    "#aa.......p.........^....#",
    "#aa....o.......o.........#",
    "#aa....o..ZZZZZZ.....p...#",
    "#aa.......ZZZZZZ.........#"] },
  { nome: "Caixa de Brinquedos", emoji: "🧸", diz: "Pequeno e cheio de blocos", tema: "brinquedo", giro: 2, chao: [
    "######################",
    "#...o.......11<......#",
    "#...o..p....11..oo...#",
    "#.........o..........#",
    "#aa..OO........##..o.#",
    "#aa..O...vv....#.....#",
    "#aa......11..o...p...#",
    "#aa..o..>1YYYY1......#"] },
];
export const serve = (k, times) => MAPAS[k].giro === 4 || times === 2;

const VIRA = { ">": "v", v: "<", "<": "^", "^": ">" }, MEIA = { ">": "<", "<": ">", "^": "v", v: "^" };
/** O mapa inteiro em letras. As bases saem como a, b, c, d. */
export function inteiro(k) {
  const { chao, giro } = MAPAS[k], h = chao.length, w = chao[0].length;
  if (giro === 2) return [...chao, ...[...chao].reverse().map((l) => [...l].reverse().map((q) => MEIA[q] ?? (q === "a" ? "b" : q)).join(""))];
  const N = h * 2, g = Array.from({ length: N }, () => Array(N)); let parte = chao.map((l) => [...l]);
  for (let q = 0; q < 4; q++) {
    for (let r = 0; r < h; r++) for (let c = 0; c < w; c++) { let R = r, D = c; for (let z = 0; z < q; z++) [R, D] = [D, N - 1 - R]; g[R][D] = parte[r][c]; }
    parte = parte.map((l) => l.map((x) => VIRA[x] ?? (/[a-c]/.test(x) ? String.fromCharCode(x.charCodeAt(0) + 1) : x)));
  }
  return g.map((l) => l.join(""));
}

const prontos = new Map();
/** Tudo que não muda no mapa: alturas, o que se pinta, as paredes na folha de tinta, as bases, a zona e o caminho do carrinho. */
export function montarMapa(k) {
  if (prontos.has(k)) return prontos.get(k);
  const g = inteiro(k), H = g.length, W = g[0].length, n = W * H, h0 = new Float64Array(n), sx = new Float64Array(n), sz = new Float64Array(n), base = new Int8Array(n).fill(-1), sol = new Uint8Array(n), zonaT = new Uint8Array(n), rampa = new Uint8Array(n);
  const sobe = { ">": [1, 0], "<": [-1, 0], v: [0, 1], "^": [0, -1] }, ch = (x, z) => g[z]?.[x] ?? "#";
  for (let z = 0; z < H; z++) for (let x = 0; x < W; x++) {
    const i = z * W + x, q = g[z][x];
    if (q === "#") { h0[i] = 99; sol[i] = 1; } else if (q === "p") { h0[i] = 9; sol[i] = 2; } else if (/\d/.test(q)) h0[i] = +q; else if (q === "o" || q === "Y") h0[i] = 1; else if (q === "O") h0[i] = 2;
    if (/[a-d]/.test(q)) base[i] = q.charCodeAt(0) - 97; if (q === "Z" || q === "Y") zonaT[i] = 1;
  }
  for (let z = 0; z < H; z++) for (let x = 0; x < W; x++) { // rampas em fila sobem uma atrás da outra
    const s = sobe[g[z][x]]; if (!s) continue; let a = x, b = z, pe = 0; while (ch(a - s[0], b - s[1]) === g[z][x]) { a -= s[0]; b -= s[1]; pe++; }
    const de = ch(a - s[0], b - s[1]), chao = /\d/.test(de) ? +de : /[oY]/.test(de) ? 1 : 0, i = z * W + x, baixo = chao + pe; rampa[i] = 1;
    sx[i] = s[0] / C; sz[i] = s[1] / C; h0[i] = baixo + (s[0] < 0 || s[1] < 0 ? 1 : 0); // altura no canto de menor x e z
  }
  const M = { k, tema: MAPAS[k].tema, giro: MAPAS[k].giro, g, W, H, n, larg: W * C, fundo: H * C, h0, sx, sz, base, sol, rampa, zonaT };
  // A folha de tinta: primeiro o chão visto de cima, depois as paredes, em prateleiras de 8 linhas (meio metro cada).
  const gw = W * C * POR_M, gh = H * C * POR_M, faces = [], face = new Int32Array(n * 4).fill(-1), DIR = [[1, 0], [-1, 0], [0, 1], [0, -1]]; let px = 1, py = gh + 1;
  const plano = (i) => sol[i] !== 2 && !rampa[i];
  for (let d = 0; d < 4; d++) { const [dx, dz] = DIR[d], fora = dx ? W : H, dentro = dx ? H : W; for (let f = 0; f < fora; f++) for (let t = 0; t < dentro;) {
    const tem = (q) => { const x = dx ? f : q, z = dx ? q : f, X = x + dx, Z = z + dz; if (q >= dentro || X < 0 || Z < 0 || X >= W || Z >= H) return false; const i = z * W + x, j = Z * W + X; return !sol[i] && plano(i) && plano(j) && h0[j] - h0[i] > 0.5; };
    if (!tem(t)) { t++; continue; } let ate = t; while (tem(ate)) ate++;
    while (t < ate) { const m = Math.min(ate - t, Math.floor((gw - 2) / 4)); if (px + m * 4 + 1 > gw) { px = 1; py += 9; } for (let q = 0; q < m; q++) { const x = dx ? f : t + q, z = dx ? t + q : f, i = z * W + x, j = (z + dz) * W + x + dx; face[i * 4 + d] = py * gw + px + q * 4; faces.push({ i, d, x, z, y0: h0[i], y1: Math.min(MURO, h0[j]), px: px + q * 4, py }); } px += m * 4 + 1; t += m; }
  } }
  const gt = py + 9, tudo = gw * gt, conta = new Uint8Array(tudo), alt = new Float32Array(gw * gh), ru = new Float32Array(tudo), zona = new Uint8Array(gw * gh); let total = 0, naZona = 0;
  const alturaEm = (x, z) => { const i = Math.floor(z / C) * W + Math.floor(x / C); return h0[i] + sx[i] * (x - (i % W) * C) + sz[i] * (z - Math.floor(i / W) * C); };
  // conta: 1 vale ponto, 2 parede, 3 base (tem dono fixo), 0 não se pinta
  for (let z = 0; z < gh; z++) for (let x = 0; x < gw; x++) { const c = z * gw + x, i = Math.floor(z / (C * POR_M)) * W + Math.floor(x / (C * POR_M)); if (sol[i]) continue; alt[c] = alturaEm((x + 0.5) * CEL, (z + 0.5) * CEL); conta[c] = base[i] >= 0 ? 3 : 1; if (conta[c] === 1) total++; if (zonaT[i]) { zona[c] = 1; naZona++; } }
  for (const f of faces) for (let r = Math.round(f.y0 * 2); r < f.y1 * 2; r++) for (let q = 0; q < 4; q++) conta[(f.py + r) * gw + f.px + q] = 2;
  // Beirada ondulada das manchas: um relevo suave, igual em todo aparelho (só somas e multiplicações).
  const no = (a, b) => { let q = Math.imul(a + 7, 0x9e3779b1) ^ Math.imul(b + 13, 0x85ebca6b); q ^= q >>> 13; q = Math.imul(q, 0xc2b2ae35); return ((q ^ (q >>> 16)) >>> 24) / 256; };
  for (let c = 0; c < tudo; c++) { const x = c % gw, z = (c - x) / gw, a = Math.floor(x / 3), b = Math.floor(z / 3), u = (x % 3) / 3, w = (z % 3) / 3; ru[c] = Math.fround((no(a, b) * (1 - u) + no(a + 1, b) * u) * (1 - w) + (no(a, b + 1) * (1 - u) + no(a + 1, b + 1) * u) * w); }
  Object.assign(M, { gw, gh, gt, tudo, faces, face, conta, alt, ru, zona, total, naZona });
  // Onde cada time nasce, e o caminho do carrinho: do meio do mapa até a porta de cada base (o da primeira, girado para as outras).
  const nb = MAPAS[k].giro; M.bases = Array.from({ length: nb }, (_, q) => { const l = []; for (let i = 0; i < n; i++) if (base[i] === q) l.push([(i % W) * C + 1, Math.floor(i / W) * C + 1]); return { l, x: l.reduce((s, p) => s + p[0], 0) / l.length, z: l.reduce((s, p) => s + p[1], 0) / l.length }; });
  const gira = ([x, z], q) => { for (; q; q--) [x, z] = nb === 4 ? [M.larg - z, x] : [M.larg - x, M.fundo - z]; return [x, z]; };
  const passa = (i, j) => !sol[j] && Math.abs(alturaMeio(M, i, j) - alturaMeio(M, j, i)) < 0.05, ini = Math.floor(H / 2 - 1) * W + Math.floor(W / 2 - 1), de = new Int32Array(n).fill(-2), fila = [ini]; de[ini] = -1; let fim = -1;
  for (const i of fila) { if (base[i] === 0) { fim = i; break; } const x = i % W, z = Math.floor(i / W); for (const [a, b] of DIR) { const X = x + a, Z = z + b, j = Z * W + X; if (X < 0 || Z < 0 || X >= W || Z >= H || de[j] !== -2 || !passa(i, j)) continue; de[j] = i; fila.push(j); } }
  const cam = []; for (let i = fim; i >= 0; i = de[i]) cam.push([(i % W) * C + 1, Math.floor(i / W) * C + 1]); cam.reverse(); cam.pop(); // para na porta da base
  M.trilhos = M.bases.map((_, q) => { const p = [[M.larg / 2, M.fundo / 2], ...cam].map((a) => gira(a, q)), s = [0]; for (let i = 1; i < p.length; i++) { const a = p[i][0] - p[i - 1][0], b = p[i][1] - p[i - 1][1]; s.push(s[i - 1] + Math.sqrt(a * a + b * b)); } return { p, s, fim: s.at(-1) }; });
  prontos.set(k, M); return M;
}
/** A altura do quadrado i na beira que encosta em j. */
export function alturaMeio(M, i, j) { const x = (i % M.W) * C + 1, z = Math.floor(i / M.W) * C + 1, X = (j % M.W) * C + 1, Z = Math.floor(j / M.W) * C + 1; return M.h0[i] + M.sx[i] * ((x + X) / 2 - (x - 1)) + M.sz[i] * ((z + Z) / 2 - (z - 1)); }
/** O ponto do trilho a `s` metros do meio do mapa. */
export function noTrilho(tr, s) { let i = 1; while (i < tr.s.length - 1 && tr.s[i] < s) i++; const f = Math.max(0, Math.min(1, (s - tr.s[i - 1]) / (tr.s[i] - tr.s[i - 1]))), a = tr.p[i - 1], b = tr.p[i]; return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, b[0] - a[0], b[1] - a[1]]; }
