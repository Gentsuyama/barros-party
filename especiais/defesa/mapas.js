// Os seis lugares, desenhados em letras (cada letra é um quadrado de 2 metros), e as contas do chão: andar, enxergar e achar caminho.
//   # parede alta   o móvel baixo (o tiro passa)   ~ água ou vazio (o tiro passa)   . chão de dentro   , chão de fora   1 a 6 entradas   B o bolo   J onde a turma começa
import { ROLA } from "./dados.js?v=e68027fb61";
export const C = 2, RAIO = 0.4, VEL = 5.4;
export const MAPAS = [
  { nome: "A Casa", emoji: "🏠", tema: "casa", diz: "Portas dos quatro lados", chao: [
    ",,,,,,1,,,,,,,,,,,,2,,,,,,", ",oo,,,,,,,,oo,,,,,,,,,,oo,", ",,,,,,,,,,,,,,,,,,,,,,,,,,", ",,,####.########.######,,,", ",,,#.......#........oo#,,,", ",,,#..oo...#..........#,,,", ",,,#..oo..............#,,,", ",,,#.......#..........#,,,",
    "3,,........#..........#,,,", ",,,#.......#..JJJJ.......4", ",,,###.#####....B.....#,,,", ",,,#.......#..........#,,,", ",,,#.oo....#..........#,,,", ",,,#.oo.......oo......#,,,", ",,,#.......#..oo......#,,,", ",,,#.......#..........#,,,",
    ",,,####.########.######,,,", ",,,,,,,,,,,,,,,,,,,,,,,,,,", ",oo,,,,,,,oo,,,,,,,,,,oo,,", ",,,,,,,5,,,,,,,,6,,,,,,,,,"] },
  { nome: "A Fazenda", emoji: "🚜", tema: "fazenda", diz: "Campo aberto e um celeiro", chao: [
    ",,,,1,,,,,,,,,,,,,,,,,2,,,", ",,,,,,,,,,,o,,,,,,,,,,,,,,", ",,ooo,,,,,,o,,,,,ooooo,,,,", ",,,,,,,,,,,,,,,,,,,,,,,,,,", ",,,,,,,####..####,,,,,,,,,", ",,,~~~,#........#,,,,oo,,,", "3,,~~~,#........#,,,,oo,,,", ",,,~~~,#........#,,,,,,,,,",
    ",,,,,,,#...JJ...#,,,,,,,,4", ",,,,,,,....JJ....,,,,,,,,,", ",,o,,,,.....B....,,,,o,,,,", ",,o,,,,#........#,,,,o,,,,", ",,o,,,,#........#,,,,o,,,,", ",,,,,,,#........#,,,,,,,,,", ",,,,,,,####..####,,,,,,,,,", ",oo,,,,,,,,,,,,,,,,,,,,oo,",
    ",oo,,,,,,ooo,,,ooo,,,,,oo,", ",,,,,,,,,,,,,,,,,,,,,,,,,,", ",,,,,,,,,,,,,,,,,,,,,,,,,,", ",,,,,5,,,,,,,,,,,,,,6,,,,,"] },
  { nome: "A Escola", emoji: "🏫", tema: "escola", diz: "Salas, corredor e pátio", chao: [
    "#######1##########2#######", "#......................oo#", "#.o.o..#.o.o..#..........#", "#......#......#..........#", "#.o.o..#.o.o..#...oo.....#", "#......#......#...oo.....#", "###.######.####..........#", "3........................#",
    "#...........JJ...........4", "#...........JJ...........#", "#............B...........#", "#........................#", "###.######.####....#######", "#......#......#,,,,,,,,,,#", "#.o.o..#.o.o..#,,,oo,,,,,#", "#......#......#,,,,,,,,,,#",
    "#.o.o..#.o.o..#,,,,,oo,,,#", "#..............,,,,,,,,,,#", "#.oo......oo...,,,,,,,,,,#", "####5##############6######"] },
  { nome: "O Castelo", emoji: "🏰", tema: "castelo", diz: "Fosso com quatro pontes", chao: [
    ",,,,,,,,,,,,1,,,,,,,,,,,,,", ",,o,,,,,,,,,,,,,,,,,,,,o,,", ",,,~~~~~~~~~,,~~~~~~~~~,,,", ",,,~~~~~~~~~,,~~~~~~~~~,,,", ",,,~~######..######~~~~,,,", ",,,~~#............#~~~~,,,", "2,,~~#..oo....oo..#~~~~,,,", ",,,~~#............#~~~~,,3",
    ",,,,,.....JJJJ.....,,,,,,,", ",,,,,.......B......,,,,,,,", ",,,~~#............#~~~~,,,", ",,,~~#..oo....oo..#~~~~,,,", ",,,~~#............#~~~~,,,", ",,,~~######..######~~~~,,,", ",,,~~~~~~~~,,~~~~~~~~~~,,,", ",,,~~~~~~~~,,~~~~~~~~~~,,,",
    ",,,,,,,,,,,,,,,,,,,,,,,,,,", ",,o,,,,,,,,,,,,,,,,,,,,o,,", ",,,,,,,,,,,,,,,,,,,,,,,,,,", "4,,,,,,,,,,,5,,,,,,,,,,,,6"] },
  { nome: "A Base na Lua", emoji: "🌙", tema: "lua", diz: "Três cúpulas ligadas", chao: [
    ",,,,,,,,1,,,,,,,,,2,,,,,,,", ",,,~~,,,,,,,,,,,,,,,,~~,,,", ",,,~~,,,,,,,,,,,,,,,,~~,,,", ",,,,,,,,,,###..###,,,,,,,,", ",,,,,,,,,,#......#,,,,,,,,", ",,####.####......####.####", ",,#.......#......#.......#", ",,#..oo...........,..oo..#",
    "3,......#..........#......", ",,......#...JJJ....#.....4", ",,#..oo......B.......oo..#", ",,#.......#......#.......#", ",,####.####......####.####", ",,,,,,,,,,#......#,,,,,,,,", ",,,o,,,,,,###..###,,,,,o,,", ",,,o,,,,,,,,,,,,,,,,,,,o,,",
    ",,,,,,,~~,,,,,,,,~~,,,,,,,", ",,,,,,,~~,,,,,,,,~~,,,,,,,", ",,,,,,,,,,,,,,,,,,,,,,,,,,", ",,,,,5,,,,,,,,,,,,,,6,,,,,"] },
  { nome: "O Navio", emoji: "🚢", tema: "navio", diz: "Eles sobem pelas pranchas", chao: [
    "~~~~~1~~~~~~~~~~~~2~~~~~~~", "~~~~~.~~~~~~~~~~~~.~~~~~~~", "~~~~......................", "~~~.........oo...........~", "~~..oo..............oo...~", "~...oo...####..####.oo...~", "~........#........#......~", "3........#........#......~",
    "~...........JJJJ.........4", "~............B...........~", "~...........oo...........~", "~........#........#......~", "~...oo...#........#......~", "~~..oo...####..####.oo...~", "~~~.................oo...~", "~~~~........oo...........~",
    "~~~~~..................~~~", "~~~~~~~.~~~~~~~~~~~.~~~~~~", "~~~~~~~.~~~~~~~~~~~.~~~~~~", "~~~~~~~5~~~~~~~~~~~6~~~~~~"] },
];
const prontos = [];
/** O lugar pronto para usar: grade, entradas, bolo. */
export function lugar(k) {
  if (prontos[k]) return prontos[k];
  const g = MAPAS[k].chao, H = g.length, W = g[0].length, solido = new Uint8Array(W * H), alto = new Uint8Array(W * H), entra = [], nasce = []; let bolo = 0;
  g.forEach((l, z) => [...l].forEach((ch, x) => { const c = z * W + x; if ("#o~".includes(ch)) solido[c] = 1; if (ch === "#") alto[c] = 1; if (/\d/.test(ch)) entra[ch - 1] = c; if (ch === "J") nasce.push(c); if (ch === "B") bolo = c; }));
  const m = { k, W, H, larg: W * C, fundo: H * C, g: g.join(""), solido, alto, entra, nasce, bolo, bx: (bolo % W) * C + 1, bz: ((bolo / W) | 0) * C + 1 };
  return (prontos[k] = m);
}
export const casaDe = (m, x, z) => Math.max(0, Math.min(m.H - 1, Math.floor(z / C))) * m.W + Math.max(0, Math.min(m.W - 1, Math.floor(x / C)));
export const meioX = (m, c) => (c % m.W) * C + 1, meioZ = (m, c) => ((c / m.W) | 0) * C + 1;
const cem = (v) => Math.round(v * 100) / 100;

