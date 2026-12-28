// As oito fazendas e as dez plantas do Trator Comilão. Só dados e contas que dão o mesmo em todo aparelho; nada de tela.
import { acaso, cos, sen } from "../ultimo/conta.js?v=4dcc2e86f7";

/** `alta` é a altura do pé na tela; `cor` pinta a carga da carretinha. */
export const PLANTAS = [
  { nome: "Milho", emoji: "🌽", cor: "#ffd22e" }, { nome: "Cenoura", emoji: "🥕", cor: "#ff8126" }, { nome: "Abóbora", emoji: "🎃", cor: "#e8621a" }, { nome: "Girassol", emoji: "🌻", cor: "#ffc400" }, { nome: "Morango", emoji: "🍓", cor: "#ee2f4b" },
  { nome: "Alface", emoji: "🥬", cor: "#9be05a" }, { nome: "Berinjela", emoji: "🍆", cor: "#7b3fc4" }, { nome: "Trigo", emoji: "🌾", cor: "#e9b75c" }, { nome: "Melancia", emoji: "🍉", cor: "#2f9e52" }, { nome: "Abacaxi", emoji: "🍍", cor: "#f2b01e" },
];
export const LIVRE = 0, PEDRA = 1, AGUA = 2, CERCA = 3, PREDIO = 4, ARVORE = 5; // o que tranca o caminho
const dist = (a, b) => Math.sqrt(a * a + b * b);

/** Lotes em xadrez com estrada no meio: qual das 5 plantas nasce aqui, ou -1. */
const lotes = (nx, nz, pula = 2) => (u, v, _s, n) => { const a = u * nx, b = v * nz, i = Math.floor(a), j = Math.floor(b), r = 0.9 / (n / nx), q = 0.9 / (n / nz); return a - i < r || i + 1 - a < r || b - j < q || j + 1 - b < q ? -1 : (i + j * pula) % 5; };
/** Manchas: cada pé é da planta do ponto mais perto. */
const manchas = (k) => (u, v, s, n) => { let m = 9, m2 = 9, qual = 0; for (let i = 0; i < k; i++) for (let j = 0; j < k; j++) { const d = dist((i + 0.2 + 0.6 * acaso(s, i, j, 1)) / k - u, (j + 0.2 + 0.6 * acaso(s, i, j, 2)) / k - v); if (d < m) { m2 = m; m = d; qual = (i + j * 2) % 5; } else if (d < m2) m2 = d; } return m2 - m < 1.1 / n ? -1 : qual; };

/**
 * plantas: as cinco daqui. cel: onde ficam os celeiros (em parte do mapa; em equipes, um para cada lado, alternados).
 * lote(u, v, semente, n): qual das cinco nasce ali. tranca(u, v, x, z, n, s): o que fecha o caminho. lama, chuva, trem, reveza: a regra de cada uma.
 */
