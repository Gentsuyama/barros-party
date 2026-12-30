// Os cinco lagos. Um lago é a soma de círculos de água, com ilhas dentro. Daqui saem a margem, os lugares dos ninhos e o caminho para dar a volta numa ilha.
import { cos, raiz, sen } from "./conta.js?v=54c78d4f9d";

/** agua: [x, z, raio, sem ninho na margem?]; ilhas e folhas: [x, z, raio]; corrente: o rio que gira; onda: de quantos em quantos segundos o chafariz empurra. */
export const LAGOS = [
  { nome: "Lago do Moinho", emoji: "🌾", regra: "Junte os patinhos e leve todos para o ninho.", agua: [[0, 0, 17]], ilhas: [[-5.5, -3.5, 2.3], [6.5, 5, 1.7]], folhas: [] },
  { nome: "Lago das Folhas", emoji: "🌿", regra: "Em cima da folha grande ninguém leva susto.", agua: [[-6, -1, 12.5], [7, 2, 12]], ilhas: [[0.5, 0.5, 1.5]], folhas: [[-9, -5, 1.9], [-6, 5, 1.9], [4, -4, 1.9], [11, 1, 1.9], [5, 8, 1.9]] },
  { nome: "Rio em Volta", emoji: "🏞️", regra: "A água gira e carrega: vá junto com ela.", agua: [[0, 0, 18]], ilhas: [[0, 0, 7.6]], folhas: [], corrente: 1.1 },
  { nome: "Duas Lagoas", emoji: "🌉", regra: "São duas lagoas. Passe por baixo da ponte!", agua: [[-11, 0, 10.5], [11, 0, 10.5], [0, 0, 4.6, 1]], ilhas: [[-11.5, 0, 1.6], [12, -1, 1.6]], folhas: [] },
  { nome: "Praça do Chafariz", emoji: "⛲", regra: "O chafariz faz onda e empurra todo mundo.", agua: [[0, -7, 10], [0, 7, 10], [-8, 0, 10], [8, 0, 10]], ilhas: [[0, 0, 2.2]], folhas: [], onda: 11 },
];
export const CLIMAS = [
  { nome: "Dia", emoji: "☀️", nota: "A gaivota está de olho." },
  { nome: "Noite", emoji: "🌙", nota: "A gaivota dorme. Vaga-lumes mostram os patinhos." },
  { nome: "Chuva", emoji: "🌧️", nota: "A água escorrega e tem mais redemoinho." },
];
export const CEL = 1.5, NINHO = 2.5, NINHAO = 3.4; // raio do ninho de cada um e do ninho da turma
const plantas = new Map();
/** O lago pronto para `n` patas: com pouca gente ele é menor. A mesma pergunta dá sempre a mesma planta. */
export function planta(lago, n) {
  const k = n <= 3 ? 0.84 : n <= 6 ? 0.94 : n <= 8 ? 1.04 : 1.14, chave = lago * 10 + k; let P = plantas.get(chave); if (P) return P;
  const L = LAGOS[lago], e = (l) => l.map(([x, z, r, s]) => [x * k, z * k, r * k, s ?? 0]);
  P = { L, k, agua: e(L.agua), ilhas: L.ilhas.map(([x, z, r]) => [x * k, z * k, r]), folhas: L.folhas.map(([x, z, r]) => [x * k, z * k, r]), corrente: L.corrente ?? 0, onda: L.onda ?? 0, campos: new Map() };
  P.x1 = Math.max(...P.agua.map((c) => Math.abs(c[0]) + c[2])); P.z1 = Math.max(...P.agua.map((c) => Math.abs(c[1]) + c[2])); P.raio = Math.max(P.x1, P.z1);
  P.gw = Math.ceil(P.x1 / CEL) * 2 + 1; P.gh = Math.ceil(P.z1 / CEL) * 2 + 1; P.nada = new Uint8Array(P.gw * P.gh); for (let c = 0; c < P.nada.length; c++) { const [x, z] = centro(P, c); P.nada[c] = folga(P, x, z) > 0.75 ? 1 : 0; }
  plantas.set(chave, P); return P;
}
/** Quanto falta para a margem ou para uma ilha (negativo: já passou). */
export function folga(P, x, z) {
  let m = -1e9; for (const [a, b, r] of P.agua) m = Math.max(m, r - raiz((x - a) * (x - a) + (z - b) * (z - b)));
  for (const [a, b, r] of P.ilhas) m = Math.min(m, raiz((x - a) * (x - a) + (z - b) * (z - b)) - r); return m;
}
/** Traz de volta para a água quem encostou na margem ou numa ilha. `o` tem x e z. */
export function segura(P, o, raio) {
  for (const [a, b, r] of P.ilhas) { const dx = o.x - a, dz = o.z - b, d = raiz(dx * dx + dz * dz), q = r + raio; if (d < q) { if (d < 0.01) { o.x = a + q; continue; } o.x = a + (dx * q) / d; o.z = b + (dz * q) / d; } }
  let m = -1e9, c = null, dc = 0; for (const w of P.agua) { const d = raiz((o.x - w[0]) * (o.x - w[0]) + (o.z - w[1]) * (o.z - w[1])), f = w[2] - raio - d; if (f >= 0) return; if (f > m) { m = f; c = w; dc = d; } }
  const q = (c[2] - raio) / dc; o.x = c[0] + (o.x - c[0]) * q; o.z = c[1] + (o.z - c[1]) * q;
}
/** Os lugares dos ninhos, o mais longe possível uns dos outros. `quanto` de 0 a 1 gira o primeiro. */
export function ninhos(P, n, quanto, recuo = 1.5) {
  const c = []; for (const [a, b, r, sem] of P.agua) if (!sem) for (let i = 0; i < 48; i++) { const x = a + sen(i * 0.1309) * (r - recuo), z = b - cos(i * 0.1309) * (r - recuo); let ok = P.agua.every((o) => raiz((x - o[0]) * (x - o[0]) + (z - o[1]) * (z - o[1])) >= o[2] - recuo - 0.02); ok &&= [...P.ilhas, ...P.folhas].every((o) => raiz((x - o[0]) * (x - o[0]) + (z - o[1]) * (z - o[1])) > o[2] + 3.2); if (ok) c.push([x, z]); }
  const r = [c[Math.floor(quanto * c.length) % c.length]]; while (r.length < n) { let m = -1, q = c[0]; for (const p of c) { let d = 1e9; for (const o of r) d = Math.min(d, (p[0] - o[0]) * (p[0] - o[0]) + (p[1] - o[1]) * (p[1] - o[1])); if (d > m) { m = d; q = p; } } r.push(q); } return r;
}