/** Empurra um círculo para fora do que é sólido. `cheio(c)`: diz se a casa barra. Muda e devolve `p` ({x, z}). */
export function soltar(m, p, r, cheio) {
  p.x = Math.max(r, Math.min(m.larg - r, p.x)); p.z = Math.max(r, Math.min(m.fundo - r, p.z));
  const x0 = Math.floor((p.x - r) / C), x1 = Math.floor((p.x + r) / C), z0 = Math.floor((p.z - r) / C), z1 = Math.floor((p.z + r) / C);
  for (let v = 0; v < 2; v++) for (let b = Math.max(0, z0); b <= Math.min(m.H - 1, z1); b++) for (let a = Math.max(0, x0); a <= Math.min(m.W - 1, x1); a++) {
    if (!cheio(b * m.W + a)) continue; const X = a * C, Z = b * C, px = Math.max(X, Math.min(X + C, p.x)), pz = Math.max(Z, Math.min(Z + C, p.z)), dx = p.x - px, dz = p.z - pz, d2 = dx * dx + dz * dz;
    if (d2 >= r * r) continue;
    if (d2 > 1e-9) { const d = Math.sqrt(d2); p.x = px + (dx / d) * r; p.z = pz + (dz / d) * r; } else { const e = p.x - X, f = X + C - p.x, g = p.z - Z, h = Z + C - p.z, n = Math.min(e, f, g, h); if (n === e) p.x = X - r; else if (n === f) p.x = X + C + r; else if (n === g) p.z = Z - r; else p.z = Z + C + r; }
  }
  return p;
}
/** Um passo de uma pessoa: a mesma conta na sala e no aparelho. c: { b, d (0 parado, 1 a 32), yaw }. j: { x, z, ro (rolando), rc (espera para rolar), rd (rumo), est, of }. */
export function mover(m, j, c, dt) {
  if (j.rc > 0) j.rc--; const g = c.d ? c.yaw - ((c.d - 1) * Math.PI) / 16 : c.yaw;
  if (c.b & ROLA && !j.rc && !j.est) { j.ro = 6; j.rc = 26; j.rd = ((Math.round((g / (2 * Math.PI)) * 32) % 32) + 32) % 32; }
  let v = 0, a = g; if (j.ro > 0) { j.ro--; v = VEL * 2.1; a = (j.rd * Math.PI) / 16; } else if (c.d) v = (j.est === 1 ? 1.3 : j.est === 2 ? 6.5 : VEL) * (j.of === 2 && !j.est ? 1.14 : 1);
  if (!v) return; const p = { x: j.x - Math.sin(a) * v * dt, z: j.z - Math.cos(a) * v * dt }; soltar(m, p, RAIO, j.est === 2 ? () => false : (q) => m.solido[q]);
  j.x = cem(p.x); j.z = cem(p.z);
}
/** Até onde vai um tiro antes de bater numa parede alta. */
export function raio(m, x, z, dx, dz, max) {
  let a = Math.floor(x / C), b = Math.floor(z / C); const pa = dx > 0 ? 1 : -1, pb = dz > 0 ? 1 : -1, ix = 1 / (dx || 1e-9), iz = 1 / (dz || 1e-9);
  let ta = ((a + (dx > 0 ? 1 : 0)) * C - x) * ix, tb = ((b + (dz > 0 ? 1 : 0)) * C - z) * iz; const da = Math.abs(C * ix), db = Math.abs(C * iz);
  for (let t = 0; t < max;) { if (ta < tb) { t = ta; ta += da; a += pa; } else { t = tb; tb += db; b += pb; } if (a < 0 || b < 0 || a >= m.W || b >= m.H) return Math.min(max, t); if (m.alto[b * m.W + a]) return Math.min(max, t); }
  return max;
}
export const enxerga = (m, ax, az, bx, bz) => { const dx = bx - ax, dz = bz - az, d = Math.hypot(dx, dz); return d < 0.1 || raio(m, ax, az, dx / d, dz / d, d) >= d - 0.01; };