export const FAZENDAS = [
  { nome: "Sítio do Sol", emoji: "☀️", regra: "Roça aberta, um celeiro de cada lado.", plantas: [0, 4, 5, 6, 1], cel: [[0.13, 0.5], [0.87, 0.5], [0.5, 0.13], [0.5, 0.87]], lote: lotes(5, 5) },
  { nome: "Rio dos Patos", emoji: "🦆", regra: "O rio corta a roça: passe pelas pontes.", plantas: [7, 8, 4, 3, 6], cel: [[0.14, 0.2], [0.86, 0.8], [0.86, 0.2], [0.14, 0.8]], lote: lotes(4, 6, 2),
    tranca: (u, v, x, z, n) => { const m = 0.5 + 0.055 * sen(u * 9.4), d = v - m; return (d < 0 ? -d : d) * n < 1.6 && ![0.17, 0.5, 0.83].some((p) => Math.abs(u - p) * n < 2.6) ? AGUA : LIVRE; }, ponte: true },
  { nome: "Fazenda Caracol", emoji: "🐌", regra: "Cercas em roda: ache as porteiras.", plantas: [1, 5, 9, 4, 6], cel: [[0.12, 0.12], [0.88, 0.88], [0.88, 0.12], [0.12, 0.88], [0.5, 0.5]], lote: (u, v, _s, n) => { const r = dist(u - 0.5, v - 0.5) * n, k = Math.floor(r / (n * 0.1)); return r - k * n * 0.1 < 0.9 ? -1 : (k * 2 + (u > 0.5 ? 1 : 0)) % 5; },
    tranca: (u, v, x, z, n) => { const a = u - 0.5, b = v - 0.5, r = dist(a, b) * n, aa = Math.abs(a) * n, bb = Math.abs(b) * n; return Math.abs(r - 0.22 * n) < 0.55 && aa > 2.4 && bb > 2.4 ? CERCA : Math.abs(r - 0.39 * n) < 0.55 && Math.abs(aa - bb) > 3.6 ? CERCA : LIVRE; } },
  { nome: "Brejo Fundo", emoji: "🐸", regra: "Na lama você anda devagar, mas cada pé enche o dobro.", plantas: [2, 5, 0, 4, 8], cel: [[0.12, 0.5], [0.88, 0.5], [0.5, 0.12], [0.5, 0.88]], lote: manchas(5),
    lama: (u, v) => [[0.27, 0.27, 0.13], [0.73, 0.73, 0.13], [0.73, 0.27, 0.1], [0.27, 0.73, 0.1], [0.5, 0.5, 0.09]].some(([a, b, r]) => dist(u - a, v - b) < r + 0.012 * sen(u * 60) + 0.012 * sen(v * 50)) },
  { nome: "Serra das Pedras", emoji: "🪨", regra: "Pedras e árvores no caminho: desvie.", plantas: [3, 6, 5, 4, 7], cel: [[0.14, 0.14], [0.86, 0.86], [0.86, 0.14], [0.14, 0.86]], lote: manchas(5),
    tranca: (u, v, x, z, n, s) => { const L = 7, i = Math.floor(x / L), j = Math.floor(z / L), a = 1 + Math.floor(acaso(s, i, j, 5) * 4), b = 1 + Math.floor(acaso(s, i, j, 6) * 4), k = acaso(s, i, j, 7); if (k > 0.8) return LIVRE; const dx = x - i * L - a, dz = z - j * L - b; return k < 0.45 ? (dx >= 0 && dx < 2 && dz >= 0 && dz < 2 ? PEDRA : LIVRE) : dx === 0 && dz === 0 ? ARVORE : LIVRE; } },
  { nome: "Chácara da Chuva", emoji: "🌧️", regra: "Quando chove, a roça toda cresce de uma vez.", plantas: [8, 0, 1, 6, 9], cel: [[0.12, 0.5], [0.88, 0.5], [0.5, 0.5]], lote: (u, v, _s, n) => { const r = dist(u - 0.5, v - 0.5), a = u - 0.5, b = v - 0.5, fatia = (a > 0 ? 1 : 0) + (b > 0 ? 2 : 0) + (Math.abs(a) > Math.abs(b) ? 4 : 0); return Math.min(Math.abs(a), Math.abs(b), Math.abs(Math.abs(a) - Math.abs(b)) * 0.7) * n < 0.8 || Math.abs(r - 0.3) * n < 0.8 ? -1 : (fatia + (r > 0.3 ? 2 : 0)) % 5; }, chuva: true },
  { nome: "Vale do Trem", emoji: "🚂", regra: "Apitou? Saia do trilho: o trem corta a fila.", plantas: [0, 6, 7, 4, 5], cel: [[0.2, 0.13], [0.8, 0.87], [0.8, 0.13], [0.2, 0.87]], lote: (u, v, s, n) => (Math.abs(v - 0.5) * n < 2 ? -1 : lotes(5, 4)(u, v, s, n)), trem: true },
  { nome: "Noite da Feira", emoji: "🌙", regra: "Só o celeiro aceso está aberto. Ele muda!", plantas: [2, 5, 9, 6, 4], cel: [[0.15, 0.15], [0.85, 0.85], [0.85, 0.15], [0.15, 0.85]], lote: lotes(6, 6, 3), reveza: true, noite: true },
];

