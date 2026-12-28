// Os percursos do Toboágua Maluco: cada um nasce de uma semente, sempre igual em todo aparelho. O toboágua é uma linha descendo, com um ponto por metro.
// Como ele só desce e se dobra sobre si mesmo, há sempre um trecho mais adiante passando por baixo: é ali que dá para cortar caminho.
import { acaso, cos, sen } from "../ultimo/conta.js?v=4dcc2e86f7";

export const NOMES_TEMAS = ["Praia Tropical", "Mundo dos Doces", "Terra Gelada", "Noite Estrelada"];
export const R = 2.9; // do meio à borda
/** jeito: 0 cobra, 1 caracol, 2 esses, 3 misturado */
export const JEITOS = [
  { regra: "Vai e volta feito cobra. Pule de uma reta para a outra!", dica: "Borda verde: segure o dedo para o lado dela e voe." },
  { regra: "Voltas em caracol. Pule para dentro e caia na volta de baixo!", dica: "No ar, o alvo verde mostra onde você vai cair." },
  { regra: "Muitas curvas e retas rápidas. Pegue as setas amarelas!", dica: "Passar por dentro da curva é mais curto." },
  { regra: "Um pouco de tudo. Fique de olho na borda verde!", dica: "Puxe o dedo para baixo no ar para cair mais depressa." },
];
const CURTOS = [
  ["Cobra Coral", 0, 0, 101], ["Coco Rolante", 0, 1, 102], ["Onda Comprida", 0, 2, 103], ["Cipó Maluco", 0, 3, 104],
  ["Língua de Chiclete", 1, 0, 201], ["Rosca de Açúcar", 1, 1, 202], ["Calda Ligeira", 1, 2, 203], ["Escorrega Brigadeiro", 1, 3, 204],
  ["Picolé Torto", 2, 0, 301], ["Caracol Gelado", 2, 1, 302], ["Pinguim Apressado", 2, 2, 303], ["Degelo Geral", 2, 3, 304],
  ["Rabo de Cometa", 3, 0, 401], ["Volta na Lua", 3, 1, 402], ["Rio de Estrelas", 3, 2, 403], ["Sonho Molhado", 3, 3, 404],
].map(([nome, tema, jeito, semente]) => ({ nome, tema, jeito, semente, longo: false, ...JEITOS[jeito] }));
/** Quantos são: de 0 a QUANTOS - 1 os curtos, do Campeonato; daí em diante os mesmos na versão comprida, da partida única. */
export const QUANTOS = CURTOS.length;
export const PERCURSOS = [...CURTOS, ...CURTOS.map((d) => ({ ...d, longo: true, semente: d.semente + 500 }))];

const PESOS = [[6, 1, 1, 1], [1, 6, 1, 1], [1.5, 0.8, 5, 2], [3, 3, 2, 1]]; // cobra, caracol, esses, reta
export const casa = (x, z) => Math.floor(x / 4) * 4096 + Math.floor(z / 4);
/** A altura do piso em relação ao meio: concavo, e mais alto por fora da curva. */
export const altura = (kp, u) => 0.1 * u * u - 2.6 * kp * u;
const ar = (v) => Math.round(v * 65536) / 65536;

function pecas(sem, jeito, longo) {
  let n = 0; const q = () => acaso(sem, 77, n++), entre = (a, b) => a + (b - a) * q(), r = [[38, 0, 0.13]], alvo = (longo ? entre(1850, 1950) : entre(900, 1000)) + (jeito === 2 ? 90 : 0), pi = 3.141592653589793;
  let x = 0, z = -38, a = 0, total = 38, era = -1, mx = 0, mz = -19 * 38;
  /** Um pedaço possível do tipo t: a lista de [metros, curva, descida]. */
  const bloco = (t, lado) => {
    const b = []; if (t === 0) for (let k = 2 + Math.floor(q() * 2); k--;) { const ra = entre(9, 10.5); b.push([entre(20, 36), 0, entre(0.1, 0.13)], [pi * ra, lado / ra, 0.1]); lado = -lado; }
    else if (t === 1) { const ra = entre(13, 16); b.push([pi * 2 * ra * entre(1.6, 2.4), lado / ra, entre(0.1, 0.12)], [entre(12, 20), 0, 0.12]); }
    else if (t === 2) for (let k = 2 + Math.floor(q() * 2); k--;) { const ra = entre(12, 17); b.push([pi * ra * entre(0.45, 0.9), lado / ra, entre(0.1, 0.13)], [entre(6, 14), 0, 0.13]); lado = -lado; }
    else b.push([entre(32, 48), 0, entre(0.15, 0.18)]); return b.map(([l, k, i]) => [Math.round(l), k, i]);
  };
  while (total < alvo) {
    const p = PESOS[jeito].map((v, i) => (i === era ? v * 0.55 : v)); let s = q() * p.reduce((c, v) => c + v, 0), t = 0; while (t < 3 && (s -= p[t]) > 0) t++; era = t;
    let melhor = null, nota = 1e9; for (let k = 0; k < 6; k++) { // fica o pedaço que termina mais perto do meio da torre: assim o toboágua passa por cima de si mesmo
      const b = bloco(t, k % 2 ? 1 : -1); let X = x, Z = z, A = a, sx = 0, sz = 0, l = 0; for (const [m, c] of b) for (let i = 0; i < m; i++) { A += c; X += sen(A); Z -= cos(A); sx += X; sz += Z; l++; }
      const cx = mx / total - (X + sen(A) * 22), cz = mz / total - (Z - cos(A) * 22), d = cx * cx + cz * cz; if (d < nota) { nota = d; melhor = { b, X, Z, A, sx, sz, l }; }
    }
    r.push(...melhor.b); x = melhor.X; z = melhor.Z; a = melhor.A; mx += melhor.sx; mz += melhor.sz; total += melhor.l;
  }
  r.push([42, 0, 0.13]); return r;
}
const alisa = (v, l) => { const n = v.length, r = new Float64Array(n); let s = 0; const pega = (i) => v[i < 0 ? 0 : i >= n ? n - 1 : i]; for (let i = -l; i <= l; i++) s += pega(i); for (let i = 0; i < n; i++) { r[i] = s / (2 * l + 1); s += pega(i + l + 1) - pega(i - l); } return r; };