const VIZ = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, 1.42], [1, -1, 1.42], [-1, 1, 1.42], [-1, -1, 1.42]];
/** A malha de caminhos: a distância de cada casa até os alvos. Uma conta só serve a todos os monstrinhos. `custo(c)`: quanto custa a mais entrar ali. */
export function campo(m, alvos, custo = null, d = new Float64Array(m.W * m.H)) {
  d.fill(1e6); const { W, H, solido } = m, h = [], peso = []; // monte simples: são só 520 casas
  const poe = (c, p) => { let k = h.length; h.push(c); peso.push(p); while (k) { const q = (k - 1) >> 1; if (peso[q] <= p) break; h[k] = h[q]; peso[k] = peso[q]; k = q; } h[k] = c; peso[k] = p; };
  const tira = () => { const c = h[0], u = h.pop(), p = peso.pop(), n = h.length; if (n) { let k = 0; for (;;) { let f = 2 * k + 1; if (f >= n) break; if (f + 1 < n && peso[f + 1] < peso[f]) f++; if (peso[f] >= p) break; h[k] = h[f]; peso[k] = peso[f]; k = f; } h[k] = u; peso[k] = p; } return c; };
  for (const c of alvos) { d[c] = 0; poe(c, 0); }
  while (h.length) {
    const p = peso[0], c = tira(); if (p > d[c]) continue; const x = c % W, z = (c / W) | 0;
    for (const [a, b, l] of VIZ) { const nx = x + a, nz = z + b; if (nx < 0 || nz < 0 || nx >= W || nz >= H) continue; const n = nz * W + nx; if (solido[n]) continue; if (a && b && (solido[z * W + nx] || solido[nz * W + x])) continue; const q = p + l + (custo ? custo(n) : 0); if (q < d[n]) { d[n] = q; poe(n, q); } }
  }
  return d;
}
/** A próxima casa, descendo a malha. -1 se já chegou. */
export function desce(m, d, c, giro = 0) {
  const { W, H, solido } = m, x = c % W, z = (c / W) | 0; let r = -1, melhor = d[c] - 0.001;
  for (let i = 0; i < 8; i++) { const [a, b] = VIZ[(i + giro) % 8], nx = x + a, nz = z + b; if (nx < 0 || nz < 0 || nx >= W || nz >= H) continue; const n = nz * W + nx; if (solido[n] || (a && b && (solido[z * W + nx] || solido[nz * W + x]))) continue; if (d[n] < melhor) { melhor = d[n]; r = n; } }
  return r;
}
/** Dá para montar aqui? Nem parede, nem entrada (3 casas), nem em cima do bolo. */
export function podeObra(m, c) {
  if (!(c >= 0 && c < m.solido.length) || m.solido[c]) return false; const x = c % m.W, z = (c / m.W) | 0, perto = (q, r) => Math.max(Math.abs((q % m.W) - x), Math.abs(((q / m.W) | 0) - z)) <= r;
  return !perto(m.bolo, 1) && !m.entra.some((q) => perto(q, 2));
}