const guarda = new Map();
/** O chão de uma partida: o que nasce em cada casa, o que tranca, a lama, os celeiros e os lugares. Não muda durante o jogo, então é um só para todas as cópias. */
export function mapa(cfg) {
  const { fazenda, n, semente: s, equipes } = cfg, k = cfg.lados.length, chave = [fazenda, n, s, equipes, k].join(); let M = guarda.get(chave); if (M) return M;
  const F = FAZENDAS[fazenda], pl = new Int8Array(n * n).fill(-1), so = new Uint8Array(n * n), la = new Uint8Array(n * n), em = (x, z) => z * n + x;
  const cel = (equipes ? F.cel.slice(0, F.cel.length & ~1) : F.cel).map(([u, v], i) => ({ x: Math.round(u * n), z: Math.round(v * n), lado: equipes ? i % 2 : -1 }));
  for (let z = 0; z < n; z++) for (let x = 0; x < n; x++) {
    const u = (x + 0.5) / n, v = (z + 0.5) / n, c = em(x, z), borda = Math.min(x, z, n - 1 - x, n - 1 - z), perto = Math.min(...cel.map((q) => dist(x + 0.5 - q.x, z + 0.5 - q.z)));
    if (perto < 4.6) { if (cel.some((q) => x >= q.x - 1 && x <= q.x && z >= q.z - 1 && z <= q.z)) so[c] = PREDIO; continue; }
    const t = borda > 0 && F.tranca ? F.tranca(u, v, x, z, n, s) : 0; if (t) { so[c] = t; continue; } if (F.lama?.(u, v)) la[c] = 1;
    if (borda >= 1) pl[c] = F.ponte && Math.abs(v - 0.5 - 0.055 * sen(u * 9.4)) * n < 3 ? -1 : F.lote(u, v, s, n);
  }
  const livre = (x, z) => x >= 1 && z >= 1 && x < n - 1 && z < n - 1 && !so[em(x, z)];
  const acha = (x, z) => { x = Math.max(2, Math.min(n - 3, Math.floor(x))); z = Math.max(2, Math.min(n - 3, Math.floor(z))); for (let r = 0; r < 9; r++) for (let a = -r; a <= r; a++) for (let b = -r; b <= r; b++) if (livre(x + a, z + b) && livre(x + a + 1, z + b) && livre(x + a, z + b + 1) && livre(x + a - 1, z + b) && livre(x + a, z + b - 1)) return [x + a, z + b]; return [x, z]; };
  const nas = Array.from({ length: k }, (_, i) => { const a = (i / k) * 6.283185307 + 0.35; return acha(n * (0.5 + 0.3 * cos(a)), n * (0.5 + 0.3 * sen(a))); });
  const sp = [[0.32, 0.36], [0.68, 0.64], [0.66, 0.3], [0.34, 0.7]].map(([u, v]) => acha(u * n, v * n)); // onde nascem os poderes
  M = { n, F, pl, so, la, cel, nas, sp, campos: new Map() }; if (guarda.size > 5) guarda.delete(guarda.keys().next().value); guarda.set(chave, M); return M;
}
/** A distância, casa por casa, até o lugar mais perto da lista. Serve para achar ponte e porteira. */
export function campo(M, chave, lugares) {
  let d = chave && M.campos.get(chave); if (d) return d; const { n, so } = M; d = new Int16Array(n * n).fill(9999); const fila = []; for (const [x, z] of lugares) { const c = z * n + x; if (d[c]) { d[c] = 0; fila.push(c); } }
  for (let i = 0; i < fila.length; i++) { const c = fila[i], x = c % n, p = d[c] + 1; for (const q of [x > 0 ? c - 1 : -1, x < n - 1 ? c + 1 : -1, c - n, c + n]) if (q >= 0 && q < n * n && d[q] > p && !so[q]) { d[q] = p; fila.push(q); } }
  if (chave) M.campos.set(chave, d); return d;
}
