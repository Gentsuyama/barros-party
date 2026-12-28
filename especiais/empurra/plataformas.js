// As oito plataformas do Pega Bumerangue: cada uma é só dados, com a hora de cada pedaço afundar. Horas em segundos.
// Só contas exatas (nada de Math.sin): a sala e todos os aparelhos montam a mesma plataforma. O jeito de montar veio do Bola de Neve (neve/arenas.js).
import { CAIXA, cos, FATIA, HEXA, PRATO, sen } from "../ultimo/conta.js?v=e68027fb61";

const PI = 3.141592653589793;
export const NUNCA = 1e7; // passos: o pedaço que não afunda
/** Junta os pedaços. `e`: a escala (mais gente, mais chão); `sorte(k)`: de 0 a 1, da semente; `f`: quanto o relógio estica quando se joga sem tempo. */
export class Monta {
  constructor(e, sorte, f = 1) { this.e = e; this.sorte = sorte; this.ft = f; this.p = []; this.raio = 0; this.nasce = 5.8; this.postes = []; this.q = 0; }
  poe(f, x, z, a, b, h, ang, cai, o = {}) { const T = (s) => Math.round(s * this.ft * 30); this.p.push({ f, x: x * this.e, z: z * this.e, a: a * this.e, b: b * this.e, h, ang, cai: cai >= 999 ? NUNCA : T(cai), enc: o.enc ? T(o.enc) : 0, fim: o.enc ? T(o.enc + 45) : 0, w: (o.w ?? 0) / 30, t: o.t ?? 0, ponte: o.ponte ?? 0 }); return this.p.length - 1; }
  /** O pedaço que sobra no fim: não afunda, mas vai encolhendo até a metade. */
  miolo(a, o = {}) { return this.poe(PRATO, 0, 0, a, 0, 0, 0, 999, { enc: 140, t: 1, ...o }); }
  /** Um anel em `n` fatias, que afundam entre t0 e t1 em ordem sorteada (ou na de `ordem(i)`). As últimas `fica` não afundam. */
  anel(a, b, n, t0, t1, o = {}) {
    const meia = PI / n, h = sen(meia) / cos(meia), fica = o.fica ?? 0, ordem = Array.from({ length: n }, (_, i) => i).sort((x, y) => (o.ordem ? o.ordem(x) - o.ordem(y) : this.sorte(this.q + x) - this.sorte(this.q + y)) || x - y); this.q += n;
    ordem.forEach((i, k) => this.poe(FATIA, 0, 0, a, b, h, i * 2 * meia, k >= n - fica ? 999 : t0 + ((t1 - t0) * k) / Math.max(1, n - 1 - fica), { ...o, t: (o.t ?? 0) + (i % 2) }));
  }
}
const roda = (r, i, n, gira = 0) => { const a = ((i + gira) / n) * 2 * PI; return [r * sen(a), r * cos(a)]; };