const feitas = new Map();
/** O percurso k pronto: x, y, z do meio, direção (tx, tz), curva (kp) e descida (inc) a cada metro; `casas` acha os pontos perto de um lugar. */
export function planta(k) {
  if (feitas.has(k)) return feitas.get(k); const D = PERCURSOS[k], ps = pecas(D.semente, D.jeito, D.longo), kp0 = [], inc0 = []; for (const [l, c, i] of ps) for (let q = 0; q < l; q++) { kp0.push(c); inc0.push(i); }
  const n = kp0.length, kp = alisa(alisa(kp0, 3), 3).map(ar), inc = alisa(alisa(inc0, 4), 4).map(ar), P = { k, tema: D.tema, longo: D.longo, n, L: n - 1, x: new Float64Array(n), y: new Float64Array(n), z: new Float64Array(n), tx: new Float64Array(n), tz: new Float64Array(n), kp, inc, casas: new Map() };
  let x = 0, y = 0, z = 0, a = 0; for (let i = 0; i < n; i++) { P.x[i] = ar(x); P.y[i] = ar(y); P.z[i] = ar(z); P.tx[i] = ar(sen(a)); P.tz[i] = ar(-cos(a)); a += kp[i]; x += sen(a - kp[i] / 2); z -= cos(a - kp[i] / 2); y -= inc[i]; }
  // o centro da torre no meio do mundo, e a água da chegada em y = 0
  const meio = (v) => { let a = 1e9, b = -1e9; for (const q of v) { a = Math.min(a, q); b = Math.max(b, q); } return ar((a + b) / 2); }, cx = meio(P.x), cz = meio(P.z), y0 = P.y[n - 1] - 1.3; P.raio = 0;
  for (let i = 0; i < n; i++) { P.x[i] -= cx; P.z[i] -= cz; P.y[i] = ar(P.y[i] - y0); P.raio = Math.max(P.raio, Math.sqrt(P.x[i] * P.x[i] + P.z[i] * P.z[i])); }
  P.pis = { x: P.x[n - 1] + P.tx[n - 1] * 9, z: P.z[n - 1] + P.tz[n - 1] * 9, r: 11 };
  for (let i = 0; i < n; i++) { const jafoi = new Set(); for (const dx of [-3.6, 0, 3.6]) for (const dz of [-3.6, 0, 3.6]) { const c = casa(P.x[i] + dx, P.z[i] + dz); if (jafoi.has(c)) continue; jafoi.add(c); if (!P.casas.has(c)) P.casas.set(c, []); P.casas.get(c).push(i); } }
  feitas.set(k, P); return P;
}

export const PAD = 0, BOIA = 1, PATO = 2, JATO = 3, MOLA = 4;
/** O que há em cima do toboágua nesta corrida: [tipo, s, u, extra], em ordem de descida. Muda a cada corrida. As camas elásticas entram depois, no motor. */
export function sortearCoisas(P, sem) {
  const r = []; let n = 0; const q = () => acaso(sem, 5, n++); let s = 62, era = -1;
  while (s < P.L - 40) {
    const i = Math.floor(s); let t = q(); t = t < 0.44 ? PAD : t < 0.68 ? BOIA : t < 0.84 ? PATO : JATO; if (t === era && t !== PAD) t = PAD; era = t; const u = Math.round((q() * 3.2 - 1.6) * 8) / 8;
    if (t === PAD) r.push([PAD, i, u, 0]); else if (t === BOIA) { r.push([BOIA, i, u, 0]); if (q() < 0.45) r.push([BOIA, i + 7, u > 0 ? u - 2.1 : u + 2.1, 0]); } else if (t === PATO) r.push([PATO, i, 0, Math.floor(q() * 180)]); else r.push([JATO, i, q() < 0.5 ? -1 : 1, Math.floor(q() * 80)]);
    s += 15 + q() * 13;
  }
  return r.sort((a, b) => a[1] - b[1]);
}