// ---------- o caminho ----------
const centro = (P, c) => [((c % P.gw) - (P.gw - 1) / 2) * CEL, (Math.floor(c / P.gw) - (P.gh - 1) / 2) * CEL];
function celula(P, x, z) { // a casa de água mais perto
  const gx = Math.round(x / CEL) + (P.gw - 1) / 2, gz = Math.round(z / CEL) + (P.gh - 1) / 2; let m = 1e9, q = -1;
  for (let v = 0; v < 3 && q < 0; v++) for (let j = gz - v; j <= gz + v; j++) for (let i = gx - v; i <= gx + v; i++) { if (i < 0 || j < 0 || i >= P.gw || j >= P.gh || !P.nada[j * P.gw + i]) continue; const [a, b] = centro(P, j * P.gw + i), d = (a - x) * (a - x) + (b - z) * (b - z); if (d < m) { m = d; q = j * P.gw + i; } } return q;
}
function campo(P, alvo) { let f = P.campos.get(alvo); if (f) return f; f = new Int16Array(P.nada.length).fill(-1); f[alvo] = 0; const fila = [alvo]; for (let i = 0; i < fila.length; i++) { const c = fila[i], x = c % P.gw; for (const d of [x > 0 ? -1 : 0, x < P.gw - 1 ? 1 : 0, -P.gw, P.gw]) { const v = c + d; if (d && v >= 0 && v < f.length && P.nada[v] && f[v] < 0) { f[v] = f[c] + 1; fila.push(v); } } } P.campos.set(alvo, f); return f; }
export function reto(P, x, z, a, b, raio = 0.5) { const d = raiz((a - x) * (a - x) + (b - z) * (b - z)), n = Math.ceil(d / 0.8); for (let i = 1; i < n; i++) if (folga(P, x + ((a - x) * i) / n, z + ((b - z) * i) / n) < raio) return false; return true; }
/** Para onde ir agora para chegar em (a, b): direto, ou dando a volta. Resposta em RUMO. */
export const RUMO = { x: 0, z: 0 };
export function rumo(P, x, z, a, b) {
  RUMO.x = a; RUMO.z = b; if (reto(P, x, z, a, b)) return RUMO; const alvo = celula(P, a, b); let c = celula(P, x, z); if (alvo < 0 || c < 0) return RUMO;
  const f = campo(P, alvo); if (f[c] < 0) return RUMO; // anda pelo caminho enquanto ainda dá para ir em linha reta
  for (let k = 0; k < 7 && f[c] > 0; k++) { const gx = c % P.gw; let v = -1; for (const d of [gx > 0 ? -1 : 0, gx < P.gw - 1 ? 1 : 0, -P.gw, P.gw]) { const q = c + d; if (d && q >= 0 && q < f.length && f[q] === f[c] - 1) { v = q; break; } } if (v < 0) break; const [p, q] = centro(P, v); if (k > 1 && !reto(P, x, z, p, q)) break; c = v; RUMO.x = p; RUMO.z = q; } return RUMO;
}