export const PLATAFORMAS = [
  { nome: "Vitória-Régia", emoji: "🪷", tema: 1, regra: "A folha encolhe da beirada para o meio.", dica: "Fique perto do meio e jogue os outros para fora.",
    monta(m) { m.miolo(2.9); m.anel(2.9, 5.1, 7, 100, 135); m.anel(5.1, 7.2, 10, 60, 95, { t: 1 }); m.anel(7.2, 9.3, 12, 25, 56); } },
  { nome: "Jangadão", emoji: "🛶", tema: 0, regra: "As tábuas de fora se soltam primeiro.", dica: "Tábua vermelha vai afundar. Saia dela!",
    monta(m) { let k = 0; for (let l = -2; l <= 2; l++) for (let c = -2; c <= 2; c++, k++) { const d = Math.max(Math.abs(l), Math.abs(c)), q = m.sorte(k); m.poe(CAIXA, c * 3.4, l * 3.4, 1.7, 1.7, 0, 0, d === 2 ? 25 + q * 42 : d === 1 ? 82 + q * 50 : 999, { t: (l + c) & 1 }); } m.nasce = 5.8; m.raio = 9.9; } },
  { nome: "Boia Gigante", emoji: "🍩", tema: 2, regra: "Tem um buraco no meio. Água dos dois lados!", dica: "Empurre para o buraco: ele fica mais perto que a beirada.",
    monta(m) { const s = Math.floor(m.sorte(99) * 8); m.anel(1.9, 5.3, 8, 85, 135, { fica: 3, ordem: (i) => { const d = (i - s + 8) % 8; return -Math.min(d, 8 - d) * 2 - (d > 4 ? 1 : 0); } }); m.anel(5.3, 9.1, 12, 25, 78, { t: 1 }); m.nasce = 6.2; } },
  { nome: "Quatro Ilhas", emoji: "🏝️", tema: 0, regra: "Quatro ilhas e quatro pontes. As ilhas afundam uma a uma.", dica: "Na ponte não dá para desviar. Passe correndo!",
    monta(m) { m.miolo(2.7); m.anel(2.7, 4.6, 8, 105, 138); const s = [0, 1, 2, 3].sort((a, b) => m.sorte(a) - m.sorte(b)); s.forEach((i, k) => { const [x, z] = roda(8, i, 4), [u, v] = roda(5.35, i, 4), t = 34 + k * 20; m.poe(PRATO, x, z, 2.8, 0, 0, 0, t, { t: 1 }); m.poe(CAIXA, u, v, x * x > 1 ? 1.1 : 1.35, x * x > 1 ? 1.35 : 1.1, 0, 0, t + 2.5, { ponte: 1 }); }); m.nasce = 7.8; m.raio = 10.6; },
    lugar(i, n) { const v = i % 4, q = Math.floor(i / 4), t = Math.ceil((n - v) / 4), [x, z] = roda(8, v, 4), [u, w] = t > 1 ? roda(1.4, q, t, 0.25) : [0, 0]; return [x + u, z + w]; } },
  { nome: "Favo de Mel", emoji: "🍯", tema: 3, regra: "Os favos afundam um por um.", dica: "Escolha um favo com vizinhos: favo sozinho é armadilha.",
    monta(m) { const a = 1.86, V = [[2, 0], [1, 1.7320508], [-1, 1.7320508], [-2, 0], [-1, -1.7320508], [1, -1.7320508]], fora = [], dentro = []; m.poe(HEXA, 0, 0, a, 0, 0, 0, 999, { t: 1 });
      V.forEach(([x, z], i) => { const [p, q] = V[(i + 1) % 6]; dentro.push([x, z]); fora.push([x * 2, z * 2], [x + p, z + q]); });
      const bota = (l, t0, t1, d) => l.map((p, i) => [p, m.sorte(d + i)]).sort((x, y) => x[1] - y[1]).forEach(([[x, z]], k) => m.poe(HEXA, x * a, z * a, a, 0, 0, 0, t0 + ((t1 - t0) * k) / (l.length - 1), { t: k % 2 })); bota(fora, 25, 75, 0); bota(dentro, 88, 138, 20); m.nasce = 5; m.raio = 9.4; } },
  { nome: "Disco Giratório", emoji: "🎠", tema: 2, regra: "Os anéis giram, cada um para um lado.", dica: "Mire um pouco na frente de quem está girando.",
    monta(m) { m.miolo(2.8); m.anel(2.8, 5.8, 8, 90, 136, { w: 0.34 }); m.anel(5.8, 9.1, 12, 25, 80, { w: -0.22, t: 1 }); } },
  { nome: "Píer dos Postes", emoji: "🪵", tema: 3, regra: "O bumerangue bate no poste e volta antes da hora.", dica: "Fique atrás de um poste para se proteger.",
    monta(m) { let k = 0; for (let l = -2; l <= 2; l++) for (let c = -2; c <= 2; c++, k++) { const d = Math.max(Math.abs(l), Math.abs(c)), q = m.sorte(k); m.poe(CAIXA, c * 3.4, l * 3.4, 1.7, 1.7, 0, 0, d === 2 ? 25 + q * 42 : d === 1 ? 82 + q * 50 : 999, { t: l & 1 }); } for (const [x, z] of [[3.4, 3.4], [-3.4, 3.4], [3.4, -3.4], [-3.4, -3.4], [0, 6.8], [0, -6.8]]) m.postes.push([x, z, 0.6]); m.nasce = 5.6; m.raio = 9.9; } },
  { nome: "Passarela", emoji: "🌉", tema: 1, regra: "Comprida e estreita. As pontas afundam primeiro.", dica: "Jogue ao longo da passarela: pega mais gente.",
    monta(m) { for (let c = -3; c <= 3; c++) for (let l = -1; l <= 1; l++) { const d = Math.abs(c), q = m.sorte((c + 3) * 3 + l + 1); m.poe(CAIXA, c * 3.1, l * 3, 1.55, 1.5, 0, 0, d === 3 ? 25 + q * 18 : d === 2 ? 52 + q * 22 : d === 1 ? 88 + q * 24 : l ? 122 + q * 14 : 999, { t: (l + c) & 1 }); } m.raio = 11.2; },
    lugar(i, n) { const k = Math.ceil(n / 2), l = Math.floor(i / 2), x = k > 1 ? -8.4 + (16.8 * l) / (k - 1) : 0; return [x, i % 2 ? 2.4 : -2.4]; } },
];
